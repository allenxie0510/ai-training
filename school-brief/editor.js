import {
  fetchRepoBytes,
  loadDraft,
  loginOwner,
  publishDeck,
  readRepoText,
  saveDraft,
  sha256hex,
} from "./cloud.js";
import {
  DECKS,
  DRAFT_BRANCH,
  LIVE_HOST,
  NEW_NOTE_HTML,
  NEW_SLIDE_HTML,
  assetPathFor,
  composeDeck,
  extForImage,
  sanitizeSlideHtml,
  spliceSlides,
} from "./deck-model.js";

const TOKEN_KEY = "schoolBriefEditor.token.v1";
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const iframe = document.getElementById("deckFrame");
const statusEl = document.getElementById("status");
const banner = document.getElementById("banner");
const dialog = document.getElementById("loginDialog");
const tokenInput = document.getElementById("tokenInput");
const loginBtn = document.getElementById("loginBtn");
const loginOpen = document.getElementById("loginOpen");
const who = document.getElementById("who");
const draftInfo = document.getElementById("draftInfo");
const replaceInput = document.getElementById("replaceImage");
const publishAck = document.getElementById("publishAck");
const help = document.getElementById("help");

let token = "";
let deckId = new URLSearchParams(location.search).get("deck") === "high" ? "high" : "middle";
let template = "";
let draftUpdated = "";
const pending = new Map();
const knownBytes = new Map();

function explain(err) {
  const msg = err && err.message ? err.message : String(err);
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return "连不上 GitHub。请检查网络后再试。";
  return msg;
}

function setStatus(message, kind) {
  statusEl.textContent = message || "";
  banner.hidden = !message;
  banner.dataset.kind = kind || "info";
  banner.textContent = message || "";
}

function deck() {
  return DECKS[deckId];
}

function frameDoc() {
  const doc = iframe.contentDocument;
  if (!doc || !doc.querySelector(".slide")) throw new Error("课件还没有打开");
  return doc;
}

function rememberToken(value) {
  token = value || "";
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode can refuse storage; the cloud copy does not depend on it */
  }
}

function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function paintSession() {
  const on = Boolean(token);
  who.textContent = on ? `已登录：${who.dataset.login || ""}` : "还没有登录";
  loginOpen.textContent = on ? "退出" : "登录";
  document.querySelectorAll("[data-needs-login]").forEach((el) => {
    el.setAttribute("aria-disabled", on ? "false" : "true");
  });
  loginBtn.disabled = false;
}

function openLogin() {
  dialog.hidden = false;
  tokenInput.focus();
}

function closeLogin() {
  dialog.hidden = true;
}

async function showDeck(slides, startPage) {
  const html = composeDeck(template, {
    slides: slides || null,
    startPage: startPage || null,
    unlocked: Boolean(token),
  });
  await new Promise((resolve) => {
    iframe.addEventListener("load", resolve, { once: true });
    iframe.srcdoc = html;
  });
  if (slides) await hydrateImages();
}

async function hydrateImages() {
  const doc = frameDoc();
  const imgs = [...doc.querySelectorAll("img")];
  for (const img of imgs) {
    const src = img.getAttribute("src") || "";
    if (!src.startsWith("published/assets/")) continue;
    const repoPath = `school-brief/${src}`;
    let bytes = knownBytes.get(repoPath);
    if (!bytes) bytes = await fetchRepoBytes(token, repoPath, DRAFT_BRANCH);
    knownBytes.set(repoPath, bytes);
    const ext = src.split(".").pop();
    const type = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    pending.set(url, { bytes, ext, cloudPath: src });
    img.src = url;
    img.dataset.cloudPath = src;
  }
}

async function loadTemplate() {
  const res = await fetch(deck().file, { cache: "no-store" });
  if (!res.ok) throw new Error("课件文件打不开");
  template = await res.text();
}

