"""Builds the logo set (brand/logo/*.svg) and the brand system document (brand/BRAND-SYSTEM.pdf).
Run:  tools/.venv/Scripts/python.exe tools/make_brand.py
Text is converted to outlines with fontTools, so the logos never depend on an installed font.
"""
import pathlib, re, subprocess
import markdown
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
B = ROOT / 'brand'
LOGO = B / 'logo'; LOGO.mkdir(exist_ok=True)

NAME_TOP, NAME_BOTTOM = 'Lumi', 'Learns'            # change here if the final name changes
PAL = {'ink': '#3b2a63', 'cream': '#fff8ec', 'purple': '#7b4bd8', 'gold': '#f7c948', 'pink': '#e8508a',
       'teal': '#2a9d8f', 'peach': '#f4a261', 'sky': '#457b9d'}
LETTER_COLORS = [PAL['purple'], PAL['pink'], '#f59e0b', PAL['teal'], PAL['sky'], PAL['pink']]


def mix(h, o, t):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(o[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def lum(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in c]
    return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + .05) / (lb + .05)


# ---- fonts -> outlines ----
f = TTFont(B / 'fonts' / 'Fredoka.ttf')
axes = {a.axisTag for a in f['fvar'].axes}
f = instancer.instantiateVariableFont(f, {k: v for k, v in {'wght': 700, 'wdth': 100}.items() if k in axes})
GS, CMAP, UPM = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm


def outline(text, size, x0=0, baseline=0, track=0.0):
    """-> (list of (char, path_d, x), total_width)"""
    sc, x, out = size / UPM, x0, []
    for ch in text:
        g = GS[CMAP[ord(ch)]]; pen = SVGPathPen(GS)
        g.draw(TransformPen(pen, (sc, 0, 0, -sc, x, baseline)))
        out.append((ch, pen.getCommands(), x)); x += g.width * sc + track * size
    return out, x - x0


def word(text, size, x0, baseline, colors, puff=True):
    glyphs, w = outline(text, size, x0, baseline, track=.012)
    sh = ''.join(f'<path d="{d}" fill="{mix(colors[i % len(colors)], "#2b1d4a", .35)}" transform="translate(0 {size * .045:.1f})"/>'
                 for i, (_, d, _) in enumerate(glyphs) if d) if puff else ''
    fg = ''.join(f'<path d="{d}" fill="{colors[i % len(colors)]}"/>' for i, (_, d, _) in enumerate(glyphs) if d)
    return sh + fg, w


# ---- Lumi head as a reusable mark (ids prefixed so several can share one page) ----
def lumi_inner(prefix):
    s = (B / 'illustrations' / 'lumi.svg').read_text(encoding='utf-8')
    s = re.sub(r'\bg(\d+)\b', prefix + r'\1', s)
    defs = re.search(r'<defs>.*?</defs>', s, re.S).group(0)
    body = s.split('</defs>', 1)[1].rsplit('</svg>', 1)[0]
    return defs, body


def mark(prefix, x, y, w, head_only=True):
    """Lumi at (x,y) with width w. head_only crops to the face and wool."""
    defs, body = lumi_inner(prefix)
    vb = '50 50 300 335' if head_only else '0 0 400 400'
    vh = 335 / 300 if head_only else 1
    return defs, f'<svg x="{x}" y="{y}" width="{w}" height="{w * vh:.1f}" viewBox="{vb}">{body}</svg>', w * vh


def save(name, w, h, inner, defs='', bg=None):
    r = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    (LOGO / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{("<defs>" + defs + "</defs>") if defs else ""}{r}{inner}</svg>', encoding='utf-8')


# horizontal lockup: mark + two-line wordmark
SZ = 120
d, m, mh = mark('a', 20, 14, 230)
top, w1 = word(NAME_TOP, SZ, 280, 135, LETTER_COLORS)
bot, w2 = word(NAME_BOTTOM, SZ, 280, 262, LETTER_COLORS[2:] + LETTER_COLORS[:2])
HW = int(280 + max(w1, w2) + 30)
save('logo-horizontal.svg', HW, 300, m + top + bot, d)
save('logo-horizontal-on-purple.svg', HW, 300, m + word(NAME_TOP, SZ, 280, 135, ['#ffffff'], False)[0] + word(NAME_BOTTOM, SZ, 280, 262, [PAL['gold']], False)[0], d, bg=PAL['purple'])

# stacked lockup
d, m, mh = mark('b', 190, 10, 330)
t1, w1 = word(NAME_TOP, 150, 0, 0, LETTER_COLORS)
t2, w2 = word(NAME_BOTTOM, 150, 0, 0, LETTER_COLORS[2:] + LETTER_COLORS[:2])
SW = int(max(w1, w2) + 80)
save('logo-stacked.svg', SW, 760,
     f'<svg x="{(SW - 330) / 2}" y="10" width="330" height="{mh:.0f}" viewBox="50 50 300 335">{lumi_inner("b")[1]}</svg>'
     + f'<g transform="translate({(SW - w1) / 2:.0f} 560)">{t1}</g><g transform="translate({(SW - w2) / 2:.0f} 710)">{t2}</g>', d)

# icon / mark only (app icon style: rounded square, purple gradient, sun)
d, m, mh = mark('c', 100, 70, 312)
save('logo-mark.svg', 512, 512,
     f'<defs><linearGradient id="bgc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a17cf0"/><stop offset="1" stop-color="{PAL["purple"]}"/></linearGradient></defs>'
     f'<rect width="512" height="512" rx="112" fill="url(#bgc)"/><circle cx="410" cy="104" r="44" fill="{PAL["gold"]}"/>{m}', d)

# one-colour (for stamps, print, faxes)
mono = lambda t, s, x, y: ''.join(f'<path d="{dd}" fill="{PAL["ink"]}"/>' for _, dd, _ in outline(t, s, x, y, .012)[0] if dd)
I = PAL['ink']
lamb = (f'<g transform="translate(14 8) scale(.62)"><g fill="{I}">'
        + ''.join(f'<circle cx="{cx}" cy="{cy}" r="{r}"/>' for cx, cy, r in [(128, 292, 56), (272, 292, 56), (200, 305, 66), (160, 246, 56), (240, 246, 56), (152, 112, 30), (248, 112, 30), (200, 98, 36)])
        + f'<ellipse cx="108" cy="168" rx="32" ry="19" transform="rotate(-28 108 168)"/><ellipse cx="292" cy="168" rx="32" ry="19" transform="rotate(28 292 168)"/></g>'
        + f'<ellipse cx="200" cy="172" rx="80" ry="72" fill="#fff"/><ellipse cx="167" cy="176" rx="14" ry="16" fill="{I}"/><ellipse cx="233" cy="176" rx="14" ry="16" fill="{I}"/>'
        + f'<path d="M180 212 Q200 228 220 212" fill="none" stroke="{I}" stroke-width="8" stroke-linecap="round"/></g>')
save('logo-mono.svg', HW, 300, lamb + mono(NAME_TOP, SZ, 280, 135) + mono(NAME_BOTTOM, SZ, 280, 262))

# ---- contrast table ----
pairs = [('Ink on Cream', PAL['ink'], PAL['cream']), ('White on Purple', '#ffffff', PAL['purple']), ('White on Pink', '#ffffff', PAL['pink']),
         ('White on Teal', '#ffffff', PAL['teal']), ('White on Sky', '#ffffff', PAL['sky']), ('White on Peach', '#ffffff', PAL['peach']),
         ('Ink on Peach', PAL['ink'], PAL['peach']), ('Ink on Gold', PAL['ink'], PAL['gold'])]
rows = '\n'.join(f'| {n} | {contrast(a, b):.1f} : 1 | {"Pass" if contrast(a, b) >= 4.5 else ("Large text only" if contrast(a, b) >= 3 else "Fail: use Ink text")} |' for n, a, b in pairs)
print(rows)

# ---- the document ----
src = (ROOT / 'tools' / 'brand_system.src.md').read_text(encoding='utf-8').replace('@@CONTRAST@@', rows)
# Markdown version: placeholders become plain image links so it reads well on GitHub and in editors.
NL = chr(10)
md_plain = (src.replace('@@LOGOS@@', NL.join(f'![{n}](logo/{n}.svg)' for n in ['logo-horizontal', 'logo-horizontal-on-purple', 'logo-stacked', 'logo-mark', 'logo-mono']))
               .replace('@@SWATCH@@', '').replace('@@TYPE@@', '').replace('@@CAST@@', NL.join(f'![{n}](illustrations/{n}.svg)' for n in ['lumi', 'pip', 'dot', 'bo'])))
(B / 'BRAND-SYSTEM.md').write_text(md_plain, encoding='utf-8')
md = src
fig = lambda src, cap, cls='': f'<figure class="{cls}"><img src="{src}"><figcaption>{cap}</figcaption></figure>'
swatch = ''.join(f'<div class="sw" style="background:{c}"><b style="color:{"#3b2a63" if lum(c) > .35 else "#fff"}">{n}<br>{c}</b></div>'
                 for n, c in [('Lumi Purple', PAL['purple']), ('Bubblegum', PAL['pink']), ('Sunny Gold', PAL['gold']), ('Teal', PAL['teal']),
                              ('Peach', PAL['peach']), ('Sky', PAL['sky']), ('Cream', PAL['cream']), ('Ink', PAL['ink'])])
html = markdown.markdown(md, extensions=['tables'])
subs = {
    '@@LOGOS@@': '<div class="logos">' + fig('logo/logo-horizontal.svg', 'Horizontal (main)', 'wide') + fig('logo/logo-horizontal-on-purple.svg', 'On brand purple', 'wide')
                 + fig('logo/logo-stacked.svg', 'Stacked', 'tall') + fig('logo/logo-mark.svg', 'App icon / mark', 'sq') + fig('logo/logo-mono.svg', 'One colour', 'wide') + '</div>',
    '@@SWATCH@@': f'<div class="swatches">{swatch}</div>',
    '@@CAST@@': '<div class="sheet">' + ''.join(fig(f'illustrations/{n}.svg', c) for n, c in [('lumi', 'Lumi'), ('pip', 'Pip'), ('dot', 'Dot'), ('bo', 'Bo')]) + '</div>',
    '@@TYPE@@': '<div class="type"><p class="t1">Aa Bb Cc 123</p><p class="cap">Fredoka Bold: titles, numbers, buttons</p>'
                '<p class="t2">a b c d e f g</p><p class="cap">Andika: the letters we teach (single-story a and g, like handwriting)</p>'
                '<p class="t3">Parents: privacy, unlock and settings text uses Nunito for easy reading.</p></div>',
}
html = html.replace('<h2>4. Logo</h2>', '<h2 style="break-before:page">4. Logo</h2>')
for k, v in subs.items():
    html = html.replace(f'<p>{k}</p>', v)
page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Brand system</title><style>
@font-face {{ font-family: Fredoka; src: url("fonts/Fredoka.ttf"); font-weight: 300 700; }}
@font-face {{ font-family: Andika; src: url("fonts/Andika-Regular.ttf"); }}
@font-face {{ font-family: Nunito; src: url("fonts/Nunito[wght].ttf"); font-weight: 200 900; }}
@page {{ size: A4; margin: 15mm 13mm; }}
body {{ font-family: Nunito, sans-serif; color: {PAL['ink']}; font-size: 10.8pt; line-height: 1.5; }}
h1 {{ font-family: Fredoka; font-size: 29pt; margin: 0 0 4px; background: linear-gradient(90deg,#7b4bd8,#e8508a,#f59e0b); -webkit-background-clip: text; color: transparent; }}
h2 {{ font-family: Fredoka; font-size: 16.5pt; margin-top: 24px; border-bottom: 3px solid {PAL['gold']}; padding-bottom: 3px; break-after: avoid; }}
h3 {{ font-family: Fredoka; font-size: 12.5pt; margin: 14px 0 2px; break-after: avoid; }}
table {{ border-collapse: collapse; width: 100%; margin: 8px 0; break-inside: avoid; font-size: 10pt; }}
th, td {{ border: 1px solid #e4d8ff; padding: 5px 8px; text-align: left; vertical-align: top; }} th {{ background: #f4edff; }}
code {{ background: #f4edff; border-radius: 4px; padding: 0 4px; }} hr {{ border: 0; border-top: 2px dashed #e4d8ff; margin: 14px 0; }}
figure {{ margin: 0; background: {PAL['cream']}; border-radius: 16px; padding: 8px; text-align: center; }} figure img {{ width: 100%; }}
figcaption {{ font-size: 9pt; font-weight: 700; padding-top: 2px; }}
.logos {{ display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin: 10px 0; break-inside: avoid; }}
.logos .wide {{ grid-column: span 3; }} .logos .tall {{ grid-column: span 3; }} .logos .sq {{ grid-column: span 3; }}
.logos .tall img, .logos .sq img {{ max-height: 230px; }} .logos {{ break-inside: auto; }}
.sheet {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 10px 0; break-inside: avoid; }}
.swatches {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 10px 0; break-inside: avoid; }}
.sw {{ height: 74px; border-radius: 16px; padding: 8px 10px; font-size: 9pt; box-shadow: inset 0 0 0 1px rgba(0,0,0,.06); display: flex; align-items: flex-end; }}
.type {{ background: {PAL['cream']}; border-radius: 16px; padding: 10px 18px; break-inside: avoid; }}
.t1 {{ font-family: Fredoka; font-weight: 700; font-size: 44pt; margin: 0; color: {PAL['purple']}; }}
.t2 {{ font-family: Andika; font-size: 40pt; margin: 6px 0 0; color: {PAL['pink']}; }} .t3 {{ font-size: 11pt; margin: 8px 0 0; }}
.cap {{ font-size: 8.5pt; margin: 0 0 4px; opacity: .75; }}
</style></head><body>{html}</body></html>'''
(B / '_bs.html').write_text(page, encoding='utf-8')
subprocess.run([r'C:\Program Files\Google\Chrome\Application\chrome.exe', '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
                '--virtual-time-budget=5000', f'--print-to-pdf={B / "BRAND-SYSTEM.pdf"}', (B / '_bs.html').as_uri()], check=True, capture_output=True)
(B / '_bs.html').unlink()
print('done', (B / 'BRAND-SYSTEM.pdf').stat().st_size // 1024, 'KB')
