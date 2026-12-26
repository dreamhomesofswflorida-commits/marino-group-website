/* Phone menu for every Marino Group page: adds a Menu button to the top bar when the wide menu is hidden (900px and under).
   To change the links on phones, edit LINKS below. */
(function () {
  function add() {
    var bar = document.querySelector(".top .wrap"), top = document.querySelector(".top");
    if (!bar || !bar.querySelector(".nav") || document.getElementById("mg-menu-btn")) return;
    var LINKS = [["/#buy", "Buy"], ["/homes/", "Search Homes"], ["/areas/", "Areas"], ["/relocate/", "Moving here"], ["/#sell", "Sell"], ["/sell/", "Home Value"], ["/#build", "Build"], ["/open-houses/", "Open Houses"], ["/market/", "Market"], ["/off-market/", "Off-Market"], ["/by-owner/", "By Owner"], ["/#showings", "Showings"], ["/agents/", "Our Team"], ["/blog/", "News"], ["/#contact", "Contact"], ["/portal/", "Customer Portal"], ["/portal/?agent=1", "Agent Portal"]];
    var st = document.createElement("style");
    st.textContent = "#mg-menu-btn,#mg-menu{display:none}@media (max-width:900px){.top .wrap{gap:14px}#mg-menu-btn{display:grid;place-items:center;width:44px;height:44px;margin:-6px -10px -6px 0;padding:0;border:0;background:none;color:inherit;cursor:pointer;flex:none}" +
      "#mg-menu-btn i{display:block;grid-area:1/1;width:22px;height:2px;border-radius:2px;background:currentColor;transition:transform .2s,opacity .2s}#mg-menu-btn i:nth-child(1){transform:translateY(-7px)}#mg-menu-btn i:nth-child(3){transform:translateY(7px)}" +
      ".mg-open #mg-menu-btn i:nth-child(1){transform:rotate(45deg)}.mg-open #mg-menu-btn i:nth-child(2){opacity:0}.mg-open #mg-menu-btn i:nth-child(3){transform:rotate(-45deg)}" +
      ".mg-open #mg-menu{display:grid;grid-template-columns:1fr 1fr;column-gap:24px;position:absolute;left:0;right:0;top:100%;padding:8px 20px 28px;background:#fff;color:#14264a;border-top:1px solid #dfe4ea;box-shadow:0 24px 40px rgba(20,38,74,.14);max-height:calc(100vh - 100%);max-height:calc(100dvh - 70px);overflow:auto;overscroll-behavior:contain}" +
      "#mg-menu a{display:flex;align-items:center;min-height:50px;border-bottom:1px solid #dfe4ea;font:500 17px Inter,Arial,sans-serif;color:inherit;text-decoration:none}#mg-menu a[aria-current]{color:#23649c}" +
      "#mg-menu-btn:focus-visible,#mg-menu a:focus-visible{outline:3px solid #23649c;outline-offset:-2px}.mg-open #mg-wa,.mg-open #mg-lang{display:none!important}}" +
      "@media (max-width:360px){.top .logo{width:104px}}@media (prefers-reduced-motion:reduce){#mg-menu-btn i{transition:none}}";
    document.head.appendChild(st);
    var b = document.createElement("button"); b.type = "button"; b.id = "mg-menu-btn"; b.innerHTML = "<i></i><i></i><i></i>";
    b.setAttribute("aria-label", "Menu"); b.setAttribute("aria-controls", "mg-menu"); b.setAttribute("aria-expanded", "false");
    var n = document.createElement("nav"); n.id = "mg-menu"; n.setAttribute("aria-label", "Menu");
    LINKS.forEach(function (l) { var a = document.createElement("a"); a.href = l[0]; a.textContent = l[1]; if (l[0] === location.pathname) a.setAttribute("aria-current", "page"); n.appendChild(a); });
    bar.appendChild(b); top.appendChild(n);
    var root = document.documentElement;
    function set(o) { root.classList.toggle("mg-open", o); b.setAttribute("aria-expanded", o ? "true" : "false"); }
    b.onclick = function () { set(!root.classList.contains("mg-open")); };
    document.addEventListener("click", function (e) { if (root.classList.contains("mg-open") && !b.contains(e.target) && (!n.contains(e.target) || e.target.closest("a"))) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && root.classList.contains("mg-open")) { set(false); b.focus(); } });
    window.addEventListener("pageshow", function () { set(false); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
})();
