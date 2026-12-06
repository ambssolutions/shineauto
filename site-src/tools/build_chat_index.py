#!/usr/bin/env python3
"""Build chat-index.json for the website chat bot, and optionally add the chat to every page.

Reads a website (a folder of built .html files, or a live site through its sitemap), splits every page into
answers (page summary, each H2 section, every FAQ), adds the owner's own answers and wording from
chat-config.json, and writes chat-index.json. Standard library only.

  # a static site / build output folder: index it, copy chat.js next to it, and add the script tag to every page
  python3 build_chat_index.py --site ./public --config chat-config.json --stamp

  # a live site (WordPress, Wix, Squarespace, Shopify…): read it through sitemap.xml, write the files to ./chat
  python3 build_chat_index.py --url https://example.co.nz --config chat-config.json --out ./chat

  # just print the script tag to paste into a theme / layout
  python3 build_chat_index.py --site ./public --config chat-config.json --tag-only

Options: --base /path/   where chat.js and chat-index.json are served from (default "/")
         --exclude a,b   pages to leave out (substring of the path), e.g. admin,checkout,cart,account
         --max-pages N   pages to read from a live site (default 300)
"""
import argparse, hashlib, html, json, os, re, shutil, sys, urllib.parse, urllib.request
from xml.etree import ElementTree

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.join(HERE, '..', 'assets', 'chat.js')
SKIP_DEFAULT = ['admin', 'wp-admin', 'wp-login', 'cart', 'checkout', 'account', 'login', 'search', '404', 'thank', 'feed', 'tag/', 'author/', 'page/']


# ---------- text helpers ----------
def txt(h):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h or ''))).strip()


def sentences(h):
    """Headings, list items and paragraphs end as sentences, so answers can be picked sentence by sentence."""
    parts = [txt(x) for x in re.split(r'</(?:h[1-6]|li|p|td|dt|dd|blockquote|div)>|<br\s*/?>', h or '')]
    return ' '.join(x if re.search(r'[.!?:;。।؟]$', x) else x + '.' for x in parts if x and len(x) > 1)


def strip_chrome(h):
    """Leave out what isn't page content: scripts, styles, navigation, header, footer, forms, cookie banners, the chat itself."""
    h = re.sub(r'<!--chat-->.*?<!--/chat-->', ' ', h, flags=re.S)
    h = re.sub(r'<!--.*?-->', ' ', h, flags=re.S)
    for tag in ('script', 'style', 'noscript', 'svg', 'template', 'iframe', 'nav', 'header', 'footer', 'form', 'button', 'select', 'aside'):
        h = re.sub(rf'<{tag}\b.*?</{tag}>', ' ', h, flags=re.S | re.I)
    h = re.sub(r'<(div|section)[^>]*(cookie|consent|newsletter|popup|modal)[^>]*>.*?</\1>', ' ', h, flags=re.S | re.I)
    return h


def main_html(h):
    m = re.search(r'<main\b[^>]*>(.*?)</main>', h, re.S | re.I) or re.search(r'<article\b[^>]*>(.*?)</article>', h, re.S | re.I)
    if m:
        return m.group(1)
    m = re.search(r'<body\b[^>]*>(.*)</body>', h, re.S | re.I)
    return m.group(1) if m else h


def meta(h, name):
    m = re.search(rf'<meta[^>]+(?:name|property)=["\']{re.escape(name)}["\'][^>]*content=["\']([^"\']*)', h, re.I) or \
        re.search(rf'<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:name|property)=["\']{re.escape(name)}["\']', h, re.I)
    return html.unescape(m.group(1)).strip() if m else ''


