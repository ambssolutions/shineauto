import { send, readBody, whoIs, can, sbRpc, headSha, readFile, commitFiles, commits, commit, NO_ACCESS, PARTS } from "./_lib.mjs";

const F = { home: "site-src/content/home.json", site: "site-src/content/site.json", chat: "chat/chat-config.json" };

export const partOf = (key) => {
  const s = key.split(".")[0];
  return s === "faq" ? "faq" : s === "services" ? "services" : "wording";
};

const label = (who) => who.name || who.email.split("@")[0];

async function loadAll(ref) {
  const out = {};
  await Promise.all(Object.entries(F).map(async ([k, p]) => {
    const f = await readFile(p, ref);
    out[k] = f ? JSON.parse(f.text) : null;
  }));
  return out;
}

export function safe(html) {
  return String(html)
    .replace(/<\s*\/?\s*(script|style|iframe|object|embed|link|meta|form|input|textarea|button|svg)[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["']?)\s*javascript:[^"'\s>]*\2/gi, "$1=\"#\"")
    .trim();
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function checkHours(h) {
  for (let d = 0; d < 7; d++) {
    const v = h[String(d)];
    if (v === null) continue;
    if (!Array.isArray(v) || v.length !== 2 || !(v[0] >= 0 && v[1] <= 1440 && v[0] < v[1])) throw new Error("Check the opening hours: each open day needs a start before its finish.");
  }
}

async function save(who, b) {
  const head = await headSha();
  const cur = await loadAll(head);
  const out = {}, what = [];
  if (b.home && Object.keys(b.home).length) {
    const home = { ...cur.home }, clash = [];
    for (const [k, v] of Object.entries(b.home)) {
      if (!(k in home)) throw new Error("Unknown part: " + k);
      if (!can(who, partOf(k))) throw new Error(NO_ACCESS);
      if (typeof v.now !== "string") throw new Error("Bad text for " + k);
      const now = k === "top.h1" ? String(v.now).replace(/[<>]/g, "").replace(/\s+/g, " ").trim() : safe(v.now);
      if (!now) throw new Error("A part can't be left empty: " + k);
      if (home[k] !== v.was && home[k] !== now) clash.push(k);
      home[k] = now;
    }
    if (clash.length) return { clash };
    out[F.home] = JSON.stringify(home, null, 1) + "\n";
    const parts = [...new Set(Object.keys(b.home).map(partOf))];
    what.push(parts.map((p) => ({ wording: "wording", faq: "questions", services: "services" })[p]).join(", "));
  }
  if (b.site) {
    if (!can(who, "business")) throw new Error(NO_ACCESS);
    if (!same(cur.site, b.site.was) && !same(cur.site, b.site.now)) return { clash: ["business"] };
    const s = b.site.now;
    for (const k of ["phone", "mobile", "street", "suburb"]) if (!String(s[k] || "").trim()) throw new Error("Business details: " + k + " can't be empty.");
    checkHours(s.hours || {});
    out[F.site] = JSON.stringify(s, null, 1) + "\n";
    what.push("business details");
  }
  if (b.chat) {
    if (!can(who, "chat")) throw new Error(NO_ACCESS);
    if (!same(cur.chat, b.chat.was) && !same(cur.chat, b.chat.now)) return { clash: ["chat"] };
    out[F.chat] = JSON.stringify(b.chat.now, null, 1) + "\n";
    what.push("chat answers");
  }
  if (!Object.keys(out).length) return { ok: true, nothing: true };
  const sha = await commitFiles(head, out, "Editor source: " + what.join(", ") + " (by " + label(who) + ")");
  return { ok: true, sha };
}

async function history() {
  const seen = new Map();
  for (const p of Object.values(F)) {
    for (const c of await commits(p, 25)) seen.set(c.sha, c);
  }
  return [...seen.values()]
    .map((c) => ({ sha: c.sha, msg: c.commit.message.split("\n")[0], at: c.commit.author.date }))
    .filter((c) => !/^Website editor: publish/.test(c.msg))
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 40);
}

async function detail(sha) {
  const c = await commit(sha);
  const parent = c.parents[0] && c.parents[0].sha;
  const changed = (c.files || []).map((f) => f.filename).filter((f) => Object.values(F).includes(f));
  const before = parent ? await loadAll(parent) : {}, after = await loadAll(sha);
  const items = [];
  const name = Object.fromEntries(Object.entries(F).map(([k, p]) => [p, k]));
  for (const p of changed) {
    const k = name[p], a = before[k] || {}, b = after[k] || {};
    if (k === "home") {
      for (const key of Object.keys(b)) if (a[key] !== b[key]) items.push({ file: k, key, was: a[key], now: b[key] });
    } else if (!same(a, b)) items.push({ file: k, key: k, was: a, now: b });
  }
  return { msg: c.commit.message.split("\n")[0], at: c.commit.author.date, items };
}

async function undo(who, sha) {
  const d = await detail(sha);
  const head = await headSha();
  const cur = await loadAll(head);
  const out = {}, blocked = [];
  const home = { ...cur.home };
  let homeTouched = false;
  for (const it of d.items) {
    if (it.file === "home") {
      if (!can(who, partOf(it.key))) throw new Error(NO_ACCESS);
      if (home[it.key] !== it.now) { blocked.push(it.key); continue; }
      home[it.key] = it.was; homeTouched = true;
    } else {
      if (!can(who, it.file === "site" ? "business" : "chat")) throw new Error(NO_ACCESS);
      if (!same(cur[it.file], it.now)) { blocked.push(it.file); continue; }
      out[F[it.file]] = JSON.stringify(it.was, null, 1) + "\n";
    }
  }
  if (homeTouched) out[F.home] = JSON.stringify(home, null, 1) + "\n";
  if (!Object.keys(out).length) return { ok: false, blocked, error: "Nothing to undo: these parts have changed again since." };
  const s = await commitFiles(head, out, "Editor source: undo \"" + d.msg.replace(/^Editor source: /, "").replace(/\s*\(by [^)]+\)$/, "").slice(0, 80) + "\" (by " + label(who) + ")");
  return { ok: true, sha: s, blocked };
}

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return send(res, 405, { error: "Use POST" });
    const b = await readBody(req);
    if (b.action === "invite-info") {
      const r = await sbRpc(null, "site_invite_info", { p_token: String(b.token || "") });
      return send(res, 200, { invite: (r && r[0]) || null });
    }
    if (b.action === "invite-accept") {
      const email = await sbRpc(null, "site_invite_accept", { p_token: String(b.token || ""), p_password: String(b.password || "") });
      return send(res, 200, { ok: true, email });
    }
    const who = await whoIs(req);
    if (who.error) return send(res, who.error[0], { error: who.error[1] });
    const need = (a) => { if (!can(who, a)) throw Object.assign(new Error(NO_ACCESS), { code: 403 }); };
    const owner = () => { if (who.role !== "owner") throw Object.assign(new Error(NO_ACCESS), { code: 403 }); };
    switch (b.action) {
      case "me":
        return send(res, 200, { email: who.email, name: who.name, role: who.role, areas: who.role === "owner" ? PARTS : who.areas });
      case "master": {
        const head = await headSha();
        const f = await readFile("site-src/index.html", head);
        return send(res, 200, { head, html: f ? f.text : "" });
      }
      case "load": {
        const head = await headSha();
        return send(res, 200, { head, ...(await loadAll(head)) });
      }
      case "save":
        return send(res, 200, await save(who, b));
      case "history":
        need("history");
        return send(res, 200, { items: await history() });
      case "detail":
        need("history");
        return send(res, 200, await detail(String(b.sha)));
      case "undo":
        need("history");
        return send(res, 200, await undo(who, String(b.sha)));
      case "editors":
        owner();
        return send(res, 200, { people: await sbRpc(who.token, "site_editors_list", {}), levels: await sbRpc(who.token, "site_levels_list", {}) });
      case "invite": {
        owner();
        const t = await sbRpc(who.token, "site_editor_invite", { p_email: b.email, p_name: b.name || "", p_role: b.role });
        return send(res, 200, { ok: true, token: t });
      }
      case "role":
        owner();
        await sbRpc(who.token, "site_editor_set_role", { p_email: b.email, p_role: b.role });
        return send(res, 200, { ok: true });
      case "remove":
        owner();
        await sbRpc(who.token, "site_editor_remove", { p_email: b.email });
        return send(res, 200, { ok: true });
      case "level":
        owner();
        await sbRpc(who.token, "site_level_set", { p_role: b.role, p_areas: b.areas || [] });
        return send(res, 200, { ok: true });
      default:
        return send(res, 400, { error: "Unknown action" });
    }
  } catch (e) {
    return send(res, e.code === 403 ? 403 : 500, { error: e.message || String(e) });
  }
}
