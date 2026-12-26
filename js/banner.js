/* Moving banner for the Marino Group website and the Marino Homes app (Dec 22 2026).
   Slides: the holiday of the season (drawn scene), office closings, notices, our listings, and a moving wall of every home we list.
   Content: /announcements.json + /listings/listings.json. Put <div id="mg-banner"></div> where it goes (data-app on the app).
   Preview any day with ?bannerdate=2027-07-03 */
(function () {
  var root = document.getElementById("mg-banner"), LINE = !root; if (LINE) { if (!document.getElementById("mg-news")) return; root = document.createElement("div"); } // the home page shows one text line instead of the moving banner
  var APP = root.hasAttribute("data-app"), NARROW = APP || innerWidth <= 760, CALM = matchMedia("(prefers-reduced-motion:reduce)").matches, HOLD = 6500;
  var qd = new URLSearchParams(location.search).get("bannerdate");
  function nyNow() { // New York date and time as YYYY-MM-DDTHH:MM
    if (qd) return qd.length > 10 ? qd : qd + "T09:00";
    var p = {}; new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute;
  }
  var NOW = nyNow(), TODAY = NOW.slice(0, 10), Y = +TODAY.slice(0, 4);
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function add(s, n) { var d = new Date(s + "T00:00Z"); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function nth(y, m, wd, n) { var d = new Date(Date.UTC(y, m - 1, 1)); d.setUTCDate(1 + (wd - d.getUTCDay() + 7) % 7 + (n - 1) * 7); return iso(d); }
  function easter(y) { var a = y % 19, b = y / 100 | 0, c = y % 100, d = b / 4 | 0, e = b % 4, f = (b + 8) / 25 | 0, g = (b - f + 1) / 3 | 0, h = (19 * a + b - d - g + 15) % 30, i = c / 4 | 0, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * l) / 451 | 0, n = h + l - 7 * m + 114; return y + "-" + ("0" + (n / 31 | 0)).slice(-2) + "-" + ("0" + (n % 31 + 1)).slice(-2); }

  /* every holiday: name, theme, first and last day it shows */
  function holiday() {
    var mem = add(nth(Y, 6, 1, 1), -7), tg = nth(Y, 11, 4, 4), ea = easter(Y);
    var L = [
      ["Happy New Year.", "fireworks", Y + "-01-01", Y + "-01-03", "Here is to the front door you have been picturing."],
      ["Happy Valentine's Day.", "hearts", Y + "-02-11", Y + "-02-14", "Love where you live."],
      ["Happy Easter.", "flowers", add(ea, -4), ea, "Wishing you a bright spring weekend."],
      ["Happy Mother's Day.", "flowers", add(nth(Y, 5, 0, 2), -4), nth(Y, 5, 0, 2), "For the one who makes the house a home."],
      ["Memorial Day.", "flag", add(mem, -3), mem, "We remember and honor those who gave everything."],
      ["Happy Father's Day.", "day", add(nth(Y, 6, 0, 3), -4), nth(Y, 6, 0, 3), "Enjoy the day at home."],
      ["Happy 4th of July.", "july4", Y + "-07-01", Y + "-07-04", "Have a safe and happy Independence Day."],
      ["Happy Labor Day.", "flag", add(nth(Y, 9, 1, 1), -3), nth(Y, 9, 1, 1), "Thank you to everyone who builds Southwest Florida."],
      ["Happy Halloween.", "halloween", Y + "-10-26", Y + "-10-31", "The only kind of scary a home should be."],
      ["Thank you, veterans.", "flag", Y + "-11-08", Y + "-11-11", "Honoring all who served this Veterans Day."],
      ["Happy Thanksgiving.", "harvest", add(tg, -7), add(tg, 1), "Grateful for every family we have worked with."],
      ["Happy Holidays.", "christmas", add(tg, 4), Y + "-12-26", "From all of us at Marino Group, warm wishes from Southwest Florida."],
      ["Happy New Year.", "fireworks", Y + "-12-27", Y + "-12-31", "Here is to the front door you have been picturing."]
    ];
    for (var i = 0; i < L.length; i++) if (TODAY >= L[i][2] && TODAY <= L[i][3]) return { title: L[i][0], theme: L[i][1], text: L[i][4] };
  }
  if (LINE) { window.MG_HOLIDAY = holiday(); return; }

  /* ---------- the drawn scene: a home on the Gulf that dresses up for each holiday ---------- */
  var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function many(n, f) { var s = ""; for (var i = 0; i < n; i++) s += f(i); return s; }
  function palm(x, y, k, lights, d) {
    var fr = [[-104, 26], [-88, -20], [-48, -52], [8, -62], [58, -46], [92, -12], [100, 32]].map(function (p) {
      return '<path d="M0 0Q' + p[0] * .45 + " " + (p[1] - 34) + " " + p[0] + " " + p[1] + "Q" + p[0] * .5 + " " + (p[1] - 10) + ' 0 6Z"/>'; }).join("");
    return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><g class="b-sway" style="animation-delay:' + d + 's"><path class="b-trunk" d="M-9 0Q-2-120 10-232L20-230Q12-110 11 0Z"/>' +
      (lights ? many(9, function (i) { return '<circle class="b-bulb" cx="' + (2 + i * 1.4 + (i % 2 ? 5 : -5)) + '" cy="' + (-18 - i * 24) + '" r="4" style="--i:' + i + '"/>'; }) : "") +
      '<g class="b-frond" transform="translate(15 -232)">' + fr + "</g></g></g>";
  }
  function burst(x, y, r, col, d) {
    return '<g class="b-burst" style="animation-delay:' + d + 's;transform-origin:' + x + "px " + y + 'px" stroke="' + col + '" stroke-width="3.4" stroke-linecap="round">' +
      many(16, function (i) { var a = i * Math.PI / 8, q = i % 2 ? .68 : 1; return '<path d="M' + (x + Math.cos(a) * r * .28).toFixed(1) + " " + (y + Math.sin(a) * r * .28).toFixed(1) + "L" + (x + Math.cos(a) * r * q).toFixed(1) + " " + (y + Math.sin(a) * r * q).toFixed(1) + '"/>'; }) + "</g>";
  }
  function flower(x, y, c, d) { return '<g class="b-pop" style="animation-delay:' + d + "s;transform-origin:" + x + "px " + y + 'px"><path d="M' + x + " " + y + "v" + 26 + '" stroke="#3f6b4a" stroke-width="4"/>' + many(6, function (i) { return '<ellipse cx="' + x + '" cy="' + (y - 9) + '" rx="5" ry="9" fill="' + c + '" transform="rotate(' + i * 60 + " " + x + " " + y + ')"/>'; }) + '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#f6d9a0"/></g>'; }
  function pumpkin(x, y, k, face) { return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><path d="M0-34q3-12 12-13" stroke="#56683c" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="-17" cy="-15" rx="19" ry="19" fill="#c9672a"/><ellipse cx="17" cy="-15" rx="19" ry="19" fill="#c9672a"/><ellipse cy="-15" rx="17" ry="21" fill="#dd7d38"/>' + (face ? '<path class="b-glow" d="M-16-20l7-8 5 9zM16-20l-7-8-5 9zM-17-10q17 15 34 0l-6 1-3 4-4-4-4 5-4-5-4 4-3-4z" fill="#ffe08a"/>' : "") + "</g>"; }
  function skyTop(t) { return t === "halloween" ? "#1b1730" : /christmas|fireworks|july4/.test(t) ? "#0c1c2b" : t === "hearts" ? "#a8506a" : t === "harvest" ? "#8c5636" : "#3f8fa8"; }
  function scene(t) {
    seed = 11;
    var night = /christmas|fireworks|july4|halloween/.test(t), warm = t === "harvest" || t === "hearts";
    var sky = t === "halloween" ? ["#1b1730", "#5a3b63", "#d98a4e"] : night ? ["#0c1c2b", "#1f4152", "#c99a66"] : t === "hearts" ? ["#a8506a", "#dd8f8c", "#f6d3b4"] : warm ? ["#8c5636", "#d49a5e", "#f5dcae"] : ["#3f8fa8", "#8cc6cd", "#f5e6c8"];
    var id = "g" + t, s = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset=".62" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[2] + '"/></linearGradient></defs><rect width="1200" height="520" fill="url(#' + id + ')"/>';
    if (night) s += many(46, function (i) { return '<circle class="b-star" cx="' + (rnd() * 1200 | 0) + '" cy="' + (rnd() * 250 | 0) + '" r="' + (1 + rnd() * 1.5).toFixed(1) + '" style="--i:' + i % 9 + '"/>'; });
    else s += '<g class="b-cloud" fill="#fff" opacity=".6"><path d="M150 120h150a26 26 0 0 0-8-50 44 44 0 0 0-80-14 34 34 0 0 0-54 24 22 22 0 0 0-8 40z"/><path d="M860 90h120a20 20 0 0 0-6-39 36 36 0 0 0-66-10 27 27 0 0 0-44 18 17 17 0 0 0-4 31z"/></g>';
    s += '<circle class="b-ring" cx="560" cy="302" r="54" fill="none" stroke="#fff3dc" stroke-width="9"/>';                       // the ring from the logo, on the horizon
    s += '<rect y="318" width="1200" height="80" fill="' + (night ? "#16323f" : warm ? "#7d6a5a" : "#3a7f8c") + '"/><g class="b-glint" fill="#ffecc8">' + many(7, function (i) { return '<rect x="' + (560 - 46 + i * 5) + '" y="' + (326 + i * 9) + '" width="' + (92 - i * 10) + '" height="3" opacity="' + (.75 - i * .08) + '"/>'; }) + "</g>";
    s += '<path d="M0 392Q300 366 640 384T1200 372V640H0Z" fill="' + (night ? "#15302a" : warm ? "#7a7038" : "#4c8a55") + '"/>';
    s += palm(720, 412, .98, t === "christmas", 0) + palm(1136, 420, 1.12, t === "christmas", -2.2);
    // the home
    s += '<g><path d="M770 424V318H1090V424Z" fill="#f3ece0"/><path d="M930 424V296H1030V424Z" fill="#fffaf0"/><path d="M752 320L812 268H1050L1108 320Z" fill="#2a2a2c"/><path d="M914 300L980 250L1046 300Z" fill="#38383b"/>' +
      '<rect x="792" y="346" width="104" height="78" fill="#33363a"/><path d="M792 365h104M792 384h104M792 403h104" stroke="#474b50" stroke-width="2"/><rect class="b-win" x="954" y="336" width="20" height="60" rx="2"/><rect class="b-win" x="1048" y="342" width="28" height="42" rx="2"/><rect x="984" y="334" width="34" height="90" fill="#6b4a34"/><circle cx="1011" cy="382" r="2.6" fill="#f6d9a0"/></g><path d="M764 640L800 424H890L990 640Z" fill="#cfc4b2" opacity=".85"/>';
    if (t === "christmas") {
      s += '<path d="M752 322L812 270H914L980 252L1046 300L1108 322" fill="none" stroke="#1d3a33" stroke-width="2"/>' + many(23, function (i) { var x = 754 + i * 16, y = x < 812 ? 322 - (x - 752) * .87 : x < 914 ? 270 : x < 980 ? 298 - (x - 914) * .74 : x < 1046 ? 252 + (x - 980) * .74 : 300 + (x - 1046) * .36; return '<circle class="b-bulb" cx="' + x + '" cy="' + (y + 5).toFixed(1) + '" r="4.6" style="--i:' + i + '"/>'; });
      s += '<circle cx="1001" cy="358" r="12" fill="none" stroke="#3f7a52" stroke-width="7"/><path d="M1001 368l-6 9h12z" fill="#c8453c"/>';
      s += '<g transform="translate(662 446)"><rect x="-6" y="-12" width="12" height="16" fill="#6b4a34"/><path d="M0-150L46-84H26L62-44H36L74-8H-74L-36-44H-62L-26-84H-46Z" fill="#2f6b4c"/>' + [[-30, -20], [4, -26], [38, -18], [-20, -54], [18, -58], [-6, -88], [12, -104], [-48, -12], [54, -12]].map(function (p, i) { return '<circle class="b-bulb" cx="' + p[0] + '" cy="' + p[1] + '" r="5" style="--i:' + (i * 2 + 1) + '"/>'; }).join("") + '<path class="b-glow" d="M0-176l6 15 16 1-12 10 4 16-14-9-14 9 4-16-12-10 16-1z" fill="#ffe08a"/></g>';
      s += '<g class="b-pop" style="transform-origin:760px 470px;animation-delay:.5s"><rect x="738" y="436" width="46" height="34" fill="#c8453c"/><path d="M758 436h7v34h-7z" fill="#f6d9a0"/><path d="M761 436q-16-16-18-4zM762 436q16-16 18-4z" fill="#f6d9a0"/></g><g class="b-pop" style="transform-origin:590px 474px;animation-delay:.7s"><rect x="566" y="446" width="40" height="28" fill="#f3ece0"/><path d="M583 446h6v28h-6zM566 457h40v6h-40z" fill="#2f6b4c"/></g>';
      s += many(26, function (i) { return '<circle class="b-fall" cx="' + (rnd() * 1200 | 0) + '" cy="-10" r="' + (1.6 + rnd() * 2.2).toFixed(1) + '" fill="#fff3dc" style="animation-delay:-' + (rnd() * 12).toFixed(1) + "s;animation-duration:" + (9 + rnd() * 7).toFixed(1) + 's"/>'; });
    }
    if (t === "fireworks") s += burst(690, 140, 84, "#f6d9a0", 0) + burst(900, 104, 100, "#fff3dc", .9) + burst(1090, 160, 74, "#7fc4c9", 1.7) + burst(500, 176, 60, "#e58f6a", 2.3);
    if (t === "july4") s += burst(690, 140, 84, "#e2605a", 0) + burst(900, 104, 100, "#ffffff", .9) + burst(1090, 160, 74, "#7fb0ee", 1.7) + burst(500, 176, 60, "#e2605a", 2.3);
    if (t === "hearts") s += many(13, function (i) { var x = 500 + rnd() * 660 | 0, k = (.7 + rnd() * 1.1).toFixed(2); return '<g class="b-rise" style="animation-delay:-' + (rnd() * 9).toFixed(1) + 's"><path transform="translate(' + x + " 470) scale(" + k + ')" d="M0 8C-22-8-14-26 0-15 14-26 22-8 0 8Z" fill="' + (i % 3 ? "#fff3dc" : "#c8343f") + '"/></g>'; });
    if (t === "flag" || t === "july4") s += many(17, function (i) { var x = 770 + i * 20; return '<path class="b-flut" style="animation-delay:' + i * -.13 + "s;transform-origin:" + (x + 9) + 'px 322px" d="M' + x + " 322h18l-9 22z\" fill=\"" + ["#b8323a", "#f8f5ee", "#2c4a7c"][i % 3] + '"/>'; }) + '<g transform="translate(662 440)"><path d="M0 8V-190" stroke="#e8e0d2" stroke-width="6" stroke-linecap="round"/><g class="b-wave"><path d="M4-186h110v66H4z" fill="#f8f5ee"/>' + many(4, function (i) { return '<path d="M4 ' + (-186 + i * 19) + 'h110v9.5H4z" fill="#b8323a"/>'; }) + '<path d="M4-186h46v36H4z" fill="#2c4a7c"/>' + many(12, function (i) { return '<circle cx="' + (11 + i % 4 * 11) + '" cy="' + (-179 + (i / 4 | 0) * 11) + '" r="2" fill="#fff"/>'; }) + "</g></g>";
    if (t === "flowers") s += many(20, function (i) { return flower(560 + i * 31 + (i % 2) * 6, 454 + (i * 7 % 4) * 11, ["#f0a6b4", "#fff3dc", "#e9785f", "#c9a4dc"][i % 4], (i * .05).toFixed(2)); });
    if (t === "harvest") s += pumpkin(660, 462, 1.5) + pumpkin(728, 478, 1.05) + pumpkin(604, 482, .9) + many(18, function (i) { return '<path class="b-fall b-leaf" style="animation-delay:-' + (rnd() * 12).toFixed(1) + "s;animation-duration:" + (8 + rnd() * 6).toFixed(1) + 's" d="M' + (480 + rnd() * 700 | 0) + ' -20q10-14 20 0q-10 14-20 0z" fill="' + ["#c8562f", "#f0b65a", "#9c3f28"][i % 3] + '"/>'; });
    if (t === "halloween") s += pumpkin(660, 462, 1.6, 1) + pumpkin(738, 480, 1.1, 1) + many(6, function (i) { return '<path class="b-bat" style="animation-delay:-' + i * 1.3 + 's" transform="translate(' + (520 + i * 105) + " " + (90 + i * 37 % 90) + ')" d="M0 0q-10-12-26-6 6 4 6 12 10-4 20 6 10-10 20-6 0-8 6-12Q10-12 0 0z" fill="#120f20"/>'; });
    return '<svg class="b-scene" viewBox="' + (NARROW ? "560 0 590 580" : "0 0 1200 520") + '" preserveAspectRatio="' + (NARROW ? "xMidYMax meet" : "xMaxYMax slice") + '" aria-hidden="true">' + s + "</svg>";
  }

  /* ---------- slides ---------- */
  function words(o) {
    return '<div class="b-text"><span class="b-eye">' + esc(o.eyebrow) + "</span><h2>" + esc(o.title) + "</h2>" + (o.big ? '<p class="b-big">' + esc(o.big) + "</p>" : "") + (o.text ? "<p>" + esc(o.text) + "</p>" : "") + (o.extra || "") +
      (o.href ? '<a class="b-btn" href="' + esc(o.href) + '">' + esc(o.cta) + ' <span aria-hidden="true">→</span></a>' : "") + "</div>";
  }
  function nice(t) { return t.replace(/\b(BLVD|DR|LN|AVE|ST|PL|CT|WAY|RD|CIR|TER)\b/g, function (w) { return w[0] + w.slice(1).toLowerCase(); }); }
  function fit(h) { var f = []; if (h.beds != null) f.push(h.beds + " bd" + (h.den ? " + den" : "")); if (h.baths) f.push(h.baths + " ba"); if (h.sqft) f.push(h.sqft + " sq ft"); return f.join(" · "); }
  function sign(top, l1, l2) { return '<div class="b-signwrap" aria-hidden="true"><div class="b-sign"><i></i><small>' + esc(top) + "</small><b>" + esc(l1) + "</b>" + (l2 ? "<small>" + esc(l2) + "</small>" : "") + "</div></div>"; }
  /* open houses come from the MLS sync (open_houses_public), so new ones show up without anyone touching this file */
  function openText(list) {
    var o = { timeZone: "America/New_York" }, day = function (x) { return new Date(x).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: o.timeZone }); }, t = function (x) { return new Date(x).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: o.timeZone }).replace(":00", ""); };
    var h = function (x) { return t(x.start_at) + " to " + t(x.end_at); }, a = list[0], b = list[1];
    return b && h(a) === h(b) ? day(a.start_at) + " and " + day(b.start_at) + " · " + h(a) : day(a.start_at) + " · " + h(a);
  }
  function same(street, addr) { var k = function (x) { return String(x).toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").slice(0, 2).join(" "); }; return k(street) === k(addr); }
  function trio(l) { return '<div class="b-trio" aria-hidden="true">' + l.map(function (h) { return '<figure><img src="/' + esc(h.photo) + '" alt=""><figcaption><b>' + esc(h.price) + "</b>" + esc(nice(h.street)) + "</figcaption></figure>"; }).join("") + "</div>"; }
  function build(A, homes, OH) {
    var S = [], h = holiday();
    if (h) S.push('<div class="b-bg" style="background:' + skyTop(h.theme) + '">' + scene(h.theme) + '</div><div class="b-shade"></div>' + words({ eyebrow: "Marino Group", title: h.title, text: h.text }));
    var hr = A.hours, days = hr ? hr.days.filter(function (d) { return d.date >= TODAY && d.date <= add(TODAY, 5); }) : [];
    if (days.length) {
      var rows = '<ul class="b-hours">' + days.map(function (d) { return "<li><span>" + new Date(d.date + "T12:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }) + "</span><b>" + esc(d.label) + "</b></li>"; }).join("") + "</ul>";
      S.push('<div class="b-bg b-ink"></div>' + words({ eyebrow: hr.eyebrow, title: hr.title, text: hr.text, extra: rows }) + sign("Marino Group", "Closed", "for the holidays"));
    }
    (A.notices || []).filter(function (n) { return (!n.from || NOW >= n.from) && (!n.to || NOW <= n.to); }).forEach(function (n) {
      S.push('<div class="b-bg b-ink"></div>' + words({ eyebrow: n.eyebrow || "Announcement", title: n.title, text: n.text, href: n.href, cta: n.cta || "Learn more" }) +
        (n.photo ? card([n.photo], n.theme === "sold" ? "Just closed" : "") : n.theme === "sold" ? sign("Marino Group", "Just closed", n.place || "") : n.theme === "sign" ? sign("Marino Group", n.sign || "Closed", "") : ""));
    });
    (A.homes || []).forEach(function (a) {
      var m = homes.filter(function (x) { return !x.rent && x.street.toLowerCase().indexOf(a.street.toLowerCase()) === 0; })[0]; if (!m) return; // sold or off the market: the slide goes away by itself
      var db = OH.filter(function (o) { return same(m.street, o.address); }), op = db.length ? openText(db) : a.open && NOW <= a.open.to ? a.open.text : "";
      S.push('<div class="b-bg b-blur" style="background-image:url(' + a.photos[0] + ')"></div><div class="b-shade"></div>' +
        words({ eyebrow: op ? "Open house" : "For sale", title: nice(m.street) + ", " + m.city, big: op, text: m.price + " · " + fit(m), href: "/marino-homes/#home=" + a.mls, cta: "See this home" }) + card(a.photos, m.price));
    });
    var shown = (A.homes || []).map(function (a) { return a.street; });
    OH.forEach(function (o, i) { // open house at a home without its own big photos
      if (shown.some(function (x) { return same(x, o.address); })) return; shown.push(o.address);
      var m = homes.filter(function (x) { return !x.rent && x.photo && same(x.street, o.address); })[0]; if (!m) return;
      S.push('<div class="b-bg b-ink"></div>' + words({ eyebrow: "Open house", title: nice(m.street) + ", " + m.city, big: openText(OH.filter(function (x) { return same(x.address, o.address); })), text: m.price + " · " + fit(m), href: "/open-houses/", cta: "See open houses" }) + trio([m]));
    });
    // the places we cover (real photos, credits on /photo-credits/)
    var M = "/media/cities/", pic = function (l) { return '<div class="b-trio" aria-hidden="true">' + l.map(function (c) { return '<figure><img src="' + M + c[0] + '.jpg" alt="" loading="lazy"><figcaption><b>' + c[1] + "</b></figcaption></figure>"; }).join("") + "</div>"; };
    var naples = '<div class="b-bg b-photo" style="background-image:url(' + M + 'naples-pier.jpg)"></div><div class="b-shade"></div>' + words({ eyebrow: "Where we live and work", title: "This is Naples.", text: "Gulf beaches, downtown on Fifth Avenue South and dinner by the water.", href: "/areas/naples/", cta: "Explore Naples", extra: '<p class="b-note">The Naples Pier before Hurricane Ian. The city is rebuilding it now.</p>' }) + pic([["naples-beach", "Naples Beach"], ["naples-downtown", "Downtown"], ["tin-city", "Tin City"]]);
    var row = function (l, k) { var one = function (dup) { return l.map(function (c) { return '<a href="/areas/' + c[0] + '/"' + (dup ? ' tabindex="-1" aria-hidden="true"' : "") + '><img src="' + M + (c[0] === "naples" ? "naples-beach" : c[0]) + '.jpg" alt="" loading="lazy"><b>' + c[1] + "</b></a>"; }).join(""); }; return '<div class="b-row b-r' + k + '">' + one(0) + one(1) + "</div>"; };
    var cities = '<div class="b-bg b-ink"></div>' + words({ eyebrow: "Areas we cover", title: "Naples to North Port.", text: "Tap a city to see homes and local information.", href: "/areas/", cta: "See all areas" }) + '<div class="b-cities">' +
      row([["naples", "Naples"], ["marco-island", "Marco Island"], ["bonita-springs", "Bonita Springs"], ["estero", "Estero"], ["fort-myers", "Fort Myers"], ["golden-gate-estates", "Golden Gate Estates"]], 0) +
      row([["cape-coral", "Cape Coral"], ["lehigh-acres", "Lehigh Acres"], ["port-charlotte", "Port Charlotte"], ["punta-gorda", "Punta Gorda"], ["north-port", "North Port"]], 1) + "</div>";
    var at = (h ? 1 : 0) + (days.length ? 1 : 0); S.splice(Math.min(S.length, at + 1), 0, naples); S.push(cities);
    var F = homes.filter(function (x) { return !x.rent && x.status !== "Under contract" && x.photo && x.beds && !(A.homes || []).some(function (a) { return same(a.street, x.street); }); });
    if (F.length > 2) { // three different homes every day
      var d0 = Math.floor(Date.parse(TODAY + "T00:00Z") / 864e5) * 3, pick = [0, 1, 2].map(function (k) { return F[(d0 + k) % F.length]; });
      S.push('<div class="b-bg b-ink"></div>' + words({ eyebrow: "For sale", title: "Homes on the market today.", text: "Listed by Marino Group with Waterfront Realty Group, Inc.", href: APP ? "/marino-homes/" : "#listings", cta: "See them all" }) + trio(pick));
    }
    var W = homes.filter(function (x) { return x.photo; });
    if (W.length > 5) {
      var col = function (k) { var l = W.filter(function (_, i) { return i % 3 === k; }), t = l.map(function (x) { return '<img src="/' + esc(x.photo) + '" alt="" loading="lazy">'; }).join(""); return '<div class="b-col b-k' + k + '"><div>' + t + t + "</div></div>"; };
      S.push('<div class="b-bg b-ink"></div>' + words({ eyebrow: "Our listings", title: W.length + " Marino Group listings.", text: "Updated every morning from the Southwest Florida MLS.", href: APP ? "/marino-homes/" : "#listings", cta: "See them all" }) + '<div class="b-wall" aria-hidden="true">' + col(0) + col(1) + col(2) + "</div>");
    }
    return S;
  }
  function card(ph, tag) { return '<div class="b-cards" aria-hidden="true">' + (ph[1] ? '<img class="b-c2" src="' + ph[1] + '" alt="">' : "") + '<figure class="b-c1"><img src="' + ph[0] + '" alt="">' + (tag ? "<figcaption>" + esc(tag) + "</figcaption>" : "") + "</figure></div>"; }

  /* ---------- look and motion ---------- */
  var css = document.createElement("style"); css.textContent = `
#mg-banner{position:relative;height:clamp(440px,58vh,580px);background:#141312;color:#f7f1e7;overflow:hidden;font-family:var(--body);isolation:isolate;container-type:inline-size}
#mg-banner[data-app]{height:430px;border-radius:12px}
#mg-banner *{box-sizing:border-box}
.b-slide{position:absolute;inset:0;visibility:hidden;perspective:1500px;transition:visibility 0s .9s}
.b-slide.on{visibility:visible;transition-delay:0s;z-index:2}
.b-bg,.b-shade{position:absolute;inset:0}
.b-bg{opacity:0;transform:scale(1.07);transition:opacity .9s ease,transform 7.5s cubic-bezier(.16,1,.3,1);background-size:cover;background-position:center}
.on>.b-bg{opacity:1;transform:none}
.b-scene{width:100%;height:100%;display:block}
.b-ink{background:radial-gradient(90% 130% at 82% 30%,#2f5d62 0,#1d3338 45%,#141312 100%)}
.b-blur::after{content:"";position:absolute;inset:0;background:rgba(16,18,20,.66);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.b-shade{background:linear-gradient(90deg,rgba(12,16,20,.62),rgba(12,16,20,.12) 52%,transparent);opacity:0;transition:opacity .9s}.on>.b-shade{opacity:1}
.b-text{position:absolute;z-index:3;left:max(20px,calc((100% - 1140px)/2));top:46%;transform:translateY(-50%);width:min(46%,520px);display:grid;gap:14px;justify-items:start}
.b-text>*{opacity:0;transform:translateY(26px);transition:opacity .35s,transform .35s}
.on .b-text>*{opacity:1;transform:none;transition:opacity .8s cubic-bezier(.16,1,.3,1),transform .9s cubic-bezier(.16,1,.3,1);transition-delay:.35s}
.on .b-text>*:nth-child(2){transition-delay:.45s}.on .b-text>*:nth-child(3){transition-delay:.56s}.on .b-text>*:nth-child(4){transition-delay:.67s}.on .b-text>*:nth-child(5){transition-delay:.78s}
.b-eye{font:500 13px var(--display);letter-spacing:.2em;text-transform:uppercase;color:#f0d9ae}
#mg-banner h2{font:300 clamp(34px,4.6vw,62px)/1.04 var(--display);letter-spacing:-.02em;color:#fff;text-wrap:balance;margin:0}
#mg-banner p{margin:0;font-size:17px;line-height:1.5;color:#efe7da;max-width:42ch}
#mg-banner .b-big{font:500 21px/1.3 var(--display);color:#fff}
.b-btn{display:inline-flex;gap:8px;align-items:center;margin-top:6px;padding:13px 22px;border-radius:999px;background:#d8c3a0;color:#1e1d1c;font:600 15px var(--body);text-decoration:none}
.b-btn span{transition:transform .25s}.b-btn:hover span{transform:translateX(4px)}
.b-hours{list-style:none;margin:4px 0 0;padding:0;width:100%;max-width:400px;border-top:1px solid rgba(247,241,231,.28)}
.b-hours li{display:flex;justify-content:space-between;gap:20px;padding:11px 0;border-bottom:1px solid rgba(247,241,231,.28);font-size:17px}.b-hours b{color:#f0d9ae;font-weight:600}
/* photo cards swing in */
.b-cards{position:absolute;z-index:2;right:max(20px,calc((100% - 1140px)/2));top:46%;width:min(46%,560px);aspect-ratio:3/2;transform:translateY(-50%);transform-style:preserve-3d}
.b-cards img{display:block;width:100%;height:100%;object-fit:cover}
.b-c1{position:absolute;inset:0;margin:0;border:7px solid #fff;border-radius:6px;overflow:hidden;box-shadow:0 30px 70px rgba(0,0,0,.45);opacity:0;transform:translateX(90px) rotateY(-46deg) rotateZ(7deg);transition:opacity .5s,transform .5s}
.on .b-c1{opacity:1;transform:rotateY(-7deg) rotateZ(1.6deg);transition:opacity .6s .2s,transform 1.3s .2s cubic-bezier(.16,1,.3,1)}
.b-c1 img{animation:b-pan 9s ease-out both paused}.on .b-c1 img{animation-play-state:running}
.b-c1 figcaption{position:absolute;right:0;bottom:0;background:#fff;color:#1e1d1c;font:500 20px var(--display);padding:9px 10px 5px 16px;border-radius:6px 0 0 0}
#mg-banner .b-c2{position:absolute;width:52%;height:52%;left:-9%;bottom:-13%;border:6px solid #fff;border-radius:6px;box-shadow:0 20px 44px rgba(0,0,0,.4);z-index:2;opacity:0;transform:translateY(70px) rotateZ(-16deg);transition:opacity .4s,transform .4s}
#mg-banner .on .b-c2{opacity:1;transform:rotateZ(-4deg);transition:opacity .6s .7s,transform 1.1s .7s cubic-bezier(.16,1,.3,1)}
@keyframes b-pan{from{transform:scale(1.14)}to{transform:scale(1)}}
/* hanging sign */
.b-signwrap{position:absolute;z-index:2;right:max(7%,calc((100% - 1000px)/2));top:-10px;opacity:0;transform:translateY(-120%);transition:transform .6s,opacity .3s}
.on .b-signwrap{opacity:1;transform:none;transition:transform 1.1s .25s cubic-bezier(.2,1.25,.4,1),opacity .2s .25s}
.b-sign{position:relative;margin-top:150px;width:360px;padding:34px 24px 30px;text-align:center;background:#f7f1e7;color:#1e1d1c;border-radius:14px;box-shadow:0 26px 60px rgba(0,0,0,.45);transform-origin:50% -150px;animation:b-swing 4.2s ease-in-out infinite;display:grid;gap:6px}
.b-sign::before{content:"";position:absolute;inset:9px;border:2px solid #b8955d;border-radius:8px}
.b-sign i{position:absolute;left:50%;top:-150px;width:220px;height:152px;margin-left:-110px;background:linear-gradient(to top right,transparent calc(50% - 1.5px),#d8c3a0 50%,transparent calc(50% + 1.5px)) left/50% 100% no-repeat,linear-gradient(to bottom right,transparent calc(50% - 1.5px),#d8c3a0 50%,transparent calc(50% + 1.5px)) right/50% 100% no-repeat}
.b-sign b{font:400 60px/1 var(--display);letter-spacing:-.01em}.b-sign small{font:500 15px var(--display);letter-spacing:.14em;text-transform:uppercase;color:#7a6034}
@keyframes b-swing{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}
/* moving wall of listings */
.b-wall{position:absolute;z-index:1;right:max(0px,calc((100% - 1240px)/2));top:-20%;width:min(50%,620px);height:140%;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;transform:rotate(6deg) translateX(60px);opacity:0;transition:opacity .5s,transform .5s}
.on .b-wall{opacity:1;transform:rotate(6deg);transition:opacity .9s .2s,transform 1.4s .2s cubic-bezier(.16,1,.3,1)}
.b-col{overflow:hidden}.b-col>div{display:grid;animation:b-up 34s linear infinite}.b-k1>div{animation-direction:reverse}
.b-col img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:6px;display:block;margin-bottom:12px;animation:none!important}
@keyframes b-up{to{transform:translateY(-50%)}}
/* three homes of the day */
.b-trio{position:absolute;z-index:2;right:max(20px,calc((100% - 1140px)/2));top:46%;transform:translateY(-50%);width:min(50%,580px);height:400px}
.b-trio figure{position:absolute;margin:0;width:32%;background:#fff;color:#1e1d1c;padding:7px 7px 0;border-radius:6px;box-shadow:0 22px 50px rgba(0,0,0,.42);opacity:0;transform:translateY(120px) rotate(14deg);transition:opacity .35s,transform .4s}
.b-trio figure:nth-child(1){left:0;top:110px}.b-trio figure:nth-child(2){left:34%;top:60px}.b-trio figure:nth-child(3){left:68%;top:120px}.b-trio figure:only-child{left:22%;top:50px;width:330px}
.on .b-trio figure{opacity:1;transform:rotate(-4deg);transition:opacity .6s .25s,transform 1.1s .25s cubic-bezier(.16,1,.3,1)}.on .b-trio figure:nth-child(2){transform:rotate(4deg);transition-delay:.45s}.on .b-trio figure:nth-child(3){transform:rotate(-1deg);transition-delay:.65s}
.b-trio img{display:block;width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:3px}.b-trio figcaption{padding:8px 4px 9px;font-size:12.5px;line-height:1.3;display:grid;white-space:nowrap;overflow:hidden}.b-trio b{font:500 18px var(--display)}
/* places */
.b-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(18,10,14,.6),rgba(18,10,14,.15))}
#mg-banner .b-note{font-size:13px;color:#f3dfc6}
.b-cities{position:absolute;z-index:2;right:0;top:46%;transform:translateY(-50%);width:max(50%,calc(50% + 40px));display:grid;gap:14px;overflow:hidden;opacity:0;transition:opacity .4s;-webkit-mask:linear-gradient(90deg,transparent,#000 9%);mask:linear-gradient(90deg,transparent,#000 9%)}
.on .b-cities{opacity:1;transition:opacity .9s .25s}
.b-row{display:flex;width:max-content;animation:b-left 46s linear infinite}.b-r1{animation-direction:reverse;animation-duration:42s}
.b-row:hover,.b-row:focus-within{animation-play-state:paused}
.b-row a{position:relative;display:block;width:262px;height:188px;margin-right:14px;border-radius:8px;overflow:hidden;color:#fff;text-decoration:none}
.b-row img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s cubic-bezier(.16,1,.3,1)}.b-row a:hover img{transform:scale(1.06)}
.b-row a::after{content:"";position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(10,13,16,.78))}
.b-row b{position:absolute;z-index:1;left:14px;bottom:9px;font:500 19px var(--display)}
.b-row a:focus-visible{outline:3px solid #f0d9ae;outline-offset:-3px}
@keyframes b-left{to{transform:translateX(-50%)}}
.b-line a{color:inherit}
/* controls: progress bars, pause, line under it */
.b-ctl{position:absolute;z-index:5;left:max(20px,calc((100% - 1140px)/2));right:max(20px,calc((100% - 1140px)/2));bottom:16px;display:flex;align-items:center;gap:8px}
.b-ctl::before{content:"";position:absolute;inset:-46px -100vw -16px;z-index:-1;background:linear-gradient(transparent,rgba(10,13,16,.6));pointer-events:none}
.b-ctl button{border:0;background:none;padding:0;cursor:pointer;color:inherit}
.b-dot{width:44px;height:24px;display:grid;align-items:center}
.b-dot span{display:block;height:3px;border-radius:3px;background:rgba(255,255,255,.38);overflow:hidden}.b-dot i{display:block;height:100%;width:0;background:#fff}
.b-dot.on i{animation:b-fill var(--hold) linear both}.b-dot.done i{width:100%}
.paused .b-dot.on i{animation-play-state:paused}
.b-pause{width:32px;height:32px;display:grid;place-items:center;border-radius:50%}.b-pause svg{width:16px;height:16px;fill:#fff}
.b-ctl button:focus-visible{outline:2px solid #f0d9ae;outline-offset:2px}
.b-line{margin-left:auto;font-size:12px;color:#e9e0d2;text-shadow:0 1px 3px rgba(0,0,0,.6);text-align:right}
@keyframes b-fill{to{width:100%}}
/* the scene */
.b-trunk{fill:#5b4636}.b-frond{fill:#2f6246}.b-win{fill:#ffdf9c;animation:b-glow 5s ease-in-out infinite}.b-star{fill:#fff;animation:b-tw 3.4s ease-in-out infinite;animation-delay:calc(var(--i)*-.45s)}
.b-sway{transform-origin:0 0;animation:b-sway 5.5s ease-in-out infinite}.b-cloud{animation:b-cloud 40s ease-in-out infinite alternate}.b-ring{filter:drop-shadow(0 0 14px rgba(246,217,160,.9));animation:b-glow 4.5s ease-in-out infinite}.b-glint{animation:b-tw 3s ease-in-out infinite}.b-glow{animation:b-glow 2s ease-in-out infinite}
.b-bulb{fill:#ffd36e;animation:b-tw 1.6s ease-in-out infinite;animation-delay:calc(var(--i)*-.37s)}.b-bulb:nth-child(3n){fill:#f0574d}.b-bulb:nth-child(3n+1){fill:#6fd0a6}
.b-fall{animation:b-fall 11s linear infinite}.b-leaf{transform-box:fill-box}.b-rise{animation:b-rise 9s linear infinite}.b-burst{animation:b-burst 3s ease-out infinite both}.b-pop{animation:b-pop .9s cubic-bezier(.2,1.5,.4,1) both}.b-flut{animation:b-flut 1.8s ease-in-out infinite}.b-wave{transform-origin:4px -153px;animation:b-wave 2.6s ease-in-out infinite}.b-bat{animation:b-bat 7s ease-in-out infinite}
@keyframes b-tw{50%{opacity:.3}}@keyframes b-glow{50%{opacity:.72}}@keyframes b-sway{0%,100%{transform:rotate(-1.3deg)}50%{transform:rotate(1.7deg)}}@keyframes b-cloud{to{transform:translateX(90px)}}
@keyframes b-fall{to{transform:translate(-40px,560px)}}@keyframes b-rise{0%{opacity:0;transform:none}15%{opacity:1}100%{opacity:0;transform:translateY(-420px)}}
@keyframes b-burst{0%{opacity:0;transform:scale(.1)}18%{opacity:1}55%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.1) translateY(10px)}}
@keyframes b-pop{from{transform:scale(0)}}@keyframes b-flut{50%{transform:skewX(9deg)}}@keyframes b-wave{0%,100%{transform:skewY(-2.4deg)}50%{transform:skewY(3deg) scaleX(.96)}}@keyframes b-bat{50%{translate:34px -26px}}
/* phones */
@media (max-width:760px){#mg-banner{height:560px}}
#mg-banner[data-app]{height:500px}
@container (max-width:760px){
.b-shade{background:linear-gradient(rgba(12,16,20,.5),rgba(12,16,20,.2) 45%,transparent 70%)}
.b-text{top:24px;transform:none;left:20px;width:auto;right:20px;gap:8px}
#mg-banner h2{font-size:34px}#mg-banner p{font-size:15px;max-width:none}#mg-banner .b-big{font-size:16px}
.b-btn{padding:10px 18px;font-size:14px;margin-top:4px}
.b-cards{top:auto;bottom:84px;right:26px;width:min(66%,300px);transform:none}#mg-banner[data-app] .b-cards{width:min(58%,300px);bottom:80px}
.b-c1{border-width:5px}.b-c1 figcaption{font-size:17px}#mg-banner .b-c2{border-width:4px;left:-34%;bottom:-6%}
.b-signwrap{right:0;left:0;top:auto;bottom:84px;display:grid;justify-items:center}.b-sign{width:220px;margin:0;padding:20px 14px 16px;transform-origin:50% -40px}.b-sign i{top:-50px;height:52px;width:110px;margin-left:-55px}.b-sign b{font-size:36px}.b-sign small{font-size:11px}
#mg-banner[data-app] .b-signwrap{bottom:66px}#mg-banner[data-app] .b-sign{width:180px;padding:14px 10px 12px}#mg-banner[data-app] .b-sign i{display:none}#mg-banner[data-app] .b-sign b{font-size:30px}
.b-hours li{padding:7px 0;font-size:15px}
.b-trio{top:auto;bottom:92px;left:14px;right:14px;width:auto;height:150px;transform:none}.b-trio figure{width:32%;padding:4px 4px 0}.b-trio figure:nth-child(1){left:0;top:14px}.b-trio figure:nth-child(2){left:34%;top:0}.b-trio figure:nth-child(3){left:68%;top:18px}.b-trio figure:only-child{left:calc(50% - 105px);top:-20px;width:210px}.b-trio figcaption{padding:4px 3px 5px;font-size:0}.b-trio b{font-size:15px}
.b-cities{top:auto;bottom:86px;left:0;width:100%;transform:none;gap:8px;-webkit-mask:none;mask:none}.b-row a{width:150px;height:104px;margin-right:8px}.b-row b{font-size:15px;left:10px;bottom:6px}#mg-banner .b-note{font-size:12px}
.b-wall{top:auto;bottom:-6%;right:-4%;width:108%;height:62%}#mg-banner[data-app] .b-wall{height:54%}
.b-ctl::before{display:none}.b-ctl{left:0;right:0;bottom:0;padding:26px 16px 10px;flex-wrap:wrap;gap:4px 7px;background:linear-gradient(transparent,rgba(10,13,16,.86) 55%)}
.b-dot{width:26px}.b-line{margin:0;width:100%;text-align:left;font-size:10.5px;line-height:1.35}
}
@media (prefers-reduced-motion:reduce){#mg-banner *{animation:none!important;transition:none!important}.b-burst{opacity:1!important}}
`;
  document.head.appendChild(css);

  function run(S) {
    if (!S.length) { root.remove(); return; }
    root.setAttribute("role", "region"); root.setAttribute("aria-roledescription", "carousel"); root.setAttribute("aria-label", "News from Marino Group");
    root.style.setProperty("--hold", HOLD + "ms");
    root.innerHTML = S.map(function (s) { return '<div class="b-slide">' + s + "</div>"; }).join("") +
      '<div class="b-ctl"><button class="b-pause" type="button"></button>' + S.map(function (_, i) { return '<button class="b-dot" type="button" aria-label="Slide ' + (i + 1) + '"><span><i></i></span></button>'; }).join("") +
      '<span class="b-line">Marino Group by Jorge Marino LLC, brokered by Waterfront Realty Group, Inc. · Equal Housing Opportunity · <a href="/photo-credits/">Photo credits</a></span></div>';
    var sl = root.querySelectorAll(".b-slide"), dots = root.querySelectorAll(".b-dot"), pb = root.querySelector(".b-pause"), i = -1, t, left = HOLD, t0, off = CALM, hid = false;
    function go(n) {
      i = (n + sl.length) % sl.length;
      sl.forEach(function (x, k) { x.classList.toggle("on", k === i); x.inert = k !== i; });
      dots.forEach(function (x, k) { x.classList.remove("on"); void x.offsetWidth; x.classList.toggle("on", k === i); x.classList.toggle("done", k < i); });
      left = HOLD; tick();
    }
    function tick() { clearTimeout(t); if (off || hid || sl.length < 2) return; t0 = Date.now(); t = setTimeout(function () { go(i + 1); }, left); }
    function state() { var stop = off || hid; root.classList.toggle("paused", stop); if (stop) { clearTimeout(t); if (t0) left = Math.max(400, left - (Date.now() - t0)); t0 = 0; } else tick(); }
    function icon() { pb.setAttribute("aria-label", off ? "Play" : "Pause"); pb.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + (off ? "M4 2l10 6-10 6z" : "M3 2h4v12H3zM9 2h4v12H9z") + '"/></svg>'; }
    pb.onclick = function () { off = !off; icon(); state(); };
    dots.forEach(function (d, k) { d.onclick = function () { go(k); }; });
    var x0 = null, y0; root.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    root.addEventListener("touchend", function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) go(i + (dx < 0 ? 1 : -1)); }, { passive: true });
    document.addEventListener("visibilitychange", function () { hid = document.hidden; state(); });
    icon(); root.classList.toggle("paused", off); requestAnimationFrame(function () { requestAnimationFrame(function () { go(0); }); });
  }
  function j(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
  function openHouses() {
    var cfg = window.MG_CONFIG ? Promise.resolve() : new Promise(function (ok) { var c = document.createElement("script"); c.src = "/js/config.js?v=20261215"; c.onload = c.onerror = ok; document.head.appendChild(c); });
    var get = cfg.then(function () { var C = window.MG_CONFIG || {}; if (!C.SUPABASE_URL) return [];
      return fetch(C.SUPABASE_URL + "/rest/v1/open_houses_public?select=address,start_at,end_at&order=start_at", { headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + C.SUPABASE_ANON_KEY } }).then(function (r) { return r.ok ? r.json() : []; }); })
      .then(function (l) { return l.filter(function (o) { return o.address && o.end_at && new Date(o.end_at) > Date.now(); }); }).catch(function () { return []; });
    return Promise.race([get, new Promise(function (ok) { setTimeout(function () { ok([]); }, 2500); })]); // never hold the banner back
  }
  Promise.all([j("/announcements.json"), j("/listings/listings.json"), openHouses()]).then(function (r) { run(build(r[0] || {}, (r[1] && r[1].homes) || [], r[2] || [])); });
})();
