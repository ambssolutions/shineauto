import crypto from "node:crypto";
import tlsm from "node:tls";
import { sbRpc, SUPABASE_URL } from "./_lib.mjs";

export const KEY_NAMES = ["GA_MEASUREMENT_ID", "GA_PROPERTY_ID", "GA_SERVICE_ACCOUNT", "GSC_SITE", "PAGESPEED_KEY", "PLACES_KEY", "PLACE_ID"];
export const SITE = "https://www.shineautos.com.au/";
export const HOST = "www.shineautos.com.au";
export const DEFAULT_PLACE = "ChIJ-YbkfgOVEmsRFlQ4039uDYI";

export async function loadKeys(who) {
  const k = {};
  if (who.role !== "owner") return k;
  try { ((await sbRpc(who.token, "site_secret_get", {})) || []).forEach((r) => { if (r && r.value && KEY_NAMES.includes(r.name)) k[r.name] = String(r.value); }); } catch (e) {}
  KEY_NAMES.forEach((n) => { if (!k[n] && process.env[n]) k[n] = process.env[n]; });
  return k;
}

const b64u = (s) => Buffer.from(s).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
export async function gToken(sa, scope) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope, aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = crypto.createSign("RSA-SHA256").update(head + "." + claim).sign(sa.private_key).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + head + "." + claim + "." + sig });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Google didn't accept the connection key (" + (j.error_description || j.error || r.status) + ").");
  return j.access_token;
}

export function parseSa(raw) {
  let sa;
  try { sa = JSON.parse(raw); } catch (e) { throw new Error("That isn't the whole JSON key file. Open the downloaded .json file and copy everything in it."); }
  if (!sa.client_email || !sa.private_key) throw new Error("That JSON isn't a service account key (it needs client_email and private_key).");
  return sa;
}

export async function gaCheck(id, raw) {
  const sa = parseSa(raw);
  const t = await gToken(sa, "https://www.googleapis.com/auth/analytics.readonly");
  const r = await fetch("https://analyticsdata.googleapis.com/v1beta/properties/" + id + ":runReport", { method: "POST", headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify({ dateRanges: [{ startDate: "7daysAgo", endDate: "today" }], metrics: [{ name: "activeUsers" }] }) });
  if (r.status === 403) throw new Error("Google says " + sa.client_email + " can't see property " + id + ". Add it as a Viewer in Analytics → Admin → Property access management.");
  if (!r.ok) throw new Error("Google Analytics said " + r.status + ". Check the property number and that the Google Analytics Data API is turned on.");
  return "Google Analytics answered for property " + id + " as " + sa.client_email;
}

