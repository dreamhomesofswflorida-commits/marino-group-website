"""Creates the extra area guides from the Golden Gate Estates page layout. Run once after editing, then run build_ai.py.
Each: slug, name, county, tagline, lead, why list, homes text, checks, tile line, nearby slugs. Text is "English|Spanish"."""
import json, re, os, html
os.chdir(os.path.dirname(os.path.abspath(__file__)) + "/..")
W="Well and septic, or city water and sewer|Pozo y fosa séptica, o agua y alcantarillado de la ciudad"
F="Flood zone, elevation and the cost of flood insurance|Zona de inundación, elevación y costo del seguro de inundación"
A=[
("east-naples","East Naples","Collier County","Close to downtown, gardens and golf|Cerca del centro, jardines y golf",
 "East Naples runs along Tamiami Trail East, minutes from downtown Naples. It is home to the Naples Botanical Garden, Sugden Regional Park and the Bayshore Arts District, with a wide mix of condos, golf communities and single-family streets.|East Naples se extiende a lo largo de Tamiami Trail East, a minutos del centro de Naples. Aquí están el Jardín Botánico de Naples, el parque Sugden y el distrito de arte de Bayshore, con una gran variedad de condominios, comunidades de golf y casas unifamiliares.",
 ["A short drive to Fifth Avenue South and the beaches|A poca distancia de Fifth Avenue South y las playas","Naples Botanical Garden and Sugden Regional Park|Jardín Botánico de Naples y parque Sugden","Bayshore Arts District restaurants and galleries|Restaurantes y galerías del distrito de arte de Bayshore","Easy road access to Marco Island|Fácil acceso por carretera a Marco Island"],
 "Condos and villas, golf communities, older single-family homes and newer gated neighborhoods.|Condominios y villas, comunidades de golf, casas unifamiliares de más años y vecindarios cerrados más nuevos.",
 ["HOA fees, condo reserves and rental rules|Cuotas de HOA, reservas del condominio y reglas de alquiler",F,"Age of the roof, windows and A/C on older homes|Edad del techo, las ventanas y el aire en casas de más años"],
 "Gardens, golf and quick access to downtown|Jardines, golf y acceso rápido al centro",["naples","marco-island"]),
("golden-gate-city","Golden Gate City","Collier County","Central, convenient and close to I-75|Céntrico, práctico y cerca de la I-75",
 "Golden Gate City sits just west of Collier Boulevard and south of I-75, about 20 minutes from the beach. Streets are laid out around freshwater canals, with schools, shops and a community center in the middle of it all.|Golden Gate City está al oeste de Collier Boulevard y al sur de la I-75, a unos 20 minutos de la playa. Las calles rodean canales de agua dulce, con escuelas, tiendas y un centro comunitario en el medio.",
 ["A central location with quick access to I-75|Ubicación céntrica con acceso rápido a la I-75","Many streets back up to freshwater canals|Muchas calles dan a canales de agua dulce","Most single-family streets have no HOA|La mayoría de las calles de casas unifamiliares no tienen HOA","Close to Paradise Coast Sports Complex|Cerca del complejo deportivo Paradise Coast"],
 "Single-family homes on city-size lots, duplexes and small multifamily buildings, and condos.|Casas unifamiliares en lotes de ciudad, dúplex y edificios multifamiliares pequeños, y condominios.",
 [W,"Any planned utility connection or assessment for the street|Cualquier conexión o cargo de servicios públicos planeado para la calle","Permits for additions, garages and converted rooms|Permisos de ampliaciones, garajes y cuartos convertidos",F],
 "Canal streets, duplexes and a central location|Calles con canales, dúplex y ubicación céntrica",["golden-gate-estates","naples"]),
("north-naples","North Naples","Collier County","Vanderbilt Beach, Mercato and golf|Vanderbilt Beach, Mercato y golf",
 "North Naples stretches from the Gulf beaches at Vanderbilt and Delnor-Wiggins Pass State Park inland past I-75. Mercato and the Waterside Shops area anchor the dining and shopping, and many of the area's best-known golf and gated communities are here.|North Naples va desde las playas del Golfo en Vanderbilt y el parque estatal Delnor-Wiggins Pass hasta más allá de la I-75. Mercato y la zona de Waterside Shops concentran restaurantes y tiendas, y aquí están muchas de las comunidades cerradas y de golf más conocidas.",
 ["Vanderbilt Beach and Delnor-Wiggins Pass State Park|Vanderbilt Beach y el parque estatal Delnor-Wiggins Pass","Dining and shopping at Mercato|Restaurantes y tiendas en Mercato","A large choice of golf and gated communities|Gran variedad de comunidades cerradas y de golf","Quick access to I-75 and RSW airport|Acceso rápido a la I-75 y al aeropuerto RSW"],
 "Gated golf communities, beach-area condos, single-family neighborhoods and newer homes east of I-75.|Comunidades de golf cerradas, condominios cerca de la playa, vecindarios unifamiliares y casas más nuevas al este de la I-75.",
 ["HOA, CDD and club membership costs|Costos de HOA, CDD y membresía del club","Condo reserves and building inspections for older buildings|Reservas e inspecciones en edificios de más años",F],
 "Beaches, Mercato and gated communities|Playas, Mercato y comunidades cerradas",["naples","bonita-springs"]),
("ave-maria","Ave Maria","Collier County","A planned town with new construction|Un pueblo planificado con construcción nueva",
 "Ave Maria is a master-planned town in eastern Collier County, built around Ave Maria University and a walkable town center. Several builders sell new homes here, with parks, trails, a water park and golf in town.|Ave Maria es un pueblo planificado en el este del condado de Collier, construido alrededor de la Universidad Ave Maria y un centro peatonal. Varios constructores venden casas nuevas, con parques, senderos, parque acuático y golf en el mismo pueblo.",
 ["New homes from several builders|Casas nuevas de varios constructores","A walkable town center with shops and restaurants|Centro peatonal con tiendas y restaurantes","Parks, trails, a water park and golf|Parques, senderos, parque acuático y golf","More space for the price than the coast|Más espacio por el precio que en la costa"],
 "New and recent single-family homes, attached villas and condos in planned neighborhoods.|Casas unifamiliares nuevas y recientes, villas y condominios en vecindarios planificados.",
 ["HOA fees and the town's special district charges on the tax bill|Cuotas de HOA y cargos del distrito especial en la factura de impuestos","What the builder includes, and the warranty|Qué incluye el constructor y la garantía","Drive time to work, the coast and the airport|Tiempo de viaje al trabajo, la costa y el aeropuerto"],
 "New homes around a walkable town center|Casas nuevas alrededor de un centro peatonal",["golden-gate-estates","immokalee"]),
("immokalee","Immokalee","Collier County","Land, value and room to grow|Terrenos, buen precio y espacio",
 "Immokalee is in northeastern Collier County, about 45 minutes from the coast. It is one of Florida's best-known farming areas, with Lake Trafford, a regional airport and the Seminole Casino Hotel close by.|Immokalee está en el noreste del condado de Collier, a unos 45 minutos de la costa. Es una de las zonas agrícolas más conocidas de Florida, con el lago Trafford, un aeropuerto regional y el Seminole Casino Hotel cerca.",
 ["Lower prices than coastal Collier County|Precios más bajos que en la costa de Collier","Land and acreage|Terrenos y lotes grandes","Fishing and airboats at Lake Trafford|Pesca y botes de aire en el lago Trafford","New building activity in and around town|Nuevas construcciones en el pueblo y sus alrededores"],
 "Single-family homes, new builds, manufactured homes, small multifamily buildings and vacant land.|Casas unifamiliares, construcción nueva, casas prefabricadas, edificios multifamiliares pequeños y terrenos.",
 ["Zoning and what you can build on the lot|Zonificación y qué se puede construir en el lote",W,"Permits for additions and other structures|Permisos de ampliaciones y otras estructuras","Loan rules for manufactured homes|Reglas de préstamo para casas prefabricadas"],
 "Land, new builds and lower prices|Terrenos, casas nuevas y precios más bajos",["ave-maria","lehigh-acres"]),
("fort-myers-beach","Fort Myers Beach","Lee County","Island living on Estero Island|Vida de isla en Estero Island",
 "Fort Myers Beach covers the seven miles of Estero Island, with Gulf beach on one side and Estero Bay on the other. Hurricane Ian hit the island hard in September 2022, and many homes, shops and resorts have been rebuilt or are being rebuilt to newer standards.|Fort Myers Beach ocupa las siete millas de Estero Island, con playa del Golfo a un lado y Estero Bay al otro. El huracán Ian golpeó fuerte la isla en septiembre de 2022, y muchas casas, tiendas y hoteles se han reconstruido o se están reconstruyendo con normas más nuevas.",
 ["Gulf beach and bay on the same island|Playa del Golfo y bahía en la misma isla","Canal homes with boat access|Casas en canales con acceso para botes","Lovers Key State Park next door|El parque estatal Lovers Key al lado","New homes built to current codes|Casas nuevas construidas con las normas actuales"],
 "Gulf-front and bay condos, canal homes, elevated new construction and vacant lots.|Condominios frente al Golfo y la bahía, casas en canales, construcción nueva elevada y terrenos.",
 ["Storm damage history, repairs and permits|Historial de daños por tormentas, reparaciones y permisos","Elevation, and limits on repairing older homes in a flood zone|Elevación y límites para reparar casas viejas en zona de inundación","Flood and wind insurance quotes before you make an offer|Cotizaciones de seguro de inundación y viento antes de hacer una oferta","Short-term rental rules|Reglas de alquiler a corto plazo"],
 "Seven miles of Gulf beach on Estero Island|Siete millas de playa en Estero Island",["fort-myers","sanibel-captiva"]),
("sanibel-captiva","Sanibel and Captiva","Lee County","Shelling beaches and quiet island streets|Playas de conchas y calles tranquilas",
 "Sanibel and Captiva are barrier islands connected to Fort Myers by the Sanibel Causeway. They are known for shelling, miles of shared-use paths and the J.N. \"Ding\" Darling National Wildlife Refuge, with low buildings and strict limits on growth.|Sanibel y Captiva son islas de barrera conectadas a Fort Myers por el Sanibel Causeway. Son conocidas por sus conchas, sus millas de senderos y el refugio de vida silvestre J.N. \"Ding\" Darling, con edificios bajos y límites estrictos al crecimiento.",
 ["Some of the best shelling in the country|Algunas de las mejores playas de conchas del país","Miles of paths for walking and biking|Millas de senderos para caminar y andar en bicicleta","A large wildlife refuge on the island|Un gran refugio de vida silvestre en la isla","Low-rise buildings and little traffic from new development|Edificios bajos y poco desarrollo nuevo"],
 "Single-family homes, canal and Gulf-front properties, and low-rise condos.|Casas unifamiliares, propiedades en canales y frente al Golfo, y condominios de pocos pisos.",
 ["Hurricane Ian repairs, permits and any open work|Reparaciones del huracán Ian, permisos y trabajos abiertos","City rules on building, clearing land and rentals|Reglas de la ciudad para construir, limpiar terreno y alquilar","Flood and wind insurance quotes|Cotizaciones de seguro de inundación y viento","Causeway tolls and drive time to the mainland|Peajes del puente y tiempo de viaje a tierra firme"],
 "Barrier islands known for shelling and wildlife|Islas conocidas por sus conchas y vida silvestre",["fort-myers","fort-myers-beach"]),
("north-fort-myers","North Fort Myers","Lee County","River views and more land|Vistas al río y más terreno",
 "North Fort Myers sits on the north bank of the Caloosahatchee River, a short bridge ride from downtown Fort Myers. You will find riverfront homes, acreage and many manufactured-home communities.|North Fort Myers está en la orilla norte del río Caloosahatchee, a un corto puente del centro de Fort Myers. Hay casas frente al río, lotes grandes y muchas comunidades de casas prefabricadas.",
 ["Minutes from downtown Fort Myers|A minutos del centro de Fort Myers","River and creek access for boaters|Acceso al río y arroyos para botes","Acreage and rural streets to the north|Lotes grandes y calles rurales hacia el norte","A wide range of prices|Una amplia gama de precios"],
 "Riverfront and creek homes, single-family homes on larger lots, manufactured homes and condos.|Casas frente al río y arroyos, casas en lotes más grandes, casas prefabricadas y condominios.",
 ["For a manufactured home, whether you own or rent the land|En casas prefabricadas, si el terreno es propio o alquilado",W,F,"Bridge clearance for your boat|Altura de los puentes para su bote"],
 "Riverfront homes, acreage and value|Casas frente al río, terreno y buen precio",["fort-myers","cape-coral"]),
("babcock-ranch","Babcock Ranch","Charlotte and Lee counties","A new town powered by solar|Un pueblo nuevo con energía solar",
 "Babcock Ranch is a new town northeast of Fort Myers, planned around lakes, trails and a large solar energy center. Several builders sell homes here, with a downtown area, schools and shops inside the community.|Babcock Ranch es un pueblo nuevo al noreste de Fort Myers, planificado alrededor de lagos, senderos y un gran centro de energía solar. Varios constructores venden casas aquí, con centro, escuelas y tiendas dentro de la comunidad.",
 ["New homes from several builders|Casas nuevas de varios constructores","Miles of trails and many lakes|Millas de senderos y muchos lagos","A solar energy center next to town|Un centro de energía solar junto al pueblo","Shops and schools inside the community|Tiendas y escuelas dentro de la comunidad"],
 "New single-family homes, villas and townhomes in planned neighborhoods.|Casas unifamiliares nuevas, villas y casas adosadas en vecindarios planificados.",
 ["HOA and special district charges on the tax bill|Cuotas de HOA y cargos del distrito especial en la factura de impuestos","What the builder includes, and the warranty|Qué incluye el constructor y la garantía","Drive time to work, the beach and the airport|Tiempo de viaje al trabajo, la playa y el aeropuerto"],
 "New homes, lakes and trails|Casas nuevas, lagos y senderos",["punta-gorda","fort-myers"]),
("englewood","Englewood","Charlotte and Sarasota counties","Old Florida beaches and Lemon Bay|Playas de la vieja Florida y Lemon Bay",
 "Englewood sits on Lemon Bay, across from the beaches of Manasota Key. It has a small historic downtown on Dearborn Street, boat ramps and a relaxed, old-Florida feel.|Englewood está en Lemon Bay, frente a las playas de Manasota Key. Tiene un pequeño centro histórico en Dearborn Street, rampas para botes y un ambiente relajado de la vieja Florida.",
 ["Gulf beaches on Manasota Key|Playas del Golfo en Manasota Key","Boating and fishing on Lemon Bay|Botes y pesca en Lemon Bay","Shops and restaurants on Dearborn Street|Tiendas y restaurantes en Dearborn Street","Smaller-town pace|Ritmo de pueblo pequeño"],
 "Single-family homes, canal homes, manufactured homes, beach condos and vacant lots.|Casas unifamiliares, casas en canales, casas prefabricadas, condominios de playa y terrenos.",
 ["Which county the home is in, for taxes and permits|En qué condado está la casa, por impuestos y permisos",W,F,"Storm repairs and permits near the beach|Reparaciones por tormentas y permisos cerca de la playa"],
 "Beaches, boating and a small downtown|Playas, botes y un centro pequeño",["port-charlotte","north-port"]),
("labelle","LaBelle","Hendry County","Country homes on the Caloosahatchee|Casas de campo junto al Caloosahatchee",
 "LaBelle is the seat of Hendry County, on the Caloosahatchee River about 30 miles east of Fort Myers. It is known for live oaks, ranch land and the Swamp Cabbage Festival each winter.|LaBelle es la cabecera del condado de Hendry, junto al río Caloosahatchee, a unas 30 millas al este de Fort Myers. Es conocida por sus robles, sus ranchos y el Swamp Cabbage Festival de cada invierno.",
 ["Acreage, horses and country living|Lotes grandes, caballos y vida de campo","Boat access to the Caloosahatchee River|Acceso en bote al río Caloosahatchee","Lower prices than the coast|Precios más bajos que en la costa","A small historic downtown|Un pequeño centro histórico"],
 "Homes on acreage, new builds, manufactured homes, riverfront property and vacant land.|Casas en lotes grandes, construcción nueva, casas prefabricadas, propiedades junto al río y terrenos.",
 [W,"Zoning for animals, workshops and extra buildings|Zonificación para animales, talleres y otras estructuras","Road access and who maintains the road|Acceso por carretera y quién le da mantenimiento",F],
 "Acreage, ranch land and the river|Terrenos, ranchos y el río",["lehigh-acres","clewiston"]),
("clewiston","Clewiston","Hendry County","On the shore of Lake Okeechobee|A la orilla del lago Okeechobee",
 "Clewiston is on the southwest shore of Lake Okeechobee, in Hendry County. It is known for bass fishing, sugar cane and its nickname, \"America's Sweetest Town,\" and sits about halfway between Fort Myers and West Palm Beach.|Clewiston está en la orilla suroeste del lago Okeechobee, en el condado de Hendry. Es conocida por la pesca de lobina, la caña de azúcar y su apodo, \"America's Sweetest Town\", y queda más o menos a mitad de camino entre Fort Myers y West Palm Beach.",
 ["Bass fishing and boating on Lake Okeechobee|Pesca de lobina y botes en el lago Okeechobee","Land and homes at lower prices than the coast|Terrenos y casas a precios más bajos que en la costa","Trails on top of the lake dike|Senderos sobre el dique del lago","A base between both coasts|Un punto entre las dos costas"],
 "Single-family homes, manufactured homes, acreage and vacant land.|Casas unifamiliares, casas prefabricadas, lotes grandes y terrenos.",
 [W,"Zoning and what you can build on the lot|Zonificación y qué se puede construir en el lote",F,"Loan rules for manufactured homes|Reglas de préstamo para casas prefabricadas"],
 "Lake Okeechobee, land and lower prices|Lago Okeechobee, terrenos y precios más bajos",["labelle","lehigh-acres"]),
]
i = json.load(open("i18n/es.json", encoding="utf-8")); D = i["dict"]
CO = {"Charlotte and Lee counties": "Condados de Charlotte y Lee", "Charlotte and Sarasota counties": "Condados de Charlotte y Sarasota", "Hendry County": "Condado de Hendry"}; D.update(CO)
def e(s): a, b = s.split("|"); D[a] = b; return html.escape(a, False)
NAME = {"naples":"Naples","marco-island":"Marco Island","golden-gate-estates":"Golden Gate Estates","bonita-springs":"Bonita Springs","lehigh-acres":"Lehigh Acres","fort-myers":"Fort Myers","cape-coral":"Cape Coral","punta-gorda":"Punta Gorda","port-charlotte":"Port Charlotte","north-port":"North Port"}
idx = open("areas/index.html", encoding="utf-8").read()
TILE = dict((m.group(1), m.group(0)) for m in re.finditer(r'<a class="tile" href="/areas/([a-z-]+)/">.*?</a>', idx))
for a in A: TILE[a[0]] = f'<a class="tile" href="/areas/{a[0]}/"><small>{a[2]}</small><h3>{a[1]}</h3><p>{e(a[8])}</p><span class="go">Read the guide →</span></a>'
src = open("areas/golden-gate-estates/index.html", encoding="utf-8").read()
src = re.sub(r"<!--ai-faq-->.*?<!--/ai-faq-->\n?", "", src, flags=re.S); src = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n?', "", src)
li = lambda L: "".join(f"<li>{e(x)}</li>" for x in L)
for slug, n, co, tag, lead, why, homes, chk, tile, near in A:
    t = src; county_ld = co
    head = f'''<section class="pagehead"><div class="wrap">
  <div class="crumbs"><a href="/">Home</a> / <a href="/areas/">Areas</a> / {n}</div>
  <p class="lead" style="margin-top:14px;font-size:16px"><span>{co}</span> · <span>{e(tag)}</span></p>
  <h1>Living in {n}</h1>
  <p class="lead">{e(lead)}</p>
  <div class="ctas"><a class="btn btn-gold" href="/homes/">Search Homes</a><a class="btn btn-ghost" href="/sell/">What's my home worth?</a></div></div></section>
<section><div class="wrap two">
  <div class="card"><h2 style="font-size:28px">Why people love {n}</h2><ul class="ticks">{li(why)}</ul></div>
  <div class="card"><h2 style="font-size:28px">What you'll find</h2><p style="margin-top:14px;color:var(--muted)">{e(homes)}</p>
    <h3 style="margin-top:22px;font-size:18px">Check before you buy</h3><ul class="ticks">{li(chk)}</ul></div>
</div></section>
'''
    x, y = t.index('<section class="pagehead'), t.index('<section class="mg-market"'); z = t.index("</section>", y) + 11
    t = t[:x] + head + t[z:]
    help_ = f"Tell us what you're looking for in {n} and we'll send you matching homes, or a free market value if you're thinking of selling."
    D[help_] = f"Díganos qué busca en {n} y le enviaremos casas que coincidan, o un valor de mercado gratis si piensa vender."
    t = re.sub(r"Our team works Golden Gate Estates every week\.[^<]*", lambda m: help_, t)
    k = t.index('<div class="grid3"', t.index('id="lead"')); k2 = t.index("</div></div></section>", k)
    t = t[:k] + '<div class="grid3" style="margin-top:14px">' + "".join(TILE[s] for s in near) + "\n" + t[k2:]
    t = t.replace('"name": "Collier County, FL"', f'"name": "{co}, FL"', 1)
    t = re.sub(r"golden-gate-estates(?=/\"( |>|\)|$))", lambda m: m.group(0), t)
    hd, bd = t.split("</head>", 1); hd = hd.replace("golden-gate-estates", slug).replace("Golden Gate Estates", n)
    f = bd.index('<a href="/areas/naples/">Naples</a><a href="/areas/golden-gate-estates/">')
    # page text and form use this area's name; the nearby tiles and footer keep theirs
    def nm(s): return re.sub(r"Golden Gate Estates(?!</h3>|</a>)", n, s)
    bd = nm(bd[:f]) + bd[f:f+600] + nm(bd[f+600:])
    title = f"Real Estate Agent in {n}, FL | Jorge Marino, Realtor® | Homes for Sale"; ds = f"Buying or selling in {n}, Florida? Jorge Marino, Realtor®, and the Marino Group team help you with homes, prices and what to check before you buy. (239) 776-2393."
    hd = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", hd); hd = re.sub(r'(og:title" content=")[^"]*', lambda m: m.group(1) + title, hd)
    for q in ('name="description"', 'property="og:description"'): hd = re.sub(r'(<meta %s content=")[^"]*' % q, lambda m: m.group(1) + ds, hd)
    D[title] = f"Agente de bienes raíces en {n}, FL | Casas en venta | Marino Group"
    for v, w in (("Buy","Comprar"),("Sell","Vender"),("Build","Construir"),("Rent","Alquilar")): D[f"{v} in {n}"] = f"{w} en {n}"
    D[f"Why people love {n}"] = f"Por qué a la gente le encanta {n}"; D[f"Buying or selling in {n}?"] = f"¿Comprando o vendiendo en {n}?"
    os.makedirs("areas/" + slug, exist_ok=True); open(f"areas/{slug}/index.html", "w", encoding="utf-8").write(hd + "</head>" + bd)
json.dump(i, open("i18n/es.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
json.dump([(a[0], a[1], a[2]) for a in A], open("/tmp/new_areas.json", "w"))
open("/tmp/tiles.json", "w").write(json.dumps({a[0]: TILE[a[0]] for a in A}))

# Same look as the rest of the website
import sys as _s; _s.path.insert(0, "scripts"); import look; look.apply()
