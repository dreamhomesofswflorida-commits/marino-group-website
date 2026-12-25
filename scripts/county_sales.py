"""Recent recorded home and lot sales from each Southwest Florida county's own public files.
Lee, Charlotte, Sarasota: property appraiser data (updated daily). Collier: county map server.
Hendry, Glades, DeSoto: state copy of the county rolls (a few months behind).
No owner names or mailing addresses are read into the output.

usage: python3 scripts/county_sales.py [since YYYY-MM-DD] [county ...]
Writes county_sales_<county>.json in OUT_DIR (default /tmp) and, when COUNTY_SALES_KEY is set, saves the rows
through the ingest_county_sales RPC.
"""
import csv, datetime as dt, io, json, os, re, sys, time, urllib.parse, urllib.request, zipfile

csv.field_size_limit(10**9)
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("OUT_DIR", "/tmp")
LEE = "https://services2.arcgis.com/LvWGAAhHwbCJ2GMP/ArcGIS/rest/services/Lee_County_Parcels/FeatureServer/0/query"
COL = "https://gmdcmgis.colliercountyfl.gov/server/rest/services/Parcels/MapServer/0/query"
FL = "https://services9.arcgis.com/Gh9awoU677aKree0/arcgis/rest/services/Florida_Statewide_Cadastral/FeatureServer/0/query"
UA = {"User-Agent": "Mozilla/5.0 (Marino Group home value research; dhomeswfl.com)"}
sp = lambda s: re.sub(r"\s+", " ", str(s if s is not None else "")).strip().upper()
iv = lambda v: int(str(v if v is not None else 0).strip() or 0)
num = lambda v: (lambda f: None if not f or f <= 0 else (int(f) if f == int(f) else round(f, 2)))(float(str(v).replace(",", "") or 0) if v not in (None, "") else 0)


def q(url, p, tries=5, timeout=150):
    body = urllib.parse.urlencode({**p, "f": "json"}).encode()
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body, headers=UA), timeout=timeout) as r:
                j = json.load(r)
            if "error" in j: raise Exception(str(j["error"])[:200])
            return j
        except Exception as e:
            err = e; print("retry", i, str(e)[:120], flush=True); time.sleep(4 * (i + 1))
    raise err


def grab(url):
    with urllib.request.urlopen(urllib.request.Request(url.replace(" ", "%20"), headers=UA), timeout=400) as r: return r.read()


def page(url, p, size):
    off = 0
    while True:
        f = q(url, {**p, "resultOffset": off, "resultRecordCount": size}).get("features", [])
        yield from f
        off += len(f)
        if len(f) < size: return
        print("  ", off, flush=True)


def row(co, pid, a, u, c, z, use, d, p, qual, vac, sf=None, yr=None, bd=None, ba=None, ac=None, pool=None, wf=None, lat=None, lon=None):
    return dict(co=co, pid=str(pid).strip(), a=sp(a), u=sp(u), c=sp(c), z=str(z or "")[:5], use=use, d=d, p=int(p), q=qual, vac=vac, sf=num(sf), yr=num(yr),
                bd=num(bd), ba=num(ba), ac=round(ac, 3) if ac else None, pool=pool, wf=wf, lat=lat, lon=lon)


def lee(since):
    use = {"00": "land", "01": "sf", "02": "mobile", "04": "condo", "08": "multi"}
    f = "FOLIOID,DORCODE,SITEADDR,SITEUNIT,SITECITY,SITEZIP,BEDROOMS,BATHROOMS,POOL,SEAWALL,LANDUSEDES,HEATEDAREA,MINBUILTY,GISACRES,S_1DATE,S_1AMOUNT,S_1TC,S_1VI,LONGITUDE,LATITUDE"
    for x in page(LEE, {"where": f"S_1DATE>=timestamp '{since} 00:00:00' AND S_1AMOUNT>=5000 AND DORCODE IN ('00','01','02','04','08')", "outFields": f, "returnGeometry": "false", "orderByFields": "OBJECTID"}, 2000):
        a = x["attributes"]; d = dt.datetime.fromtimestamp(a["S_1DATE"] / 1000, dt.timezone.utc).date().isoformat()
        yield row("Lee", a["FOLIOID"], a["SITEADDR"], a["SITEUNIT"], a["SITECITY"], a["SITEZIP"], use[a["DORCODE"]], d, a["S_1AMOUNT"], a["S_1TC"] in ("01", "02", "03", "04"), a["S_1VI"] == "V",
                  a["HEATEDAREA"], a["MINBUILTY"], a["BEDROOMS"], a["BATHROOMS"], a["GISACRES"], a["POOL"] == "Y", a["SEAWALL"] == "Y" or bool(re.search("CANAL|LAKE|GULF|RIVER|BAY|WATER", a["LANDUSEDES"] or "")), a["LATITUDE"], a["LONGITUDE"])


