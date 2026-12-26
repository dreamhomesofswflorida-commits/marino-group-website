"""Builds /relocate/ (Moving to Southwest Florida guide with an area comparison).
Prices come from public recorded sales: put county_sales_{lee,collier,charlotte,sarasota}.json (from county_sales.py) in OUT_DIR and
run  OUT_DIR=... python3 scripts/build_relocate.py --prices  to refresh relocate/areas.json, or without --prices to rebuild the page only.
Text is "English|Spanish"; the Spanish goes to i18n/es.json."""
import json, re, os, sys, html, statistics as st
from datetime import date, timedelta
os.chdir(os.path.dirname(os.path.abspath(__file__)) + "/..")
b = open('scripts/build_blog.py', encoding='utf-8').read(); exec(b[b.index("src = open("):b.index("BIZ = {")])
Z = [("naples","Naples, beach side","Collier",["34102","34103"],"Beach condos and older homes being rebuilt as luxury homes, near downtown|Condominios de playa y casas antiguas reconstruidas de lujo, cerca del centro"),
("north-naples","North Naples","Collier",["34108","34109","34110","34119"],"Gated golf communities, beach-area condos and single-family streets|Comunidades de golf cerradas, condominios cerca de la playa y calles unifamiliares"),
("east-naples","East Naples","Collier",["34112","34113"],"Condos, golf communities and single-family homes close to downtown|Condominios, comunidades de golf y casas unifamiliares cerca del centro"),
("golden-gate-estates","Golden Gate Estates","Collier",["34117","34120"],"Homes on an acre or more, most with no HOA, well and septic common|Casas en un acre o más, la mayoría sin HOA, con pozo y fosa séptica comunes"),
("golden-gate-city","Golden Gate City","Collier",["34116"],"City-size lots, duplexes and freshwater canals, most streets with no HOA|Lotes de ciudad, dúplex y canales de agua dulce, la mayoría de las calles sin HOA"),
("marco-island","Marco Island","Collier",["34145"],"Island homes on canals and Gulf-front condos|Casas en canales y condominios frente al Golfo"),
("bonita-springs","Bonita Springs","Lee",["34134","34135"],"Beach condos, golf communities and homes east of I-75|Condominios de playa, comunidades de golf y casas al este de la I-75"),
("estero","Estero","Lee",["33928"],"Planned communities near shopping and the airport|Comunidades planificadas cerca de tiendas y del aeropuerto"),
("fort-myers","Fort Myers","Lee",["33901","33905","33907","33908","33912","33913","33916","33919","33966","33967"],"Riverfront condos, established streets and newer planned communities|Condominios junto al río, calles establecidas y comunidades planificadas nuevas"),
("cape-coral","Cape Coral","Lee",["33904","33909","33914","33990","33991","33993"],"Canal homes, dry-lot homes and a lot of new construction, most with no HOA|Casas en canales, casas sin canal y mucha construcción nueva, la mayoría sin HOA"),
("lehigh-acres","Lehigh Acres","Lee",["33936","33971","33972","33973","33974","33976"],"Newer single-family homes inland, most with no HOA|Casas unifamiliares nuevas tierra adentro, la mayoría sin HOA"),
("port-charlotte","Port Charlotte","Charlotte",["33948","33952","33953","33954","33980","33981"],"Single-family homes, some on canals to Charlotte Harbor|Casas unifamiliares, algunas en canales hacia Charlotte Harbor"),
("punta-gorda","Punta Gorda","Charlotte",["33950","33955","33982","33983"],"Harbor-side homes, canals and communities inland|Casas junto a la bahía, canales y comunidades tierra adentro"),
("north-port","North Port","Sarasota",["34286","34287","34288","34289","34291"],"Newer single-family homes and large lots inland|Casas unifamiliares nuevas y lotes grandes tierra adentro")]
if "--prices" in sys.argv:
    d = []; since = (date.today() - timedelta(days=365)).isoformat()
    for c in ("lee","collier","charlotte","sarasota"): d += json.load(open(os.path.join(os.environ["OUT_DIR"], f"county_sales_{c}.json")))
    out = {"to": date.today().strftime("%B %Y"), "a": []}
    for slug, name, co, z, txt in Z:
        o = {"slug": slug, "name": name, "county": co, "homes": txt.split("|")[0]}
        for u, k in (("sf","house"),("condo","condo")):
            r = [x["p"] for x in d if x["z"] in z and x["use"] == u and x["q"] is not False and not x["vac"] and x["p"] > 50000 and x["d"] >= since and not (x["yr"] and int(x["d"][:4]) < x["yr"])]
            if len(r) >= 60: q = st.quantiles(r, n=4); o[k] = [round(v / 5000) * 5000 for v in q] + [len(r)]
        out["a"].append(o)
    os.makedirs("relocate", exist_ok=True); json.dump(out, open("relocate/areas.json", "w"), indent=0)
