import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loginOwner, publishDeck, saveDraft } from "./cloud.js";
import {
  DECKS,
  DRAFT_BRANCH,
  PROTECTED_PATHS,
  composeDeck,
  extForImage,
  sanitizeSlideHtml,
  spliceSlides,
} from "./deck-model.js";

const template = `<!DOCTYPE html><html><body>
<main class="stage" id="stage">
<section class="slide" data-title="封面">旧的一页</section>
</main>
<script>
(function(){
  const start=parseInt(location.hash.slice(1),10);
  const marker = "const start=parseInt(location.hash.slice(1),10);";
})();
</script>
</body></html>`;

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("初中和高中的保存位置互相独立，而且不写 main", () => {
  assert.notEqual(DECKS.middle.draftPath, DECKS.high.draftPath);
  assert.equal(DECKS.middle.draftPath, "school-brief/published/middle.json");
  assert.equal(DECKS.high.draftPath, "school-brief/published/high.json");
  assert.equal(DRAFT_BRANCH, "school-brief-drafts");
  assert.equal(DRAFT_BRANCH === "main", false);
});

test("拼接幻灯片只替换课件区域", () => {
  const next = spliceSlides(template, ['<section class="slide" data-title="新">新的一页</section>']);
  assert.match(next, /新的一页/);
  assert.equal(next.includes("旧的一页"), false);
  assert.match(next, /const start=parseInt/);
});

test("保存用的幻灯片会去掉编辑状态和脚本", () => {
  const cleaned = sanitizeSlideHtml(
    '<section class="slide is-active" contenteditable="true"><img class="is-selected-img" src="published/assets/a.png" data-cloud-path="published/assets/a.png"><script>alert(1)</script><div class="zh" onclick="alert(1)">字</div></section>'
  );
  assert.equal(cleaned.includes("contenteditable"), false);
  assert.equal(cleaned.includes("is-active"), false);
  assert.equal(cleaned.includes("is-selected-img"), false);
  assert.equal(cleaned.includes("data-cloud-path"), false);
  assert.equal(cleaned.includes("<script"), false);
  assert.equal(cleaned.includes("onclick"), false);
  assert.match(cleaned, /字/);
  assert.match(cleaned, /src="published\/assets\/a.png"/);
});

test("未登录的编辑副本不会写入起始页补丁以外的公开页结构", () => {
  const html = composeDeck(template, { unlocked: false });
  assert.match(html, /data-editor-bridge/);
  assert.match(html, /__editorUnlocked=false/);
  assert.match(html, /旧的一页/);
  const real = readFileSync(new URL("./middle_school_brief_bilingual.html", import.meta.url), "utf8");
  const wrapped = composeDeck(real, { unlocked: true });
  assert.match(wrapped, /catch\(err\)\{\}/);
  assert.equal(wrapped.includes("history.replaceState(null,'','#'+(n+1));}"), true);
});

test("保存失败时不会把结果当成成功", async () => {
  const calls = [];
  const fetchImpl = async (url, opts) => {
    calls.push({ url: String(url), method: opts && opts.method });
    if (String(url).includes("/git/ref/heads/school-brief-drafts")) return jsonResponse({ message: "Not Found" }, 404);
    if (String(url).includes("/git/ref/heads/main")) return jsonResponse({ object: { sha: "mainsha" } });
    return jsonResponse({ message: "boom" }, 500);
  };
  await assert.rejects(
    () => saveDraft("token", {
      draftPath: DECKS.middle.draftPath,
      jsonText: '{"deck":"middle","slides":[]}',
      files: [],
      message: "保存初中",
    }, fetchImpl),
    /boom|GitHub|保存/
  );
  assert.equal(calls.some((c) => String(c.url).includes("/git/refs/heads/main")), false);
  assert.equal(calls.some((c) => c.method === "PATCH" || (c.method === "POST" && String(c.url).endsWith("/git/refs"))), false);
});

