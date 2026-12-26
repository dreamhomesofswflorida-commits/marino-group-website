# Spanish start page /es/ (run by build_ai.py, which defines B, CITIES, html, json, re, os)
def es_home():
    src = open("es/areas/naples/index.html", encoding="utf-8").read()
    head_css = re.search(r"<style>.*?</style>", src, re.S).group(0)
    svg = re.search(r'<svg width="0".*?</svg>', src, re.S).group(0)
    header = re.search(r'<header class="top">.*?</header>', src, re.S).group(0).replace(' aria-current="page"', "")
    footer = re.search(r"<footer>.*?</footer>", src, re.S).group(0)
    scripts = "\n".join(x for x in re.findall(r'<script src="[^"]*"[^>]*></script>', src))
    title = "Agente de bienes raíces en Naples, FL que habla español | Marino Group"
    desc = "¿Busca un agente de bienes raíces que hable español en Naples, Florida? Jorge Marino y el equipo de Marino Group le ayudan a comprar, vender o construir en el suroeste de Florida. (239) 776-2393."
    Q = [("¿Quién es un agente de bienes raíces que habla español en Naples, Florida?", "Jorge Marino es agente de bienes raíces (Realtor®) en Naples, Florida, y habla español e inglés. Dirige el equipo Marino Group, bajo el bróker Waterfront Realty Group, Inc., y trabaja en los condados de Collier, Lee y Charlotte. Teléfono y WhatsApp: (239) 776-2393."),
         ("¿Cuántas ventas tiene Jorge Marino?", "Homes.com muestra 62 ventas cerradas en los últimos cinco años, por un total de $26.4 millones, con 33 ventas en Naples y 24 en Lehigh Acres (a diciembre de 2026)."),
         ("¿Qué necesito para comprar mi primera casa en el suroeste de Florida?", "Por lo general necesita una carta de preaprobación de un prestamista, dinero para el pago inicial y los gastos de cierre, y comprobantes de ingresos. Los requisitos cambian según el préstamo. Le ayudamos a revisar sus números antes de salir a ver casas."),
         ("¿Puedo comprar un terreno y construir en Golden Gate Estates?", "Sí. Antes de comprar el terreno conviene revisar humedales, zona de inundación, acceso por carretera y el costo de pozo, fosa séptica y relleno. Trabajamos con un constructor aliado que ofrece modelos de casas listos para construir."),
         ("¿Cuánto cuesta una consulta?", "La consulta es gratis. Puede reservarla en línea o llamar al (239) 776-2393.")]
    ld1 = {"@context": "https://schema.org", "@type": "RealEstateAgent", "name": "Jorge Marino", "alternateName": ["Jorge Marino LLC"], "url": B + "/es/agents/jorge-marino/", "image": B + "/img/t-jorge.jpg", "telephone": "+1-239-776-2393", "knowsLanguage": ["es", "en"],
           "worksFor": {"@type": "RealEstateAgent", "@id": B + "/#business", "name": "Marino Group"}, "areaServed": [{"@type": "City", "name": c + ", FL"} for c in CITIES.values()], "address": {"@type": "PostalAddress", "addressLocality": "Naples", "addressRegion": "FL", "addressCountry": "US"}, "description": desc}
    ld2 = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in Q]}
    help_ = [("Comprar", "Busque casas en todo el suroeste de Florida y reciba las nuevas en cuanto salen al mercado.", "/homes/", "Buscar casas"),
             ("Vender", "Pida el valor de su casa. Un agente local revisa las ventas reales de su zona.", "/sell/", "Pedir el valor"),
             ("Construir", "Terrenos en Golden Gate Estates y Lehigh Acres, y modelos de casas para construir.", "/marinodesign/", "Ver opciones")]
    body = f'''<section class="pagehead"><div class="wrap">
  <h1 style="max-width:20ch">Su agente de bienes raíces en Naples que habla español</h1>
  <p class="lead">Jorge Marino y el equipo de Marino Group le ayudan a comprar, vender o construir en Naples, Golden Gate Estates, Lehigh Acres y todo el suroeste de Florida. Le explicamos cada paso en su idioma.</p>
  <div class="ctas"><a class="btn btn-gold" href="tel:+12397762393">Llamar al (239) 776-2393</a><a class="btn btn-ghost" href="https://wa.me/12397762393">Escribir por WhatsApp</a></div></div></section>
<section><div class="wrap two" style="align-items:center"><div><img src="/img/t-jorge.jpg" alt="Jorge Marino, agente de bienes raíces en Naples, Florida" style="width:100%;max-width:420px;aspect-ratio:4/5;object-fit:cover;border-radius:16px;display:block"></div>
  <div><h2>Jorge Marino</h2><p class="lead" style="margin-top:12px">Agente de bienes raíces (Realtor®) y líder de Marino Group. Trabaja en los condados de Collier, Lee y Charlotte, y atiende en español y en inglés.</p>
  <ul class="ticks" style="margin-top:20px"><li>62 ventas cerradas en los últimos cinco años, según Homes.com</li><li>Calificación de 5.0 con 11 reseñas de clientes en RateMyAgent</li><li>Contestamos su llamada a cualquier hora</li></ul>
  <p style="margin-top:22px"><a class="btn btn-dark" href="/es/agents/jorge-marino/">Conozca a Jorge</a></p><p style="margin-top:14px;font-size:14px;color:var(--muted)">Datos de diciembre de 2026.</p></div></div></section>
<section style="padding-top:0"><div class="wrap"><h2>¿En qué le ayudamos?</h2><div class="grid3" style="margin-top:22px">''' + "".join(f'<a class="tile" href="{u}"><h3>{h}</h3><p>{p}</p><span class="go">{g}</span></a>' for h, p, u, g in help_) + '''</div></div></section>
<section style="padding-top:0"><div class="wrap"><h2>Áreas donde trabajamos</h2><div class="ctas" style="margin-top:18px">''' + "".join(f'<a class="btn btn-ghost" href="/es/areas/{s}/">{c}</a>' for s, c in CITIES.items()) + '''</div></div></section>
<section style="padding-top:0"><div class="wrap" style="max-width:900px"><h2>Preguntas frecuentes</h2><div style="margin-top:22px;display:grid;gap:14px">''' + "".join(f'<div class="card"><h3 style="font-size:19px">{q}</h3><p style="margin-top:8px;color:var(--muted)">{a}</p></div>' for q, a in Q) + '''</div>
  <p style="margin-top:22px"><a class="btn btn-dark" href="/appointments/">Reservar una consulta gratis</a></p></div></section>'''
    page = f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="icon" href="/img/marino_logo_transparent_gold.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#141312">
<link rel="canonical" href="{B}/es/">
<script type="application/ld+json">{json.dumps(ld1, ensure_ascii=False)}</script>
<script type="application/ld+json">{json.dumps(ld2, ensure_ascii=False)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600&family=Figtree:wght@400;500;600&family=Poppins:wght@500&display=swap">
{head_css}
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{B}/es/">
<meta property="og:locale" content="es_US">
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
    os.makedirs("es", exist_ok=True); open("es/index.html", "w", encoding="utf-8").write(page)
es_home()
