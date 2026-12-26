#!/usr/bin/env python3
"""Gives every page of the website the Marino Group look (css/look.css). Safe to run again any time.
The page builders (build_blog, build_ai, build_relocate, areas_extra) run it at the end, so new pages match by themselves."""
import re, subprocess, os
SKIP = re.compile(r"^(index\.html|models/|app/|marino-homes/|woodenconcept/|mobile/|google|record/|node_modules/)")
FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500&family=Inter:wght@400;500;600&display=swap">'
V = "9"
MAP = {  # old warm palette -> navy, Gulf blue and clean greys
 "#141312":"#14264a","#0f0e0d":"#14264a","#1e1d1c":"#17233a","#1d1b19":"#17233a","#f6f3ee":"#ffffff","#f5f1ea":"#ffffff","#ece6dc":"#f8f7f3","#655f56":"#55617a","#6b645c":"#55617a","#5f5a53":"#55617a","#57504a":"#55617a","#8a8379":"#55617a","#8c8376":"#55617a","#8a7d69":"#55617a",
 "#ddd5c8":"#dfe4ea","#e5ddd1":"#dfe4ea","#e9e3d9":"#dfe4ea","#efe9df":"#dfe4ea","#efe5d5":"#dfe4ea","#b8955d":"#23649c","#b8955a":"#23649c","#8a6d3b":"#23649c","#8a6a35":"#23649c","#7a5a24":"#23649c","#2f5d62":"#1f7f78","#d8c3a0":"#dbe6f0","#e2c9a4":"#dbe6f0","#efe2cb":"#dbe6f0","#f3ece0":"#ffffff",
 "#fbf6ec":"#f8f7f3","#f6f1e8":"#f8f7f3","#f8f3ea":"#f8f7f3","#f4efe6":"#f8f7f3","#cfc6b8":"#c9d6e8","#bdb3a3":"#c9d6e8","#b3aa9c":"#c9d6e8","#e7dfd2":"#ffffff","#2e2b27":"#33456a","#36322d":"#33456a","#2a2723":"#33456a","#4a4540":"#5b6d92","#f6d9a0":"#c79a4b","#fff3dc":"#c79a4b",
 "#b6ea52":"#14264a","#4a7a0c":"#23649c","#16240a":"#ffffff","#f5f6f4":"#f8f7f3","#e9ebe7":"#dfe4ea","#131512":"#17233a","#6c716b":"#55617a"}