A = json.load(open("relocate/areas.json")); ES = {}
def T(s):
    e, x = (s.split("|") + [""])[:2]
    if x: ES[re.sub(r"\s+", " ", e).strip()] = x
    return html.escape(e, quote=False)
for z in Z: T(z[4])
P = lambda s: f'<p style="margin-top:12px;max-width:68ch">{T(s)}</p>'
UL = lambda *a: '<ul style="margin:14px 0 0;padding-left:22px;max-width:72ch">' + "".join(f'<li style="margin:9px 0">{T(x)}</li>' for x in a) + "</ul>"
SEC = lambda i, eb, h, c: f'<section id="{i}" style="padding:44px 0 0"><div class="wrap"><span class="eyebrow">{T(eb)}</span><h2 style="margin-top:8px">{T(h)}</h2>{c}</div></section>'
opts = lambda s: "".join(f'<option value="{a["slug"]}" {"selected" if a["slug"]==s else ""}>{a["name"]}</option>' for a in A["a"])
sel = "".join(f'<label class="field"><span>{T(l)}</span><select id="c{i}">{opts(s)}</select></label>' for i, (l, s) in enumerate([("First area|Primera zona","north-naples"),("Second area|Segunda zona","cape-coral"),("Third area|Tercera zona","fort-myers")]))
body = f'''<section class="pagehead"><div class="wrap"><div class="crumbs"><a href="/">Home</a> / {T("Moving here|Mudarse aquí")}</div>
<span class="eyebrow" style="display:block;margin-top:14px">{T("Relocation guide|Guía para mudarse")}</span><h1>{T("Moving to Southwest Florida|Mudarse al suroeste de Florida")}</h1>
<p class="lead" style="margin-top:12px">{T("Compare areas and prices, learn what taxes and insurance really look like, and buy with confidence even from another state.|Compare zonas y precios, conozca cómo son de verdad los impuestos y el seguro, y compre con confianza aunque viva en otro estado.")}</p>
<p style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-gold" href="#compare">{T("Compare areas|Comparar zonas")}</a><a class="btn btn-ghost" href="#talk">{T("Plan my move with an agent|Planear mi mudanza con un agente")}</a></p></div></section>
<section id="compare" style="padding:34px 0 0"><div class="wrap"><h2>{T("Compare three areas|Compare tres zonas")}</h2>
{P("Typical prices from recorded sales in the last 12 months. Half of the homes sold inside the usual range.|Precios típicos de ventas registradas en los últimos 12 meses. La mitad de las casas se vendió dentro del rango usual.")}
<div class="cmpsel">{sel}</div><div class="cmpgrid" id="cmp" aria-live="polite"></div>
<p style="margin-top:12px;font-size:14px;color:var(--muted)">{T("Tax is a typical first-year estimate for a new owner without homestead. Your bill depends on the exact address, any special district charges and your exemptions.|El impuesto es un estimado típico del primer año para un dueño nuevo sin homestead. Su factura depende de la dirección exacta, los cargos de distritos especiales y sus exenciones.")}</p></div></section>
''' + SEC("taxes","Taxes|Impuestos","Property tax: the rule for new residents changed|Impuesto a la propiedad: cambió la regla para nuevos residentes",
 P("Florida has no state tax on personal income. Property tax is the one to plan for, and voters changed the homestead exemption in November 2026.|Florida no cobra impuesto estatal sobre los ingresos personales. El que debe planear es el impuesto a la propiedad, y los votantes cambiaron la exención de homestead en noviembre de 2026.") +
 UL("Permanent Florida residents by December 31, 2026: up to $150,000 off the assessed value of their main home in 2027 and up to $250,000 in 2028, for taxes other than school taxes. They can qualify even if they buy later.|Residentes permanentes de Florida al 31 de diciembre de 2026: hasta $150,000 menos en el valor tasado de su casa principal en 2027 y hasta $250,000 en 2028, para impuestos que no son escolares. Pueden calificar aunque compren después.",
 "People who become residents after that date: start with up to $50,000, and move to the larger amount in the fifth year.|Quienes se hagan residentes después de esa fecha: empiezan con hasta $50,000 y pasan al monto mayor en el quinto año.",
 "To file, you must own the home and live in it as your main home on January 1. The filing deadline is March 1.|Para solicitarla, debe ser dueño de la casa y vivir en ella como residencia principal el 1 de enero. La fecha límite es el 1 de marzo.",
 "Once you have homestead, the assessed value can rise no more than 3% a year.|Una vez que tenga homestead, el valor tasado no puede subir más del 3% al año.",
 "Do not budget from the seller's tax bill. The value resets after a sale, so your bill can be much higher.|No haga su presupuesto con la factura del vendedor. El valor se reajusta después de la venta, así que su factura puede ser mucho más alta.")) + \
