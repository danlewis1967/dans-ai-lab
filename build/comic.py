"""Gaz the Plumber in: The Drip — panels drawn as SVG.

Gaz is an original cartoon character made for Dan's AI Lab.
Each panel is 800 x 600. build.py imports PANELS and DEFS.
"""

INK = "#1C1633"
S = 'class="k" stroke-width="4"'

# ---------- reusable characters ----------
DEFS = f"""
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<style>.k{{stroke:#1C1633;stroke-linejoin:round;stroke-linecap:round}}</style>
<defs>
<symbol id="gaz" viewBox="0 0 160 300">
  <rect x="38" y="278" width="38" height="20" rx="9" fill="#2B2238" {S}/>
  <rect x="84" y="278" width="38" height="20" rx="9" fill="#2B2238" {S}/>
  <rect x="44" y="200" width="30" height="82" fill="#2E3A6B" {S}/>
  <rect x="86" y="200" width="30" height="82" fill="#2E3A6B" {S}/>
  <path d="M34 124 Q80 106 126 124 L130 208 L30 208 Z" fill="#2BB3A3" {S}/>
  <path d="M34 128 Q14 160 20 196" fill="none" stroke="#2BB3A3" stroke-width="18" stroke-linecap="round"/>
  <path d="M34 128 Q14 160 20 196" fill="none" {S} stroke-width="0"/>
  <path d="M126 128 Q146 160 140 196" fill="none" stroke="#2BB3A3" stroke-width="18" stroke-linecap="round"/>
  <circle cx="20" cy="200" r="11" fill="#F2C29B" {S}/>
  <circle cx="140" cy="200" r="11" fill="#F2C29B" {S}/>
  <rect x="28" y="194" width="104" height="16" rx="3" fill="#8B5A2B" {S}/>
  <rect x="72" y="194" width="16" height="16" fill="#FFD84D" {S}/>
  <path d="M104 196 L112 226 M106 228 a6 6 0 1 0 12 0" fill="none" {S}/>
  <circle cx="80" cy="74" r="44" fill="#F2C29B" {S}/>
  <circle cx="37" cy="78" r="9" fill="#F2C29B" {S}/>
  <circle cx="123" cy="78" r="9" fill="#F2C29B" {S}/>
  <circle cx="64" cy="70" r="5" fill="{INK}"/>
  <circle cx="96" cy="70" r="5" fill="{INK}"/>
  <path d="M55 58 L71 56 M89 56 L105 58" {S}/>
  <path d="M80 72 Q86 84 78 88" fill="none" {S} stroke-width="3"/>
  <path d="M58 94 Q80 116 102 94 Z" fill="#FFFFFF" {S}/>
  <g fill="#B98E6E"><circle cx="54" cy="104" r="1.6"/><circle cx="62" cy="110" r="1.6"/><circle cx="98" cy="110" r="1.6"/><circle cx="106" cy="104" r="1.6"/><circle cx="80" cy="117" r="1.6"/><circle cx="70" cy="115" r="1.6"/><circle cx="90" cy="115" r="1.6"/></g>
  <path d="M34 62 Q36 18 80 18 Q124 18 126 62 Z" fill="#FF5A1F" {S}/>
  <rect x="32" y="52" width="96" height="16" rx="6" fill="#E04A12" {S}/>
  <circle cx="80" cy="16" r="10" fill="#FFD84D" {S}/>
</symbol>

<symbol id="mrsp" viewBox="0 0 140 280">
  <rect x="40" y="262" width="26" height="14" rx="6" fill="#6B2D3C" {S}/>
  <rect x="74" y="262" width="26" height="14" rx="6" fill="#6B2D3C" {S}/>
  <rect x="48" y="210" width="12" height="54" fill="#F5D6C0" {S} stroke-width="3"/>
  <rect x="80" y="210" width="12" height="54" fill="#F5D6C0" {S} stroke-width="3"/>
  <path d="M34 160 L106 160 L118 222 L22 222 Z" fill="#7A63C9" {S}/>
  <path d="M38 114 Q70 100 102 114 L108 172 L32 172 Z" fill="#CDBDFF" {S}/>
  <path d="M70 112 L70 170" {S} stroke-width="3"/>
  <g fill="#FFFFFF" {S} stroke-width="2"><circle cx="58" cy="114" r="3"/><circle cx="66" cy="117" r="3"/><circle cx="74" cy="117" r="3"/><circle cx="82" cy="114" r="3"/></g>
  <path d="M38 118 Q22 146 28 176" fill="none" stroke="#CDBDFF" stroke-width="16" stroke-linecap="round"/>
  <path d="M102 118 Q118 146 112 176" fill="none" stroke="#CDBDFF" stroke-width="16" stroke-linecap="round"/>
  <circle cx="28" cy="180" r="9" fill="#F5D6C0" {S}/>
  <circle cx="112" cy="180" r="9" fill="#F5D6C0" {S}/>
  <circle cx="70" cy="22" r="16" fill="#D9D6E3" {S}/>
  <circle cx="70" cy="66" r="38" fill="#F5D6C0" {S}/>
  <path d="M32 60 Q34 26 70 26 Q106 26 108 60 Q92 42 70 44 Q48 42 32 60 Z" fill="#D9D6E3" {S}/>
  <circle cx="56" cy="66" r="10" fill="#FFFFFF" {S} stroke-width="3"/>
  <circle cx="84" cy="66" r="10" fill="#FFFFFF" {S} stroke-width="3"/>
  <path d="M66 66 L74 66" {S} stroke-width="3"/>
  <circle cx="56" cy="67" r="3.5" fill="{INK}"/>
  <circle cx="84" cy="67" r="3.5" fill="{INK}"/>
  <path d="M58 86 Q70 94 82 86" fill="none" {S} stroke-width="3"/>
  <circle cx="46" cy="80" r="5" fill="#F4A6A6"/><circle cx="94" cy="80" r="5" fill="#F4A6A6"/>
</symbol>
</defs>
</svg>
"""

