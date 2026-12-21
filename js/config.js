// Marino Group shared settings - used by the client portal and Marino Showings.
// Leave blank for demo mode. After creating the Supabase project, paste the
// Project URL and the anon public key (Supabase > Settings > API) here.
window.MG_CONFIG = {
  SUPABASE_URL: "https://ssbnylpqoxnzwxhsmomc.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNzYm55bHBxb3huend4aHNtb21jIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MzYyMTUsImV4cCI6MjExMTQxMjIxNX0.qFqwkKv7lpcNrm7_VzhBbGcNkafxh0PymWhCtAJjYh0",
  OFFICE: { name: "Marino Group", phone: "(239) 776-2393", email: "dhomeswfl@gmail.com" }
};

// ---- Permission to call and text (TCPA / Florida law). Marino AI Voice only calls a lead who checked this box. ----
// Adds an unchecked box to every lead form that asks for a phone number, in English or Spanish (follows the form's
// language choice), and stamps each new lead with consent_calls (true/false), the exact wording, the page and the time.
(function () {
  if (window.__mgConsentOn || /^\/(portal|showings|app|appointments|woodenconcept)\b/.test(location.pathname)) return; window.__mgConsentOn = true;
  var T = {
    en: '<b>I agree to be contacted.</b> By checking this box, I agree that Marino Group, Jorge Marino LLC, brokered by Waterfront Realty Group, Inc., and its virtual assistant may call and text me about my real estate request at the phone number I entered. This includes calls and texts made with automated technology and an AI or artificial voice. Consent is not required to buy, sell or rent any property. Message and data rates may apply. I can opt out at any time by saying "stop" on a call or replying STOP to a text. See our <a href="/privacy/">Privacy Policy</a>.',
    es: '<b>Acepto ser contactado.</b> Al marcar esta casilla, acepto que Marino Group, Jorge Marino LLC, con el corretaje de Waterfront Realty Group, Inc., y su asistente virtual me llamen y me envíen mensajes de texto sobre mi solicitud de bienes raíces al número de teléfono que ingresé. Esto incluye llamadas y mensajes hechos con tecnología automatizada y con una voz artificial o de inteligencia artificial. No es necesario dar este consentimiento para comprar, vender o alquilar una propiedad. Pueden aplicarse tarifas de mensajes y datos. Puedo cancelar en cualquier momento diciendo "alto" durante una llamada o respondiendo STOP a un mensaje de texto. Consulte nuestra <a href="/privacy/">Política de Privacidad</a>.'
  };
  var plain = function (h) { var d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
  function langOf(f) {
    var el = f.querySelector('[name=language]:checked, select[name=language], #pl');
    return el && /espa|spanish/i.test(el.value) ? "es" : (document.documentElement.lang === "es" ? "es" : "en");
  }
  function add() {
    document.querySelectorAll("form").forEach(function (f) {
      if (!f.querySelector("input[type=tel]") || f.querySelector(".mg-consent")) return;
      f.querySelectorAll("p.fine").forEach(function (p) { var t = p.textContent.trim(); if (/^By sending, you agree/.test(t) && !/lender/.test(t)) p.remove(); });
      var l = document.createElement("label"); l.className = "mg-consent";
      l.style.cssText = "display:flex;gap:10px;align-items:flex-start;font-size:13px;line-height:1.45;margin:12px 0;text-align:left;font-weight:400";
      l.innerHTML = '<input type="checkbox" name="consent_calls" value="yes" style="width:auto;min-width:16px;margin-top:3px;flex:none"> <span></span>';
      var tel = f.querySelector("input[type=tel]"), host = tel.closest("[data-step]") || null;
      var b = f.querySelector("button[type=submit],button:not([type])");
      if (host) host.appendChild(l); else if (b && b.parentNode === f) f.insertBefore(l, b); else f.appendChild(l);
      var set = function () { var L = langOf(f); l.dataset.lang = L; l.querySelector("span").innerHTML = T[L]; };
      set(); f.addEventListener("change", function (e) { if (e.target.name === "language" || e.target.id === "pl") set(); });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
  new MutationObserver(add).observe(document.documentElement, { childList: true, subtree: true });
  window.__mgConsent = false; window.__mgConsentText = "";
  document.addEventListener("submit", function (e) {
    var c = e.target.querySelector && e.target.querySelector(".mg-consent input");
    if (c) { window.__mgConsent = !!c.checked; window.__mgConsentText = plain(T[c.parentNode.dataset.lang || "en"]); }
  }, true);
  window.MG_consentStamp = function (row) {
    row.details = Object.assign({}, row.details || {}, { consent_calls: !!window.__mgConsent, consent_text: window.__mgConsentText || null,
      consent_page: location.href, consent_at: new Date().toISOString() });
    return row;
  };
  // Every insert into the leads table (any page) carries the stamp.
  function wrap(sb) {
    if (!sb || !sb.from || sb.__mgWrapped) return sb; sb.__mgWrapped = true;
    var from = sb.from.bind(sb);
    sb.from = function (t) {
      var q = from(t);
      if (t === "leads" && q && q.insert) { var ins = q.insert.bind(q); q.insert = function (row) { var a = [].slice.call(arguments, 1);
        return ins.apply(null, [Array.isArray(row) ? row.map(window.MG_consentStamp) : window.MG_consentStamp(row)].concat(a)); }; }
      return q;
    };
    return sb;
  }
  if (window.supabase && window.supabase.createClient && !window.supabase.__mgWrapped) {
    var cc = window.supabase.createClient.bind(window.supabase);
    window.supabase.createClient = function () { return wrap(cc.apply(null, arguments)); }; window.supabase.__mgWrapped = true;
  }
})();
