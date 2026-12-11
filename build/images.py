"""Renders the site's PNG pictures (cover, share previews, icons). Run after build.py."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from comic import PANELS, DEFS
from playwright.sync_api import sync_playwright

PUB = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public"))
F = f"file://{PUB}/fonts"
HEAD = f"""<style>
@font-face{{font-family:"Bricolage Grotesque";src:url({F}/bricolage-grotesque-latin-wght-normal.woff2);font-weight:200 800}}
@font-face{{font-family:"Inter";src:local("Arial")}}
@font-face{{font-family:"Comic Neue";src:url({F}/comic-neue-latin-700-normal.woff2);font-weight:400 900}}
@font-face{{font-family:"Bangers";src:url({F}/bangers-latin-400-normal.woff2)}}
body{{margin:0}} svg{{display:block}}
</style>"""
SPARK = '<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="#1C1633" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>'

jobs = []
# comic cover (panel 6)
jobs.append(("slideshows/gaz-the-plumber/cover.png", 800, 600, DEFS + PANELS[5][1]))
# comic share preview
jobs.append(("slideshows/gaz-the-plumber/og.png", 1200, 630, DEFS + f"""
<div style="width:1200px;height:630px;background:#F4F1FF;display:flex;align-items:center;gap:48px;padding:0 56px;box-sizing:border-box;font-family:Inter">
<div style="flex:1"><div style="font-family:'Bricolage Grotesque';font-weight:800;font-size:28px;color:#E04A12">DAN'S AI LAB · COMIC</div>
<div style="font-family:'Bricolage Grotesque';font-weight:800;font-size:76px;line-height:1;margin-top:14px;color:#1C1633">Gaz the Plumber:<br><span style="background:#FF5A1F;padding:0 10px;border-radius:12px">The Drip.</span></div>
<div style="font-size:26px;color:#4A4366;margin-top:22px">One tiny drip. One very over-prepared plumber.</div></div>
<div style="width:520px;border:4px solid #1C1633;border-radius:18px;overflow:hidden;box-shadow:8px 8px 0 #1C1633;transform:rotate(2deg)">{PANELS[5][1]}</div>
</div>"""))
# site share preview
tiles = "".join(f'<div style="width:190px;height:190px;border:3px solid #1C1633;border-radius:26px;box-shadow:6px 6px 0 #1C1633;background:{c};transform:rotate({r}deg);display:flex;align-items:flex-end;padding:18px;box-sizing:border-box;font-family:\'Bricolage Grotesque\';font-weight:800;font-size:26px">{t}</div>'
                for c, r, t in [("#C7F0D8", -3, "Apps"), ("#FFD84D", 2, "Slideshows"), ("#FFFFFF", 1.5, "Videos"), ("#CDBDFF", -2, "Forum")])
jobs.append(("og.png", 1200, 630, f"""
<div style="width:1200px;height:630px;background:#F4F1FF;display:flex;align-items:center;gap:40px;padding:0 64px;box-sizing:border-box">
<div style="flex:1"><div style="display:flex;align-items:center;gap:14px;font-family:'Bricolage Grotesque';font-weight:800;font-size:34px;color:#1C1633"><span style="width:56px;height:56px;border-radius:16px;border:3px solid #1C1633;background:#FF5A1F;display:grid;place-items:center">{SPARK.format(s=30)}</span>Dan's AI Lab</div>
<div style="font-family:'Bricolage Grotesque';font-weight:800;font-size:84px;line-height:.98;margin-top:28px;color:#1C1633;letter-spacing:-2px">Welcome to the <span style="background:#FF5A1F;padding:0 10px;border-radius:14px">workshop.</span></div>
<div style="font-family:Inter;font-size:26px;color:#4A4366;margin-top:22px">Apps, comics and videos, made with AI.</div></div>
<div style="display:grid;grid-template-columns:repeat(2,190px);gap:22px">{tiles}</div></div>"""))
# icons
for name, s in [("apple-touch-icon.png", 180), ("icon-192.png", 192), ("icon-512.png", 512)]:
    jobs.append((name, s, s, f'<div style="width:{s}px;height:{s}px;background:#FF5A1F;display:grid;place-items:center">{SPARK.format(s=int(s*0.6))}</div>'))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for rel, w, h, body in jobs:
        pg = b.new_page(viewport={"width": w, "height": h})
        tmp = "/tmp/_img.html"
        open(tmp, "w").write("<html><head>" + HEAD + "</head><body>" + body + "</body></html>")
        pg.goto("file://" + tmp)
        pg.wait_for_timeout(300)
        out = os.path.join(PUB, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        pg.screenshot(path=out, clip={"x": 0, "y": 0, "width": w, "height": h})
        pg.close()
        print("made", rel)
    b.close()