# ---------- reading one page ----------
def read_page(raw, url_path, default_lang):
    docs = []
    lm = re.search(r'<html[^>]*\blang=["\']([A-Za-z-]+)', raw, re.I)
    lang = (lm.group(1)[:2].lower() if lm else default_lang)
    g = '' if lang == default_lang else lang
    # the same page in another language shares an id: /zh/services and /services → "services"
    key = re.sub(r'^/(%s)(/|$)' % re.escape(lang), '/', url_path) if g else url_path
    raw_noscript = raw
    faqs = []
    # FAQs from structured data (FAQPage), which most CMS SEO plugins add
    for blob in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', raw, re.S | re.I):
        try:
            data = json.loads(blob)
        except Exception:
            continue
        stack = data if isinstance(data, list) else [data]
        while stack:
            d = stack.pop()
            if isinstance(d, dict):
                if d.get('@type') == 'Question' and d.get('name'):
                    ans = d.get('acceptedAnswer') or {}
                    if isinstance(ans, list):
                        ans = ans[0] if ans else {}
                    faqs.append((txt(d['name']), txt(ans.get('text', ''))))
                stack.extend(v for v in d.values() if isinstance(v, (dict, list)))
            elif isinstance(d, list):
                stack.extend(d)
    body = strip_chrome(main_html(raw_noscript))
    # FAQs from <details><summary>
    for q, a in re.findall(r'<details\b[^>]*>\s*<summary\b[^>]*>(.*?)</summary>(.*?)</details>', body, re.S | re.I):
        faqs.append((txt(q), sentences(a)))
    # FAQs written as a question heading followed by its answer
    for q, a in re.findall(r'<h[3-4]\b[^>]*>([^<]{6,160}\?)\s*</h[3-4]>(.*?)(?=<h[1-4]\b|$)', body, re.S | re.I):
        faqs.append((txt(q), sentences(a)))
    title = txt((re.search(r'<h1\b[^>]*>(.*?)</h1>', body, re.S | re.I) or [None, ''])[1]) or \
        txt((re.search(r'<title>(.*?)</title>', raw, re.S | re.I) or [None, ''])[1]).split(' | ')[0]
    desc = meta(raw, 'description') or meta(raw, 'og:description')
    parts = re.split(r'(?=<h2[\s>])', body)
    intro = sentences(re.sub(r'<h1\b.*?</h1>', ' ', parts[0], flags=re.S | re.I))
    lead = desc if desc else ' '.join(re.findall(r'[^.!?]+[.!?]', intro)[:3])
    if title or lead:
        rest = ' '.join(x for x in re.findall(r'[^.!?。।]+[.!?。।]*', intro) if x.strip() and x.strip().rstrip('.') not in desc)
        docs.append(dict(k='page', t=title, a=(lead + ' ' + rest[:600]).strip() if desc else intro[:900], u=url_path, g=g, i='p:' + key))
    n = 0
    for part in parts[1:]:
        hm = re.match(r'<h2[^>]*>(.*?)</h2>', part, re.S)
        if not hm:
            continue
        n += 1
        a = sentences(part[hm.end():])
        if len(a) > 20:
            docs.append(dict(k='sec', t=(title + ': ' if title else '') + txt(hm.group(1)), a=a[:4000], u=url_path, g=g, i=f's:{key}#{n}'))
    seen = set()
    for j, (q, a) in enumerate(faqs):
        if not q or not a or q in seen:
            continue
        seen.add(q)
        docs.append(dict(k='faq', t=q, q=q, a=a[:1500], u=url_path, x=title, g=g, i=f'f:{key}#{j}'))
    return lang, [{k: v for k, v in d.items() if v} for d in docs]


# ---------- collecting pages ----------
def from_folder(root, exclude):
    out = []
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if not d.startswith('.') and d not in ('node_modules', 'assets', 'static', '_next', 'wp-content', 'wp-includes')]
        for f in fn:
            if not f.endswith('.html'):
                continue
            rel = os.path.relpath(os.path.join(dp, f), root).replace(os.sep, '/')
            path = '/' + rel
            path = re.sub(r'(^|/)index\.html$', r'\1', path)
            path = re.sub(r'\.html$', '', path) or '/'
            if any(x in path.lower() for x in exclude):
                continue
            out.append((path, os.path.join(dp, f)))
    return sorted(out)


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (site chat indexer)'})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode('utf-8', 'replace')