HEADER = """<header class="top"><div class="wrap">
  <a href="/" aria-label="Marino Group home"><svg class="logo" viewBox="0 0 1200 520" role="img" aria-label="Marino Group"><text x="120" y="300" font-family="Inter, sans-serif" font-weight="500" font-size="176" letter-spacing="42" fill="currentColor">MARIN</text><circle cx="985" cy="238" r="66" fill="none" stroke="#c79a4b" stroke-width="18"/><text x="600" y="420" text-anchor="middle" font-family="Inter, sans-serif" font-weight="500" font-size="64" letter-spacing="26" fill="currentColor">GROUP</text></svg></a>
  <nav class="nav" aria-label="Main"><a href="/#buy">Buy</a><a href="/homes/">Search Homes</a><a href="/areas/">Areas</a><a href="/#sell">Sell</a><a href="/#build">Build</a><a href="/#team">Our Team</a><a href="/#contact">Contact</a></nav>
  <a class="call" href="tel:+12397762393">(239) 776-2393</a><a class="mg-in" href="/portal/">Sign in</a>
</div></header>"""
LOGO = re.search(r"<svg.*?</svg>", HEADER, re.S).group(0)
def dress(s, f):
    if f in ("course/thanks/index.html", "unsubscribe/index.html"):  # these two were dark all over
        for a, b in (("background:#d8c3a0;color:#141312", "background:#14264a;color:#fff"), ("background:#d8c3a0;color:#1e1d1c", "background:#14264a;color:#fff"), ("#141312", "#ffffff"), ("#f3ece0", "#17233a"), ("#1d1b19", "#f8f7f3"), ("#36322d", "#dfe4ea"), ("#bdb3a3", "#55617a"), ("#d8c3a0", "#23649c")): s = s.replace(a, b)
    s = re.sub(r"@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*(?:[^{}]*\{[^{}]*\}\s*)*\}", "", s)
    s = re.sub(r':root\[data-theme="?dark"?\][^{]*\{[^{}]*\}', "", s)
    s = re.sub(r"#[0-9a-fA-F]{6}\b", lambda m: MAP.get(m.group(0).lower(), m.group(0)), s)
    s = s.replace("color-scheme:light dark", "color-scheme:only light")
    # plain labels, square corners, solid buttons
    s = s.replace("text-transform:uppercase", "text-transform:none")
    s = re.sub(r"letter-spacing:(?:0?\.(?:0[4-9]|[1-9])\d*em|[1-9]px)", "letter-spacing:0", s)
    s = re.sub(r"(font:\s*[^;{}]*?\b1[0-7]px[^;{}]*?)(?:var\(--display\)|Cinzel)", r"\1var(--body,Inter)", s)
    s = re.sub(r"border-radius:(?:[4-9]|[1-9]\d+)px(?: (?:\d+px|0))*", "border-radius:0", s)
    s = re.sub(r"background:(?:var\(--gold-soft\)|#dbe6f0);color:#17233a", "background:#14264a;color:#ffffff", s)
    s = re.sub(r"rgba\(20,\s*19,\s*18,", "rgba(20,38,74,", s)
    s = re.sub(r'<link[^>]*href="https://fonts\.googleapis\.com/css2?\?[^"]*(?:Jost|Figtree|Poppins|Marcellus)[^"]*"[^>]*>', FONTS, s)
    s = re.sub(r"[\"']?(?:Jost|Marcellus)[\"']?(?=\s*[,;}\"'])", "Cinzel", s); s = re.sub(r"[\"']?(?:Figtree|Work Sans)[\"']?(?=\s*[,;}\"'])", "Inter", s)
    # logo: navy on white bars, white on navy, gold ring
    def logo(m):
        t = m.group(0); t = re.sub(r'(<text[^>]*?)fill="[^"]*"', r'\1fill="currentColor"', t); t = re.sub(r'font-family="[^"]*"', 'font-family="Inter, sans-serif"', t)
        t = re.sub(r'<circle[^>]*opacity="[^"]*"[^>]*/>', "", t); return re.sub(r'stroke-width="13"', 'stroke-width="18"', t)
    s = re.sub(r'<symbol id="mg-logo".*?</symbol>', logo, s, flags=re.S)
    if 'class="call"' in s and "mg-in" not in s:
        s = re.sub(r'(<a class="call"[^>]*>[^<]*</a>)', r'\1<a class="mg-in" href="/portal/">Sign in</a>', s, count=1)
    s = re.sub(r"(/js/i18n\.js\?v=)\d+", r"\g<1>17", s); s = re.sub(r"(/js/menu\.js\?v=)\d+", r"\g<1>2", s)
    s = re.sub(r'<link rel="stylesheet" href="/css/look\.css[^>]*>\n?', "", s)
    # pages that only had a small bar get the full menu
    s = re.sub(r'<header class="top"><div class="wrap"><a class="home" href="/">MARINO GROUP</a>.*?</header>', lambda m: HEADER, s, count=1, flags=re.S)
    if 'class="nav"' in s and "/js/menu.js" not in s: s = s.replace("</body>", '<script src="/js/menu.js?v=2" defer></script>\n</body>', 1)
    s = re.sub(r'(<header class="top">(?:(?!</header>|mg-lang-slot).)*?class="nav"(?:(?!</header>|mg-lang-slot).)*?)(<a class="call")', r'\1<span id="mg-lang-slot"></span>\2', s, count=1, flags=re.S)
    if f in ("portal/index.html", "portal/guide/index.html"):
        s = re.sub(r'<img src="[^"]*marino_logo_transparent_gold\.png" alt="Marino Group">', LOGO, s)
    if f == "portal/index.html": s = s.replace('<div class="who" id="who" hidden>', '<span id="mg-lang-slot" style="margin-left:auto"></span>\n  <div class="who" id="who" style="margin-left:0" hidden>') if "mg-lang-slot" not in s else s
    i = s.find("</head>")
    return s[:i] + f'<link rel="stylesheet" href="/css/look.css?v={V}">\n' + s[i:] if i > 0 else s
def apply():
    n = 0; fs = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "*.html"], capture_output=True, text=True).stdout.split("\n")
    for f in fs:
        if not f or SKIP.match(f) or not os.path.exists(f): continue
        a = open(f, encoding="utf-8").read(); b = dress(a, f)
        if a != b: open(f, "w", encoding="utf-8").write(b); n += 1
    print("look:", n, "pages updated")
if __name__ == "__main__": apply()
