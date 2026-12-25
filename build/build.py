"""Builds Dan's AI Lab into ../public.  Run: python3 build.py"""
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))

SITE = "https://dansailab.org"
OUT = os.path.join(os.path.dirname(__file__), "..", "public")

ICON = {
    "target": '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    "slides": '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    "printer": '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/></svg>',
    "chat": '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    "spark": '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>',
}

NAV = [("/", "Home"), ("/apps", "Apps"), ("/slideshows", "Slideshows"), ("/gallery", "Gallery"), ("/videos", "Videos"),
       ("/forum", "Forum"), ("/about", "About")]

# ---------- the catalogue: add new creations here ----------
CREATIONS = [
    dict(title="Gaz the Plumber and Kenny the Apprentice", kind="Comic · Public", tag="orange", href="/slideshows/gaz-the-plumber",
         blurb="A twelve-page British comedy comic about a plumber and his sneezing apprentice. Turn the pages yourself.", more="Read the comic →",
         thumb="/slideshows/gaz-the-plumber/cover-kenny.jpg", section="slideshows", new=True),
    dict(title="Picture Gallery", kind="Pictures · Public", tag="", href="/gallery",
         blurb="Pictures made with AI. Tap one to see it full size.", more="Look around →",
         thumb="/gallery/bluebell-dog-small.jpg", section="gallery", new=True),
    dict(title="Pulse Shift Tracker", kind="App · Public", tag="", href="https://pulse.dansailab.org",
         blurb="Link your shift calendar, search for your shifts by name, and see your hours worked and booked at a glance.", more="Open the app →", thumb="/apps/pulse-shift-tracker.jpg", section="apps", new=True),
    dict(title="Lancet's Log", kind="App · Public", tag="", href="https://lancet.dansailab.org/",
         blurb="A private diary for glucose and insulin. No login needed, and it works offline.",
         more="Open the app →", thumb="/apps/lancets-log.jpg", note="Not a medical device", section="apps", new=True),
    dict(title="Address Printer", kind="App · Public", tag="", href="https://print.dansailab.org/",
         blurb="Print neat UK address labels straight from your phone. Avery label sheets, envelopes or a whole page, with a live preview. Free to use, and works offline. An optional free account keeps your address book the same on all your devices. Prints with AirPrint, no extra apps needed.",
         more="Open the app →", thumb="/apps/address-printer.jpg", section="apps", new=True),
    dict(title="Match Day", kind="App · Invite only · Beta", tag="", href="/match-day",
         blurb="For grassroots football coaches. Pick your team, run the match clock, record goals and substitutions, and see every player's minutes at full time. Starts empty, works with no signal, sign in to keep fixtures the same on all your devices, and players' details stay on your own device.",
         more="Open Beta 1.4 →", thumb="/apps/match-day.jpg", section="apps", new=True),
    dict(title="Campus Hop", kind="App · Invite only · Beta", tag="", href="https://campus.dansailab.org/",
         blurb="Class timetable and commute planner for students and parents. It works out when to leave by train, Underground and bus, saves any view as a PDF, and keeps your timetable locked with your own passphrase. Try it with made-up sample data first.",
         more="Open the app →", thumb="/apps/campus-hop.jpg", section="apps", new=True),
    dict(title="Archery Score Card", kind="App · Public", tag="", href="https://dansailab.org/archery/",
         blurb="Score a field archery round target by target on your phone, with totals worked out for you.", more="Open the app →", thumb="/apps/archery-score-card.jpg", section="apps", new=True),
]


def card(c):
    thumb = f'<div class="thumb"><img src="{c["thumb"]}" alt="" width="800" height="600" loading="lazy"></div>' if c.get("thumb") else ""
    more = f'<a class="more" href="{c["href"]}">{c["more"]}</a>' if c["href"] else f'<span class="more" style="color:var(--muted)">{c["more"]}</span>'
    note = f'<p class="note">⚠ {c["note"]}</p>' if c.get("note") else ""
    cls = "card fx" if c["href"] else "card fx soon"
    if c.get("thumb"):
        cls += " has-thumb"         # picture cards get the fixed size; small text-only cards stay compact
    if c.get("note"):
        cls += " has-note"          # the note takes one line of the fixed text area, so the blurb gets one line less
    new = '<span class="tag orange" style="position:absolute;top:-14px;right:16px;transform:rotate(4deg)">New!</span>' if c.get("new") else ""
    # Every card is the same fixed size. A blurb too long for its space is cut short and gets a "…more" button
    # (see site.js), which floats the card up and opens it to show all the text.
    return f'''<div class="slot"><article class="{cls}">{new}<div class="inner">{thumb}
<span class="tag {c["tag"]}">{c["kind"]}</span>
<h3>{c["title"]}</h3>
<div class="text"><div class="bw"><p class="blurb">{c["blurb"]}</p><button type="button" class="morebtn" hidden aria-expanded="false">…more</button></div>{note}</div>
{more}
</div></article></div>'''


