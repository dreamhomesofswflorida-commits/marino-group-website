// Marino Group - one lead inbox for every form on the site.
// Any form that emails a lead through FormSubmit is also saved to the Supabase "leads" table,
// so it shows up in the portal Leads tab, gets the welcome email, the follow-ups and the text alert.
// Load after /js/config.js:  <script src="/js/config.js"></script><script src="/js/leads.js"></script>
(function () {
  if (window.__mgLeads) return; window.__mgLeads = true;
  var C = window.MG_CONFIG || {};
  var orig = window.fetch.bind(window);

  function pick(o, names) {
    for (var k in o) { var lk = k.toLowerCase().replace(/[^a-z]/g, "");
      if (names.indexOf(lk) > -1 && o[k] && String(o[k]).trim()) return String(o[k]).trim(); }
    return null;
  }
  function typeFrom(s) {
    s = (s || "").toLowerCase();
    if (/seller|home value|what.s my home|valuation|worth/.test(s)) return "seller";
    if (/tour|showing/.test(s)) return "tour";
    if (/pre-?approv|lender|mortgage/.test(s)) return "preapproval";
    if (/rent/.test(s)) return "renter";
    if (/investor|buy box/.test(s)) return "investor";
    if (/track|homeowner/.test(s)) return "homeowner";
    return "buyer";
  }
  var src = function () { var p = new URLSearchParams(location.search).get("src");
    return "marinogroupswfl.com" + location.pathname + (p ? " (" + p + ")" : ""); };

  // Save one lead to the inbox. Returns a promise; never throws.
  window.MG_saveLead = function (row) {
    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return Promise.resolve(false);
    row.source = row.source || src();
    row.details = row.details || {}; row.details.consent_calls = !!window.__mgConsent;
    return orig(C.SUPABASE_URL + "/rest/v1/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: C.SUPABASE_ANON_KEY,
        Authorization: "Bearer " + C.SUPABASE_ANON_KEY, Prefer: "return=minimal" },
      body: JSON.stringify(row)
    }).then(function (r) { return r.ok; }).catch(function () { return false; });
  };

  // Permission line for calls and texts (needed before Marino AI Voice may call a lead).
  function addConsent() {
    document.querySelectorAll("form").forEach(function (f) {
      if (!f.querySelector('input[type=tel]') || f.querySelector(".mg-consent")) return;
      var l = document.createElement("label"); l.className = "mg-consent";
      l.style.cssText = "display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;opacity:.85";
      l.innerHTML = '<input type="checkbox" style="width:auto;margin-top:3px;flex:none"> <span>I agree that Marino Group may call or text me at this number about my request, including automated and AI calls. Message and data rates may apply. Reply STOP to opt out. Agreeing is not required to buy or sell.</span>';
      var b = f.querySelector("button[type=submit],button:not([type])");
      if (b) f.insertBefore(l, b); else f.appendChild(l);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addConsent); else addConsent();
  document.addEventListener("submit", function (e) {
    var c = e.target.querySelector && e.target.querySelector(".mg-consent input"); window.__mgConsent = !!(c && c.checked);
  }, true);

  window.fetch = function (url, opts) {
    var p = orig(url, opts);
    try {
      if (typeof url === "string" && url.indexOf("formsubmit.co") > -1 && opts && opts.body && !window.__mgSkipMirror) {
        var d = JSON.parse(opts.body), subject = d._subject || "";
        var name = pick(d, ["name", "fullname", "yourname"]) || "Website visitor";
        var phone = pick(d, ["phone", "phonenumber", "cell", "mobile"]);
        var email = pick(d, ["email", "emailaddress"]);
        if (phone || email) {
          var details = {}; for (var k in d) if (k.charAt(0) !== "_") details[k] = d[k];
          window.MG_saveLead({
            name: name, phone: phone, email: email,
            address: pick(d, ["address", "propertyaddress", "property", "home"]),
            language: pick(d, ["language", "idioma"]) || (document.documentElement.lang === "es" ? "Spanish" : "English"),
            lead_type: typeFrom(subject + " " + location.pathname),
            reason: pick(d, ["message", "comments", "notes"]),
            details: details
          });
        }
      }
    } catch (e) { /* never break the page's own form */ }
    return p;
  };
})();