SEC("insurance","Insurance and flood|Seguro e inundación","Get insurance quotes before you fall in love|Pida cotizaciones de seguro antes de enamorarse de una casa",
 UL("Homeowners insurance does not cover flood. Flood insurance is a separate policy.|El seguro de vivienda no cubre inundaciones. El seguro de inundación es una póliza aparte.",
 "Most lenders require flood insurance in high-risk flood zones. A federal flood policy usually has a 30-day wait unless it is tied to your loan closing, so start early.|La mayoría de los prestamistas exige seguro de inundación en zonas de alto riesgo. La póliza federal suele tener una espera de 30 días, salvo que esté ligada al cierre de su préstamo, así que empiece temprano.",
 "Citizens, the state-created insurer, requires flood coverage on most home policies that include wind starting January 1, 2027, in any flood zone. Condo units are exempt.|Citizens, la aseguradora creada por el estado, exige cobertura de inundación en la mayoría de las pólizas de vivienda con viento desde el 1 de enero de 2027, en cualquier zona. Los condominios están exentos.",
 "Roof age, impact windows or shutters, and a wind mitigation inspection can change the price a lot. Ask for these before you make an offer.|La edad del techo, las ventanas de impacto o contraventanas y una inspección de mitigación de viento pueden cambiar mucho el precio. Pídalos antes de hacer una oferta.")
 + f'<p style="margin-top:16px"><a class="btn btn-ghost" href="/check/">{T("Check any address: flood zone and taxes|Revisar una dirección: zona de inundación e impuestos")}</a></p>') + \
