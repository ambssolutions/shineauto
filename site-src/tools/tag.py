import re, sys, json
TAGS = ("h2","h3","h4","p","li","dt","dd","figcaption")
SKIPTXT = re.compile(r'tel:|google\.com/maps|today-tag|class="credit"|out of 5|^\s*As at |^AI illustration$', re.I)
BAD = re.compile(r'<(svg|img|button|input|script|style|template|use|select|textarea|ul|ol|div|section|dl|h\d)\b', re.I)
VOID = {"br","img","input","source","meta","link","hr","wbr","use","path","circle","rect"}

def find_close(t, i, tag):
    depth, pat = 1, re.compile(r'<(/?)%s\b[^>]*?(/?)>' % tag, re.I)
    for m in pat.finditer(t, i):
        if m.group(2): continue
        depth += -1 if m.group(1) else 1
        if depth == 0: return m.start(), m.end()
    return None

def tag(t):
    body = t.index("<body")
    sec_re = re.compile(r'<(section|footer)\b([^>]*)>', re.I)
    secs = []
    for m in sec_re.finditer(t, body):
        mm = re.search(r'\bid="([^"]+)"', m.group(2))
        secs.append((m.start(), mm.group(1) if mm else m.group(1)))
    def sec_at(i):
        name = "page"
        for s, n in secs:
            if s <= i: name = n
        return name
    skip = []
    for m in re.finditer(r'<(script|style|svg|nav|template|header)\b', t[body:], re.I):
        a = body + m.start(); c = find_close(t, a + 1, m.group(1))
        if c: skip.append((a, c[1]))
    def skipped(i): return any(a <= i < b for a, b in skip)
    count, out, keys, last = {}, [], {}, 0
    for m in re.finditer(r'<(%s)\b([^>]*)>' % "|".join(TAGS), t[body:], re.I):
        a = body + m.start(); tg = m.group(1).lower(); attrs = m.group(2)
        if skipped(a) or "data-ed=" in attrs or "data-status" in attrs: continue
        c = find_close(t, body + m.end(), tg)
        if not c: continue
        inner = t[body + m.end():c[0]]
        if not re.sub(r'<[^>]+>', '', inner).strip() or BAD.search(inner) or SKIPTXT.search(inner): continue
        if re.search(r'\bclass="[^"]*\bdoor__', attrs): continue
        s = sec_at(a); n = count.get((s, tg), 0) + 1; count[(s, tg)] = n
        key = "%s.%s%d" % (s, tg, n)
        ins = body + m.start() + 1 + len(tg)
        out.append(t[last:ins]); out.append(' data-ed="%s"' % key); last = ins
        keys[key] = inner
    out.append(t[last:])
    return "".join(out), keys

if __name__ == "__main__":
    t = open(sys.argv[1]).read()
    n, keys = tag(t)
    open(sys.argv[2], "w").write(n)
    json.dump(keys, open(sys.argv[3], "w"), ensure_ascii=False, indent=1)
    print(len(keys), "editable parts")