async function openDeck() {
  setStatus("正在打开课件…", "info");
  draftUpdated = "";
  await loadTemplate();
  let draft = null;
  try {
    draft = await loadDraft(token, deck().draftPath);
  } catch (err) {
    setStatus(explain(err), "err");
    draftInfo.textContent = "云端保存稿没有读到。为避免盖住你的修改，这里没有改显示内容。";
    await showDeck(null, null);
    return;
  }
  if (draft) {
    draftUpdated = draft.updated || "";
    draftInfo.textContent = draftUpdated
      ? `正在看云端保存稿，保存时间 ${draftUpdated}。公开页面不会跟着这次查看改变。`
      : "正在看云端保存稿。公开页面不会跟着这次查看改变。";
    await showDeck(draft.slides, null);
  } else {
    draftInfo.textContent = "还没有云端保存稿。现在显示的是公开页面上的版本。";
    await showDeck(null, null);
  }
  if (banner.textContent === "正在打开课件…") setStatus("", "info");
  markDeckButtons();
}

function markDeckButtons() {
  document.getElementById("deckMiddle").setAttribute("aria-pressed", deckId === "middle" ? "true" : "false");
  document.getElementById("deckHigh").setAttribute("aria-pressed", deckId === "high" ? "true" : "false");
}

function requireLogin(message) {
  if (token) return true;
  openLogin();
  setStatus(message, "err");
  return false;
}

async function currentSlidesForRebuild() {
  const doc = frameDoc();
  return [...doc.querySelectorAll(".slide")].map((slide) => slide.outerHTML);
}

async function addNote() {
  if (!requireLogin("请先登录，登录后才能在本页加一段。")) return;
  const doc = frameDoc();
  const slide = doc.querySelector(".slide.is-active");
  if (!slide) return;
  const body = slide.querySelector(".slide-body") || slide;
  body.insertAdjacentHTML("beforeend", NEW_NOTE_HTML);
  const card = body.lastElementChild;
  if (iframe.contentWindow.__enableEdit) iframe.contentWindow.__enableEdit(card);
  const zh = card.querySelector(".zh");
  if (zh) zh.focus();
  setStatus("已在本页加上一段。直接改这段文字，然后点「保存到云端」。", "ok");
}

async function addSlide() {
  if (!requireLogin("请先登录，登录后才能加一页。")) return;
  const slides = await currentSlidesForRebuild();
  slides.push(NEW_SLIDE_HTML);
  await showDeck(slides, slides.length);
  setStatus(`已加上第 ${slides.length} 页。用下方的「上一页 / 下一页」可以翻到它。记得点「保存到云端」。`, "ok");
}