def from_url(base, exclude, max_pages):
    base = base.rstrip('/')
    urls, todo, seen = [], [base + '/sitemap.xml', base + '/sitemap_index.xml', base + '/wp-sitemap.xml'], set()
    while todo and len(urls) < max_pages:
        sm = todo.pop(0)
        if sm in seen:
            continue
        seen.add(sm)
        try:
            root = ElementTree.fromstring(fetch(sm).encode())
        except Exception:
            continue
        for loc in root.iter():
            if not loc.tag.endswith('loc') or not loc.text:
                continue
            u = loc.text.strip()
            if u.endswith('.xml'):
                todo.append(u)
            elif urllib.parse.urlparse(u).netloc == urllib.parse.urlparse(base).netloc:
                urls.append(u)
    if not urls:  # no sitemap: the home page and the pages it links to
        try:
            home = fetch(base + '/')
            urls = [base + '/'] + sorted({urllib.parse.urljoin(base + '/', h).split('#')[0] for h in re.findall(r'href=["\']([^"\']+)', home)
                                          if urllib.parse.urlparse(urllib.parse.urljoin(base + '/', h)).netloc == urllib.parse.urlparse(base).netloc})
        except Exception as e:
            sys.exit(f'Could not read {base}: {e}')
    out = []
    for u in list(dict.fromkeys(urls))[:max_pages]:
        path = urllib.parse.urlparse(u).path or '/'
        if any(x in path.lower() for x in exclude) or re.search(r'\.(pdf|jpe?g|png|gif|webp|zip|docx?)$', path, re.I):
            continue
        out.append((path, u))
    return out


# ---------- the index ----------
def build(pages, cfg, read):
    default_lang = cfg.get('default_lang', 'en')
    docs, langs = [], {default_lang}
    tr = cfg.get('translations') or {}
    # the owner's own answers come first, in every language they've been translated into
    for it in cfg.get('qa', []):
        if not (it.get('q') and it.get('a')):
            continue
        qid = 'qa.' + str(it.get('id') or hashlib.md5(it['q'].encode()).hexdigest()[:6])
        docs.append({k: v for k, v in dict(k='qa', t=it['q'], q=it['q'], a=it['a'], u=it.get('link', ''), l=it.get('link_label', ''), x=it.get('also', ''), i=qid).items() if v})
        for lang, t in tr.items():
            q = ((t.get('qa') or {}).get(it.get('id')) or {})
            if q.get('q') and q.get('a'):
                docs.append({k: v for k, v in dict(k='qa', t=q['q'], q=q['q'], a=q['a'], u=q.get('link', it.get('link', '')), l=q.get('ll') or it.get('link_label', ''), x=q.get('also', ''), g=lang, i=qid).items() if v})
    for path, src in pages:
        try:
            raw = read(src)
        except Exception as e:
            print(f'  skipped {path}: {e}')
            continue
        lang, d = read_page(raw, path, default_lang)
        langs.add(lang)
        docs += d
    langs |= set(tr.keys())
    bot = {k: v for k, v in cfg.items() if k in ('enabled', 'name', 'greeting', 'suggestions', 'not_found', 'nudge', 'chat', 'labels', 'related', 'log')}
    bot_tr = {}
    for lang, t in tr.items():
        b = {k: t[k] for k in ('greeting', 'not_found', 'nudge', 'suggestions', 'chat', 'labels') if t.get(k)}
        if isinstance(b.get('nudge'), dict):
            b['nudge'] = b['nudge'].get('text', '')
        if b:
            bot_tr[lang] = b
    why = {}
    if cfg.get('why'):
        why[default_lang] = {'why': cfg['why'], 'trust': cfg.get('promises', [])}
    for lang, t in tr.items():
        if t.get('why'):
            why[lang] = {'why': t['why'], 'trust': t.get('promises', [])}
    biz = cfg.get('business', {})
    order = [default_lang] + sorted(l for l in langs if l != default_lang)
    data = {'languages': order, 'default_lang': default_lang, 'why': why, 'bot': bot, 'bot_tr': bot_tr, 'biz': biz, 'docs': docs}
    return data


