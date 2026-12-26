/* Ask Marino: the question box on the home page. Answers come from the "ask-marino" function (portal/ask-marino.ts).
   Hidden from the public until LIVE is true AND the setting ask_marino_live is '1'. Preview: open the page once with ?ask=<preview key>. */
(function () {
  var LIVE = false, C = window.MG_CONFIG || {}, box = document.getElementById("ask"), key = "";
  if (!box || !C.SUPABASE_URL) return;
  var u = new URLSearchParams(location.search).get("ask");
  try { if (u) localStorage.setItem("mg_ask", u); key = u || localStorage.getItem("mg_ask") || ""; } catch (e) { key = u || ""; }
  if (!LIVE && !key) return;

  var T = {
    en: { h: "Ask Marino anything", p: "Homes, prices, closing costs, building, or how to list with us. Type it or say it, in English or Spanish.",
      ph: "Type your question here", ask: "Ask", mic: "Ask with your voice", stop: "Stop listening", hear: "Listening. Speak now.",
      wait: "Finding your answer", you: "You asked", from: "Learn more", next: "Ask next", talk: "Talk to an agent", port: "Create my free portal", again: "Start over",
      read: "Read it aloud", quiet: "Stop reading", mo: "/mo", nomic: "We couldn't hear you. Please check the microphone permission, or type your question.",
      fine: "Answers come from an AI assistant using Marino Group's own listings and pages. Please confirm anything important with an agent. Not legal, tax or loan advice.",
      msg: "Hi, I asked Ask Marino: ", err: "Ask Marino isn't available right now. Please call or text (239) 776-2393.",
      tabs: ["I'm buying", "I'm selling", "I'm an agent"],
      q: [["3 bedrooms in Naples under $600,000", "What will I pay at closing?", "Do I need flood insurance?"],
          ["How do I sell my home with you?", "What do I keep after closing?", "Can I sell it myself?"],
          ["How do I get a showing covered?", "What does the Agent Portal do?", "How do I join the team?"]] },
    es: { h: "Pregúntele a Marino", p: "Casas, precios, gastos de cierre, construcción o cómo vender con nosotros. Escriba o hable, en español o inglés.",
      ph: "Escriba su pregunta aquí", ask: "Preguntar", mic: "Preguntar con su voz", stop: "Dejar de escuchar", hear: "Escuchando. Hable ahora.",
      wait: "Buscando su respuesta", you: "Usted preguntó", from: "Más información", next: "Siguiente pregunta", talk: "Hablar con un agente", port: "Crear mi portal gratis", again: "Empezar de nuevo",
      read: "Leer en voz alta", quiet: "Dejar de leer", mo: "/mes", nomic: "No pudimos oírle. Revise el permiso del micrófono o escriba su pregunta.",
      fine: "Las respuestas vienen de un asistente de inteligencia artificial que usa las propiedades y páginas de Marino Group. Confirme lo importante con un agente. No es asesoría legal, fiscal ni de préstamos.",
      msg: "Hola, le pregunté a Ask Marino: ", err: "Ask Marino no está disponible en este momento. Llame o escriba al (239) 776-2393.",
      tabs: ["Quiero comprar", "Quiero vender", "Soy agente"],
      q: [["3 habitaciones en Naples por menos de $600,000", "¿Cuánto pago en el cierre?", "¿Necesito seguro de inundación?"],
          ["¿Cómo vendo mi casa con ustedes?", "¿Cuánto me queda después del cierre?", "¿Puedo venderla yo mismo?"],
          ["¿Cómo consigo quien cubra una visita?", "¿Qué hace el Portal del agente?", "¿Cómo me uno al equipo?"]] }
  };
  var lang = function () { return document.documentElement.lang === "es" ? "es" : "en"; };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var msgs = [], busy = false, tab = 0, rec = null, spoke = false, sites = {};
  fetch("/listings/property-sites.json").then(function (r) { return r.json(); }).then(function (j) { sites = j.sites || {}; }).catch(function () {});
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, TTS = "speechSynthesis" in window;

  var css = document.createElement("style");
  css.textContent = "#ask{padding-block:clamp(56px,7vw,104px);background:#fff}#ask .in{max-width:940px;margin:auto}#ask h2{text-align:center}#ask .sub{text-align:center;color:var(--soft);font-size:18px;margin:16px auto 30px;max-width:56ch}" +
    "#ask form{display:flex;border:1.5px solid var(--navy);background:#fff}#ask form:focus-within{outline:3px solid var(--blue);outline-offset:2px}#ask input{flex:1;border:0;background:none;font:500 18px Inter,sans-serif;color:var(--navy);padding:0 22px;min-height:68px;outline:0}#ask input::placeholder{color:#66718a;font-weight:400}" +
    "#ask .mi{width:58px;border:0;background:none;cursor:pointer;color:var(--blue);display:grid;place-items:center}#ask .mi svg{width:25px;height:25px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}#ask .mi[aria-pressed=true]{background:var(--navy);color:#fff}#ask form .b{min-height:68px;padding-inline:34px}" +
    "#ask .who{display:flex;justify-content:center;gap:26px;margin:26px 0 14px}#ask .who button{background:none;border:0;border-bottom:2px solid transparent;min-height:44px;font:500 16px Inter,sans-serif;color:var(--soft);cursor:pointer;padding:0 2px}#ask .who [aria-pressed=true]{color:var(--navy);border-color:var(--sun)}" +
    "#ask .ch{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}#ask .ch button{border:1px solid var(--line);background:var(--shell);color:var(--navy);font:500 15px/1.35 Inter,sans-serif;padding:12px 18px;min-height:46px;cursor:pointer;text-align:left}#ask .ch button:hover{border-color:var(--navy)}" +
    "#ask .qa{padding:34px 0;border-bottom:1px solid var(--line)}#ask .qa h3{font-size:clamp(21px,2.2vw,28px);margin-bottom:14px}#ask .an{font-size:18px;line-height:1.65;white-space:pre-line;max-width:68ch}#ask .rd{background:none;border:0;padding:0;min-height:44px;font:500 15px Inter,sans-serif;color:var(--blue);text-decoration:underline;text-underline-offset:5px;cursor:pointer}" +
    "#ask .hs{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:20px;margin-top:22px}#ask .hs a{text-decoration:none;display:block}#ask .hs img{width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--shell)}#ask .hs b{display:block;font:400 23px/1.2 var(--d);color:var(--navy);margin-top:12px}#ask .hs span{display:block;color:var(--soft);font-size:15px}#ask .hs i{font-style:normal;font-weight:600;color:var(--navy);font-size:14px}" +
    "#ask .lk{display:flex;flex-wrap:wrap;gap:8px 24px;margin-top:20px;align-items:baseline}#ask .lk strong,#ask .nx strong{font-weight:500;color:var(--soft);font-size:15px}#ask .lk a{color:var(--blue);font-weight:600;text-underline-offset:5px;padding:8px 0}#ask .nx{margin-top:24px}#ask .nx .ch{justify-content:flex-start;margin-top:10px}#ask .go{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px;justify-content:center}" +
    "#ask .fine{text-align:center;color:var(--soft);font-size:14px;margin:24px auto 0;max-width:74ch}#ask .wt{color:var(--soft);font-size:17px;padding:30px 0}#ask .wt::after{content:'';display:inline-block;width:1.2em;text-align:left;animation:askd 1.2s steps(4) infinite}@keyframes askd{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}" +
    "@media(max-width:620px){#ask form{flex-wrap:wrap}#ask input{flex-basis:60%;padding:0 16px;min-height:60px;font-size:16px}#ask form .b{width:100%;min-height:54px}#ask .who{gap:18px}#ask .who button{font-size:15px;white-space:nowrap}#ask .ch{display:grid}#ask .hs{grid-template-columns:1fr 1fr;gap:16px}}";
  document.head.appendChild(css);

  function homeUrl(h) { var s = String(h.street).toLowerCase(), k = Object.keys(sites).find(function (x) { return s.indexOf(x) === 0; }); return k ? sites[k] : h.app ? "/marino-homes/#home=" + h.app : "/homes/"; }
  function card(h, t) {
    var f = [h.beds != null && h.beds + " bd", h.baths && h.baths + " ba", h.sqft && h.sqft + " sq ft", h.acres && h.acres + " acres"].filter(Boolean).join(" · ");
    return '<a href="' + esc(homeUrl(h)) + '">' + (h.photo ? '<img loading="lazy" src="/' + esc(h.photo) + '" alt="' + esc(h.street + ", " + h.city) + '">' : "") + "<b>" + esc(h.price) + (h.rent ? "<small>" + t.mo + "</small>" : "") + "</b><span>" + esc(h.street) + ", " + esc(h.city) + "</span><span>" + esc(f) + "</span>" + (h.status ? "<i>" + esc(h.status) + "</i>" : "") + "</a>";
  }
  function model(m) { return '<a href="/?model=' + encodeURIComponent(m.name) + '#contact"><img loading="lazy" src="/img/models/' + esc(m.slug) + '.webp" alt=""><b>' + esc(m.name) + "</b><span>" + esc([m.beds + " bd", m.baths + " ba", Number(m.sqft).toLocaleString() + " sq ft"].join(" · ")) + "</span></a>"; }
  var chips = function (a) { return '<div class="ch">' + a.map(function (q) { return '<button type="button" data-q="' + esc(q) + '">' + esc(q) + "</button>"; }).join("") + "</div>"; };

  function draw(focus) {
    var t = T[lang()], last = msgs.length - 1, keep = box.querySelector("input"), typed = keep ? keep.value : "";
    var log = msgs.map(function (m, i) {
      if (m.role === "user") return '<div class="qa"' + (i >= last - 1 ? ' id="ask-last"' : "") + '><h3><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">' + t.you + ": </span>" + esc(m.content) + "</h3>" + (msgs[i + 1] ? body(msgs[i + 1], i + 1 === last, t) : '<p class="wt" role="status">' + t.wait + "</p>") + "</div>";
      return "";
    }).join("");
    box.innerHTML = '<div class="w"><div class="in"><h2 id="ask-h">' + t.h + '</h2><p class="sub">' + t.p + '</p><div id="ask-log" aria-live="polite">' + log + "</div>" +
      '<form style="' + (msgs.length ? "margin-top:28px" : "") + '"><input aria-label="' + t.ph + '" placeholder="' + t.ph + '" maxlength="400" autocomplete="off" enterkeyhint="send">' +
      (SR ? '<button type="button" class="mi" aria-pressed="false" aria-label="' + t.mic + '" title="' + t.mic + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>' : "") +
      '<button class="b" type="submit"' + (busy ? " disabled" : "") + ">" + t.ask + "</button></form>" +
      (msgs.length ? '<div class="go"><button type="button" class="b" data-talk>' + t.talk + '</button><a class="b o" href="/portal/">' + t.port + '</a><button type="button" class="b o" data-again>' + t.again + "</button></div>"
        : '<div class="who">' + t.tabs.map(function (n, i) { return '<button type="button" data-tab="' + i + '" aria-pressed="' + (i === tab) + '">' + n + "</button>"; }).join("") + "</div>" + chips(t.q[tab])) +
      '<p class="fine">' + t.fine + "</p></div></div>";
    var inp = box.querySelector("input"); inp.value = busy ? "" : typed; if (focus) inp.focus({ preventScroll: true });
  }
  function body(m, isLast, t) {
    var h = '<p class="an">' + esc(m.content) + "</p>";
    if (TTS && isLast && !m.err) h += '<button type="button" class="rd" data-read>' + t.read + "</button>";
    if (m.homes && m.homes.length) h += '<div class="hs">' + m.homes.map(function (x) { return card(x, t); }).join("") + "</div>";
    if (m.models && m.models.length) h += '<div class="hs">' + m.models.map(model).join("") + "</div>";
    if (m.links && m.links.length) h += '<div class="lk"><strong>' + t.from + "</strong>" + m.links.map(function (l) { return '<a href="' + esc(l.url) + '">' + esc(l.text) + "</a>"; }).join("") + "</div>";
    if (isLast && m.next && m.next.length) h += '<div class="nx"><strong>' + t.next + "</strong>" + chips(m.next) + "</div>";
    return h;
  }
  function show() { var e = document.getElementById("ask-last"); if (e) window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 100, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
  function hush() { if (TTS) speechSynthesis.cancel(); var b = box.querySelector("[data-read]"); if (b) b.textContent = T[lang()].read; }
  function say(text) {
    hush(); var s = new SpeechSynthesisUtterance(text); s.lang = /[áéíóúñ¿¡]|\b(el|los|para|una|casa)\b/i.test(text) ? "es-US" : "en-US";
    s.onend = function () { var b = box.querySelector("[data-read]"); if (b) b.textContent = T[lang()].read; };
    speechSynthesis.speak(s); var b = box.querySelector("[data-read]"); if (b) b.textContent = T[lang()].quiet;
  }
  function send(q) {
    q = String(q || "").trim(); if (!q || busy) return; hush();
    msgs.push({ role: "user", content: q }); busy = true; draw(); show();
    var ctl = new AbortController(), tm = setTimeout(function () { ctl.abort(); }, 40000);
    fetch(C.SUPABASE_URL + "/functions/v1/ask-marino", { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + C.SUPABASE_ANON_KEY },
      body: JSON.stringify({ lang: lang(), preview: key || undefined, messages: msgs.filter(function (m) { return !m.err; }).slice(-7).map(function (m) { return { role: m.role, content: m.content }; }) }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.answer) throw new Error(j.error && j.error !== "not_live" ? j.error : "");
        msgs.push({ role: "assistant", content: j.answer, homes: j.homes, links: j.links, models: j.models, next: j.next });
      }).catch(function (e) { msgs.push({ role: "assistant", err: 1, content: e && e.name === "Error" && e.message ? e.message : T[lang()].err }); })
      .then(function () { clearTimeout(tm); busy = false; draw(); show(); var a = msgs[msgs.length - 1]; if (spoke && TTS && !a.err) say(a.content); spoke = false; });
  }
  function listen() {
    var t = T[lang()], b = box.querySelector(".mi"), inp = box.querySelector("input");
    if (rec) { rec.stop(); return; }
    hush(); rec = new SR(); rec.lang = lang() === "es" ? "es-US" : "en-US"; rec.interimResults = true; var said = "", bad = false;
    b.setAttribute("aria-pressed", "true"); b.setAttribute("aria-label", t.stop); inp.value = ""; inp.placeholder = t.hear;
    rec.onresult = function (e) { said = Array.prototype.map.call(e.results, function (r) { return r[0].transcript; }).join(""); inp.value = said; };
    rec.onerror = function (e) { bad = e.error !== "aborted"; };
    rec.onend = function () { rec = null; b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", t.mic); inp.placeholder = said || !bad ? t.ph : t.nomic; if (said.trim()) { spoke = true; send(said); } };
    try { rec.start(); } catch (e) { rec = null; }
  }
  box.addEventListener("submit", function (e) { e.preventDefault(); send(box.querySelector("input").value); });
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.q) send(b.dataset.q);
    else if (b.dataset.tab) { tab = +b.dataset.tab; draw(); box.querySelector('[data-tab="' + tab + '"]').focus({ preventScroll: true }); }
    else if (b.classList.contains("mi")) listen();
    else if ("read" in b.dataset) { if (speechSynthesis.speaking) hush(); else say(msgs[msgs.length - 1].content); }
    else if ("again" in b.dataset) { hush(); msgs = []; draw(true); }
    else if ("talk" in b.dataset) {
      var m = document.getElementById("c-msg"), qs = msgs.filter(function (x) { return x.role === "user"; }).map(function (x) { return x.content; });
      if (m) { m.value = T[lang()].msg + qs.join(" / "); document.getElementById("contact").scrollIntoView(); document.getElementById("c-name").focus({ preventScroll: true }); } else location.href = "/#contact";
    }
  });
  addEventListener("pagehide", hush);
  new MutationObserver(function () { if (!busy) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  box.setAttribute("data-noi18n", ""); box.hidden = false; draw();
  var no = document.querySelector("#hero .no span"); if (no) { var a = document.createElement("a"); a.href = "#ask"; a.setAttribute("data-noi18n", ""); a.style.cssText = "color:#fff;font-weight:600;text-underline-offset:5px;padding:10px 0"; a.textContent = T[lang()].h; no.replaceWith(a); }
})();