async function replaceImage(file) {
  if (!requireLogin("请先登录，登录后才能替换图片。")) return;
  if (!file) return;
  const ext = extForImage(file.type, file.name);
  if (!ext) {
    setStatus("请选择 PNG、JPG、WEBP 或 GIF 图片。", "err");
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    setStatus("这张图片太大了。请换一张 15MB 以内的图片。", "err");
    return;
  }
  const doc = frameDoc();
  const img =
    doc.querySelector(".slide.is-active img.is-selected-img") ||
    doc.querySelector(".slide.is-active img");
  if (!img) {
    setStatus("这一页没有图片。请先翻到有图片的一页，再点「替换图片」。", "err");
    return;
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const url = URL.createObjectURL(new Blob([bytes], { type: file.type || "image/" + ext }));
  pending.set(url, { bytes, ext });
  delete img.dataset.cloudPath;
  img.removeAttribute("data-cloud-path");
  img.src = url;
  img.classList.add("is-selected-img");
  setStatus("图片已换上。点「保存到云端」后，换一台电脑也能看到这张图。", "ok");
}

async function collectSave() {
  const doc = frameDoc();
  const uploads = [];
  const slides = [];
  for (const slide of doc.querySelectorAll(".slide")) {
    const copy = slide.cloneNode(true);
    for (const img of copy.querySelectorAll("img")) {
      const cloud = img.getAttribute("data-cloud-path");
      const src = img.getAttribute("src") || "";
      if (cloud) {
        img.setAttribute("src", cloud);
      } else if (src.startsWith("blob:")) {
        const item = pending.get(src);
        if (!item) throw new Error("有一张新图片没有读到，请重新选择后再保存");
        if (item.cloudPath) {
          img.setAttribute("src", item.cloudPath);
        } else {
          const hash = await sha256hex(item.bytes);
          const rel = assetPathFor(hash, item.ext);
          const repoPath = `school-brief/${rel}`;
          if (!uploads.some((f) => f.path === repoPath)) uploads.push({ path: repoPath, bytes: item.bytes });
          knownBytes.set(repoPath, item.bytes);
          item.cloudPath = rel;
          pending.set(src, item);
          img.dataset.cloudPath = rel;
          img.setAttribute("src", rel);
          const live = [...slide.querySelectorAll("img")].find((n) => n.getAttribute("src") === src);
          if (live) live.dataset.cloudPath = rel;
        }
      }
      img.removeAttribute("data-cloud-path");
    }
    slides.push(sanitizeSlideHtml(copy.outerHTML));
  }
  const updated = new Date().toISOString();
  const jsonText = JSON.stringify({ deck: deckId, updated, slides });
  return { slides, uploads, jsonText, updated };
}

async function save() {
  if (!requireLogin("请先登录，登录后才能保存到云端。")) return;
  setStatus("正在保存到云端…", "info");
  try {
    const packed = await collectSave();
    const result = await saveDraft(token, {
      draftPath: deck().draftPath,
      jsonText: packed.jsonText,
      files: packed.uploads,
      message: `保存${deck().label}课件编辑稿`,
    });
    if (!result || !result.commit || result.branch !== DRAFT_BRANCH) {
      throw new Error("云端没有返回保存结果");
    }
    draftUpdated = packed.updated;
    draftInfo.textContent = `已写到云端分支 ${DRAFT_BRANCH}，保存时间 ${draftUpdated}。校长正在看的公开页面还没有变。`;
    setStatus("已保存到云端。换一台电脑打开这个编辑页并登录，就能看到。校长正在看的公开页面还没有变。", "ok");
    return packed;
  } catch (err) {
    setStatus(`保存失败：${explain(err)}`, "err");
    return null;
  }
}

async function publish() {
  if (!requireLogin("请先登录，登录后才能发布。")) return;
  if (!publishAck.checked) {
    setStatus("发布前请先勾选：我确定要更换校长正在看的公开页面。没有勾选就不会发布。", "err");
    return;
  }
  const ok = window.confirm("这会更换校长正在看的公开页面。确定发布吗？");
  if (!ok) {
    setStatus("没有发布。公开页面保持原样。", "info");
    return;
  }
  setStatus("正在保存，然后发布到公开页面…", "info");
  const packed = await save();
  if (!packed) return;
  try {
    const mainHtml = await readRepoText(token, deck().repoPath, "main");
    const publishedHtml = spliceSlides(mainHtml, packed.slides);
    const assetPaths = [...publishedHtml.matchAll(/published\/assets\/[a-f0-9]{64}\.(?:png|jpg|webp|gif)/g)].map(
      (m) => `school-brief/${m[0]}`
    );
    const files = [];
    for (const path of [...new Set(assetPaths)]) {
      let bytes = knownBytes.get(path);
      if (!bytes) bytes = await fetchRepoBytes(token, path, DRAFT_BRANCH);
      files.push({ path, bytes });
    }
    const result = await publishDeck(token, {
      htmlPath: deck().repoPath,
      htmlText: publishedHtml,
      files,
      message: `发布${deck().label}课件到公开页面`,
    });
    if (!result || !result.commit) throw new Error("发布没有完成");
    setStatus("已发布到公开页面。大约一分钟后，校长打开的链接会变成新内容。", "ok");
  } catch (err) {
    setStatus(`发布失败：${explain(err)} 公开页面应仍是原来的内容。`, "err");
  }
}

async function switchDeck(next) {
  if (next === deckId) return;
  deckId = next;
  const url = new URL(location.href);
  url.searchParams.set("deck", next);
  history.replaceState(null, "", url);
  try {
    await openDeck();
  } catch (err) {
    setStatus(explain(err), "err");
  }
}

document.getElementById("deckMiddle").addEventListener("click", () => switchDeck("middle"));
document.getElementById("deckHigh").addEventListener("click", () => switchDeck("high"));
document.getElementById("addNote").addEventListener("click", () => addNote().catch((err) => setStatus(explain(err), "err")));
document.getElementById("addSlide").addEventListener("click", () => addSlide().catch((err) => setStatus(explain(err), "err")));
document.getElementById("saveCloud").addEventListener("click", () => save());
document.getElementById("publish").addEventListener("click", () => publish());
document.getElementById("helpOpen").addEventListener("click", () => {
  help.hidden = !help.hidden;
});
document.getElementById("helpClose").addEventListener("click", () => {
  help.hidden = true;
});

loginOpen.addEventListener("click", () => {
  if (token) {
    token = "";
    who.dataset.login = "";
    rememberToken("");
    paintSession();
    closeLogin();
    openDeck()
      .then(() => setStatus("已退出。这台浏览器不再记住令牌。云端保存稿还在。", "info"))
      .catch((err) => setStatus(explain(err), "err"));
    return;
  }
  openLogin();
});

loginBtn.addEventListener("click", async () => {
  loginBtn.disabled = true;
  setStatus("正在登录…", "info");
  try {
    const session = await loginOwner(tokenInput.value);
    token = session.token;
    who.dataset.login = session.login;
    rememberToken(token);
    tokenInput.value = "";
    paintSession();
    closeLogin();
    await openDeck();
    setStatus(`已登录：${session.login}。现在可以直接改文字。`, "ok");
  } catch (err) {
    token = "";
    rememberToken("");
    paintSession();
    setStatus(explain(err), "err");
  } finally {
    loginBtn.disabled = false;
  }
});

document.getElementById("loginCancel").addEventListener("click", () => {
  closeLogin();
  if (!token) setStatus("还没有登录，所以不能保存。", "info");
});

replaceInput.addEventListener("click", (event) => {
  if (!token) {
    event.preventDefault();
    openLogin();
    setStatus("请先登录，登录后才能替换图片。", "err");
  }
});

replaceInput.addEventListener("change", () => {
  const file = replaceInput.files && replaceInput.files[0];
  replaceInput.value = "";
  if (!file) return;
  replaceImage(file).catch((err) => setStatus(`替换图片失败：${err.message}`, "err"));
});

window.addEventListener("keydown", (event) => {
  if (!["ArrowRight", "ArrowLeft", "PageDown", "PageUp", "Home", "End"].includes(event.key)) return;
  if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
  if (!dialog.hidden || !help.hidden) return;
  const doc = iframe.contentDocument;
  if (!doc) return;
  doc.dispatchEvent(new KeyboardEvent("keydown", { key: event.key, bubbles: true }));
});

paintSession();
draftInfo.textContent = `公开观看页不会在这里被改掉。保存写到 GitHub 分支 ${DRAFT_BRANCH}，不写 ${LIVE_HOST} 上校长正在看的页面。`;

(async function boot() {
  const stored = readStoredToken();
  if (stored) {
    try {
      const session = await loginOwner(stored);
      token = session.token;
      who.dataset.login = session.login;
      paintSession();
    } catch {
      rememberToken("");
      token = "";
      paintSession();
      setStatus("上次的登录已失效，请重新登录。", "err");
    }
  }
  try {
    await openDeck();
  } catch (err) {
    setStatus(explain(err), "err");
  }
})();