SEC("costs","Monthly costs|Costos mensuales","Costs people from other states often miss|Costos que suelen sorprender a quienes vienen de otro estado",
 UL("HOA or condo fees. Read the budget, reserves, rental rules and any special assessment.|Cuotas de HOA o condominio. Lea el presupuesto, las reservas, las reglas de alquiler y cualquier cuota especial.",
 "CDD charges in many newer communities. They are added to the property tax bill.|Cargos de CDD en muchas comunidades nuevas. Se suman a la factura de impuestos.",
 "Well and septic in places like Golden Gate Estates, or planned city water and sewer assessments in others.|Pozo y fosa séptica en lugares como Golden Gate Estates, o cargos por agua y alcantarillado de la ciudad en otros.",
 "Seawall, dock and bridge clearance on canal homes.|Muro de contención, muelle y altura de los puentes en casas de canal.")
 + f'<p style="margin-top:16px"><a class="btn btn-ghost" href="/mortgage/">{T("Estimate my monthly cost|Calcular mi costo mensual")}</a></p>') + \
SEC("away","Buying from away|Comprar desde lejos","How to buy without living here yet|Cómo comprar sin vivir aquí todavía",
 '<ol style="margin:14px 0 0;padding-left:22px;max-width:72ch">' + "".join(f'<li style="margin:9px 0">{T(x)}</li>' for x in [
 "Get pre-approved, or have your proof of funds ready.|Obtenga su preaprobación o tenga lista su prueba de fondos.",
 "Tell us your must-haves. We send matching homes and walk through them with you on live video.|Díganos lo que necesita. Le enviamos casas y las recorremos con usted por video en vivo.",
 "Check flood zone, insurance, taxes and association rules before the offer.|Revise zona de inundación, seguro, impuestos y reglas de la asociación antes de la oferta.",
 "Order the inspections right after the contract is signed. We can be there and send you photos and video.|Pida las inspecciones apenas se firme el contrato. Podemos estar presentes y enviarle fotos y video.",
 "Ask the title company about closing remotely. Many closings can be signed online or with a mobile notary.|Pregunte a la compañía de título por el cierre a distancia. Muchos cierres se firman en línea o con un notario móvil.",
 "Before you wire money, call the title company at a number you already know. Never trust wire changes sent by email.|Antes de transferir dinero, llame a la compañía de título a un número que ya conozca. Nunca confíe en cambios de cuenta enviados por correo."]) + "</ol>") + \
