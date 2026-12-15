// Pure helpers for the school-brief editor. No network and no secrets.

export const REPO = "allenxie0510/ai-training";
export const DRAFT_BRANCH = "school-brief-drafts";
export const LIVE_HOST = "aitraining.allenxie.design";

export const DECKS = {
  middle: {
    id: "middle",
    label: "初中",
    file: "middle_school_brief_bilingual.html",
    repoPath: "school-brief/middle_school_brief_bilingual.html",
    draftPath: "school-brief/published/middle.json",
  },
  high: {
    id: "high",
    label: "高中",
    file: "high_school_brief_bilingual.html",
    repoPath: "school-brief/high_school_brief_bilingual.html",
    draftPath: "school-brief/published/high.json",
  },
};

export const PROTECTED_PATHS = [
  "middle_school_ai.html",
  "high_school_ai.html",
  "middle_school_ai_classic.html",
  "high_school_ai_classic.html",
  "index.html",
  "self_learning_lab.html",
];

const STAGE_OPEN = '<main class="stage" id="stage">';
const START_NEEDLE = "const start=parseInt(location.hash.slice(1),10);";

export function spliceSlides(html, slideHtmlList) {
  const i = html.indexOf(STAGE_OPEN);
  if (i < 0) throw new Error("找不到课件页面区域");
  const j = html.indexOf("</main>", i);
  if (j < 0) throw new Error("找不到课件页面区域结尾");
  return (
    html.slice(0, i + STAGE_OPEN.length) +
    "\n" +
    slideHtmlList.join("\n") +
    "\n" +
    html.slice(j)
  );
}

export function replaceStartPage(html, startPage) {
  const page = Number(startPage);
  if (!Number.isInteger(page) || page < 1) throw new Error("起始页无效");
  const i = html.lastIndexOf(START_NEEDLE);
  if (i < 0) throw new Error("课件脚本无法定位起始页");
  return html.slice(0, i) + `const start=${page};` + html.slice(i + START_NEEDLE.length);
}

export function escapeScriptClose(html) {
  return String(html).replace(/<\/script/gi, "<\\/script");
}

function stripDangerous(html) {
  return String(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, "");
}

export function sanitizeSlideHtml(html) {
  return stripDangerous(html)
    .replace(/\scontenteditable(?:\s*=\s*(['"]).*?\1)?/gi, "")
    .replace(/\sdata-cloud-path\s*=\s*(['"]).*?\1/gi, "")
    .replace(/\saria-hidden\s*=\s*(['"]).*?\1/gi, "")
    .replace(/\sclass=(["'])([\s\S]*?)\1/gi, (full, quote, value) => {
      const next = value
        .split(/\s+/)
        .filter((c) => c && c !== "is-active" && c !== "from-left" && c !== "is-selected-img")
        .join(" ");
      return next ? ` class=${quote}${next}${quote}` : "";
    });
}

export function extForImage(type, name) {
  const map = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/gif": "gif",
  };
  if (map[type]) return map[type];
  const match = /\.(png|jpe?g|webp|gif)$/i.exec(name || "");
  if (!match) return null;
  const ext = match[1].toLowerCase();
  return ext === "jpeg" ? "jpg" : ext;
}

export function assetPathFor(hash, ext) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error("图片编号无效");
  if (!["png", "jpg", "webp", "gif"].includes(ext)) throw new Error("不支持这种图片格式");
  return `published/assets/${hash}.${ext}`;
}

export function isProtectedPath(path) {
  const name = String(path).split("/").pop();
  return PROTECTED_PATHS.includes(name);
}

export function assertPublishPaths(paths) {
  for (const path of paths) {
    if (isProtectedPath(path)) throw new Error("不能改动课程以外的页面");
    const okDeck = Object.values(DECKS).some((d) => d.repoPath === path);
    const okAsset = /^school-brief\/published\/assets\/[a-f0-9]{64}\.(png|jpg|webp|gif)$/.test(path);
    if (!okDeck && !okAsset) throw new Error("发布范围超出这两份课件");
  }
}

export const NEW_NOTE_HTML = `<div class="card c-butter" data-added="note">
<h3>补充说明<br><span class="tiny">Added note</span></h3>
<div class="bi"><div class="zh">在这里写补充内容</div><div class="en">Write an added note.</div></div>
</div>`;

export const NEW_SLIDE_HTML = `<section class="slide" data-title="新的一页" data-section="补充">
<div class="slide-head"><span class="kicker">补充</span>
    <h2>新的一页<span class="en-sub">New slide</span></h2></div>
<div class="slide-body"><div class="card c-mint">
<h3>补充内容<br><span class="tiny">Added slide</span></h3>
<div class="bi"><div class="zh">在这里写这一页要讲的话</div><div class="en">Write what this slide should say.</div></div>
</div></div>
</section>`;

export function bridgeSource() {
  return `(function(){
  var SEL='h1,h2,h3,h4,p,li,td,th,.zh,.en,.kicker,.en-title,.chip,.slogan';
  function paint(scope){
    scope.querySelectorAll(SEL).forEach(function(el){
      if(el.closest('[contenteditable="true"]')) return;
      el.setAttribute('contenteditable','true');
      el.setAttribute('spellcheck','false');
    });
  }
  function enable(root){
    if(!window.__editorUnlocked) return;
    if(!root){
      document.querySelectorAll('.slide').forEach(function(slide){ paint(slide); });
      return;
    }
    paint(root);
  }
  window.__enableEdit=enable;
  if(window.__editorUnlocked) enable();
  document.querySelectorAll('.slide img').forEach(function(img){
    img.addEventListener('click',function(){
      if(!window.__editorUnlocked) return;
      document.querySelectorAll('.slide img').forEach(function(i){ i.classList.remove('is-selected-img'); });
      img.classList.add('is-selected-img');
    });
  });
  var style=document.createElement('style');
  style.setAttribute('data-editor-only','1');
  style.textContent='.slide img.is-selected-img{outline:4px solid #E7665C;outline-offset:3px}';
  document.head.appendChild(style);
})();`;
}

export function composeDeck(template, options) {
  const opts = options || {};
  let html = template;
  if (opts.slides) {
    const clean = opts.forSave ? sanitizeSlideHtml : stripDangerous;
    html = spliceSlides(html, opts.slides.map((s) => escapeScriptClose(clean(s))));
  }
  if (opts.startPage) html = replaceStartPage(html, opts.startPage);
  const historyCall = "if(push!==false){history.replaceState(null,'','#'+(n+1));}";
  const historyAt = html.lastIndexOf(historyCall);
  if (historyAt >= 0) {
    html =
      html.slice(0, historyAt) +
      "if(push!==false){try{history.replaceState(null,'','#'+(n+1));}catch(err){}}" +
      html.slice(historyAt + historyCall.length);
  }
  const bridge =
    `<script data-editor-bridge>window.__editorUnlocked=${opts.unlocked ? "true" : "false"};` +
    bridgeSource() +
    "</script>";
  const close = html.lastIndexOf("</body>");
  if (close < 0) throw new Error("课件缺少页面结尾");
  return html.slice(0, close) + bridge + html.slice(close);
}
