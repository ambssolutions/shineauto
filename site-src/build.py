import json, os, re, subprocess, sys, html as H

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "site-src")
C = os.path.join(SRC, "content")
DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
SPREAD = ["llms.txt", "404.html", "privacy.html", "chat/chat-config.json", "assets/open-now.js", "assets/site.js"]


def rd(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return f.read()


def wr(p, s):
    with open(os.path.join(ROOT, p), "w", encoding="utf-8") as f:
        f.write(s)


def jload(name, default=None):
    p = os.path.join(C, name)
    if not os.path.exists(p):
        return default
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def jsave(name, data):
    with open(os.path.join(C, name), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")


def find_close(t, i, tag):
    depth, pat = 1, re.compile(r"<(/?)%s\b[^>]*?(/?)>" % tag, re.I)
    for m in pat.finditer(t, i):
        if m.group(2):
            continue
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return m.start(), m.end()
    return None


def ed_parts(t):
    out = {}
    for m in re.finditer(r'<(\w+)\b[^>]*\sdata-ed="([^"]+)"[^>]*>', t):
        c = find_close(t, m.end(), m.group(1))
        if c:
            out[m.group(2)] = (m.end(), c[0])
    return out


def apply_words(t, words):
    parts = sorted(ed_parts(t).items(), key=lambda kv: -kv[1][0])
    for k, (a, b) in parts:
        if k in words and words[k] != t[a:b]:
            t = t[:a] + words[k] + t[b:]
    return t


def hero_h1(text):
    out, d = [], 0
    for chunk in re.findall(r"\{[^}]*\}|[^\s{}]+", text):
        if chunk.startswith("{"):
            ws = chunk[1:-1].split()
            inner = []
            for w in ws:
                inner.append('<span class="w" style="--d:%d"><span>%s</span></span>' % (d, H.escape(w, False)))
                d += 1
            out.append('<span class="nw">%s</span>' % " ".join(inner))
        else:
            out.append('<span class="w" style="--d:%d"><span>%s</span></span>' % (d, H.escape(chunk, False)))
            d += 1
    return " ".join(out)


def h1_text(inner):
    out = []
    for m in re.finditer(r'<span class="nw">(.*?)</span></span></span>|<span class="w"[^>]*><span>(.*?)</span></span>', inner):
        if m.group(1) is not None:
            ws = re.findall(r"<span>([^<]*)</span>", m.group(1) + "</span></span>")
            out.append("{" + " ".join(H.unescape(w) for w in ws) + "}")
        else:
            out.append(H.unescape(m.group(2)))
    return " ".join(out)


def tm(m):
    h, mi = divmod(m, 60)
    s = "am" if h < 12 else "pm"
    h12 = h % 12 or 12
    return "%d%s%s" % (h12, ":%02d" % mi if mi else "", s)


def groups(hours):
    order = [1, 2, 3, 4, 5, 6, 0]
    out = []
    for d in order:
        v = hours.get(str(d))
        key = tuple(v) if v else None
        if out and out[-1][1] == key and order.index(d) == order.index(out[-1][0][-1]) + 1:
            out[-1][0].append(d)
        else:
            out.append(([d], key))
    return out


def span(ds, names):
    return names[ds[0]] if len(ds) == 1 else "%s to %s" % (names[ds[0]], names[ds[-1]])


def hour_forms(hours):
    g = groups(hours)
    opn = [(ds, v) for ds, v in g if v]
    cls = [ds for ds, v in g if not v]
    cl_long = " and ".join(span(ds, DAYS) for ds in cls)
    cl_short = " and ".join(span(ds, SHORT) for ds in cls)
    lo = ", ".join("%s %s to %s" % (span(ds, DAYS), tm(v[0]), tm(v[1])) for ds, v in opn)
    sh = ", ".join("%s %s to %s" % (span(ds, SHORT), tm(v[0]), tm(v[1])) for ds, v in opn)
    lo_and = ", and ".join("%s %s to %s" % (span(ds, DAYS), tm(v[0]), tm(v[1])) for ds, v in opn) if len(opn) == 2 else lo
    f = {
        "faq": lo_and + (". We're closed on %s." % cl_long if cls else "."),
        "short": sh,
        "status": lo + (", closed %s" % cl_long if cls else ""),
        "footer": " <br>".join([]) or None,
        "guides": sh + (", %s closed" % cl_short if cls else ""),
        "llms": lo + (", %s closed" % cl_long if cls else ""),
        "chat": lo + (". We're closed on %ss." % cl_long if cls and len(cls) == 1 and len(cls[0]) == 1 else (". We're closed on %s." % cl_long if cls else ".")),
        "chat_closed": "We're open %s" % " and ".join("%s %s to %s" % (span(ds, DAYS), tm(v[0]), tm(v[1])) for ds, v in opn),
    }
    if len(opn) >= 2:
        f["footer"] = "%s %s to %s<br>%s" % (span(opn[0][0], SHORT), tm(opn[0][1][0]), tm(opn[0][1][1]),
                                              ", ".join(["%s %s to %s" % (span(ds, SHORT), tm(v[0]), tm(v[1])) for ds, v in opn[1:]] + (["%s closed" % span(ds, SHORT) for ds in cls])))
    else:
        f["footer"] = f["guides"]
    return f


def js_table(hours, with_zero):
    items = []
    for d in range(7):
        v = hours.get(str(d))
        if d == 0 and not with_zero and not v:
            continue
        items.append("%d:%s" % (d, "[%d,%d]" % tuple(v) if v else "null"))
    return "{" + ",".join(items) + "}"


def hours_card(hours):
    rows = []
    for ds, v in groups(hours):
        label = span(ds, DAYS)
        cls = ' class="closed"' if not v else ""
        t = "%s to %s" % (tm(v[0]), tm(v[1])) if v else "Closed"
        rows.append('<li data-days="%s"%s><span class="d">%s<span class="today-tag">Today</span></span><span class="t">%s</span></li>' % (",".join(map(str, ds)), cls, label, t))
    return rows


def ld_hours(hours):
    out = []
    for ds, v in groups(hours):
        if not v:
            continue
        dw = [DAYS[d] for d in ds]
        out.append({"@type": "OpeningHoursSpecification", "dayOfWeek": dw if len(dw) > 1 else dw[0], "opens": "%02d:%02d" % divmod(v[0], 60), "closes": "%02d:%02d" % divmod(v[1], 60)})
    return json.dumps(out, separators=(",", ":"))


def tel(n):
    d = re.sub(r"\D", "", n)
    return "+61" + d[1:] if d.startswith("0") else "+" + d


def replace_all(t, old, new):
    return t.replace(old, new) if old and new and old != new else t


def spread(t, a, b, path):
    """Replace every written form of the old business details with the new ones."""
    for k in ("phone", "mobile"):
        t = replace_all(t, a[k], b[k])
        t = replace_all(t, tel(a[k]), tel(b[k]))
    t = replace_all(t, a["street"] + ", " + a["suburb"], b["street"] + ", " + b["suburb"])
    t = replace_all(t, a["street"], b["street"])
    t = replace_all(t, a["suburb"], b["suburb"])
    if a["hours"] != b["hours"]:
        fa, fb = hour_forms(a["hours"]), hour_forms(b["hours"])
        for k in ("faq", "status", "footer", "guides", "llms", "chat", "chat_closed", "short"):
            t = replace_all(t, fa[k], fb[k])
        for wz in (True, False):
            t = replace_all(t, js_table(a["hours"], wz), js_table(b["hours"], wz))
    ra, rb = a["rating"], b["rating"]
    if ra != rb:
        t = re.sub(r"(?<![\d.])%s( out of 5)" % re.escape(ra["value"]), rb["value"] + r"\1", t)
        t = t.replace("<b>%s</b>" % ra["value"], "<b>%s</b>" % rb["value"])
        t = t.replace('"ratingValue":"%s"' % ra["value"], '"ratingValue":"%s"' % rb["value"])
        t = t.replace('"ratingValue": "%s"' % ra["value"], '"ratingValue": "%s"' % rb["value"])
        t = re.sub(r"\b%s Google reviews" % ra["count"], "%s Google reviews" % rb["count"], t)
        t = re.sub(r'("reviewCount": ?")%s"' % ra["count"], r'\g<1>%s"' % rb["count"], t)
        t = re.sub(r"\b%s of them" % ra["five"], "%s of them" % rb["five"], t)
        t = replace_all(t, ra["asat"], rb["asat"])
        pa = round(100 * int(ra["five"]) / max(1, int(ra["count"])))
        pb = round(100 * int(rb["five"]) / max(1, int(rb["count"])))
        t = re.sub(r"(five[^()]{0,24}\()%d%%\)" % pa, r"\g<1>%d%%)" % pb, t)
    return t


def structured(t, b):
    t = re.sub(r'("openingHoursSpecification":)\[.*?\](?=\})', lambda m: m.group(1) + ld_hours(b["hours"]), t, count=1, flags=re.S)
    m = re.search(r"(<li data-days=.*?</li>)(\s*<li data-days=.*?</li>)*", t, re.S)
    if m:
        old = m.group(0)
        ind = re.match(r"(\s*)", m.group(2) or "\n").group(1) if m.group(2) else "\n"
        t = t[:m.start()] + ind.join(hours_card(b["hours"])) + t[m.end():]
    return t


def faq_apply(t, words):
    for k, v in words.items():
        m = re.match(r"faq\.q(\d+)$", k)
        if not m:
            continue
        t = re.sub(r'(<button type="button" id="q%s"[^>]*>)(.*?)(<span class="pm")' % m.group(1), lambda mm: mm.group(1) + v + mm.group(3), t, count=1, flags=re.S)
    qs = re.findall(r'<button type="button" id="q(\d+)"[^>]*>(.*?)<span class="pm"', t, re.S)
    items = []
    for n, q in qs:
        a = re.search(r'id="a%s" role="region"[^>]*><div>(.*?)</div></div>' % n, t, re.S)
        if not a:
            continue
        txt = H.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", a.group(1)))).strip()
        items.append({"@type": "Question", "name": H.unescape(re.sub(r"<[^>]+>", "", q)).strip(), "acceptedAnswer": {"@type": "Answer", "text": txt}})
    m = re.search(r'("@type": ?"FAQPage".{0,40}"mainEntity": ?)(\[.*?\])(\})', t, re.S)
    if m and items:
        t = t[:m.start(2)] + json.dumps(items, ensure_ascii=False) + t[m.end(2):]
    return t


def clean(t):
    return re.sub(r'\sdata-ed="[^"]*"', "", t)


def main():
    master = os.path.join(SRC, "index.html")
    t = open(master, encoding="utf-8").read()
    site = jload("site.json")
    applied = jload("site-applied.json", site)
    words = jload("home.json", {})
    t = apply_words(t, words)
    t = faq_apply(t, words)
    if words.get("top.h1"):
        m = re.search(r'(<h1 id="hero-h"[^>]*>)(.*?)(</h1>)', t, re.S)
        if m and h1_text(m.group(2)) != words["top.h1"]:
            t = t[:m.start(2)] + hero_h1(words["top.h1"]) + t[m.end(2):]
    changed = applied != site
    if changed:
        t = spread(t, applied, site, "index.html")
        t = structured(t, site)
        for p in SPREAD + sorted("guides/" + f for f in os.listdir(os.path.join(ROOT, "guides")) if f.endswith(".html")):
            if os.path.exists(os.path.join(ROOT, p)):
                s = rd(p)
                n = spread(s, applied, site, p)
                if n != s:
                    wr(p, n)
        jsave("site-applied.json", site)
    open(master, "w", encoding="utf-8").write(t)
    wr("index.html", clean(t))
    import hashlib
    cfg_hash = hashlib.md5(rd("chat/chat-config.json").encode()).hexdigest()
    hp = os.path.join(C, "chat-applied.txt")
    old_hash = open(hp).read().strip() if os.path.exists(hp) else ""
    if changed or cfg_hash != old_hash or "--chat" in sys.argv:
        keep = rd("chat/chat.js")
        subprocess.run([sys.executable, os.path.join(SRC, "tools", "build_chat_index.py"), "--site", ROOT, "--config", os.path.join(ROOT, "chat", "chat-config.json"), "--out", os.path.join(ROOT, "chat"), "--base", "/chat/"], check=False)
        wr("chat/chat.js", keep)
        import hashlib
        v = hashlib.md5(rd("chat/chat-index.json").encode()).hexdigest()[:8]
        for p in ["index.html"] + ["guides/" + f for f in os.listdir(os.path.join(ROOT, "guides")) if f.endswith(".html")]:
            s = rd(p)
            n = re.sub(r"chat-index\.json\?v=[0-9a-f]+", "chat-index.json?v=" + v, s)
            if n != s:
                wr(p, n)
        open(hp, "w").write(cfg_hash + "\n")
        m2 = open(master, encoding="utf-8").read()
        m3 = re.sub(r"chat-index\.json\?v=[0-9a-f]+", "chat-index.json?v=" + v, m2)
        if m3 != m2:
            open(master, "w", encoding="utf-8").write(m3)


if __name__ == "__main__":
    main()