test("保存写到草稿分支，不更新 main", async () => {
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    const method = opts.method || "GET";
    calls.push({ url: String(url), method, body: opts.body });
    if (String(url).includes("/git/ref/heads/school-brief-drafts")) return jsonResponse({ message: "Not Found" }, 404);
    if (String(url).includes("/git/ref/heads/main")) return jsonResponse({ object: { sha: "mainsha" } });
    if (String(url).includes("/git/commits/mainsha")) return jsonResponse({ tree: { sha: "treesha" }, sha: "mainsha" });
    if (String(url).endsWith("/git/blobs")) return jsonResponse({ sha: "blobsha" });
    if (String(url).endsWith("/git/trees")) return jsonResponse({ sha: "newtree" });
    if (method === "POST" && String(url).endsWith("/git/commits")) return jsonResponse({ sha: "newcommit" });
    if (method === "POST" && String(url).endsWith("/git/refs")) return jsonResponse({ ref: "refs/heads/school-brief-drafts" }, 201);
    return jsonResponse({ message: "unexpected " + url }, 500);
  };
  const result = await saveDraft("token", {
    draftPath: DECKS.middle.draftPath,
    jsonText: JSON.stringify({ deck: "middle", slides: ["<section class=\"slide\">审核</section>"] }),
    files: [{ path: "school-brief/published/assets/" + "a".repeat(64) + ".png", bytes: new Uint8Array([1, 2, 3]) }],
    message: "保存初中课件编辑稿",
  }, fetchImpl);
  assert.equal(result.commit, "newcommit");
  assert.equal(result.branch, DRAFT_BRANCH);
  const createRef = calls.find((c) => c.method === "POST" && c.url.endsWith("/git/refs"));
  assert.equal(JSON.parse(createRef.body).ref, "refs/heads/school-brief-drafts");
  assert.equal(calls.some((c) => String(c.url).includes("refs/heads/main") && c.method !== "GET"), false);
});

test("发布只接受两份课件和配图，拒绝保护文件", async () => {
  await assert.rejects(
    () => publishDeck("token", {
      htmlPath: "index.html",
      htmlText: "<html></html>",
      files: [],
    }, async () => jsonResponse({})),
    /发布范围|不能改动/
  );
  for (const path of PROTECTED_PATHS) {
    await assert.rejects(
      () => publishDeck("token", { htmlPath: path, htmlText: "x", files: [] }, async () => jsonResponse({})),
      /发布范围|不能改动/
    );
  }
});

test("不是仓库所有者就不能登录", async () => {
  const fetchImpl = async (url) => {
    if (String(url).endsWith("/user")) return jsonResponse({ login: "someone-else" });
    if (String(url).includes("/repos/")) return jsonResponse({ owner: { login: "allenxie0510" }, permissions: { push: true } });
    return jsonResponse({ message: "no" }, 500);
  };
  await assert.rejects(() => loginOwner("token-value", fetchImpl), /所有者/);
});

test("所有者而且有写入权限才能登录", async () => {
  const fetchImpl = async (url) => {
    if (String(url).endsWith("/user")) return jsonResponse({ login: "allenxie0510" });
    if (String(url).includes("/repos/")) return jsonResponse({ owner: { login: "allenxie0510" }, permissions: { push: true } });
    return jsonResponse({ message: "no" }, 500);
  };
  const session = await loginOwner(" github_pat_example ", fetchImpl);
  assert.equal(session.login, "allenxie0510");
  assert.equal(session.token, "github_pat_example");
});

test("只接受常见图片", () => {
  assert.equal(extForImage("image/png", "a.png"), "png");
  assert.equal(extForImage("image/jpeg", "a.jpeg"), "jpg");
  assert.equal(extForImage("", "note.svg"), null);
  assert.equal(extForImage("image/svg+xml", "a.svg"), null);
});

test("页面源码里没有写入密码或私钥", () => {
  const files = ["edit.html", "editor.js", "editor.css", "cloud.js", "deck-model.js"];
  const secret = /ghp_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]{20,}|BEGIN [A-Z ]*PRIVATE KEY|password\s*[:=]\s*['"][^'"]+['"]/i;
  for (const file of files) {
    const text = readFileSync(new URL("./" + file, import.meta.url), "utf8");
    assert.equal(secret.test(text), false, file);
  }
  const edit = readFileSync(new URL("./edit.html", import.meta.url), "utf8");
  for (const label of ["替换图片", "在本页加一段", "加一页", "保存到云端", "登录"]) {
    assert.equal(edit.includes(label), true, label);
  }
});
