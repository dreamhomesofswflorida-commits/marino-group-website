// Run inside a logged-in ShowingTime tab (setup-sso.showingtime.com). Reads every listing's activity report and
// leaves the results as JSON on the page; the portal records only what is new.
(async () => {
  const toISO = s => { const m = s.match(/(\d\d)\/(\d\d)\/(\d{4})\s+(\d+):(\d\d)\s*(AM|PM)/);
    if (!m) { const d = s.match(/(\d\d)\/(\d\d)\/(\d{4})/); return d ? `${d[3]}-${d[1]}-${d[2]}` : null; }
    let h = +m[4] % 12; if (m[6] === "PM") h += 12; return `${m[3]}-${m[1]}-${m[2]} ${String(h).padStart(2, "0")}:${m[5]}`; };
  const mins = (a, b) => { const t = x => { const m = x.match(/(\d+):(\d\d)\s*(AM|PM)/); let h = +m[1] % 12; if (m[3] === "PM") h += 12; return h * 60 + +m[2]; };
    try { return Math.max(5, t(b) - t(a)); } catch (e) { return 15; } };
  // every listing in the account (from the listing picker on any management page)
  const first = await fetch("/Select/Listing").then(r => r.text());
  let ids = [...new Set([...first.matchAll(/Listings\/Management\/(\d+)/g)].map(m => m[1]))];
  if (!ids.length) ids = [...document.querySelectorAll("#listingSelectList option")].map(o => o.value).filter(v => /^\d+$/.test(v));
  if (!ids.length) return "0 listings: open any listing first (Listing Setup, click a row), then run this again on that page";
  const data = {};
  for (const id of ids) {
    const h = await fetch("/Reports/ListingActivityReportAgent/" + id).then(r => r.text());
    const dd = new DOMParser().parseFromString(h, "text/html"); dd.querySelectorAll("script,style").forEach(e => e.remove());
    const v = dd.body.innerText.replace(/\n\s*\n+/g, "\n");
    const addr = (v.match(/Listing Activity Report for ([^,\n]+)/) || [])[1]; if (!addr) continue;
    const key = addr.replace(/\b(BLVD|AVE|ST|DR|LN|CT|WAY|PL|RD|TER|CIR)\b.*$/i, "").trim();   // "4236 16th", "2728 Randall"
    const o = { st: (v.match(/Status:\s*([A-Z ]+?)\n/) || [])[1], p: +(((v.match(/Price:\s*\$([\d,]+)/) || [])[1] || "").replace(/,/g, "")) || null, l: null, pc: [], sc: [], sh: [], ins: [] };
    const L = v.slice(v.indexOf("Listing Activity Details")).split("\n").map(x => x.trim()).filter(Boolean);
    for (let i = 0; i < L.length; i++) { const l = L[i];
      if (l === "New Listing") o.l = toISO(L[i + 3] || "");
      else if (l === "Price Change" || l === "Status Change") { const t = toISO(L[i + 3] || ""); const m = (L[i + 4] || "").match(/^From (.+) to (.+)$/);
        if (m) (l === "Price Change" ? o.pc : o.sc).push(l === "Price Change" ? [t.slice(0, 10), +m[1].replace(/[$,]/g, ""), +m[2].replace(/[$,]/g, "")] : [t, m[1], m[2]]); }
      else if (/^(Past|Future|Canceled) (2nd )?Showing$/.test(l)) {
        let j = i + 1; while (j < L.length && !/^\d\d\/\d\d\/\d{4} \d/.test(L[j])) j++;
        const rng = L[j] || "", parts = rng.split(" - "), canc = l.startsWith("Canceled");
        o.sh.push({ s: toISO(rng), m: parts[1] ? mins(parts[0], parts[1]) : 15, a: L[j + 1] || "", b: L[j + 2] || "", k: canc ? "Cancelled" : "Confirmed",
          r: canc ? L.slice(i + 1, j).filter(x => !/^\(details\)$|^\d+$|^[A-Z][a-z]{2} \d+, \d{4}|^by /.test(x)).join(" ") : "" });
      }
      // inspections and appraisals: only the time and type are kept (never who comes, access notes or codes)
      else if (/^(Past|Future|Canceled) (Inspection|Appraisal)\b/.test(l) && l.length < 60) {
        let j = i + 1; while (j < L.length && !/^\d\d\/\d\d\/\d{4} \d/.test(L[j])) j++;
        const s = toISO(L[j] || ""); if (s) o.ins.push({ s, t: /Appraisal/.test(l) ? "appraisal" : "inspection", k: l.startsWith("Canceled") ? "Cancelled" : "Confirmed" });
      } }
    const fs = v.indexOf("Feedback Responses"), fe = v.indexOf("Listing Activity Details");
    if (fs > -1) { const F = v.slice(fs, fe).split("\n").map(x => x.trim()).filter(Boolean);
      const ans = (j, re) => { const m = F[j].match(re); if (!m) return null; if (m[1]) return m[1].trim();
        const n = F[j + 1] || ""; return (n === "Showing" || /\?$|:$/.test(n) || /^(Is your|Please rate|Your \(and|COMMENTS)/i.test(n)) ? "" : n; };
      for (let i = 0; i < F.length; i++) if (F[i] === "Showing" && /^\d\d\/\d\d\/\d{4}/.test(F[i + 1] || "")) {
        const st = toISO(F[i + 1]); const fb = {};
        for (let j = i + 2; j < F.length && F[j] !== "Showing"; j++) { let a;
          if (!fb.at && /^\d\d\/\d\d\/\d{4} \d+:\d\d (AM|PM)$/.test(F[j])) fb.at = toISO(F[j]);
          if ((a = ans(j, /interested in this listing\?\s*(.*)$/i)) !== null) fb.i = a;
          if ((a = ans(j, /opinion of the price:\s*(.*)$/i)) !== null) fb.p = a;
          if ((a = ans(j, /overall experience at this showing\.\s*(.*)$/i)) !== null) fb.x = a;
          if ((a = ans(j, /rate this listing.*?\)\s*:\s*(.*)$/i)) !== null) fb.r = a;
          if ((a = ans(j, /^COMMENTS\/RECOMMENDATIONS:\s*(.*)$/i)) !== null) fb.c = a; }
        const sh = o.sh.find(x => x.s === st); if (sh && (fb.i || fb.p || fb.c || fb.x || fb.r)) sh.fb = fb; }
    }
    // only the last 21 days (the portal already has everything older); price/status history kept whole
    const cut = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10);
    o.sh = o.sh.filter(x => (x.s || "") >= cut || (x.fb && (x.fb.at || "") >= cut));
    o.ins = o.ins.filter(x => x.s >= cut);
    if (o.p && o.p < 10000) continue;   // rentals (monthly rent) are not seller portals
    if (data[key] && (data[key].p || 0) > (o.p || 0)) continue;
    data[key] = o;
  }
  document.body.innerHTML = '<pre id="mgsync"></pre>';
  document.getElementById("mgsync").textContent = JSON.stringify(data);
  return Object.keys(data).length + " listings ready";
})()
