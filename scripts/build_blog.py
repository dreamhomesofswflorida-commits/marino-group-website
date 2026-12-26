"""Builds /blog/ and one page per post from blog/posts.json.
Run from the repo root: python3 scripts/build_blog.py
Post body items: ["p", html], ["h2", text], ["ul", [html,...]], ["table", [[label, value],...]], ["note", text], ["chart", iframe_src]."""
import json, re, os, html
from datetime import date
os.chdir(os.path.dirname(os.path.abspath(__file__)) + "/..")
src = open('areas/naples/index.html', encoding='utf-8').read()
style = re.search(r'<style>.*?</style>', src, re.S).group(0)
svg = re.search(r'<svg width="0".*?</svg>', src, re.S).group(0)
header = re.search(r'<header class="top">.*?</header>', src, re.S).group(0).replace(' aria-current="page"', '')
footer = re.search(r'<footer>.*?</footer>', src, re.S).group(0)
extra = '''<style>
.post{max-width:760px}.post p,.post li{font-size:18px;line-height:1.7}.post p{margin:16px 0}.post h2{font-size:28px;margin:34px 0 6px}
.post ul{padding-left:22px}.post li{margin:8px 0}.post table{width:100%;border-collapse:collapse;margin:18px 0;background:var(--surface);border-radius:12px;overflow:hidden}
.post td{padding:10px 14px;border-bottom:1px solid var(--line);font-size:16px}.post td:last-child{text-align:right;white-space:nowrap}.post tr:last-child td{font-weight:600}
.post .note{font-size:14px;color:var(--muted);border-top:1px solid var(--line);padding-top:14px;margin-top:30px}
.post a{color:var(--gulf)}.meta{color:var(--muted);font-size:15px;margin-top:10px}
.plist{display:grid;gap:16px;margin-top:24px}.plist a{display:block;color:var(--fg);background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:20px 22px;text-decoration:none}
.plist b{font:500 22px var(--display);display:block;margin:4px 0 6px}.plist small{color:var(--gold);letter-spacing:.12em;text-transform:uppercase;font-size:12px}.plist p{color:var(--muted)}
.cta{background:var(--ink);color:var(--on-ink);border-radius:18px;padding:22px 24px;margin-top:34px}.cta a{color:var(--gold-soft)}
</style>'''
def fmt(d): return date.fromisoformat(d).strftime("%B %-d, %Y")
def page(title, desc, canon, body, ld):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="icon" href="/img/marino_logo_transparent_gold.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#141312">
<link rel="canonical" href="{canon}">
<script type="application/ld+json">{json.dumps(ld)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600&family=Figtree:wght@400;500;600&family=Poppins:wght@500&display=swap">
{style}
{extra}
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="https://marinogroupswfl.com/img/share-marino-group.jpg">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
{svg}
{header}
<main>
{body}
</main>
{footer}
<script src="/js/app-back.js" defer></script>
<script src="/js/config.js?v=20261215"></script>
<script src="/js/leads.js"></script>
<script src="/js/wa.js?v=1" defer data-bottom="16"></script>
<script src="/js/track.js" defer></script>
<script src="/js/menu.js?v=1" defer></script>
<script src="/js/i18n.js?v=15" data-bottom="16"></script>
</body>
</html>
'''
BIZ = {"@type": "RealEstateAgent", "@id": "https://marinogroupswfl.com/#business", "name": "Marino Group", "url": "https://marinogroupswfl.com/", "telephone": "+1-239-776-2393"}
posts = sorted(json.load(open('blog/posts.json', encoding='utf-8')), key=lambda p: p['date'], reverse=True)
def render(items):
    out = []
    for it in items:
        k, v = it[0], it[1]
        if k == "p": out.append(f"<p>{v}</p>")
        elif k == "h2": out.append(f"<h2>{html.escape(v)}</h2>")
        elif k == "ul": out.append("<ul>" + "".join(f"<li>{x}</li>" for x in v) + "</ul>")
        elif k == "table": out.append("<table>" + "".join(f"<tr><td>{html.escape(a)}</td><td>{html.escape(b)}</td></tr>" for a, b in v) + "</table>")
        elif k == "note": out.append(f'<p class="note">{html.escape(v)}</p>')
        elif k == "chart": out.append(f'<div style="margin:18px 0;border:1px solid var(--line);border-radius:14px;overflow-x:auto;background:#fff"><iframe src="{html.escape(v)}" style="width:1100px;height:520px;border:0;display:block" loading="lazy" title="Market chart"></iframe></div>')
    return "\n".join(out)
for p in posts:
    url = f"https://marinogroupswfl.com/blog/{p['slug']}/"
    body = f'''<section class="pagehead"><div class="wrap"><div class="crumbs"><a href="/">Home</a> / <a href="/blog/">News &amp; guides</a></div></div></section>
<section style="padding-top:6px"><div class="wrap"><article class="post">
<span class="eyebrow">{html.escape(p['tag'])}</span>
<h1 style="margin-top:8px;font-size:clamp(30px,4.4vw,46px)">{html.escape(p['title'])}</h1>
<p class="meta">{fmt(p['date'])} · Marino Group · Brokered by Waterfront Realty Group, Inc.</p>
{render(p['body'])}
<div class="cta"><b style="font:500 22px var(--display)">Questions about your home or your next move?</b><p style="margin-top:8px">Call or text (239) 776-2393, <a href="/sell/">get your home's value</a>, or <a href="/agents/">find the agent for your area</a>. We speak English, Spanish and Russian.</p></div>
</article></div></section>'''
    ld = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": p['title'], "description": p['desc'], "datePublished": p['date'], "url": url, "author": BIZ, "publisher": BIZ, "image": "https://marinogroupswfl.com/img/share-marino-group.jpg"}
    os.makedirs(f"blog/{p['slug']}", exist_ok=True)
    open(f"blog/{p['slug']}/index.html", "w", encoding='utf-8').write(page(p['title'] + " | Marino Group", p['desc'], url, body, ld))
cards = "".join(f'<a href="/blog/{p["slug"]}/"><small>{html.escape(p["tag"])} · {fmt(p["date"])}</small><b>{html.escape(p["title"])}</b><p>{html.escape(p["desc"])}</p></a>' for p in posts)
body = f'''<section class="pagehead"><div class="wrap"><div class="crumbs"><a href="/">Home</a> / News &amp; guides</div>
<span class="eyebrow" style="display:block;margin-top:14px">Southwest Florida real estate</span><h1>News &amp; guides</h1>
<p class="lead" style="margin-top:12px">Weekly market updates and plain-English guides for buyers, sellers and homeowners in Naples, Lee and Charlotte counties, from the Marino Group team.</p>
<div class="plist" style="max-width:860px">{cards}</div></div></section>'''
ld = {"@context": "https://schema.org", "@type": "Blog", "name": "Marino Group News & guides", "url": "https://marinogroupswfl.com/blog/", "publisher": BIZ}
open("blog/index.html", "w", encoding='utf-8').write(page("Southwest Florida Real Estate News & Guides | Marino Group", "Weekly Southwest Florida market updates and guides for buyers, sellers and homeowners in Naples, Fort Myers, Cape Coral and Port Charlotte.", "https://marinogroupswfl.com/blog/", body, ld))
sm = open('sitemap.xml').read()
for u in ['blog/'] + [f"blog/{p['slug']}/" for p in posts]:
    if f'/{u}<' not in sm: sm = sm.replace('</urlset>', f'  <url><loc>https://marinogroupswfl.com/{u}</loc></url>\n</urlset>')
open('sitemap.xml', 'w').write(sm)
print("built", len(posts), "posts")

# Same look as the rest of the website
import sys as _s; _s.path.insert(0, "scripts"); import look; look.apply()
