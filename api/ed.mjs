import { KEY_NAMES, loadKeys, gaCheck, gscCheck, placesCheck, psiCheck, liveStatus, DEFAULT_PLACE } from "./_conn.mjs";
import { send, readBody, whoIs, can, sbRpc, headSha, readFile, commitFiles, commits, commit, NO_ACCESS, PARTS, hasToken } from "./_lib.mjs";
const NO_PUBLISH = "Publishing isn't connected yet. Add the GitHub key in Vercel (see Settings → Connections), then try again.";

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


const SVC = { ga: ["GA_PROPERTY_ID", "GA_SERVICE_ACCOUNT", "GA_MEASUREMENT_ID"], gsc: ["GSC_SITE"], psi: ["PAGESPEED_KEY"], places: ["PLACES_KEY", "PLACE_ID"] };

async function conns(who) {
  let saved = [], vault = true;
  try { saved = (await sbRpc(who.token, "site_secret_status", {})) || []; } catch (e) { vault = false; }
  const by = Object.fromEntries(saved.map((r) => [r.name, r]));
  const K = await loadKeys(who);
  const keys = Object.fromEntries(KEY_NAMES.map((n) => [n, { set: !!K[n], from: by[n] ? "editor" : process.env[n] ? "vercel" : "", hint: by[n] ? by[n].hint : "", at: by[n] ? by[n].updated_at : "", by: by[n] ? String(by[n].note || "").replace(/^by\s*/, "") : "" }]));
  const head = await headSha().catch(() => "");
  let chat = {};
  try { const c = JSON.parse((await readFile("chat/chat-config.json", head)).text); chat = { messages: !!(c.form && c.form.web3forms_key), log: !!c.log }; } catch (e) {}
  const live = await liveStatus(K.GA_SERVICE_ACCOUNT);
  return { vault, keys, chat, live, placeDefault: DEFAULT_PLACE };
}

async function connSave(who, b) {
  if (b.svc === "web3forms") {
    if (!hasToken()) return { error: NO_PUBLISH };
    const k = String((b.values || {}).key || "").trim();
    if (k && !/^[0-9a-f-]{36}$/i.test(k)) return { error: "A Web3Forms access key looks like 8-4-4-4-12 letters and numbers. Copy it from web3forms.com." };
    const head = await headSha();
    const c = JSON.parse((await readFile("chat/chat-config.json", head)).text);
    c.form = { ...(c.form || {}), web3forms_key: k };
    await commitFiles(head, { "chat/chat-config.json": JSON.stringify(c, null, 1) + "\n" }, "Editor source: chat messages by email " + (k ? "turned on" : "turned off") + " (by " + label(who) + ")");
    return { ok: true, note: k ? "Saved. Chat messages will be emailed through Web3Forms after the website updates (about 2 minutes)." : "Turned off. Chat messages open the visitor's email app again." };
  }
  const names = SVC[b.svc];
  if (!names) return { error: "Unknown connection." };
  const put = (n, v) => sbRpc(who.token, "site_secret_set", { p_name: n, p_value: v });
  const K = await loadKeys(who);
  const v = (n) => String(((b.values || {})[n]) == null ? "" : (b.values || {})[n]).trim();
  let note = "";
  if (b.svc === "ga") {
    const id = (v("GA_PROPERTY_ID") || K.GA_PROPERTY_ID || "").replace(/\D/g, "");
    const raw = v("GA_SERVICE_ACCOUNT") || K.GA_SERVICE_ACCOUNT || "";
    const tag = v("GA_MEASUREMENT_ID").toUpperCase();
    if (tag && !/^G-[A-Z0-9]{6,12}$/.test(tag)) return { error: "The measurement ID starts with G- (Analytics → Admin → Data streams)." };
    if (id || raw) {
      if (!/^\d{6,12}$/.test(id)) return { error: "The property number is the long number in Analytics → Admin → Property details (not the G- ID)." };
      if (!raw) return { error: "Paste the service account's JSON key." };
      try { note = await gaCheck(id, raw); } catch (e) { return { error: e.message }; }
      await put("GA_PROPERTY_ID", id);
      if (v("GA_SERVICE_ACCOUNT")) await put("GA_SERVICE_ACCOUNT", JSON.stringify(JSON.parse(raw)));
    }
    if (tag) { await put("GA_MEASUREMENT_ID", tag); note = (note ? note + ". " : "") + "Measurement ID saved: AMBS adds the tag to the website with the privacy policy wording."; }
  } else if (b.svc === "gsc") {
    if (!K.GA_SERVICE_ACCOUNT) return { error: "Connect Google Analytics first: Search Console uses the same service account." };
    let r; try { r = await gscCheck(v("GSC_SITE"), K.GA_SERVICE_ACCOUNT); } catch (e) { return { error: e.message }; }
    await put("GSC_SITE", r.site); note = r.note;
  } else if (b.svc === "psi") {
    const k = v("PAGESPEED_KEY");
    if (!/^AIza[0-9A-Za-z_-]{35}$/.test(k)) return { error: "A Google API key starts with AIza and is 39 characters long." };
    await put("PAGESPEED_KEY", k); note = "Saved. Use Test to run a phone speed test with it (takes up to a minute).";
  } else if (b.svc === "places") {
    const k = v("PLACES_KEY") || K.PLACES_KEY || K.PAGESPEED_KEY;
    const id = (v("PLACE_ID").match(/ChIJ[0-9A-Za-z_-]{10,}/) || [])[0] || K.PLACE_ID || DEFAULT_PLACE;
    if (v("PLACES_KEY") && !/^AIza[0-9A-Za-z_-]{35}$/.test(v("PLACES_KEY"))) return { error: "A Google API key starts with AIza and is 39 characters long." };
    if (!k) return { error: "Paste a Google API key with Places API (New) turned on." };
    let r; try { r = await placesCheck(k, id); } catch (e) { return { error: e.message }; }
    if (v("PLACES_KEY")) await put("PLACES_KEY", k);
    await put("PLACE_ID", id); note = "Connected: " + r.note;
  }
  return { ok: true, note };
}

