/* Marino Group visitor counter: records one page view (page, where the visitor came from, phone or computer).
   No cookies and nothing personal: a random id that lives only for this browser tab session. */
(function () {
  if (window.__mgTrack || navigator.webdriver) return; window.__mgTrack = true;
  function send() {
    var C = window.MG_CONFIG || {};
    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return;
    var sid; try { sid = sessionStorage.getItem("mg_sid"); if (!sid) { sid = Math.random().toString(36).slice(2, 14); sessionStorage.setItem("mg_sid", sid); } } catch (e) { sid = null; }
    var ref = null; try { if (document.referrer) { var h = new URL(document.referrer).hostname; ref = h === location.hostname ? "internal" : h; } } catch (e) {}
    var q = new URLSearchParams(location.search);
    var utm = q.get("utm_source") || q.get("src") || (q.get("fbclid") ? "facebook" : q.get("gclid") ? "google-ads" : null);
    fetch(C.SUPABASE_URL + "/rest/v1/page_views", {
      method: "POST", keepalive: true,
      headers: { "Content-Type": "application/json", apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + C.SUPABASE_ANON_KEY, Prefer: "return=minimal" },
      body: JSON.stringify({ path: location.pathname.slice(0, 300), ref: ref && ref.slice(0, 300), utm: utm && utm.slice(0, 200), sid: sid,
        lang: (document.documentElement.lang || "en").slice(0, 10), device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "mobile" : "desktop" })
    }).catch(function () {});
  }
  function go() {
    if (window.MG_CONFIG) return send();
    var s = document.createElement("script"); s.src = "/js/config.js?v=20261215"; s.onload = send; document.head.appendChild(s);
  }
  if (document.readyState === "complete") setTimeout(go, 300); else window.addEventListener("load", function () { setTimeout(go, 300); });
})();
