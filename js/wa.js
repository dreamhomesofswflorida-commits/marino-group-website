/* Marino Group: "Chat on WhatsApp" button. Opens a WhatsApp chat with the
   Marino Group business number, with a short message saying which page the
   visitor came from. Usage: <script src="/js/wa.js" defer data-bottom="16"></script>
   data-bottom = distance from the bottom of the screen in px (to sit above other bars). */
(function(){
  var NUMBER = "12397762393"; // Marino Group WhatsApp Business, (239) 776-2393
  var me = document.currentScript;
  var bottom = parseInt((me && me.getAttribute("data-bottom")) || "16", 10);
  function pageName(){
    var t = (document.title || "").split("|")[0].replace(/\s+[–-]\s+.*$/, "").trim();
    return t && t.length < 80 ? t : "the Marino Group website";
  }
  function add(){
    if (document.getElementById("mg-wa")) return;
    var text = "Hi! I'm on the Marino Group website (" + pageName() + ") and I have a question: ";
    var a = document.createElement("a");
    a.id = "mg-wa";
    a.href = "https://wa.me/" + NUMBER + "?text=" + encodeURIComponent(text);
    a.target = "_blank"; a.rel = "noopener";
    a.setAttribute("aria-label", "Chat with Marino Group on WhatsApp");
    a.innerHTML = '<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.8-3.8-1.8-5.9C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.4 16 26.4zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6s-.7-1.7-1-2.3c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4z"/></svg>';
    a.style.cssText = "position:fixed;right:16px;bottom:calc(" + bottom + "px + env(safe-area-inset-bottom));z-index:2147482000;width:56px;height:56px;border-radius:50%;background:#25D366;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 20px rgba(0,0,0,.28);text-decoration:none";
    var st = document.createElement("style");
    st.textContent = "@keyframes mgWaIn{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}#mg-wa{animation:mgWaIn .4s ease .6s both}#mg-wa:active{filter:brightness(.9)}@media print{#mg-wa{display:none}}@media (prefers-reduced-motion:reduce){#mg-wa{animation:none}}";
    document.head.appendChild(st);
    document.body.appendChild(a);
  }
  if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
})();