# ---------- helpers ----------
def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def bubble(x, y, w, lines, tail=None, size=24, shout=False):
    """Speech bubble. x,y = top-left. tail = (tx, ty) point the tail aims at."""
    lh = size * 1.25
    h = len(lines) * lh + 28
    out = []
    if tail:
        tx, ty = tail
        bx = x + w / 2
        by = y + h / 2
        out.append(
            f'<path d="M{bx-18:.0f} {by:.0f} L{tx} {ty} L{bx+18:.0f} {by:.0f} Z" fill="#FFFFFF" {S}/>'
        )
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h:.0f}" rx="22" fill="#FFFFFF" {S}/>')
    if tail:
        out.append(f'<path d="M{bx-16:.0f} {by:.0f} L{bx+16:.0f} {by:.0f}" stroke="#FFFFFF" stroke-width="10"/>')
        out.append(f'<rect x="{x+3}" y="{y+3}" width="{w-6}" height="{h-6:.0f}" rx="20" fill="#FFFFFF"/>')
    weight = "800" if shout else "700"
    for i, line in enumerate(lines):
        out.append(
            f'<text x="{x + w/2:.0f}" y="{y + 14 + size + i*lh:.0f}" text-anchor="middle" '
            f'font-family="Comic Neue, Comic Sans MS, cursive" font-weight="{weight}" font-size="{size}" fill="{INK}">{esc(line)}</text>'
        )
    return "\n".join(out)


def caption(x, y, text, w=None):
    w = w or (len(text) * 12 + 36)
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="40" fill="#FFD84D" {S}/>'
        f'<text x="{x+18}" y="{y+27}" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="20" fill="{INK}">{esc(text)}</text>'
    )


def sfx(x, y, text, size=72, rot=-8, fill="#FF5A1F"):
    return (
        f'<text x="{x}" y="{y}" transform="rotate({rot} {x} {y})" text-anchor="middle" '
        f'font-family="Bangers, Impact, sans-serif" font-size="{size}" letter-spacing="2" '
        f'fill="{fill}" stroke="{INK}" stroke-width="3" paint-order="stroke">{esc(text)}</text>'
    )


def panel(inner, bg="#FFF8EC"):
    return (
        f'<svg viewBox="0 0 800 600" xmlns="http://www.w3.org/2000/svg" role="img">'
        f'<rect width="800" height="600" fill="{bg}"/>{inner}'
        f'<rect x="2" y="2" width="796" height="596" fill="none" stroke="{INK}" stroke-width="8"/></svg>'
    )