def collier(since):
    use = {0: "land", 1: "sf", 2: "mobile", 4: "condo", 8: "multi"}; s = since.replace("-", "")
    f = "ParcelId,UseCode,SiteStreetAddress,SiteUnit,SiteCity,SiteZipCode,TotalAcres,Sale1Date,Sale1Amount"
    for x in page(COL, {"where": f"Sale1Date>={s} AND Sale1Amount>=5000 AND UseCode IN (0,1,2,4,8)", "outFields": f, "returnGeometry": "true", "outSR": 4326, "geometryPrecision": 5, "maxAllowableOffset": 0.002, "orderByFields": "OBJECTID"}, 1000):
        a = x["attributes"]; r = ((x.get("geometry") or {}).get("rings") or [[]])[0]; n = len(r) or 1; d = str(a["Sale1Date"])
        if not re.match(r"^20\d\d[01]\d[0-3]\d$", d): continue
        yield row("Collier", a["ParcelId"], a["SiteStreetAddress"], a["SiteUnit"], a["SiteCity"], a["SiteZipCode"], use[a["UseCode"]], f"{d[:4]}-{d[4:6]}-{d[6:]}", a["Sale1Amount"], None, a["UseCode"] == 0,
                  ac=None if a["UseCode"] == 4 else a["TotalAcres"], lat=round(sum(p[1] for p in r) / n, 5) if r else None, lon=round(sum(p[0] for p in r) / n, 5) if r else None)


def charlotte(since):
    page_ = grab("https://www.ccappraiser.com/Downloads.aspx").decode("utf8", "ignore")
    z = zipfile.ZipFile(io.BytesIO(grab("https://www.ccappraiser.com" + re.search(r'href="(/downloads/charlotte\.zip[^"]*)"', page_, re.I).group(1))))
    use = {"00": "land", "01": "sf", "02": "mobile", "04": "condo", "08": "multi"}
    rd = csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), "latin-1", newline=""), delimiter="|", quoting=csv.QUOTE_NONE)
    for a in rd:
        m = re.match(r"^(\d\d)/(\d\d)/(\d{4})$", (a.get("SaleDate") or "").strip()); lu = (a.get("landuse") or "").strip()[:2]
        if not m or lu not in use: continue
        d = f"{m[3]}-{m[1]}-{m[2]}"; p = num(a["SalePrice"]) or 0
        if d < since or p < 5000: continue
        yield row("Charlotte", a["account"], a["streetnumber"] + " " + a["streetname"], "", "", a["padZip"], use[lu], d, p, a["SaleCode"].strip() in ("01", "02", "03", "04"), a["SaleVacantorImproved"].strip() == "V",
                  a["livingarea"], a["yearbuilt"], pool=a["haspool"].strip() == "True", wf=(a["waterfront"] or "").strip() == "True")


def sarasota(since):
    z = zipfile.ZipFile(io.BytesIO(grab("https://www.sarasotapropertyappraiser.gov/downloads/SCPA_Parcels_Sales_CSV.zip")))
    use = {"00": "land", "01": "sf", "02": "mobile", "04": "condo", "08": "multi"}
    for a in csv.DictReader(io.TextIOWrapper(z.open("Parcel_Sales_CSV/Sarasota.csv"), "latin-1", newline="")):
        d = (a.get("SALE_DATE") or "")[:10]; lu = (a.get("STCD") or "").strip()[:2]; p = num(a.get("SALE_AMT") or 0) or 0
        m = re.match(r"^(\d\d?)/(\d\d?)/(\d{4})", d)
        if m: d = f"{m[3]}-{int(m[1]):02d}-{int(m[2]):02d}"
        if lu not in use or not re.match(r"^20\d\d-", d) or d < since or p < 5000: continue
        yield row("Sarasota", a["ACCOUNT"], " ".join([a["LOCN"], a["LOCS"], a["LOCD"]]), a["UNIT"], a["LOCCITY"], a["LOCZIP"].strip(), use[lu], d, p, a["QUAL_CODE"].strip() in ("01", "02", "03", "04"), lu == "00",
                  a["LIVING"], a["YRBL"], a["BEDR"], (num(a["BATH"]) or 0) + .5 * (num(a["HALFBATH"]) or 0), (num(a["LSQFT"]) or 0) / 43560 if lu != "04" else None, a["POOL"].strip().upper() not in ("", "0", "N", "NO"), None)