def page(path, title, body, desc="Apps, slideshows and videos made with AI by Dan. Shared with family and friends.",
         image="/og.jpg", extra_head="", scripts=""):
    url = SITE + (path if path != "/index" else "/")
    nav = "\n".join(
        f'<a href="{h}"{" aria-current=page" if (h == path or (h != "/" and path.startswith(h))) else ""}>{n}</a>'
        for h, n in NAV)
    full_title = title if title == "Dan's AI Lab" else f"{title} · Dan's AI Lab"
    return f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{full_title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#F4F1FF">
<link rel="canonical" href="{url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Dan's AI Lab">
<meta property="og:title" content="{full_title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}{image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/fonts/bricolage-grotesque-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=3">
{extra_head}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="wrap">
<header class="site-header">
<a class="logo" href="/"><span class="logo-mark">{ICON["spark"]}</span>Dan's AI Lab</a>
<nav class="main-nav" aria-label="Main">
{nav}
<a class="nav-members" href="/members"{" aria-current=page" if path == "/members" else ""}>Members</a>
</nav>
</header>
<main id="main">
{body}
</main>
<footer class="site-footer">
<span>© <span data-year>2026</span> Dan's AI Lab · Made with Claude</span>
<nav aria-label="Footer"><a href="/privacy">Privacy</a><a href="/about">About</a><button class="btn btn-sm" type="button" data-share>Share this site</button></nav>
</footer>
</div>
<div class="toast" role="status" aria-live="polite"></div>
<script src="/site.js?v=3" defer></script>
{scripts}
</body>
</html>
'''


def write(rel, html):
    p = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w").write(html)


# ---------- "Why PWAs" pop-up on the home page ----------
WHY = """<dialog id="why-pwa" class="popout" aria-label="Why I distribute my apps as PWAs">
<button class="btn btn-sm popout-close" type="button" data-close>Close ✕</button>
<p class="popout-hint">Tip: turn your phone sideways, or swipe across the picture.</p>
<div class="popout-pic"><img src="/why-pwa.jpg" alt="Why I distribute my apps as PWAs. Easy to use: installs directly to your home screen with zero app store hassle. Multi-device sync: keeps your data updated across phone, tablet and PC. Built-in security: runs safely sandboxed with secure, modern web standards. 100% on your device: all your data stays on your own device, never sent to a cloud." width="1800" height="1012" loading="lazy"></div>
</dialog>"""

# ---------- Home ----------
home = f'''
<section class="hero">
<div class="hero-text">
<h1>Welcome to the <span class="hl">workshop.</span></h1>
<p class="lead">Apps, slideshows and videos I've made with AI. Shared with family and friends. Poke around, try things out, break stuff.</p>
<div class="btns">
<a class="btn btn-primary" href="/slideshows/gaz-the-plumber">Read the new comic</a>
<a class="btn" href="/apps">Explore the apps</a>
<a class="btn btn-why" href="/why-pwa.jpg" data-popout="why-pwa" data-wiggle>Why I distribute my apps as PWAs</a>
</div>
</div>
<div class="tiles">
<a class="tile" href="/apps">{ICON["target"]}Apps</a>
<a class="tile" href="/slideshows">{ICON["slides"]}Slideshows</a>
<a class="tile" href="/gallery"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-9 9"/></svg>Gallery</a>
<a class="tile" href="/forum">{ICON["chat"]}Forum</a>
</div>
</section>

<section class="section">
<div class="section-head"><h2>Fresh off the bench</h2><a href="/apps" style="font-weight:700">See everything →</a></div>
<div class="grid">
{"".join(card(c) for c in CREATIONS)}
</div>
</section>

<section class="band">
<div>
<p class="kicker">Coming soon</p>
<h2>The Lab Forum</h2>
<p style="margin-top:14px;font-size:17px">Open groups for everyone, private groups for family. Chat, react, vote and share photos.</p>
</div>
<div class="chips">
<span class="chip" style="background:var(--orange)">Reactions</span>
<span class="chip" style="background:var(--sun)">Polls</span>
<span class="chip" style="background:var(--mint)">Photo sharing</span>
<span class="chip" style="background:var(--lilac)">Private groups</span>
</div>
</section>

<section class="section" style="display:flex;flex-wrap:wrap;gap:32px;align-items:center">
<div style="flex:1 1 420px;min-width:0">
<h2>Hi, I'm Dan</h2>
<p class="lead" style="margin-top:14px">I don't write code. I describe what I want in plain English and build it with AI. This is where everything I make ends up.</p>
</div>
<div style="flex:0 1 auto"><a class="btn" href="/about">More about the lab</a></div>
</section>
'''
home += WHY
write("index.html", page("/index", "Dan's AI Lab", home))

# ---------- Apps ----------
apps = [c for c in CREATIONS if c["section"] == "apps"]
write("apps.html", page("/apps", "Apps", f'''
<section class="page-hero"><p class="kicker">Apps</p><h1>Little tools that do one job well.</h1>
<p class="lead">Each one opens right here in your browser, on a phone or a computer. No downloads, no sign-ups.</p></section>
<section class="section"><div class="grid">{"".join(card(c) for c in apps)}</div></section>
''', desc="Small, useful apps made with AI by Dan."))

# ---------- Slideshows ----------
shows = [c for c in CREATIONS if c["section"] == "slideshows"]
write("slideshows.html", page("/slideshows", "Slideshows", f'''
<section class="page-hero"><p class="kicker">Slideshows &amp; pitches</p><h1>Flick through. Swipe, tap or use the arrow keys.</h1></section>
<section class="section"><div class="grid">{"".join(card(c) for c in shows)}</div></section>
''', desc="Comics, slideshows and pitches made with AI by Dan."))

# ---------- Comic ----------
# public/slideshows/gaz-the-plumber.html is Dan's finished comic file (not generated); only small fixes he asks for.

# ---------- Gallery ----------
PICTURES = [  # (file name in public/gallery, title, width, height)
    ("bluebell-dog", "Among the bluebells", 1195, 896),
    ("pup-in-disguise", "Pup in disguise", 896, 1195),
    ("bluebell-pup", "Bluebell pup", 1195, 896),
    ("million-billion-trillion", "A million, a billion, a trillion", 1408, 768),
    ("teddy-beach-day", "Teddy’s beach day", 2576, 1449),
    ("teddy-great-escape", "The great banister escape", 2576, 1449),
    ("teddy-kung-fu", "Kung fu teddy", 2576, 1449),
    ("teddy-joust", "Sir Ted and the joust", 2576, 1449),
]
shots = "".join(f'''<article class="card"><a href="/gallery/{f}.webp"><img src="/gallery/{f}-small.jpg" alt="{t}" width="{w}" height="{h}" loading="lazy" style="display:block;width:100%;height:auto;border-radius:12px"></a>
<h3>{t}</h3></article>''' for f, t, w, h in PICTURES)
write("gallery.html", page("/gallery", "Gallery", f'''
<section class="page-hero"><p class="kicker">Gallery</p><h1>Pictures made with AI.</h1>
<p class="lead">Tap a picture to see it full size.</p></section>
<section class="section"><div class="grid" data-gallery style="align-items:start">{shots}</div></section>
''', desc="AI pictures made by Dan.",
    extra_head='<link rel="stylesheet" href="/gallery-viewer.css?v=1">',
    scripts='<script src="/gallery-viewer.js?v=1" defer></script>'))

# ---------- Videos ----------
write("videos.html", page("/videos", "Videos", '''
<section class="page-hero"><p class="kicker">Videos</p><h1>Short AI videos are on the way.</h1>
<p class="lead">This is where my short AI-made videos will live. They'll play right here on any phone or computer.</p></section>
<section class="section"><div class="grid"><article class="card soon"><span class="tag grey">Coming soon</span><h3>First video</h3><p>In the works. Check back soon.</p></article></div></section>
'''))

# ---------- Forum ----------
write("forum.html", page("/forum", "Forum", '''
<section class="page-hero"><p class="kicker">Forum</p><h1>The Lab Forum is being built.</h1>
<p class="lead">A friendly place to chat about anything on the site, with open groups for everyone and private groups just for family.</p></section>
<section class="section"><div class="grid">
<article class="card soon"><span class="tag">Public groups</span><h3>Open to all</h3><p>Chat about the apps, comics and videos with anyone who visits.</p></article>
<article class="card soon"><span class="tag sun">Private groups</span><h3>Invite only</h3><p>Family groups that only invited members can see.</p></article>
<article class="card soon"><span class="tag lilac">Fun bits</span><h3>Reactions, polls, photos</h3><p>Like and react to posts, run quick polls and share pictures.</p></article>
</div></section>
'''))

# ---------- Members ----------
write("members.html", page("/members", "Members", '''
<section class="page-hero"><p class="kicker">Members area</p><h1>Invite only.</h1>
<p class="lead">Some things here are just for family and friends. The members area opens soon. You'll need an invite key from Dan to get in.</p></section>
<section class="section"><div class="panel-box prose"><h2 style="margin-top:0">How it will work</h2>
<p>Dan sends you a personal invite key. Pop it in once on this page and your phone or computer remembers you. Nothing personal is ever shown on the public side of the site.</p></div></section>
'''))

# ---------- About ----------
write("about.html", page("/about", "About", '''
<section class="page-hero"><p class="kicker">About</p><h1>Hi, I'm Dan.</h1>
<p class="lead">I don't write code. I describe what I want in plain English, and AI builds it. Dan's AI Lab is where everything I make ends up, so family and friends can try it.</p></section>
<section class="section prose">
<h2 style="margin-top:0">How it's made</h2>
<p>Every app, comic and slideshow here started as a chat. I explain the idea, ask lots of questions, and keep tweaking until it's right. The site itself was built the same way.</p>
<h2>Works everywhere</h2>
<p>The site reshapes itself to fit your screen, so it works the same on a phone, tablet or computer. On a phone you can add it to your home screen and it'll open like an app.</p>
<h2>Say hello</h2>
<p>A message box is coming with the forum. Until then, message me the usual way.</p>
</section>
'''))

# ---------- Privacy ----------
write("privacy.html", page("/privacy", "Privacy", '''
<section class="page-hero"><p class="kicker">Privacy</p><h1>Short and simple.</h1></section>
<section class="section prose">
<p>This site doesn't use advertising, doesn't sell anything and doesn't set tracking cookies.</p>
<p>Fonts and pictures are served from this site itself, so visiting doesn't tell anyone else about you.</p>
<p>Personal details about family and friends are never put on the public side of the site without their permission.</p>
<h2>Match Day app</h2>
<p>Players, availability, match records, training and subs stay on your own device. If you sign in to sync, your email address, a scrambled form of your password, your club, seasons, fixtures, opponent clubs and referees' contact details are stored online (with Cloudflare) so your devices match. Only add a referee's details if they're happy for you to keep them. You can delete your account in the app, under More, then Sign in and sync, or ask Dan to do it.</p>
<p>When the members area and forum open, this page will explain exactly what they store and how to ask for anything to be removed.</p>
</section>
'''))

# ---------- 404 ----------
write("404.html", page("/404", "Page not found", '''
<section class="page-hero"><p class="kicker">Error 404</p><h1>That page has sprung a leak.</h1>
<p class="lead">It might have moved, or never existed. Gaz is looking into it.</p>
<div class="btns"><a class="btn btn-primary" href="/">Back to the home page</a></div></section>
'''))

# ---------- app manifest (Add to home screen) ----------
write("site.webmanifest", json.dumps({
    "name": "Dan's AI Lab", "short_name": "AI Lab", "start_url": "/", "display": "standalone",
    "background_color": "#F4F1FF", "theme_color": "#F4F1FF",
    "icons": [{"src": "/icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, indent=1))

print("built", len(os.listdir(OUT)), "items")