KITCHEN = f"""
<rect x="0" y="420" width="800" height="180" fill="#E8E1F7"/>
<path d="M0 420 L800 420" {S}/>
<g fill="#FFFFFF" stroke="#D8D0EE" stroke-width="2">
{''.join(f'<rect x="{x}" y="{y}" width="50" height="34"/>' for x in range(400,800,50) for y in range(120,250,34))}
</g>
<rect x="400" y="250" width="400" height="30" fill="#BFB5D9" {S}/>
<rect x="420" y="280" width="360" height="200" fill="#FFFFFF" {S}/>
<rect x="430" y="292" width="166" height="176" rx="6" fill="#F4F1FF" {S}/>
<rect x="604" y="292" width="166" height="176" rx="6" fill="#F4F1FF" {S}/>
<circle cx="580" cy="380" r="7" fill="{INK}"/><circle cx="620" cy="380" r="7" fill="{INK}"/>
<path d="M590 250 L590 200 Q590 180 610 180 L640 180" fill="none" stroke="#9AA3B5" stroke-width="12" stroke-linecap="round"/>
<path d="M590 250 L590 200 Q590 180 610 180 L640 180" fill="none" {S} stroke-width="0"/>
<rect x="636" y="172" width="18" height="24" rx="4" fill="#9AA3B5" {S}/>
<rect x="40" y="90" width="230" height="170" fill="#BDE7FF" {S}/>
<path d="M155 90 L155 260 M40 175 L270 175" {S}/>
"""

# ---------- the six panels ----------
P1 = panel(
    KITCHEN
    + '<use href="#mrsp" x="120" y="210" width="190" height="380"/>'
    + f'<rect x="248" y="352" width="22" height="40" rx="5" fill="{INK}"/>'
    + caption(20, 20, "Tuesday, 8:02am")
    + bubble(290, 40, 330, ["Gaz! EMERGENCY!", "There's a DRIP", "under my sink!"], tail=(250, 330), size=28, shout=True)
    + '<circle cx="690" cy="500" r="92" fill="#C7F0D8" stroke="#1C1633" stroke-width="5"/>'
    + '<svg x="598" y="408" width="184" height="184" viewBox="0 0 184 184"><clipPath id="c1"><circle cx="92" cy="92" r="88"/></clipPath>'
    + '<g clip-path="url(#c1)"><use href="#gaz" x="22" y="14" width="140" height="262"/></g></svg>'
    + bubble(470, 300, 250, ["Say no more.", "On my way!"], tail=(640, 430), size=24),
    bg="#FFF8EC",
)

P2 = panel(
    '<rect width="800" height="600" fill="#BDE7FF"/>'
    + f'<circle cx="700" cy="90" r="46" fill="#FFD84D" {S}/>'
    + f'<rect x="0" y="470" width="800" height="130" fill="#9BD08A" {S}/>'
    + f'<rect x="20" y="170" width="260" height="310" fill="#F0B9A0" {S}/>'
    + f'<path d="M0 180 L150 70 L300 180 Z" fill="#8E5B4A" {S}/>'
    + f'<rect x="110" y="320" width="80" height="150" fill="#FF5A1F" {S}/>'
    + '<use href="#mrsp" x="118" y="330" width="70" height="140"/>'
    + f'<rect x="420" y="330" width="250" height="150" rx="14" fill="#E04A12" {S}/>'
    + f'<rect x="430" y="300" width="230" height="40" rx="10" fill="#FF5A1F" {S}/>'
    + f'<rect x="520" y="282" width="50" height="22" rx="8" fill="none" {S}/>'
    + f'<text x="545" y="420" text-anchor="middle" font-family="Bangers, Impact, sans-serif" font-size="34" fill="#FFFFFF" stroke="{INK}" stroke-width="2" paint-order="stroke">GAZ&apos;S TOOLS</text>'
    + f'<path d="M680 470 L760 150 M740 470 L790 190 M690 420 L775 420 M700 370 L780 370 M712 320 L786 320 M724 270 L790 270 M736 220 L792 220" fill="none" stroke="#C9A36B" stroke-width="10" stroke-linecap="round"/>'
    + f'<path d="M400 470 L400 380" stroke="#8B5A2B" stroke-width="10" stroke-linecap="round"/><path d="M372 380 Q400 340 428 380 Z" fill="#E04A12" {S}/>'
    + '<use href="#gaz" x="290" y="230" width="140" height="262"/>'
    + caption(20, 20, "8:04am")
    + bubble(330, 30, 330, ["Right! I've brought", "EVERYTHING."], tail=(370, 250), size=28, shout=True)
    + bubble(20, 80, 200, ["It's one drip,", "Gaz."], tail=(150, 330), size=22),
)

