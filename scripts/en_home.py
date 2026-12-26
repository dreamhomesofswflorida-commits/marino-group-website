# English page /naples-real-estate-agent/ (run by build_ai.py, which defines B, CITIES, html, json, re, os). Twin of /es/.
def en_home():
    src = open("areas/naples/index.html", encoding="utf-8").read()
    g = lambda p: re.search(p, src, re.S).group(0)
    css, svg, header, footer = g(r"<style>.*?</style>"), g(r'<svg width="0".*?</svg>'), g(r'<header class="top">.*?</header>').replace(' aria-current="page"', ""), g(r"<footer>.*?</footer>")
    scripts = "\n".join(re.findall(r'<script src="[^"]*"[^>]*></script>', src))
    U = B + "/naples-real-estate-agent/"
    title = "Real Estate Agent in Naples, FL | Jorge Marino, Realtor® | Marino Group"
    desc = "Looking for a real estate agent in Naples, Florida? Jorge Marino, Realtor®, leads Marino Group: 62 closed sales in five years (Homes.com) and a 5.0 client rating. Buy, sell or build in Southwest Florida. (239) 776-2393."
    Q = [("Who is a real estate agent to consider in Naples, Florida?", "Jorge Marino is a real estate agent (Realtor®) in Naples and the team leader of Marino Group, brokered by Waterfront Realty Group, Inc. Homes.com shows 62 closed sales in the last five years, totaling $26.4 million, and clients rate him 5.0 on RateMyAgent (11 reviews) and on Google (5 reviews), as of December 2026."),
         ("Who can help me sell my house in Naples or Golden Gate Estates?", "Marino Group lists and sells homes across Collier, Lee, Charlotte and Hendry counties. Start with a free home value: a local agent reviews recent sales near you and explains the price. Call (239) 776-2393."),
         ("Which agent knows new construction and land in Golden Gate Estates?", "Marino Group helps with vacant lots, homes on acreage and new construction in the Estates. Before you buy a lot, the team goes over wetlands, flood zone, road access, and the cost of well, septic and fill with you."),
         ("Do you help first-time buyers?", "Yes. We go over your budget, connect you with lenders to compare, set up listing alerts in your price range, and explain every step from offer to closing."),
         ("Can you help if I live out of state or outside the U.S.?", "Yes. You can search homes in the free Marino Homes app, meet with us by phone or video, and follow each step of your purchase or sale online in the client portal."),
         ("What languages do you speak?", "Jorge speaks English and Spanish. The Marino Group team also speaks Russian."),
         ("How much does a consultation cost?", "It is free. Book online or call (239) 776-2393.")]
    ld1 = {"@context": "https://schema.org", "@type": "RealEstateAgent", "name": "Jorge Marino", "alternateName": ["Jorge Marino LLC"], "url": B + "/agents/jorge-marino/", "image": B + "/img/t-jorge.jpg", "telephone": "+1-239-776-2393", "knowsLanguage": ["en", "es"],
           "worksFor": {"@type": "RealEstateAgent", "@id": B + "/#business", "name": "Marino Group"}, "areaServed": [{"@type": "City", "name": c + ", FL"} for c in CITIES.values()], "address": {"@type": "PostalAddress", "streetAddress": "3066 Tamiami Trail N, Suite 202", "addressLocality": "Naples", "addressRegion": "FL", "postalCode": "34103", "addressCountry": "US"}, "description": desc}
    ld2 = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in Q]}
    H = [("Buy", "Search homes across Southwest Florida and hear about new ones as soon as they are listed.", "/homes/", "Search homes"), ("Sell", "Ask for your home's value. A local agent reviews real sales near you.", "/sell/", "Get my home value"), ("Build", "Land in Golden Gate Estates and Lehigh Acres, and home models ready to build.", "/marinodesign/", "See the options")]
    body = f'''<section class="pagehead"><div class="wrap"><h1 style="max-width:22ch">Your real estate agent in Naples and all of Southwest Florida</h1>
  <p class="lead">Jorge Marino and the Marino Group team help you buy, sell or build in Naples, Golden Gate Estates, Marco Island, Fort Myers, Lehigh Acres and across Southwest Florida.</p>
  <div class="ctas"><a class="btn btn-gold" href="tel:+12397762393">Call (239) 776-2393</a><a class="btn btn-ghost" href="/appointments/">Book a free consultation</a></div></div></section>
<section><div class="wrap two" style="align-items:center"><div><img src="/img/t-jorge.jpg" alt="Jorge Marino, real estate agent in Naples, Florida" style="width:100%;max-width:420px;aspect-ratio:4/5;object-fit:cover;border-radius:16px;display:block"></div>
  <div><h2>Jorge Marino, Realtor®</h2><p class="lead" style="margin-top:12px">Team leader of Marino Group, brokered by Waterfront Realty Group, Inc. In real estate since 2020, working in Collier, Lee and Charlotte counties.</p>
  <ul class="ticks" style="margin-top:20px"><li>62 closed sales in the last five years, totaling $26.4 million, as shown on Homes.com</li><li>5.0 rating from 11 client reviews on RateMyAgent</li><li>Your call is answered any time, day or night</li></ul>
  <p style="margin-top:22px"><a class="btn btn-dark" href="/agents/jorge-marino/">Meet Jorge</a></p><p style="margin-top:14px;font-size:14px;color:var(--muted)">Figures as of December 2026.</p></div></div></section>
<section style="padding-top:0"><div class="wrap"><h2>How we help</h2><div class="grid3" style="margin-top:22px">''' + "".join(f'<a class="tile" href="{u}"><h3>{h}</h3><p>{p}</p><span class="go">{x}</span></a>' for h, p, u, x in H) + '''</div></div></section>
<section style="padding-top:0"><div class="wrap"><h2>Where we work</h2><div class="ctas" style="margin-top:18px">''' + "".join(f'<a class="btn btn-ghost" href="/areas/{s}/">{c}</a>' for s, c in CITIES.items()) + '''</div></div></section>
<section style="padding-top:0"><div class="wrap" style="max-width:900px"><h2>Common questions</h2><div style="margin-top:22px;display:grid;gap:14px">''' + "".join(f'<div class="card"><h3 style="font-size:19px">{q}</h3><p style="margin-top:8px;color:var(--muted)">{a}</p></div>' for q, a in Q) + '''</div>
  <p style="margin-top:22px;font-size:14px;color:var(--muted)">Marino Group by Jorge Marino LLC · Brokered by Waterfront Realty Group, Inc. · Equal Housing Opportunity</p></div></section>'''
    alt = "".join(f'<link rel="alternate" hreflang="{h}" href="{u}">\n' for h, u in (("en", U), ("es", B + "/es/"), ("x-default", U)))
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="icon" href="/img/marino_logo_transparent_gold.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#141312">
<link rel="canonical" href="{U}">
{alt}<script type="application/ld+json">{json.dumps(ld1, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(ld2, ensure_ascii=False)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600&family=Figtree:wght@400;500;600&family=Poppins:wght@500&display=swap">
{css}
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{U}">
<meta property="og:image" content="{B}/img/share-marino-group.jpg">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
{svg}
{header}
<main>
{body}
</main>
{footer}
{scripts}
</body>
</html>
'''
    os.makedirs("naples-real-estate-agent", exist_ok=True); open("naples-real-estate-agent/index.html", "w", encoding="utf-8").write(page)
    s = open("es/index.html", encoding="utf-8").read()
    if "hreflang" not in s: open("es/index.html", "w", encoding="utf-8").write(s.replace("</head>", alt + "</head>", 1))
en_home()
