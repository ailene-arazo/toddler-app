"""'Premium vinyl-toy' illustration set.  Run: python tools/make_premium.py  ->  brand/premium/*.svg (+ scene.svg)

What makes it look premium (vs flat clip art):
  * every body part is lit by an SVG lighting filter (diffuse + specular on a blurred height map) -> soft 3D vinyl look
  * soft contact shadows / ambient occlusion where parts overlap and under every character
  * refined faces: glossy iris-gradient eyes, small gentle smile, blurred blush, NO outlines or brows
  * a scene with depth: haze, sun glow, rays, puffy 3D clouds, grass texture, blurred foreground, vignette
All art is drawn from scratch (not traced from the references).
"""
import pathlib, re

OUT = pathlib.Path(__file__).resolve().parent.parent / 'brand' / 'premium'
OUT.mkdir(parents=True, exist_ok=True)


def mix(h, o, t):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(o[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def lighting(fid, std, ss, spec=.38, exp=30, diff=1.55):
    L = '<feDistantLight azimuth="235" elevation="50"/>'
    return (f'<filter id="{fid}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">'
            f'<feGaussianBlur in="SourceAlpha" stdDeviation="{std}" result="b"/>'
            f'<feDiffuseLighting in="b" surfaceScale="{ss}" diffuseConstant="{diff}" lighting-color="#fff" result="d">{L}</feDiffuseLighting>'
            f'<feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="lit"/>'
            f'<feSpecularLighting in="b" surfaceScale="{ss}" specularConstant="{spec}" specularExponent="{exp}" lighting-color="#fff" result="s">{L}</feSpecularLighting>'
            f'<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>'
            f'<feComposite in="lit" in2="s2" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="o"/>'
            f'<feComposite in="o" in2="SourceAlpha" operator="in"/></filter>')


def blur(fid, std):
    return f'<filter id="{fid}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="{std}"/></filter>'


SHARED = ''.join([
    lighting('qfL', 12, 11), lighting('qfM', 7, 7), lighting('qfS', 3.6, 4.2), lighting('qfX', 1.8, 2.4, .3, 20, 1.5),
    lighting('qfH', 30, 18, .22, 8, 1.2), blur('qfB', 8), blur('qfC', 5.5), blur('qfF', 2.6), blur('qfG', 14),
    '<radialGradient id="qeye" cx=".4" cy=".34" r=".75"><stop offset="0" stop-color="#6e4a38"/><stop offset=".55" stop-color="#2b1a13"/><stop offset="1" stop-color="#0d0605"/></radialGradient>',
    '<linearGradient id="qmouth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c2237"/><stop offset="1" stop-color="#4a0e1b"/></linearGradient>',
    '<radialGradient id="qtongue" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#ffa3b4"/><stop offset="1" stop-color="#ea5f7e"/></radialGradient>',
])


class Art:
    def __init__(self, shared=True):
        self.defs = [SHARED] if shared else []
        self.body, self.n = [], 0

    def nid(self, p):
        self.n += 1
        return f'q{p}{self.n}'

    def lin(self, base, top=.2, bot=.26, shade='#3a1550', hi='#ffffff'):
        gid = self.nid('g')
        self.defs.append(f'<linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{mix(base, hi, top)}"/>'
                         f'<stop offset="1" stop-color="{mix(base, shade, bot)}"/></linearGradient>')
        return gid

    def part(self, cx, cy, rx, ry, base, rot=None, flt=None, top=.2, bot=.26, shade='#3a1550', hi='#ffffff', op=None):
        r = min(rx, ry)
        f = flt or ('qfL' if r >= 60 else 'qfM' if r >= 30 else 'qfS' if r >= 14 else 'qfX')
        t = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        o = f' opacity="{op}"' if op else ''
        self.body.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#{self.lin(base, top, bot, shade, hi)})" filter="url(#{f})"{t}{o}/>')

    def circ(self, cx, cy, r, base, **k):
        self.part(cx, cy, r, r, base, **k)

    def path(self, d, base, flt='qfM', top=.2, bot=.26, shade='#3a1550', hi='#ffffff'):
        self.body.append(f'<path d="{d}" fill="url(#{self.lin(base, top, bot, shade, hi)})" filter="url(#{flt})"/>')

    def raw(self, s):
        self.body.append(s)

    def ao(self, cx, cy, rx, ry, op=.3, color='#3b1a55', flt='qfB'):   # ambient occlusion / soft shadow
        self.body.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{color}" opacity="{op}" filter="url(#{flt})"/>')

    def ground(self, rx=112, cy=382):
        self.body.insert(0, f'<ellipse cx="200" cy="{cy}" rx="{rx}" ry="13" fill="#1d3b12" opacity=".42" filter="url(#qfB)"/>'
                            f'<ellipse cx="200" cy="{cy}" rx="{rx * .62:.0f}" ry="7" fill="#102608" opacity=".4" filter="url(#qfC)"/>')

    # ---- the face kit ----
    def eyes(self, y, spread, rx=11.5, ry=15.5):
        for sx in (-1, 1):
            x = 200 + sx * spread
            self.raw(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#qeye)"/>'
                     f'<ellipse cx="{x}" cy="{y + ry * .58:.1f}" rx="{rx * .62:.1f}" ry="{ry * .2:.1f}" fill="#ffc9a0" opacity=".22"/>'
                     f'<ellipse cx="{x - rx * .34:.1f}" cy="{y - ry * .42:.1f}" rx="{rx * .42:.1f}" ry="{ry * .3:.1f}" fill="#fff" opacity=".96"/>'
                     f'<circle cx="{x + rx * .38:.1f}" cy="{y + ry * .32:.1f}" r="{rx * .16:.1f}" fill="#fff" opacity=".75"/>')

    def blush(self, y, spread, r=13):
        for sx in (-1, 1):
            self.raw(f'<ellipse cx="{200 + sx * spread}" cy="{y}" rx="{r * 1.25}" ry="{r * .8}" fill="#ff5c87" opacity=".36" filter="url(#qfC)"/>')

    def mouth(self, cx, cy, w, h):
        cid = self.nid('c')
        d = f'M{cx - w} {cy} Q{cx} {cy + h * .28:.1f} {cx + w} {cy} C{cx + w * .86:.1f} {cy + h * 1.55:.1f} {cx - w * .86:.1f} {cy + h * 1.55:.1f} {cx - w} {cy} Z'
        self.defs.append(f'<clipPath id="{cid}"><path d="{d}"/></clipPath>')
        self.raw(f'<path d="{d}" fill="url(#qmouth)"/><g clip-path="url(#{cid})">'
                 f'<ellipse cx="{cx}" cy="{cy + h * 1.2:.1f}" rx="{w * .6:.1f}" ry="{h * .52:.1f}" fill="url(#qtongue)"/>'
                 f'<rect x="{cx - w * .8:.1f}" y="{cy - 1}" width="{w * 1.6:.1f}" height="{h * .36:.1f}" rx="{h * .12:.1f}" fill="#fffdf8"/></g>'
                 f'<path d="{d}" fill="none" stroke="#5b1322" stroke-width="2.4" stroke-linejoin="round" opacity=".75"/>')

    def save(self, name, size=400):
        (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>', encoding='utf-8')


# ============================== characters ==============================
WOOL, WOOL_SH = '#ffffff', '#b9a8e6'


def lumi():
    a = Art(); a.ground()
    a.part(158, 368, 27, 15, '#5d3d96'); a.part(242, 368, 27, 15, '#5d3d96')
    for x, y, r in [(112, 292, 50), (288, 292, 50), (200, 322, 64), (146, 264, 50), (254, 264, 50), (200, 290, 52), (104, 252, 36), (296, 252, 36)]:
        a.circ(x, y, r, WOOL, shade=WOOL_SH, bot=.22, top=0)
    a.part(100, 176, 32, 20, '#ff93b5', rot=-26); a.part(300, 176, 32, 20, '#ff93b5', rot=26)
    a.ao(200, 250, 78, 22, .30, '#5b3d99')
    a.part(200, 180, 86, 78, '#ffd7ad', shade='#c27a52', bot=.3)
    for x, y, r in [(116, 138, 27), (284, 138, 27), (150, 108, 34), (250, 108, 34), (200, 94, 40), (176, 84, 26), (224, 84, 26)]:
        a.circ(x, y, r, WOOL, shade=WOOL_SH, bot=.22, top=0)
    a.eyes(180, 31); a.blush(210, 57); a.mouth(200, 207, 19, 17)
    a.save('lumi')


def pip():
    a = Art(); a.ground()
    pk, inn = '#f2729d', '#ffc4d8'
    a.part(150, 80, 28, 74, pk, rot=-8); a.part(150, 90, 14, 50, inn, rot=-8, flt='qfS', top=.1, bot=.1)
    a.part(250, 80, 28, 74, pk, rot=8); a.part(250, 90, 14, 50, inn, rot=8, flt='qfS', top=.1, bot=.1)
    a.part(150, 368, 38, 16, pk); a.part(250, 368, 38, 16, pk)
    a.part(200, 308, 84, 76, pk); a.part(200, 320, 50, 48, '#ffdcea', flt='qfM', top=.1, bot=.12)
    a.part(300, 280, 22, 40, pk, rot=-30)
    a.ao(200, 262, 80, 20, .30, '#8a2552')
    a.part(200, 192, 96, 82, pk)
    a.part(200, 226, 54, 36, '#ffdcea', flt='qfM', top=.1, bot=.1)
    a.eyes(176, 42); a.blush(212, 72)
    a.part(200, 205, 11, 8, '#c9275f', flt='qfX'); a.mouth(200, 216, 19, 17)
    a.save('pip')


def dot():
    a = Art(); a.ground()
    yl = '#ffcc33'
    a.part(160, 372, 32, 12, '#ff9a1f', flt='qfS'); a.part(240, 372, 32, 12, '#ff9a1f', flt='qfS')
    a.part(200, 298, 104, 80, yl); a.part(200, 316, 62, 50, '#fff0a6', flt='qfM', top=.1, bot=.1)
    a.part(100, 294, 28, 48, '#ffb81a', rot=18); a.part(300, 294, 28, 48, '#ffb81a', rot=-18)
    a.ao(200, 250, 74, 18, .28, '#a8620a')
    a.part(200, 178, 84, 78, yl)
    a.circ(186, 102, 12, yl); a.circ(208, 96, 14, yl); a.circ(228, 104, 11, yl)
    a.eyes(160, 36); a.blush(199, 62)
    a.part(200, 207, 50, 26, '#ff9a1f', shade='#b84a00', bot=.32)
    a.raw('<path d="M176 205 Q200 222 224 205" fill="none" stroke="#9a3a00" stroke-width="4" stroke-linecap="round" opacity=".55"/>')
    a.save('dot')


def bo():
    a = Art(); a.ground()
    br, cr = '#d98a3d', '#ffe0b4'
    a.circ(124, 112, 36, br); a.circ(124, 116, 19, '#ffb48a', flt='qfS', top=.1, bot=.1)
    a.circ(276, 112, 36, br); a.circ(276, 116, 19, '#ffb48a', flt='qfS', top=.1, bot=.1)
    a.part(146, 370, 38, 15, br); a.part(254, 370, 38, 15, br)
    a.part(200, 310, 90, 74, br); a.part(200, 320, 54, 48, cr, flt='qfM', top=.1, bot=.1)
    a.part(102, 300, 26, 44, br, rot=22); a.part(298, 300, 26, 44, br, rot=-22)
    a.ao(200, 268, 84, 22, .30, '#6b3a10')
    a.circ(200, 192, 92, br)
    a.part(200, 226, 48, 36, cr, flt='qfM', top=.1, bot=.1)
    a.eyes(174, 38); a.blush(210, 72)
    a.part(200, 206, 14, 10, '#2b1a13', flt='qfX', top=.5, bot=0); a.mouth(200, 216, 19, 17)
    a.save('bo')


def mia():
    a = Art(); a.ground(100)
    skin, hair = '#f2b48c', '#4d2e1c'
    a.part(172, 374, 28, 13, '#d9352f', flt='qfS'); a.part(228, 374, 28, 13, '#d9352f', flt='qfS')
    a.part(173, 342, 24, 34, '#2fa6df'); a.part(227, 342, 24, 34, '#2fa6df')
    a.part(200, 302, 70, 62, '#f7a025')
    a.part(128, 306, 18, 40, '#f7a025', rot=20); a.part(272, 306, 18, 40, '#f7a025', rot=-20)
    a.circ(114, 342, 15, skin, flt='qfS'); a.circ(286, 342, 15, skin, flt='qfS')
    a.part(200, 326, 60, 46, '#2fa6df')
    a.circ(167, 296, 8, '#ffd23f', flt='qfX'); a.circ(233, 296, 8, '#ffd23f', flt='qfX')
    a.circ(120, 130, 31, hair, hi='#a07050'); a.circ(280, 130, 31, hair, hi='#a07050')
    a.circ(116, 192, 14, skin, flt='qfS'); a.circ(284, 192, 14, skin, flt='qfS')
    a.ao(200, 262, 66, 16, .30, '#5a2e12')
    a.part(200, 188, 86, 86, skin, shade='#c97b52', bot=.28)
    a.part(200, 114, 90, 48, hair, hi='#a07050', bot=.2)
    a.circ(132, 100, 8, '#ff6f9c', flt='qfX'); a.circ(268, 100, 8, '#ff6f9c', flt='qfX')
    a.eyes(190, 31); a.blush(216, 58); a.mouth(200, 218, 19, 17)
    a.save('mia')


def apple():
    a = Art(); a.ground(92)
    red = '#e2352f'
    a.part(158, 222, 82, 92, red); a.part(242, 222, 82, 92, red); a.part(200, 238, 92, 94, red)
    a.raw('<path d="M200 132 Q206 98 234 82" fill="none" stroke="#6e4220" stroke-width="13" stroke-linecap="round"/>')
    a.part(254, 96, 42, 21, '#58b947', rot=-28)
    a.eyes(216, 34); a.blush(248, 62); a.mouth(200, 240, 19, 17)
    a.save('apple')


for fn in (lumi, pip, dot, bo, mia, apple):
    fn()


# ============================== the scene ==============================
def inner(name, pre):
    s = (OUT / f'{name}.svg').read_text(encoding='utf-8')
    s = re.sub(r'\bq[gcfe]\w*', lambda m: pre + m.group(0), s)
    d = re.search(r'<defs>(.*?)</defs>', s, re.S).group(1)
    return d, s.split('</defs>', 1)[1].rsplit('</svg>', 1)[0]


W, H = 1200, 675
S = Art()                       # scene art (own shared filters, no prefix)
S.defs.append(f'''
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fa9ec"/><stop offset=".55" stop-color="#8fd3f6"/><stop offset="1" stop-color="#d9f3ff"/></linearGradient>
<radialGradient id="sun" cx=".16" cy=".1" r=".75"><stop offset="0" stop-color="#fff9d6" stop-opacity=".95"/><stop offset=".35" stop-color="#fff3b8" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0c8"/><stop offset="1" stop-color="#bfe6cf"/></linearGradient>
<linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9edb62"/><stop offset="1" stop-color="#63b53a"/></linearGradient>
<linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc944"/><stop offset="1" stop-color="#3f8f27"/></linearGradient>
<linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d95a6"/><stop offset="1" stop-color="#555b6c"/></linearGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#2a1450" stop-opacity="0"/><stop offset="1" stop-color="#2a1450" stop-opacity=".32"/></radialGradient>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" seed="7"/>
<feColorMatrix type="matrix" values="0 0 0 0 .08  0 0 0 0 .26  0 0 0 0 .04  0 0 0 1.5 -.55"/></filter>
<clipPath id="gclip"><path d="M0 548 Q600 462 1200 548 L1200 675 L0 675 Z"/></clipPath>''')
B = S.body


def cloud(x, y, k, op=1):
    for dx, dy, r in [(0, 0, 52), (-56, 14, 38), (56, 16, 40), (-100, 28, 26), (102, 28, 28), (14, -26, 36)]:
        S.circ(x + dx * k, y + dy * k, r * k, '#ffffff', shade='#a9cdf0', bot=.2, top=0, op=op)


def fir(x, y, k, c='#1f8a3c'):
    B.append(f'<rect x="{x - 5 * k}" y="{y}" width="{10 * k}" height="{20 * k}" rx="3" fill="#6e4220"/>')
    for i, (w, h) in enumerate([(52, 22), (44, 20), (36, 18), (27, 16)]):
        S.part(x, y - i * 22 * k, w * k, h * k, mix(c, '#7ee06a', i * .10), shade='#0f5a2a', bot=.3, top=.05)


def bush(x, y, k, c='#3aa84e'):
    for dx, dy, r in [(0, 0, 26), (-22, 8, 19), (22, 8, 20), (4, -16, 18)]:
        S.circ(x + dx * k, y + dy * k, r * k, c)


B.append(f'<rect width="{W}" height="{H}" fill="url(#sky)"/><rect width="{W}" height="{H}" fill="url(#sun)"/>')
for i, (c, rr) in enumerate(zip(['#ff7a7a', '#ffb25c', '#ffe27a', '#8fe08a', '#74c9f2', '#a58cf0'], range(0, 6))):   # faint rainbow (a nod to the faith theme)
    B.append(f'<path d="M{880 - rr * 9} 470 A{340 - rr * 9} {340 - rr * 9} 0 0 1 {1400 - rr * 9 - 200} 470" fill="none" stroke="{c}" stroke-width="9" opacity=".30" filter="url(#qfF)"/>')
for poly in ['0,0 260,0 560,520 330,520', '300,0 420,0 800,540 640,540']:
    B.append(f'<polygon points="{poly}" fill="#fff" opacity=".07" filter="url(#qfG)"/>')
cloud(210, 120, 1.0); cloud(1010, 100, .85); cloud(640, 62, .62, .9)
# far hills (hazy)
B.append('<g filter="url(#qfF)" opacity=".92"><ellipse cx="180" cy="470" rx="300" ry="170" fill="url(#far)"/><ellipse cx="1000" cy="470" rx="340" ry="180" fill="url(#far)"/><ellipse cx="620" cy="480" rx="260" ry="140" fill="url(#far)"/></g>')
for x, y in [(100, 340), (150, 352), (1040, 336), (1100, 350), (600, 360)]:
    B.append(f'<circle cx="{x}" cy="{y}" r="9" fill="#8fc3b8" opacity=".8" filter="url(#qfF)"/>')
# mid hills (soft vinyl rim light)
for cx, cy, rx, ry, g in [(250, 520, 380, 210, 'mid'), (990, 520, 400, 220, 'mid'), (620, 540, 300, 170, 'mid')]:
    B.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#{g})"/><ellipse cx="{cx - rx * .25}" cy="{cy - ry * .55}" rx="{rx * .5}" ry="{ry * .22}" fill="#d8f59a" opacity=".35" filter="url(#qfG)"/>')
B.append('<rect x="556" y="316" width="46" height="32" fill="#f6e6d4"/><polygon points="550,318 579,288 608,318" fill="#d9352f"/><rect x="573" y="330" width="11" height="18" rx="3" fill="#8a5a3a"/>')
fir(930, 332, 1.0); fir(985, 346, .8, '#2a9a48'); fir(140, 352, 1.0); fir(205, 364, .8, '#2a9a48'); fir(1100, 360, .9)
bush(430, 410, .9); bush(780, 420, 1.0)
# ground
B.append('<path d="M0 548 Q600 462 1200 548 L1200 675 L0 675 Z" fill="url(#near)"/>')
B.append('<rect width="1200" height="675" filter="url(#grain)" opacity=".55" clip-path="url(#gclip)"/>')
B.append('<path d="M420 675 Q560 596 640 548 Q700 520 770 548 Q880 600 1010 675 Z" fill="url(#road)"/>'
         '<path d="M420 675 Q560 596 640 548" fill="none" stroke="#b9c0cf" stroke-width="5" opacity=".7"/>'
         '<path d="M612 675 Q630 614 662 574" fill="none" stroke="#ffd23f" stroke-width="9" stroke-dasharray="30 24" stroke-linecap="round"/>')

# characters
defs_all, chars = [], []
cloud(770, 292, .95)
for name, x, y, size in [('bo', 70, 300, 300), ('pip', 920, 300, 290), ('mia', 668, 288, 320), ('lumi', 296, 238, 380), ('dot', 692, 78, 156)]:
    d, b = inner(name, name + '_')
    S.defs.append(d)
    chars.append(f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 400 400">{b}</svg>')
B.extend(chars)
# blurred foreground flowers + bokeh, then vignette
for x, y, r, c in [(60, 640, 34, '#ff7aa8'), (130, 660, 24, '#ffd23f'), (1130, 640, 36, '#ffffff'), (1060, 664, 26, '#ff7aa8'), (24, 590, 22, '#ffd23f')]:
    B.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" opacity=".85" filter="url(#qfC)"/>')
for x, y, r in [(90, 90, 12), (310, 54, 8), (1130, 210, 14), (880, 40, 9)]:
    B.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity=".35" filter="url(#qfC)"/>')
B.append(f'<rect width="{W}" height="{H}" fill="url(#vig)"/>')
(OUT / 'scene.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs>{"".join(S.defs)}</defs>{"".join(B)}</svg>', encoding='utf-8')
print('wrote', len(list(OUT.glob('*.svg'))), 'files to', OUT)
