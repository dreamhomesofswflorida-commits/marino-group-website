"""Makes the site easy for Google and AI assistants to read:
1) puts a local questions-and-answers section on every city page, 2) writes real Spanish pages in /es/ (same pages, text already translated),
3) links each English page to its Spanish twin, 4) refreshes sitemap.xml.
Run from the repo root after changing an English page or i18n/es.json:  python3 scripts/build_ai.py"""
import json, re, os, html
from html.parser import HTMLParser
os.chdir(os.path.dirname(os.path.abspath(__file__)) + "/..")
B = "https://marinogroupswfl.com"
CITIES = {"naples": "Naples", "golden-gate-estates": "Golden Gate Estates", "marco-island": "Marco Island", "bonita-springs": "Bonita Springs", "estero": "Estero",
  "fort-myers": "Fort Myers", "lehigh-acres": "Lehigh Acres", "cape-coral": "Cape Coral", "port-charlotte": "Port Charlotte", "punta-gorda": "Punta Gorda", "north-port": "North Port",
  "east-naples": "East Naples", "golden-gate-city": "Golden Gate City", "north-naples": "North Naples", "ave-maria": "Ave Maria", "immokalee": "Immokalee", "fort-myers-beach": "Fort Myers Beach", "sanibel-captiva": "Sanibel and Captiva", "north-fort-myers": "North Fort Myers", "babcock-ranch": "Babcock Ranch", "englewood": "Englewood", "labelle": "LaBelle", "clewiston": "Clewiston"}
j = json.load(open("i18n/es.json", encoding="utf-8")); D = j["dict"]; R = [(re.compile(a), b) for a, b in j["rules"]]
def norm(s): return re.sub(r"\s+", " ", s).strip()
def tr(s):
    k = norm(s)
    if not k or not re.search("[A-Za-z]", k): return None
    if k in D: return D[k]
    for a, b in R:
        m = a.search(k)
        if m:
            out = re.sub(r"\$\$|\$(\d)", lambda g: "$" if g.group(0) == "$$" else (m.group(int(g.group(1))) or ""), b)
            out = k[:m.start()] + out + k[m.end():]
            return re.sub(r"@T\(([^)]*)\)", lambda g: tr(g.group(1)) or g.group(1), out)
    return None

# ---------- 1. questions on city pages
def faq(slug, c, t):
    ticks = [html.unescape(x) for x in re.findall(r"<li>(.*?)</li>", re.search(r'Check before you buy</h3><ul class="ticks">(.*?)</ul>', t, re.S).group(1))]
    es_t = [tr(x) or x for x in ticks]
    low = lambda s: s if s[:2].isupper() else s[0].lower() + s[1:]
    en = [(f"Is there a realtor who works in {c}?",
           f"Yes. Jorge Marino is a real estate agent (Realtor®) and the team leader of Marino Group, brokered by Waterfront Realty Group, Inc. in Naples. The team helps people buy and sell homes in {c}. Call or message (239) 776-2393."),
          (f"Can I work with a Spanish-speaking realtor in {c}?",
           "Yes. Jorge Marino speaks English and Spanish, and the Marino Group team also speaks Russian. We explain every step of the purchase or sale in the language you prefer."),
          (f"What should I check before buying a home in {c}?", "Ask about these before you make an offer: " + "; ".join(low(x) for x in ticks) + ".")]
    es = [(f"¿Hay un agente de bienes raíces que trabaje en {c}?",
           f"Sí. Jorge Marino es agente de bienes raíces (Realtor®) y líder del equipo Marino Group, bajo el bróker Waterfront Realty Group, Inc. en Naples. El equipo ayuda a comprar y vender casas en {c}. Llame o escriba al (239) 776-2393."),
          (f"¿Puedo trabajar con un agente que hable español en {c}?",
           "Sí. Jorge Marino habla español e inglés, y el equipo de Marino Group también habla ruso. Le explicamos cada paso de la compra o la venta en el idioma que prefiera."),
          (f"¿Qué debo revisar antes de comprar una casa en {c}?", "Pregunte por esto antes de hacer una oferta: " + "; ".join(low(x) for x in es_t) + ".")]
    if slug == "golden-gate-estates":
        en.append(("Can Marino Group help me buy land or build in Golden Gate Estates?", "Yes. The team helps with vacant lots, homes on acreage and new construction in the Estates, and works with a builder partner that offers ready-to-build home models. Before you buy a lot, check wetlands, flood zone, road access, and the cost of well, septic and fill."))
        es.append(("¿Marino Group me puede ayudar a comprar un terreno o construir en Golden Gate Estates?", "Sí. El equipo ayuda con terrenos, casas en lotes grandes y construcción nueva en los Estates, y trabaja con un constructor aliado que ofrece modelos de casas listos para construir. Antes de comprar un terreno, revise humedales, zona de inundación, acceso por carretera y el costo de pozo, fosa séptica y relleno."))
    return en, es