def state(name, no):
    def run(since):
        use = {"000": "land", "001": "sf", "002": "mobile", "004": "condo", "008": "multi"}; last = 0
        f = "OBJECTID,PARCEL_ID,PHY_ADDR1,PHY_ADDR2,PHY_CITY,PHY_ZIPCD,DOR_UC,SALE_PRC1,SALE_YR1,SALE_MO1,QUAL_CD1,VI_CD1,TOT_LVG_AR,ACT_YR_BLT,LND_SQFOOT"
        while True:
            j = q(FL, {"where": f"CO_NO={no} AND OBJECTID>{last}", "outFields": f, "returnGeometry": "false", "orderByFields": "OBJECTID", "resultRecordCount": 2000})
            for x in j["features"]:
                a = x["attributes"]; last = max(last, a["OBJECTID"]); d = f"{iv(a['SALE_YR1'])}-{iv(a['SALE_MO1']) or 1:02d}-15"
                if a["DOR_UC"] in use and d >= since and (a["SALE_PRC1"] or 0) >= 5000:
                    yield row(name, a["PARCEL_ID"], a["PHY_ADDR1"], a["PHY_ADDR2"], a["PHY_CITY"], iv(a["PHY_ZIPCD"]) or "", use[a["DOR_UC"]], d, a["SALE_PRC1"], a["QUAL_CD1"] in ("01", "02", "03", "04"), a["VI_CD1"] == "V", a["TOT_LVG_AR"], a["ACT_YR_BLT"], ac=(a["LND_SQFOOT"] or 0) / 43560)
            if len(j["features"]) < 2000 and not j.get("exceededTransferLimit"): return
    return run


SRC = {"lee": lee, "collier": collier, "charlotte": charlotte, "sarasota": sarasota, "hendry": state("Hendry", 36), "glades": state("Glades", 32), "desoto": state("DeSoto", 24)}


def push(rows):
    key = os.environ.get("COUNTY_SALES_KEY")
    if not key: return 0
    cfg = open(os.path.join(HERE, "..", "js", "config.js")).read(); g = lambda k: re.search(k + r'\s*:\s*"([^"]+)"', cfg).group(1); n = 0
    for i in range(0, len(rows), 1500):
        body = json.dumps({"p_key": key, "p_rows": rows[i:i + 1500]}).encode()
        for t in range(4):
            try:
                with urllib.request.urlopen(urllib.request.Request(g("SUPABASE_URL") + "/rest/v1/rpc/ingest_county_sales", data=body, headers={"apikey": g("SUPABASE_ANON_KEY"), "Authorization": "Bearer " + g("SUPABASE_ANON_KEY"), "Content-Type": "application/json"}), timeout=120) as r: n += int(r.read()); break
            except Exception as e:
                print("save retry", t, str(e)[:120], getattr(e, "read", lambda: b"")()[:200], flush=True); time.sleep(4)
    return n


if __name__ == "__main__":
    a = sys.argv[1:]; since = a.pop(0) if a and re.match(r"\d{4}-", a[0]) else (dt.date.today() - dt.timedelta(days=60)).isoformat()
    for name in a or SRC:
        try:
            today = dt.date.today().isoformat(); rows = [r for r in SRC[name](since) if r["a"] and re.match(r"\d", r["a"]) and not r["a"].startswith("0 ") and r["d"] <= today]
            if name == "collier":  # no sale codes there: several parcels on one deed is not a home sale
                k = lambda r: (r["d"], r["p"]); seen = {}
                for r in rows: seen[k(r)] = seen.get(k(r), 0) + 1
                for r in rows: r["q"] = False if seen[k(r)] > 2 and r["p"] > 1000000 or seen[k(r)] > 4 else None
            json.dump(rows, open(os.path.join(OUT, f"county_sales_{name}.json"), "w")); print("DONE", name, len(rows), "latest", max((r["d"] for r in rows), default=None), "saved", push(rows), flush=True)
        except Exception as e: print("FAILED", name, str(e)[:200], flush=True)