export async function gscCheck(site, raw) {
  const sa = parseSa(raw);
  const t = await gToken(sa, "https://www.googleapis.com/auth/webmasters.readonly");
  const r = await fetch("https://www.googleapis.com/webmasters/v3/sites", { headers: { Authorization: "Bearer " + t } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Search Console said " + r.status + ". Turn on the Search Console API in the service account's Google Cloud project.");
  const sites = (j.siteEntry || []).map((s) => s.siteUrl);
  const use = site || sites.find((s) => /shineautos\.com\.au/.test(s)) || "";
  if (!use || !sites.includes(use)) throw new Error("Search Console doesn't share " + (site || "shineautos.com.au") + " with " + sa.client_email + " yet. In Search Console → Settings → Users and permissions, add it (Restricted is enough).");
  return { site: use, note: "Search Console answered for " + use };
}

export async function placesCheck(k, id) {
  const r = await fetch("https://places.googleapis.com/v1/places/" + encodeURIComponent(id), { headers: { "X-Goog-Api-Key": k, "X-Goog-FieldMask": "id,displayName,formattedAddress,rating,userRatingCount" } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || "Google said " + r.status + ". Turn on Places API (New) for this key.");
  return { note: (j.displayName && j.displayName.text) + ", " + (j.rating || "?") + "★ from " + (j.userRatingCount || 0) + " reviews", rating: j.rating, count: j.userRatingCount };
}

export async function psiCheck(k) {
  const r = await fetch("https://www.googleapis.com/pagespeedonline/v5/runPagespeed?category=performance&strategy=mobile&url=" + encodeURIComponent(SITE) + "&key=" + encodeURIComponent(k), { signal: AbortSignal.timeout(55000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && j.error.message) || "PageSpeed said " + r.status);
  return "PageSpeed answered: phone score " + Math.round(((j.lighthouseResult || {}).categories || {}).performance.score * 100);
}

export async function liveStatus(saRaw) {
  const out = {};
  const t0 = Date.now();
  const site = fetch(SITE, { method: "GET", signal: AbortSignal.timeout(8000) }).then((r) => { out.site = { ok: r.ok, status: r.status, ms: Date.now() - t0 }; }).catch((e) => { out.site = { ok: false, error: e.message }; });
  const gh = fetch("https://api.github.com/repos/" + (process.env.GITHUB_REPO || "ambssolutions/shineauto"), { headers: { Authorization: "Bearer " + (process.env.GITHUB_TOKEN || ""), Accept: "application/vnd.github+json" }, signal: AbortSignal.timeout(6000) })
    .then(async (r) => { const h = r.headers.get("github-authentication-token-expiration"); const j = await r.json().catch(() => ({}));
      out.github = !process.env.GITHUB_TOKEN ? { ok: false, missing: true } : r.ok ? { ok: !!(j.permissions && j.permissions.push !== false), expires: h ? new Date(h.replace(" UTC", "Z").replace(/ ([+-]\d\d)(\d\d)$/, "$1:$2").replace(" ", "T")).toISOString() : null } : { ok: false, error: "GitHub said " + r.status }; })
    .catch((e) => { out.github = { ok: false, error: e.message }; });
  const tls = new Promise((res) => {
    const so = tlsm.connect({ host: HOST, port: 443, servername: HOST, timeout: 6000 }, () => { const c = so.getPeerCertificate(); out.padlock = { ok: true, expires: c && c.valid_to ? new Date(c.valid_to).toISOString() : null, issuer: c && c.issuer ? c.issuer.O || c.issuer.CN || "" : "" }; so.end(); res(); });
    so.on("error", (e) => { out.padlock = { ok: false, error: e.message }; res(); });
    so.on("timeout", () => { so.destroy(); out.padlock = { ok: false, error: "timed out" }; res(); });
  });
  let sa = null; try { sa = saRaw ? JSON.parse(saRaw) : null; } catch (e) {}
  const g = !sa || !sa.client_email ? Promise.resolve() : fetch("https://www.googleapis.com/service_accounts/v1/metadata/x509/" + encodeURIComponent(sa.client_email), { signal: AbortSignal.timeout(6000) })
    .then((r) => r.json()).then((certs) => { const pem = certs && certs[sa.private_key_id]; if (!pem) { out.google = { ok: false, error: "Google no longer has this key; make a new one." }; return; } const to = new Date(new crypto.X509Certificate(pem).validTo); out.google = { ok: true, expires: to.getFullYear() >= 9999 ? null : to.toISOString() }; })
    .catch((e) => { out.google = { ok: false, error: e.message }; });
  const t1 = Date.now();
  const sb = fetch(SUPABASE_URL + "/auth/v1/health", { headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_BfyS30Mw6Oz7bClvp6uA2A_Qq3YC3cB" }, signal: AbortSignal.timeout(6000) })
    .then((r) => { out.supabase = { ok: r.ok, ms: Date.now() - t1, project: SUPABASE_URL.replace(/^https:\/\/|\.supabase\.co.*$/g, "") }; }).catch((e) => { out.supabase = { ok: false, error: e.message }; });
  await Promise.all([site, gh, tls, g, sb]);
  return out;
}