for slug, c in CITIES.items():
    p = f"areas/{slug}/index.html"; t = open(p, encoding="utf-8").read()
    t = re.sub(r"<!--ai-faq-->.*?<!--/ai-faq-->\n?", "", t, flags=re.S)
    en, es = faq(slug, c, t)
    for (q, a), (qe, ae) in zip(en, es): D[q] = qe; D[a] = ae
    head = f"Questions about buying and selling in {c}"; D[head] = f"Preguntas sobre comprar y vender en {c}"
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in en]}
    sec = ('<!--ai-faq--><section style="padding-top:0"><div class="wrap"><h2>' + head + '</h2><div style="margin-top:22px;display:grid;gap:14px">' +
      "".join(f'<div class="card"><h3 style="font-size:19px">{html.escape(q, False)}</h3><p style="margin-top:8px;color:var(--muted)">{html.escape(a, False)}</p></div>' for q, a in en) +
      '</div><p style="margin-top:18px"><a href="/agents/jorge-marino/">More about Jorge Marino</a></p></div></section><script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script><!--/ai-faq-->\n")
    i = t.index('<section class="appband"'); t = t[:i] + sec + t[i:]
    open(p, "w", encoding="utf-8").write(t)
D["More about Jorge Marino"] = "Más sobre Jorge Marino"
json.dump(j, open("i18n/es.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

# ---------- 2 + 3. Spanish twins
PAGES = ["areas/", "agents/", "agents/jorge-marino/", "difference/"] + [f"areas/{s}/" for s in CITIES] + ["areas/victoria-park/"]
SEO = json.load(open("i18n/es-seo.json", encoding="utf-8"))   # titles and descriptions for Google, per page
missing = {}
class T(HTMLParser):
    def __init__(s, page): super().__init__(convert_charrefs=False); s.o = []; s.skip = 0; s.page = page; s.buf = ""; s.st = []
    def flush(s):
        b = s.buf; s.buf = ""
        if not b: return
        raw = html.unescape(b)
        if s.skip or any(s.st): s.o.append(b); return
        r = tr(raw)
        if r: s.o.append(re.match(r"\s*", raw).group(0) + html.escape(r, False) + re.search(r"\s*$", raw).group(0))
        else:
            s.o.append(b)
            if re.search("[A-Za-z]{2}", raw) and len(norm(raw)) > 14: missing.setdefault(norm(raw), s.page)
    def handle_data(s, d): s.buf += d
    def handle_entityref(s, n): s.buf += f"&{n};"
    def handle_charref(s, n): s.buf += f"&#{n};"
    def handle_starttag(s, t, a, close=False):
        s.flush(); raw = s.get_starttag_text()
        for k, v in a:
            if k in ("placeholder", "aria-label", "title", "alt") and v:
                r = tr(v)
                if r: raw = re.sub(r'(\s%s=")[^"]*(")' % k, lambda m: m.group(1) + html.escape(r) + m.group(2), raw, count=1)
            if k == "href" and v and v.startswith("/") and v.strip("/") + "/" in PAGES: raw = raw.replace(f'href="{v}"', f'href="/es{v}"')
        s.o.append(raw)
        if t in ("script", "style"): s.skip += 1
        if t not in ("br", "img", "input", "meta", "link", "hr", "source", "use", "circle", "path", "rect") and not raw.endswith("/>"): s.st.append(any(k == "data-noi18n" for k, _ in a))
    handle_startendtag = handle_starttag
    def handle_endtag(s, t):
        s.flush(); s.o.append(f"</{t}>")
        if t in ("script", "style"): s.skip -= 1
        if s.st: s.st.pop()
    def handle_comment(s, d): s.flush(); s.o.append(f"<!--{d}-->")
    def handle_decl(s, d): s.flush(); s.o.append(f"<!{d}>")
def deep(o):
    if isinstance(o, dict): return {k: (deep(v) if k not in ("url", "@id", "@type", "@context", "sameAs", "telephone", "image") else v) for k, v in o.items()}
    if isinstance(o, list): return [deep(x) for x in o]
    return (tr(o) or o) if isinstance(o, str) else o
for pg in PAGES:
    f = pg + "index.html"; t = open(f, encoding="utf-8").read()
    t = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n?', "", t)
    alt = "".join(f'<link rel="alternate" hreflang="{h}" href="{B}{u}">\n' for h, u in (("en", "/" + pg), ("es", "/es/" + pg), ("x-default", "/" + pg)))
    t = t.replace("</head>", alt + "</head>", 1); open(f, "w", encoding="utf-8").write(t)
    x = T(pg); x.feed(t); x.flush(); e = "".join(x.o)
    title, desc = SEO[pg] if pg in SEO else [s.replace("{c}", CITIES[pg.split("/")[1]]) for s in SEO["city"]]
    e = e.replace('<html lang="en">', '<html lang="es">', 1)
    e = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(title, False)}</title>", e, count=1, flags=re.S)
    for a in ('name="description"', 'property="og:description"'): e = re.sub(r"(<meta %s content=\")[^\"]*" % a, lambda m: m.group(1) + html.escape(desc), e)
    e = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + html.escape(title), e)
    e = e.replace(f'<link rel="canonical" href="{B}/{pg}">', f'<link rel="canonical" href="{B}/es/{pg}">').replace(f'<meta property="og:url" content="{B}/{pg}">', f'<meta property="og:url" content="{B}/es/{pg}">')
    e = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)', lambda m: m.group(1) + json.dumps(deep(json.loads(m.group(2))), ensure_ascii=False) + m.group(3), e, flags=re.S)
    os.makedirs("es/" + pg, exist_ok=True); open("es/" + f, "w", encoding="utf-8").write(e)
for k, v in missing.items(): print("NOT TRANSLATED:", v, "|", k)

# ---------- Spanish start page
exec(open("scripts/es_home.py", encoding="utf-8").read())
exec(open("scripts/en_home.py", encoding="utf-8").read())

# ---------- 4. sitemap
s = open("sitemap.xml", encoding="utf-8").read(); s = re.sub(r"\s*<url><loc>%s/es/.*?</url>" % B, "", s, flags=re.S)
s = s.replace("</urlset>", "".join(f"  <url><loc>{B}/es/{p}</loc></url>\n" for p in [""] + PAGES) + "</urlset>")
if "/naples-real-estate-agent/" not in s: s = s.replace("</urlset>", f"  <url><loc>{B}/naples-real-estate-agent/</loc></url>\n</urlset>"); open("sitemap.xml", "w", encoding="utf-8").write(s)
print("done", len(PAGES), "Spanish pages")

# Same look as the rest of the website
import sys as _s; _s.path.insert(0, "scripts"); import look; look.apply()