def script_tag(cfg, base, ver, langs):
    e = lambda s: html.escape(str(s), quote=True)
    if cfg.get('enabled') is False:
        return ''
    nu = cfg.get('nudge') or {}
    ntr = {l: (t.get('nudge') or {}).get('text') if isinstance(t.get('nudge'), dict) else t.get('nudge') for l, t in (cfg.get('translations') or {}).items() if t.get('nudge')}
    form = cfg.get('form') or {}
    attrs = [f'src="{base}chat.js?v={ver[0]}"', f'data-index="{base}chat-index.json?v={ver[1]}"', f'data-label="{e((cfg.get("labels") or {}).get("launcher", "Ask us"))}"',
             f'data-langs="{",".join(langs)}"', f'data-key="{e(cfg.get("storage_key", "chat"))}"']
    if cfg.get('brand_color'):
        attrs.append(f'data-color="{e(cfg["brand_color"])}"')
    if nu.get('enabled', True) and nu.get('text'):
        attrs.append(f'data-nudge="{e(nu["text"])}" data-nudge-after="{int(nu.get("delay", 15) or 15)}"' + (' data-nudge-open="1"' if nu.get('open', True) else ''))
        if ntr:
            attrs.append(f'data-nudge-tr="{e(json.dumps(ntr, ensure_ascii=False))}"')
    if form.get('web3forms_key'):
        attrs.append(f'data-form-key="{e(form["web3forms_key"])}"')
    if form.get('lead_url'):
        attrs.append(f'data-lead-url="{e(form["lead_url"])}"')
    if cfg.get('dark') == 'auto':
        attrs.append('data-dark="auto"')
    if cfg.get('avoid'):
        attrs.append(f'data-avoid="{e(cfg["avoid"])}"')
    return '<!--chat--><script ' + ' '.join(attrs) + ' defer></script><!--/chat-->'


def stamp(path, tag):
    h = open(path, encoding='utf-8').read()
    h2 = re.sub(r'<!--chat-->.*?<!--/chat-->\n?', '', h, flags=re.S)
    if tag and '</body>' in h2:
        h2 = h2.replace('</body>', tag + '\n</body>', 1)
    if h2 != h:
        open(path, 'w', encoding='utf-8').write(h2)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--site'); ap.add_argument('--url'); ap.add_argument('--config', required=True)
    ap.add_argument('--out'); ap.add_argument('--base', default='/'); ap.add_argument('--exclude', default='')
    ap.add_argument('--max-pages', type=int, default=300); ap.add_argument('--stamp', action='store_true'); ap.add_argument('--tag-only', action='store_true')
    a = ap.parse_args()
    if not (a.site or a.url):
        sys.exit('Give --site FOLDER or --url https://…')
    cfg = json.load(open(a.config, encoding='utf-8'))
    exclude = SKIP_DEFAULT + [x.strip().lower() for x in a.exclude.split(',') if x.strip()] + [x.lower() for x in cfg.get('exclude', [])]
    out = a.out or a.site or '.'
    os.makedirs(out, exist_ok=True)
    if a.site:
        pages, read = from_folder(a.site, exclude), (lambda p: open(p, encoding='utf-8', errors='replace').read())
    else:
        pages, read = from_url(a.url, exclude, a.max_pages), fetch
    print(f'Reading {len(pages)} pages…')
    data = build(pages, cfg, read)
    js = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    open(os.path.join(out, 'chat-index.json'), 'w', encoding='utf-8').write(js)
    shutil.copyfile(ENGINE, os.path.join(out, 'chat.js'))
    ver = (hashlib.md5(open(ENGINE, 'rb').read()).hexdigest()[:8], hashlib.md5(js.encode()).hexdigest()[:8])
    tag = script_tag(cfg, a.base, ver, data['languages'])
    kinds = {}
    for d in data['docs']:
        kinds[d['k']] = kinds.get(d['k'], 0) + 1
    print(f'chat-index.json: {len(data["docs"])} answers {kinds}, languages {data["languages"]} → {out}')
    if a.stamp and a.site:
        for path, f in from_folder(a.site, []):
            stamp(f, '' if any(x in path.lower() for x in exclude) else tag)
        print('Added the chat to every page (between <!--chat--> markers).')
    if a.tag_only or not a.stamp:
        print('\nScript tag (paste before </body> in the site layout or theme):\n' + tag)


if __name__ == '__main__':
    main()