SEC("first","After you move|Después de mudarse","Your first weeks in Florida|Sus primeras semanas en Florida",
 UL("Driver license: within 30 days of becoming a Florida resident.|Licencia de conducir: dentro de los 30 días de hacerse residente de Florida.",
 "Vehicles: get Florida insurance first, then register them. The state lists 30 days, but some county offices ask for 10, so do it right away.|Vehículos: obtenga primero un seguro de Florida y luego regístrelos. El estado indica 30 días, pero algunas oficinas del condado piden 10, así que hágalo de inmediato.",
 "Homestead: file with your county Property Appraiser by March 1.|Homestead: solicítelo a la oficina tasadora de su condado antes del 1 de marzo.",
 "Hurricane season runs June 1 to November 30. Learn your evacuation zone and take photos of your home and belongings.|La temporada de huracanes va del 1 de junio al 30 de noviembre. Conozca su zona de evacuación y tome fotos de su casa y sus pertenencias.")
 + f'<p style="margin-top:16px;display:flex;gap:16px;flex-wrap:wrap"><a href="https://www.flhsmv.gov/new-resident/" rel="noopener" target="_blank">{T("State guide for new residents|Guía del estado para nuevos residentes")}</a><a href="https://www.citizensfla.com/flood" rel="noopener" target="_blank">{T("Citizens flood rules|Reglas de inundación de Citizens")}</a><a href="https://www.floridadisaster.org/knowyourzone/" rel="noopener" target="_blank">{T("Know your evacuation zone|Conozca su zona de evacuación")}</a></p>') + f'''
<section id="talk" style="padding:50px 0"><div class="wrap two"><div><span class="eyebrow">{T("Free, no obligation|Gratis, sin compromiso")}</span><h2 style="margin-top:8px">{T("Plan your move with a local agent|Planee su mudanza con un agente local")}</h2>
<p class="lead" style="margin-top:12px">{T("Tell us where you are moving from and what you need. An agent who works that area will help you narrow it down.|Díganos de dónde se muda y qué necesita. Un agente que trabaja esa zona le ayudará a decidir.")}</p><p style="margin-top:16px"><a class="btn btn-dark" href="tel:+12397762393">Call (239) 776-2393</a></p></div>
<form id="lead" class="card" aria-label="Contact form"><div class="row2"><label class="field"><span>Name</span><input id="l-name" required maxlength="80" autocomplete="name"></label><label class="field"><span>Phone</span><input id="l-phone" type="tel" autocomplete="tel"></label></div>
<label class="field"><span>Email</span><input id="l-email" type="email" required autocomplete="email"></label>
<div class="row2"><label class="field"><span>{T("Moving from (city or state)|Se muda desde (ciudad o estado)")}</span><input id="l-from" maxlength="80"></label><label class="field"><span>{T("When|Cuándo")}</span><select id="l-when">{"".join(f"<option>{T(x)}</option>" for x in ["In 0-3 months","In 3-6 months","In 6-12 months","Just exploring"])}</select></label></div>
<label class="field"><span>{T("Area you like most|Zona que más le gusta")}</span><select id="l-area"><option value="">Not sure yet</option>{opts("")}</select></label>
<label class="field"><span>{T("Price range and must-haves|Rango de precio y lo indispensable")}</span><textarea id="l-note" rows="3" maxlength="600"></textarea></label>
<button class="btn btn-gold" type="submit" style="justify-content:center">{T("Send my plan|Enviar mi plan")}</button><p class="ok" id="l-ok" role="status" hidden></p></form></div>
<div class="wrap"><p style="margin-top:26px;font-size:13px;color:var(--muted)">{T("General information as of December 2026, not legal, tax or insurance advice. Rules change, so confirm with your county Property Appraiser, insurer and lender. Prices are from recorded sales, considered reliable but not guaranteed.|Información general a diciembre de 2026; no es asesoría legal, fiscal ni de seguros. Las reglas cambian: confirme con la oficina tasadora de su condado, su aseguradora y su prestamista. Los precios vienen de ventas registradas, consideradas confiables pero no garantizadas.")}</p></div></section>'''
for s in ["Typical house|Casa típica","Usual range|Rango usual","Typical condo|Condominio típico","Few recent sales|Pocas ventas recientes","Property tax, first year|Impuesto a la propiedad, primer año","Ask us|Pregúntenos","What you will find|Lo que encontrará","See the area guide|Ver la guía de la zona","See homes for sale|Ver casas en venta","Thank you! An agent for your area will contact you soon.|¡Gracias! Un agente de su zona le contactará pronto.","Sorry, that did not send. Please call or text (239) 776-2393.|No se pudo enviar. Llame o escriba al (239) 776-2393.","Moving here|Mudarse aquí","Moving to Southwest Florida? Compare areas, taxes and insurance|¿Se muda al suroeste de Florida? Compare zonas, impuestos y seguros","Read the relocation guide|Leer la guía para mudarse"]: T(s)
css = '<style>.cmpsel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:14px;margin-top:18px}.cmpgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;margin-top:18px}.cmpgrid .card{display:flex;flex-direction:column;gap:12px}.cmpgrid b.p{display:block;font:400 30px/1.1 var(--display)}.cmpgrid small{display:block;color:var(--muted);font-size:14px}.cmpgrid a{min-height:44px;display:inline-flex;align-items:center}select,textarea,input{width:100%}html{scroll-behavior:smooth}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}</style>'
js = '''<script>{const A=''' + json.dumps(A["a"], separators=(",", ":")) + ''',R={Collier:1.05,Lee:1.35,Charlotte:1.45},$=n=>"$"+n.toLocaleString("en-US"),g=i=>document.getElementById(i);
const row=(l,v,s)=>`<div><small>${l}</small><b class="p">${v}</b>${s||""}</div>`;
const card=a=>{const h=a.house,c=a.condo,r=R[a.county],rg=x=>`<small><span>Usual range</span> ${$(x[0])} – ${$(x[2])}</small>`;return `<div class="card"><h3>${a.name}</h3><small>${a.county} County</small>${row("Typical house",$(h[1]),rg(h))}${c?row("Typical condo",$(c[1]),rg(c)):row("Typical condo","Few recent sales")}${row("Property tax, first year",r?"≈ "+$(Math.round(h[1]*r/1e4)*100):"Ask us")}<div><small>What you will find</small><p>${a.homes}</p></div><div style="margin-top:auto"><a href="/areas/${a.slug}/">See the area guide</a></div></div>`};
const draw=()=>{g("cmp").innerHTML=[...new Set([0,1,2].map(i=>g("c"+i).value))].map(s=>card(A.find(a=>a.slug===s))).join("")};[0,1,2].forEach(i=>g("c"+i).onchange=draw);draw();
g("lead").addEventListener("submit",async e=>{e.preventDefault();const b=e.target.querySelector("button[type=submit]"),ok=g("l-ok"),v=i=>g(i).value.trim();b.disabled=true;const a=A.find(x=>x.slug===v("l-area"));let es=false;try{es=localStorage.getItem("mg_lang")==="es"}catch(x){}
const sent=await window.MG_saveLead({name:v("l-name"),email:v("l-email"),phone:v("l-phone")||null,lead_type:"buyer",language:es?"Spanish":"English",timeline:v("l-when"),reason:[v("l-from")&&"Moving from: "+v("l-from"),v("l-note")].filter(Boolean).join(" · ")||null,source:"website /relocate",details:a?{city:a.county==="Collier"&&a.slug!=="marco-island"?"Naples":a.name,area:a.name}:{}});
ok.hidden=false;ok.textContent=sent?"Thank you! An agent for your area will contact you soon.":"Sorry, that did not send. Please call or text (239) 776-2393.";if(sent){e.target.reset();if(window.gtag)gtag("event","generate_lead",{form:"relocate"})}b.disabled=false})}</script>'''
U = "https://marinogroupswfl.com/relocate/"
ld = {"@context":"https://schema.org","@type":"Article","headline":"Moving to Southwest Florida","dateModified":date.today().isoformat(),"url":U,"publisher":{"@type":"RealEstateAgent","@id":"https://marinogroupswfl.com/#business","name":"Marino Group","url":"https://marinogroupswfl.com/"}}
pg = page("Moving to Southwest Florida: Areas, Prices, Taxes and Insurance | Marino Group","Moving to Naples, Fort Myers or Cape Coral? Compare area prices, the new 2027 homestead rule for new residents, flood insurance and how to buy from another state.",U,body,ld)
pg = pg.replace("</head>", css + "</head>", 1); i = pg.rindex('<script src="/js/app-back.js"'); j = pg.index('<script src="/js/leads.js"></script>') + len('<script src="/js/leads.js"></script>'); pg = pg[:j] + js + pg[j:]
open("relocate/index.html","w",encoding="utf-8").write(pg)
E_ = json.load(open("i18n/es.json",encoding="utf-8")); E_["dict"].update(ES); raw = open("i18n/es.json",encoding="utf-8").read()
json.dump(E_, open("i18n/es.json","w",encoding="utf-8"), ensure_ascii=False, separators=(",",":") if "\n" not in raw.strip() else None, indent=None if "\n" not in raw.strip() else 1)
s = open("sitemap.xml").read()
if "/relocate/<" not in s: open("sitemap.xml","w").write(s.replace("</urlset>", f"  <url><loc>{U}</loc></url>\n</urlset>"))
print("ok", len(ES), "phrases", [(a["name"], a["house"][1], a.get("condo",[0,0])[1]) for a in A["a"]])

# Same look as the rest of the website
import sys as _s; _s.path.insert(0, "scripts"); import look; look.apply()
