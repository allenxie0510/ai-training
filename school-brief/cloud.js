// GitHub is the cloud copy. Drafts go to branch school-brief-drafts.
// Publishing is a separate write to main, and only for the two brief decks.

import {
  DRAFT_BRANCH,
  REPO,
  assertPublishPaths,
} from "./deck-model.js";

const API = "https://api.github.com";

export function bytesToBase64(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (typeof Buffer !== "undefined") return Buffer.from(data).toString("base64");
  let bin = "";
  const step = 0x8000;
  for (let i = 0; i < data.length; i += step) {
    bin += String.fromCharCode(...data.subarray(i, i + step));
  }
  return btoa(bin);
}

export function base64ToBytes(b64) {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export async function sha256hex(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function authHeaders(token, accept) {
  const headers = {
    Accept: accept || "application/vnd.github+json",
    "User-Agent": "school-brief-editor",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function readError(res) {
  let message = `GitHub 返回 ${res.status}`;
  try {
    const data = await res.json();
    if (data && data.message) message = data.message;
  } catch {
    /* ignore non-json bodies */
  }
  if (/bad credentials/i.test(message)) return "令牌无效，请重新生成后再登录";
  if (res.status === 401) return "登录已失效，请重新粘贴令牌";
  if (res.status === 403) return "GitHub 拒绝了这次写入，请确认令牌有这个仓库的写入权限";
  if (res.status === 409 || res.status === 422) return "云端刚刚被更新，请刷新页面后再保存";
  return message;
}

async function api(fetchImpl, token, path, options) {
  const opts = options || {};
  const res = await fetchImpl(`${API}${path}`, {
    method: opts.method || "GET",
    headers: { ...authHeaders(token, opts.accept), ...(opts.body ? { "Content-Type": "application/json" } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  if (opts.raw) {
    if (!res.ok) {
      const err = new Error(await readError(res));
      err.status = res.status;
      throw err;
    }
    return new Uint8Array(await res.arrayBuffer());
  }
  if (!res.ok) {
    const err = new Error(await readError(res));
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

export async function loginOwner(token, fetchImpl = fetch) {
  if (!token || !String(token).trim()) throw new Error("请先粘贴 GitHub 令牌");
  const clean = String(token).trim();
  let user;
  let repo;
  try {
    user = await api(fetchImpl, clean, "/user");
    repo = await api(fetchImpl, clean, `/repos/${REPO}`);
  } catch (err) {
    throw new Error(`登录失败：${err.message}`);
  }
  const owner = repo && repo.owner && repo.owner.login;
  if (!user || !user.login || user.login !== owner) {
    throw new Error("只有这个仓库的所有者能编辑。请使用你自己的 GitHub 令牌。");
  }
  if (repo.permissions && repo.permissions.push !== true) {
    throw new Error("这个令牌不能写入仓库。请勾选 public_repo，或把 Contents 设为读写。");
  }
  return { login: user.login, token: clean };
}

async function getRef(fetchImpl, token, branch) {
  try {
    const data = await api(fetchImpl, token, `/repos/${REPO}/git/ref/heads/${encodeURIComponent(branch)}`);
    return data.object.sha;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
}

async function commitFiles(fetchImpl, token, { branch, creatingFrom, files, message }) {
  if (branch !== DRAFT_BRANCH && branch !== "main") throw new Error("不能写到这个分支");
  let parent = await getRef(fetchImpl, token, branch);
  let creating = false;
  if (!parent) {
    if (!creatingFrom) throw new Error("云端分支不存在");
    parent = await getRef(fetchImpl, token, creatingFrom);
    if (!parent) throw new Error("找不到 main 分支");
    creating = true;
  }
  const parentCommit = await api(fetchImpl, token, `/repos/${REPO}/git/commits/${parent}`);
  const blobs = await Promise.all(
    files.map(async (file) => {
      const blob = await api(fetchImpl, token, `/repos/${REPO}/git/blobs`, {
        method: "POST",
        body: { content: bytesToBase64(file.bytes), encoding: "base64" },
      });
      return { path: file.path, mode: "100644", type: "blob", sha: blob.sha };
    })
  );
  const tree = await api(fetchImpl, token, `/repos/${REPO}/git/trees`, {
    method: "POST",
    body: { base_tree: parentCommit.tree.sha, tree: blobs },
  });
  const commit = await api(fetchImpl, token, `/repos/${REPO}/git/commits`, {
    method: "POST",
    body: { message, tree: tree.sha, parents: [parent] },
  });
  if (!commit || !commit.sha) throw new Error("云端没有返回保存结果");
  if (creating) {
    await api(fetchImpl, token, `/repos/${REPO}/git/refs`, {
      method: "POST",
      body: { ref: `refs/heads/${branch}`, sha: commit.sha },
    });
  } else {
    await api(fetchImpl, token, `/repos/${REPO}/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: "PATCH",
      body: { sha: commit.sha, force: false },
    });
  }
  return { commit: commit.sha, branch, createdBranch: creating };
}

export async function loadDraft(token, draftPath, fetchImpl = fetch) {
  const url = `${API}/repos/${REPO}/contents/${draftPath}?ref=${encodeURIComponent(DRAFT_BRANCH)}`;
  const res = await fetchImpl(url, {
    headers: authHeaders(token, "application/vnd.github.raw"),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`读取云端保存稿失败：${await readError(res)}`);
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("云端保存稿无法读取");
  }
  if (!data || !Array.isArray(data.slides) || data.slides.some((s) => typeof s !== "string")) {
    throw new Error("云端保存稿格式不对");
  }
  return data;
}

export async function fetchRepoBytes(token, path, ref, fetchImpl = fetch) {
  const meta = await api(
    fetchImpl,
    token,
    `/repos/${REPO}/contents/${path}?ref=${encodeURIComponent(ref)}`
  );
  if (meta && meta.content && meta.encoding === "base64") {
    return base64ToBytes(meta.content.replace(/\n/g, ""));
  }
  if (meta && meta.sha) {
    const blob = await api(fetchImpl, token, `/repos/${REPO}/git/blobs/${meta.sha}`);
    if (!blob || blob.encoding !== "base64" || !blob.content) throw new Error("读不到已保存的图片");
    return base64ToBytes(blob.content.replace(/\n/g, ""));
  }
  throw new Error("读不到已保存的图片");
}

export async function saveDraft(token, { draftPath, jsonText, files, message }, fetchImpl = fetch) {
  if (!draftPath || !draftPath.startsWith("school-brief/published/") || !draftPath.endsWith(".json")) {
    throw new Error("保存位置无效");
  }
  const payload = [
    { path: draftPath, bytes: new TextEncoder().encode(jsonText) },
    ...(files || []),
  ];
  for (const file of payload) {
    if (!file.path.startsWith("school-brief/published/")) throw new Error("保存位置无效");
    if (file.path.includes("..")) throw new Error("保存位置无效");
  }
  const result = await commitFiles(fetchImpl, token, {
    branch: DRAFT_BRANCH,
    creatingFrom: "main",
    files: payload,
    message: message || "保存课件编辑稿",
  });
  if (result.branch !== DRAFT_BRANCH) throw new Error("保存位置无效");
  return result;
}

export async function publishDeck(token, { htmlPath, htmlText, files, message }, fetchImpl = fetch) {
  const payload = [
    { path: htmlPath, bytes: new TextEncoder().encode(htmlText) },
    ...(files || []),
  ];
  assertPublishPaths(payload.map((f) => f.path));
  const result = await commitFiles(fetchImpl, token, {
    branch: "main",
    creatingFrom: null,
    files: payload,
    message: message || "发布课件到公开页面",
  });
  if (result.branch !== "main" || !result.commit) throw new Error("发布没有完成");
  return result;
}

export async function readRepoText(token, path, ref, fetchImpl = fetch) {
  const bytes = await fetchRepoBytes(token, path, ref, fetchImpl);
  return new TextDecoder().decode(bytes);
}
