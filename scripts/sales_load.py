"""Load recent home sales (public county records via the Florida statewide parcel service) for the
automatic CMA. Writes scripts/out/sales_<county>.json and, when INGEST_SALES_KEY is set, pushes the rows
to Supabase through the ingest_sales RPC.

usage: python3 scripts/sales_load.py collier|lee|charlotte [since_year]
"""
import json, os, re, sys, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

FL = "https://services9.arcgis.com/Gh9awoU677aKree0/arcgis/rest/services/Florida_Statewide_Cadastral/FeatureServer/0/query"
COUNTIES = {"collier": (21, "Collier"), "lee": (46, "Lee"), "charlotte": (18, "Charlotte")}
USES = ("001", "004")  # single family, condominium
FIELDS = "OBJECTID,PARCEL_ID,PHY_ADDR1,PHY_ADDR2,PHY_CITY,PHY_ZIPCD,DOR_UC,SALE_PRC1,SALE_YR1,SALE_MO1,QUAL_CD1,NBRHD_CD,TOT_LVG_AR,ACT_YR_BLT,LND_SQFOOT"
HERE = os.path.dirname(os.path.abspath(__file__))


def get(params, tries=6, timeout=150):
    data = urllib.parse.urlencode(params).encode()
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(FL, data=data), timeout=timeout) as r:
                j = json.load(r)
            if "error" in j:
                raise Exception(str(j["error"])[:200])
            return j
        except Exception as e:
            print("retry", i, e, flush=True)
            time.sleep(4 * (i + 1))
    raise Exception("failed " + str(params.get("where"))[:120])


def norm(s):
    return re.sub(r"\s+", " ", (s or "").upper().strip())


def sold_rows(co, uc, since):
    """Page through every parcel of one use code (no geometry: fast) and keep recent qualified sales."""
    out, last = [], 0
    while True:
        j = get({"where": f"CO_NO={co} AND DOR_UC='{uc}' AND OBJECTID>{last}", "outFields": FIELDS,
                 "returnGeometry": "false", "orderByFields": "OBJECTID", "resultRecordCount": 2000, "f": "json"})
        feats = j.get("features", [])
        if not feats:
            break
        for f in feats:
            a = f["attributes"]
            last = max(last, a["OBJECTID"])
            yr, price = a.get("SALE_YR1") or 0, a.get("SALE_PRC1") or 0
            if yr >= since and price >= 50000 and (a.get("QUAL_CD1") or "") == "01" and (a.get("TOT_LVG_AR") or 0) >= 400:
                out.append(a)
        print(co, uc, last, len(out), flush=True)
        if len(feats) < 2000 and not j.get("exceededTransferLimit"):
            break
    return out


def centroids(ids):
    j = get({"where": "OBJECTID IN (" + ",".join(map(str, ids)) + ")", "outFields": "OBJECTID", "returnGeometry": "false",
             "returnCentroid": "true", "outSR": "4326", "geometryPrecision": "5", "f": "json"}, timeout=170)
    return {f["attributes"]["OBJECTID"]: f.get("centroid") for f in j.get("features", [])}


def run(name, since):
    co, county = COUNTIES[name]
    rows = []
    for uc in USES:
        rows += sold_rows(co, uc, since)
    ids = [r["OBJECTID"] for r in rows]
    chunks = [ids[i:i + 100] for i in range(0, len(ids), 100)]
    cen = {}
    with ThreadPoolExecutor(6) as ex:
        for i, part in enumerate(ex.map(centroids, chunks)):
            cen.update(part)
            if i % 10 == 0:
                print("centroids", i, len(chunks), flush=True)
    out = []
    for a in rows:
        c = cen.get(a["OBJECTID"])
        if not c:
            continue
        addr = norm(a.get("PHY_ADDR1"))
        if not addr or not addr[0].isdigit():
            continue
        out.append({"pid": a["PARCEL_ID"], "co": county, "a": addr, "u": norm(a.get("PHY_ADDR2")), "c": norm(a.get("PHY_CITY")),
                    "z": str(int(a["PHY_ZIPCD"]))[:5] if a.get("PHY_ZIPCD") else "", "dor": a["DOR_UC"],
                    "s": int(a.get("TOT_LVG_AR") or 0), "y": int(a.get("ACT_YR_BLT") or 0), "lot": int(a.get("LND_SQFOOT") or 0),
                    "p": int(a["SALE_PRC1"]), "d": f"{int(a['SALE_YR1'])}-{int(a.get('SALE_MO1') or 1):02d}-15",
                    "nb": a.get("NBRHD_CD") or "", "lat": round(c["y"], 6), "lon": round(c["x"], 6)})
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    json.dump(out, open(os.path.join(HERE, "out", f"sales_{name}.json"), "w"))
    print("DONE", name, len(out), flush=True)
    return out


def push(rows):
    key = os.environ.get("INGEST_SALES_KEY")
    if not key:
        return 0
    cfg = open(os.path.join(HERE, "..", "js", "config.js")).read()
    url = re.search(r'SUPABASE_URL\s*:\s*"([^"]+)"', cfg).group(1) + "/rest/v1/rpc/ingest_sales"
    ak = re.search(r'SUPABASE_ANON_KEY\s*:\s*"([^"]+)"', cfg).group(1)
    n = 0
    for i in range(0, len(rows), 1000):
        body = json.dumps({"p_key": key, "p_rows": rows[i:i + 1000]}).encode()
        req = urllib.request.Request(url, data=body, headers={"apikey": ak, "Authorization": "Bearer " + ak, "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=120) as r:
            n += int(r.read())
    print("pushed", n, flush=True)
    return n


if __name__ == "__main__":
    name = sys.argv[1]
    since = int(sys.argv[2]) if len(sys.argv) > 2 else time.gmtime().tm_year - 2
    rows = run(name, since) if not os.environ.get("PUSH_ONLY") else json.load(open(os.path.join(HERE, "out", f"sales_{name}.json")))
    push(rows)
