/* English / Español switch for every Marino Group page.
   Spanish text lives in /i18n/es.json (exact phrases plus a few patterns). The choice is remembered on this device.
   Add ?lang=es to any link to open a page in Spanish. */
(function () {
  if (window.__mgI18n) return; window.__mgI18n = true;
  var KEY = "mg_lang", me = document.currentScript;
  var bottom = parseInt((me && me.getAttribute("data-bottom")) || "16", 10);
  var q = new URLSearchParams(location.search).get("lang");
  try { if (q === "es" || q === "en") localStorage.setItem(KEY, q); } catch (e) {}
  var lang = "en"; try { lang = localStorage.getItem(KEY) || "en"; } catch (e) {}

  // Pages under /es/ are written in Spanish already; their button goes to the English page.
  var ES = /^\/es\//.test(location.pathname); if (ES) { lang = "es"; try { localStorage.setItem(KEY, "es"); } catch (e) {} }

  function button() {
    var b = document.createElement("button");
    b.type = "button"; b.id = "mg-lang";
    b.textContent = lang === "es" ? "English" : "Español";
    b.setAttribute("aria-label", lang === "es" ? "Switch to English" : "Ver en español");
    b.setAttribute("data-noi18n", "");
    b.style.cssText = "position:fixed;left:16px;bottom:calc(" + bottom + "px + env(safe-area-inset-bottom));z-index:2147481999;" +
      "padding:10px 16px;border-radius:999px;border:1px solid rgba(0,0,0,.15);background:#fff;color:#1e1d1c;font:600 14px/1 system-ui,-apple-system,Segoe UI,Arial,sans-serif;" +
      "box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer";
    var slot = document.getElementById("mg-lang-slot"); // the app keeps this button in its top bar
    if (slot) b.style.cssText = "padding:0 14px;min-height:44px;margin:-6px 0;border-radius:999px;border:1px solid rgba(243,236,224,.4);background:transparent;color:inherit;font:500 14px/1 inherit;font-family:inherit;cursor:pointer";
    b.onclick = function () {
      try { localStorage.setItem(KEY, lang === "es" ? "en" : "es"); } catch (e) {}
      var u = new URL(location.href); u.searchParams.delete("lang"); if (ES) u.pathname = u.pathname.replace(/^\/es/, ""); location.href = u.toString();
    };
    (slot || document.body).appendChild(b);
  }

  if (lang !== "es") { if (document.body) button(); else document.addEventListener("DOMContentLoaded", button); return; }

  document.documentElement.lang = "es";
  var D = null, R = [], done = new WeakMap();
  function norm(s) { return s.replace(/\s+/g, " ").trim(); }
  function tr(s) {
    var k = norm(s); if (!k || !/[A-Za-z]/.test(k)) return null;
    if (D[k]) return D[k];
    for (var i = 0; i < R.length; i++) {
      if (R[i][0].test(k)) {
        var out = k.replace(R[i][0], R[i][1]);
        return out.replace(/@T\(([^)]*)\)/g, function (_, inner) { return tr(inner) || inner; });
      }
    }
    return null;
  }
  function skip(el) {
    for (; el; el = el.parentElement) {
      var t = el.tagName; if (t === "SCRIPT" || t === "STYLE" || t === "CODE" || t === "TEXTAREA" || el.hasAttribute && el.hasAttribute("data-noi18n")) return true;
    }
    return false;
  }
  function textNode(n) {
    if (done.get(n) === n.nodeValue || skip(n.parentElement)) return;
    var v = n.nodeValue, t = tr(v);
    if (t) { var lead = v.match(/^\s*/)[0], tail = v.match(/\s*$/)[0]; n.nodeValue = lead + t + tail; }
    done.set(n, n.nodeValue);
  }
  function attrs(el) {
    if (!el.getAttribute || skip(el)) return;
    ["placeholder", "aria-label", "title", "alt"].forEach(function (a) { var v = el.getAttribute(a); if (v) { var t = tr(v); if (t) el.setAttribute(a, t); } });
    if (el.tagName === "INPUT" && (el.type === "submit" || el.type === "button") && el.value) { var t = tr(el.value); if (t) el.value = t; }
  }
  function walk(root) {
    if (root.nodeType === 3) return textNode(root);
    if (root.nodeType !== 1) return;
    attrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else attrs(n); }
  }
  function start() {
    var t = tr(document.title); if (t) document.title = t;
    walk(document.body); button();
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") textNode(m.target);
        else if (m.type === "attributes") attrs(m.target);
        else m.addedNodes.forEach(walk);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title"] });
  }
  fetch("/i18n/es.json?v=15").then(function (r) { return r.json(); }).then(function (j) {
    D = j.dict || {}; R = (j.rules || []).map(function (x) { return [new RegExp(x[0]), x[1]]; });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  }).catch(function () { button(); });
})();