async function connTest(who, svc) {
  const K = await loadKeys(who);
  try {
    if (svc === "ga") return { ok: true, note: await gaCheck(K.GA_PROPERTY_ID, K.GA_SERVICE_ACCOUNT) };
    if (svc === "gsc") return { ok: true, note: (await gscCheck(K.GSC_SITE, K.GA_SERVICE_ACCOUNT)).note };
    if (svc === "psi") return { ok: true, note: await psiCheck(K.PAGESPEED_KEY) };
    if (svc === "places") return { ok: true, note: (await placesCheck(K.PLACES_KEY || K.PAGESPEED_KEY, K.PLACE_ID || DEFAULT_PLACE)).note };
  } catch (e) { return { error: e.message }; }
  return { error: "Nothing to test." };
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
        return send(res, 200, { head, canPublish: hasToken(), ...(await loadAll(head)) });
      }
      case "save":
        if (!hasToken()) return send(res, 200, { error: NO_PUBLISH });
        return send(res, 200, await save(who, b));
      case "history":
        need("history");
        if (!hasToken()) return send(res, 200, { items: [], error: NO_PUBLISH });
        return send(res, 200, { items: await history() });
      case "detail":
        need("history");
        return send(res, 200, await detail(String(b.sha)));
      case "undo":
        need("history");
        if (!hasToken()) return send(res, 200, { error: NO_PUBLISH });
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
      case "conns":
        owner();
        return send(res, 200, await conns(who));
      case "conn-save":
        owner();
        return send(res, 200, await connSave(who, b));
      case "conn-remove": {
        owner();
        const names = SVC[b.svc];
        if (!names) return send(res, 400, { error: "Unknown connection." });
        for (const n of names) await sbRpc(who.token, "site_secret_set", { p_name: n, p_value: "" });
        return send(res, 200, { ok: true });
      }
      case "conn-test":
        owner();
        return send(res, 200, await connTest(who, b.svc));
      default:
        return send(res, 400, { error: "Unknown action" });
    }
  } catch (e) {
    return send(res, e.code === 403 ? 403 : 500, { error: e.message || String(e) });
  }
}