P3 = panel(
    KITCHEN
    + f'<rect x="604" y="292" width="166" height="176" rx="6" fill="#2B2238" {S}/>'
    + f'<path d="M600 300 L470 260 L470 470 L600 460 Z" fill="#F4F1FF" {S}/>'
    + f'<rect x="560" y="430" width="70" height="26" fill="#2E3A6B" {S} transform="rotate(-4 560 430)"/>'
    + f'<rect x="470" y="470" width="120" height="30" fill="#2E3A6B" {S}/>'
    + f'<rect x="420" y="480" width="56" height="30" rx="10" fill="#2B2238" {S}/>'
    + f'<rect x="440" y="520" width="56" height="30" rx="10" fill="#2B2238" {S}/>'
    + f'<rect x="490" y="500" width="110" height="30" fill="#2E3A6B" {S}/>'
    + '<use href="#mrsp" x="140" y="220" width="180" height="360"/>'
    + bubble(430, 40, 340, ["Hmm. Yes.", "I've seen this", "before..."], tail=(680, 330), size=26)
    + bubble(40, 30, 250, ["Is it", "SERIOUS?!"], tail=(220, 280), size=28, shout=True),
)

P4 = panel(
    '<rect width="800" height="600" fill="#2B2238"/>'
    + ''.join(f'<path d="M400 300 L{400+500*__import__("math").cos(a/12*6.283):.0f} {300+500*__import__("math").sin(a/12*6.283):.0f}" stroke="#3A3150" stroke-width="40"/>' for a in range(12))
    + f'<rect x="0" y="250" width="800" height="70" fill="#9AA3B5" {S}/>'
    + f'<path d="M340 230 L460 230 L480 285 L460 340 L340 340 L320 285 Z" fill="#C7CCD8" {S}/>'
    + f'<circle cx="400" cy="285" r="26" fill="#9AA3B5" {S}/>'
    + f'<path d="M420 250 L640 90" stroke="#8C95A8" stroke-width="40" stroke-linecap="round"/>'
    + f'<path d="M420 250 L640 90" fill="none" {S}/>'
    + f'<path d="M380 250 a46 46 0 1 1 80 0" fill="#8C95A8" {S}/>'
    + f'<circle cx="660" cy="80" r="52" fill="#F2C29B" {S}/>'
    + f'<path d="M640 120 L700 200" stroke="#2BB3A3" stroke-width="50" stroke-linecap="round"/>'
    + sfx(240, 170, "squeak.", size=64, rot=-12, fill="#FFD84D")
    + caption(20, 520, "One loose nut. A quarter turn.", w=360)
    + bubble(500, 420, 270, ["...and DONE."], tail=(600, 300), size=28, shout=True),
    bg="#2B2238",
)

P5 = panel(
    KITCHEN
    + '<use href="#gaz" x="450" y="160" width="230" height="430"/>'
    + '<use href="#mrsp" x="110" y="220" width="180" height="360"/>'
    + f'<rect x="260" y="390" width="48" height="36" rx="8" fill="#FF5A1F" {S}/>'
    + bubble(30, 30, 330, ["Is that IT?", "What do I owe you?"], tail=(200, 260), size=26)
    + bubble(420, 30, 350, ["A cup of tea and", "a custard cream."], tail=(540, 200), size=26)
    + f'<g transform="rotate(-10 700 120)"><rect x="660" y="160" width="0" height="0"/></g>',
)

P6 = panel(
    KITCHEN
    + f'<path d="M640 180 L700 60" stroke="#9AA3B5" stroke-width="14" stroke-linecap="round"/>'
    + f'<rect x="680" y="30" width="30" height="30" rx="6" fill="#9AA3B5" {S} transform="rotate(25 695 45)"/>'
    + ''.join(f'<path d="M640 182 Q{560+ i*22} {40+i*6} {430 + i*40} {300 + (i%3)*40}" fill="none" stroke="#5BC0F8" stroke-width="{18 - i}" stroke-linecap="round" opacity="0.9"/>' for i in range(8))
    + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#5BC0F8" {S} stroke-width="2"/>' for x, y, r in [(470,120,10),(520,90,7),(430,200,9),(700,230,8),(740,160,6),(480,250,6)])
    + '<use href="#gaz" x="420" y="200" width="200" height="380"/>'
    + ''.join(f'<path d="M{x} {y} q-5 12 0 16 q5 -4 0 -16 Z" fill="#5BC0F8" {S} stroke-width="2"/>' for x, y in [(450,300),(600,320),(470,420),(590,440),(520,250)])
    + '<use href="#mrsp" x="90" y="230" width="170" height="340"/>'
    + sfx(560, 110, "SPLOOSH!", size=92, rot=-8)
    + bubble(20, 30, 290, ["Same time", "next week, then?"], tail=(170, 270), size=26)
    + bubble(250, 470, 330, ["...Better make it", "TWO custard creams."], tail=(470, 330), size=24),
)

PANELS = [
    ("It starts with a phone call.", P1),
    ("Gaz arrives. Fully prepared.", P2),
    ("The investigation.", P3),
    ("The fix.", P4),
    ("The bill.", P5),
    ("The twist.", P6),
]
