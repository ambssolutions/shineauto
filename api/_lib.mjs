import crypto from "node:crypto";

export const SUPABASE_URL = process.env.SUPABASE_URL || "https://buotlsnwzhrueloonove.supabase.co";
export const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_BfyS30Mw6Oz7bClvp6uA2A_Qq3YC3cB";
const REPO = process.env.GITHUB_REPO || "ambssolutions/shineauto";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const GH = "https://api.github.com/repos/" + REPO;

export const PARTS = ["wording", "business", "faq", "services", "chat", "photos", "guides", "design", "history", "leads", "visitors", "seo", "health"];
export const NO_ACCESS = "Your level doesn't include this part of the editor. Ask the website owner if you need it.";

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  let raw = "";
  for await (const c of req) raw += c;
  return raw ? JSON.parse(raw) : {};
}

export async function sbRpc(token, fn, args) {
  const r = await fetch(SUPABASE_URL + "/rest/v1/rpc/" + fn, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + (token || SUPABASE_KEY), "Content-Type": "application/json" },
    body: JSON.stringify(args || {}),
  });
  const t = await r.text();
  if (!r.ok) {
    let j = null;
    try { j = JSON.parse(t); } catch (e) {}
    if (j && j.code === "P0001" && j.message) throw new Error(j.message === "not allowed" ? NO_ACCESS : j.message);
    throw new Error("The database said no (" + r.status + ")");
  }
  return t ? JSON.parse(t) : null;
}

export async function whoIs(req) {
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return { error: [401, "Please sign in"] };
  const u = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token } });
  if (!u.ok) return { error: [401, "Your sign-in has expired. Please sign in again."] };
  const user = await u.json();
  let acc = null;
  try { acc = await sbRpc(token, "site_editor_access", {}); } catch (e) {}
  if (!acc || !acc.role) return { error: [403, "This account is not allowed to edit the website."] };
  return { email: String(user.email || "").toLowerCase(), token, role: acc.role, name: acc.name || "", areas: acc.areas || [] };
}

export const can = (who, area) => who.role === "owner" || [].concat(area).some((a) => who.areas.includes(a));

async function gh(path, init = {}) {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is not set in Vercel");
  const r = await fetch(GH + path, {
    ...init,
    headers: {
      Authorization: "Bearer " + process.env.GITHUB_TOKEN,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!r.ok) {
    const e = new Error("GitHub " + r.status + ": " + (await r.text()).slice(0, 200));
    e.status = r.status;
    throw e;
  }
  return r.json();
}

export const hasToken = () => !!process.env.GITHUB_TOKEN;
export const headSha = async () => (hasToken() ? (await gh("/git/ref/heads/" + BRANCH)).object.sha : BRANCH);

export async function readFile(path, ref) {
  if (!hasToken()) {
    const r = await fetch("https://raw.githubusercontent.com/" + REPO + "/" + (ref || BRANCH) + "/" + path.split("/").map(encodeURIComponent).join("/"), { cache: "no-store" });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("Couldn't read the website's files (" + r.status + ").");
    return { text: await r.text(), sha: "" };
  }
  try {
    const f = await gh("/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + ref);
    if (!f.content && f.sha) {
      const b = await gh("/git/blobs/" + f.sha);
      return { text: Buffer.from(b.content, "base64").toString("utf8"), sha: f.sha };
    }
    return { text: Buffer.from(f.content, "base64").toString("utf8"), sha: f.sha };
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

export async function readBinary(path, ref) {
  const f = await gh("/contents/" + path.split("/").map(encodeURIComponent).join("/") + "?ref=" + ref);
  return f.content ? Buffer.from(f.content, "base64") : Buffer.from((await gh("/git/blobs/" + f.sha)).content, "base64");
}

export async function commitFiles(baseHead, files, message) {
  const base = await gh("/git/commits/" + baseHead);
  const tree = [];
  for (const [path, content] of Object.entries(files)) {
    if (content === null) tree.push({ path, mode: "100644", type: "blob", sha: null });
    else if (typeof content === "object") {
      const blob = await gh("/git/blobs", { method: "POST", body: JSON.stringify({ content: content.base64, encoding: "base64" }) });
      tree.push({ path, mode: "100644", type: "blob", sha: blob.sha });
    } else tree.push({ path, mode: "100644", type: "blob", content });
  }
  const t = await gh("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
  const c = await gh("/git/commits", { method: "POST", body: JSON.stringify({ message, tree: t.sha, parents: [baseHead] }) });
  await gh("/git/refs/heads/" + BRANCH, { method: "PATCH", body: JSON.stringify({ sha: c.sha, force: false }) });
  return c.sha;
}

export async function commits(path, n) {
  return gh("/commits?sha=" + BRANCH + "&per_page=" + (n || 30) + (path ? "&path=" + encodeURIComponent(path) : ""));
}

export async function commit(sha) {
  return gh("/commits/" + sha);
}

export const md5 = (s) => crypto.createHash("md5").update(s).digest("hex").slice(0, 8);
