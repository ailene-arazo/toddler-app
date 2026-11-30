"""'Toy world' illustration style (from the vinyl-toy references): glossy saturated bodies, tall glossy eyes,
big open smiles, sky-blue / grass-green world.   Run: python tools/make_toyworld.py  -> brand/toyworld/*.svg
All art is drawn from scratch here (not traced from the references).
"""
import pathlib, re

OUT = pathlib.Path(__file__).resolve().parent.parent / 'brand' / 'toyworld'
OUT.mkdir(parents=True, exist_ok=True)
INK = '#2a1a1a'

# palette sampled by eye from the references: sky, grass, and the toy primaries
P = dict(sky='#7ccdf5', sky2='#d4f2ff', grass='#7bc043', grass2='#5aa832', hill='#9bd35a', orange='#f7a025', blue='#35b6e8',
         red='#e5382e', yellow='#ffd23f', green='#7ed957', pink='#f2679f', cream='#fffaf0', road='#6b7280')


def mix(h, o, t):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(o[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


class Art:
    def __init__(self):
        self.defs, self.body, self.n = [], [], 0

    def nid(self, p):
        self.n += 1
        return f'q{p}{self.n}'

    def grad(self, base, dark=None, light=None):
        gid = self.nid('g')
        dark = dark or mix(base, '#2a0f5a', .30); light = light or mix(base, '#ffffff', .55)
        self.defs.append(f'<radialGradient id="{gid}" cx=".32" cy=".26" r=".9"><stop offset="0" stop-color="{light}"/>'
                         f'<stop offset=".48" stop-color="{base}"/><stop offset="1" stop-color="{dark}"/></radialGradient>')
        return f'url(#{gid})'

    def ell(self, cx, cy, rx, ry, base, rot=None, gloss=True, dark=None, light=None):
        t = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        self.body.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{self.grad(base, dark, light)}"{t}/>')
        if gloss and rx > 14 and ry > 14:   # soft vinyl highlight
            gx, gy = cx - rx * .38, cy - ry * .5
            self.body.append(f'<ellipse cx="{gx:.1f}" cy="{gy:.1f}" rx="{rx * .26:.1f}" ry="{ry * .13:.1f}" fill="#fff" opacity=".55" '
                             f'transform="rotate(-28 {gx:.1f} {gy:.1f}){"" if not rot else ""}"/>')

    def circ(self, cx, cy, r, base, **k):
        self.ell(cx, cy, r, r, base, **k)

    def raw(self, s):
        self.body.append(s)

    def shadow(self, cx=200, cy=380, rx=118, ry=12):
        self.body.insert(0, f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#1c3a1a" opacity=".22"/>')

    # ---- the face kit (the signature of the style) ----
    def eyes(self, y, spread, rx=10, ry=15):
        for sx in (-1, 1):
            x = 200 + sx * spread
            self.raw(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{INK}"/>'
                     f'<ellipse cx="{x - rx * .32:.1f}" cy="{y - ry * .4:.1f}" rx="{rx * .36:.1f}" ry="{ry * .26:.1f}" fill="#fff"/>'
                     f'<circle cx="{x + rx * .35:.1f}" cy="{y + ry * .45:.1f}" r="{rx * .15:.1f}" fill="#fff" opacity=".7"/>')

    def brows(self, y, spread, lift=0):
        for sx in (-1, 1):
            x = 200 + sx * spread
            self.raw(f'<path d="M{x - 13} {y + 2} Q{x} {y - 11 - lift} {x + 13} {y + 2}" fill="none" stroke="#3a2418" stroke-width="5" stroke-linecap="round"/>')

    def cheeks(self, y, spread, r=13):
        for sx in (-1, 1):
            self.raw(f'<ellipse cx="{200 + sx * spread}" cy="{y}" rx="{r * 1.2}" ry="{r * .75}" fill="#ff6f91" opacity=".42"/>')

    def mouth(self, cx, cy, w, h):
        cid = self.nid('c')
        d = f'M{cx - w} {cy} Q{cx} {cy + h * .3:.1f} {cx + w} {cy} C{cx + w * .88:.1f} {cy + h * 1.75:.1f} {cx - w * .88:.1f} {cy + h * 1.75:.1f} {cx - w} {cy} Z'
        self.defs.append(f'<clipPath id="{cid}"><path d="{d}"/></clipPath>')
        self.raw(f'<path d="{d}" fill="#d4202c"/><g clip-path="url(#{cid})">'
                 f'<rect x="{cx - w}" y="{cy - 2}" width="{w * 2}" height="{h * .46:.1f}" rx="{h * .14:.1f}" fill="#fffdf6"/>'
                 f'<ellipse cx="{cx}" cy="{cy + h * 1.3:.1f}" rx="{w * .6:.1f}" ry="{h * .6:.1f}" fill="#ff7b93"/></g>'
                 f'<path d="{d}" fill="none" stroke="#4a1414" stroke-width="3.5" stroke-linejoin="round"/>')

    def save(self, name, size=400):
        (OUT / f'{name}.svg').write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>', encoding='utf-8')


def lumi():
    a = Art(); a.shadow()
    a.ell(160, 366, 26, 15, '#7b4bd8', gloss=False); a.ell(240, 366, 26, 15, '#7b4bd8', gloss=False)
    for x, y, r in [(128, 300, 54), (272, 300, 54), (200, 312, 66), (158, 256, 54), (242, 256, 54)]:
        a.circ(x, y, r, base='#f3ecff', dark='#c9b7ee')
    a.ell(104, 176, 32, 20, '#ff9ebd', rot=-26); a.ell(296, 176, 32, 20, '#ff9ebd', rot=26)
    a.ell(200, 180, 86, 78, '#ffdcb0', dark='#e9a875')
    for x, y, r in [(152, 112, 32), (248, 112, 32), (200, 100, 38)]:
        a.circ(x, y, r, base='#f3ecff', dark='#c9b7ee')
    a.eyes(176, 30); a.brows(154, 30); a.cheeks(208, 56); a.mouth(200, 204, 25, 22)
    a.save('lumi')


def pip():
    a = Art(); a.shadow()
    pk, inn = P['pink'], '#ffc2d8'
    a.ell(150, 76, 28, 74, pk, rot=-8); a.ell(150, 86, 14, 50, inn, rot=-8, gloss=False)
    a.ell(250, 76, 28, 74, pk, rot=8); a.ell(250, 86, 14, 50, inn, rot=8, gloss=False)
    a.ell(150, 366, 38, 16, pk); a.ell(250, 366, 38, 16, pk)
    a.ell(200, 304, 84, 76, pk); a.ell(200, 316, 50, 48, '#ffe3ee', gloss=False)
    a.ell(300, 276, 22, 40, pk, rot=-30)
    a.ell(200, 190, 96, 82, pk)
    a.ell(200, 222, 52, 36, '#ffe3ee', gloss=False)
    a.eyes(172, 42); a.brows(150, 42, 3); a.cheeks(208, 70)
    a.ell(200, 200, 11, 8, '#d6336c', gloss=False); a.mouth(200, 212, 25, 22)
    a.save('pip')


def dot():
    a = Art(); a.shadow()
    yl = P['yellow']
    a.ell(160, 370, 32, 12, P['orange'], gloss=False); a.ell(240, 370, 32, 12, P['orange'], gloss=False)
    a.ell(200, 296, 104, 80, yl); a.ell(200, 312, 62, 50, '#fff3b0', gloss=False)
    a.ell(100, 292, 28, 48, '#ffc21a', rot=18); a.ell(300, 292, 28, 48, '#ffc21a', rot=-18)
    a.ell(200, 176, 84, 78, yl)
    a.circ(186, 100, 12, base=yl); a.circ(208, 94, 14, base=yl); a.circ(228, 102, 11, base=yl)
    a.eyes(160, 36); a.brows(138, 36); a.cheeks(200, 62)
    a.ell(200, 206, 50, 26, P['orange'], dark='#d96a00')
    a.raw('<path d="M172 204 Q200 224 228 204" fill="none" stroke="#a84300" stroke-width="5" stroke-linecap="round" opacity=".7"/>')
    a.save('dot')


def bo():
    a = Art(); a.shadow()
    br, cr = '#e58a2b', '#ffe2b8'
    a.circ(124, 112, 36, br); a.circ(124, 116, 19, '#ffb98a', gloss=False)
    a.circ(276, 112, 36, br); a.circ(276, 116, 19, '#ffb98a', gloss=False)
    a.ell(146, 368, 38, 15, br); a.ell(254, 368, 38, 15, br)
    a.ell(200, 308, 90, 74, br); a.ell(200, 318, 54, 48, cr, gloss=False)
    a.ell(102, 298, 26, 44, br, rot=22); a.ell(298, 298, 26, 44, br, rot=-22)
    a.circ(200, 190, 92, br)
    a.ell(200, 224, 48, 36, cr, gloss=False)
    a.eyes(172, 38); a.brows(150, 38, 3); a.cheeks(208, 72)
    a.ell(200, 204, 14, 10, INK, gloss=False); a.mouth(200, 214, 24, 20)
    a.save('bo')


def mia():  # a toddler (people are part of the cast)
    a = Art(); a.shadow(rx=100)
    skin, hair = '#f0b088', '#4a2c1a'
    a.ell(170, 372, 28, 13, P['red'], gloss=False); a.ell(230, 372, 28, 13, P['red'], gloss=False)
    a.ell(172, 340, 24, 34, P['blue']); a.ell(228, 340, 24, 34, P['blue'])
    a.ell(200, 300, 70, 62, P['orange'])
    a.ell(128, 304, 18, 40, P['orange'], rot=20); a.ell(272, 304, 18, 40, P['orange'], rot=-20)
    a.circ(114, 340, 15, skin, gloss=False); a.circ(286, 340, 15, skin, gloss=False)
    a.ell(200, 324, 60, 46, P['blue'])
    a.ell(166, 280, 10, 24, P['blue'], gloss=False); a.ell(234, 280, 10, 24, P['blue'], gloss=False)
    a.circ(166, 300, 7, P['yellow'], gloss=False); a.circ(234, 300, 7, P['yellow'], gloss=False)
    a.circ(122, 128, 30, hair, light='#7a5036'); a.circ(278, 128, 30, hair, light='#7a5036')
    a.circ(118, 190, 14, skin, gloss=False); a.circ(282, 190, 14, skin, gloss=False)
    a.circ(200, 186, 86, skin, dark='#d98a5e')
    a.ell(200, 112, 88, 46, hair, light='#7a5036')
    a.circ(138, 108, 9, P['yellow'], gloss=False); a.circ(262, 108, 9, P['yellow'], gloss=False)
    a.eyes(188, 31); a.brows(163, 31, 2); a.cheeks(214, 58); a.mouth(200, 216, 24, 22)
    a.save('mia')


def apple():
    a = Art(); a.shadow(rx=92)
    a.ell(158, 220, 82, 92, P['red']); a.ell(242, 220, 82, 92, P['red']); a.ell(200, 236, 92, 94, P['red'])
    a.raw('<path d="M200 130 Q206 96 234 80" fill="none" stroke="#7a4a21" stroke-width="14" stroke-linecap="round"/>')
    a.ell(252, 94, 42, 21, P['green'], rot=-28)
    a.eyes(214, 34); a.brows(192, 34); a.cheeks(246, 60); a.mouth(200, 238, 24, 20)
    a.save('apple')


for fn in (lumi, pip, dot, bo, mia, apple):
    fn()


# ---------------- the world: sky, clouds, hills, road ----------------
def inner(name, pre):
    s = (OUT / f'{name}.svg').read_text(encoding='utf-8')
    s = re.sub(r'q[gc]\d+', lambda m: pre + m.group(0), s)
    return re.search(r'<defs>.*?</defs>', s, re.S).group(0), s.split('</defs>', 1)[1].rsplit('</svg>', 1)[0]


def cloud(x, y, k=1.0):
    parts = [(0, 0, 54), (-52, 14, 40), (54, 16, 42), (-96, 26, 28), (98, 28, 30), (14, -26, 36)]
    shade = ''.join(f'<circle cx="{x + dx * k}" cy="{y + dy * k + 8 * k}" r="{r * k}" fill="#b8dcf2"/>' for dx, dy, r in parts)
    top = ''.join(f'<circle cx="{x + dx * k}" cy="{y + dy * k}" r="{r * k}" fill="#ffffff"/>' for dx, dy, r in parts)
    return shade + top


def tree(x, y, k=1.0, c='#2f8f3a'):
    return (f'<rect x="{x - 4 * k}" y="{y}" width="{8 * k}" height="{18 * k}" rx="3" fill="#7a4a21"/>'
            f'<circle cx="{x}" cy="{y - 4 * k}" r="{20 * k}" fill="{c}"/><circle cx="{x - 7 * k}" cy="{y - 10 * k}" r="{9 * k}" fill="{mix(c, "#ffffff", .3)}"/>')


def house(x, y, k=1.0):
    return (f'<rect x="{x}" y="{y}" width="{44 * k}" height="{30 * k}" fill="#f4e3d3"/><polygon points="{x - 4 * k},{y} {x + 22 * k},{y - 26 * k} {x + 48 * k},{y}" fill="{P["red"]}"/>'
            f'<rect x="{x + 17 * k}" y="{y + 12 * k}" width="{10 * k}" height="{18 * k}" rx="3" fill="#8a5a3a"/>')


W, H = 1200, 675
defs_all, chars = [], []
for name, x, y, size in [('bo', 70, 330, 260), ('lumi', 330, 262, 330), ('mia', 640, 300, 300), ('pip', 920, 330, 260)]:
    d, b = inner(name, name + '_')
    defs_all.append(d)
    chars.append(f'<svg x="{x}" y="{y}" width="{size}" height="{size}" viewBox="0 0 400 400">{b}</svg>')
dot_d, dot_b = inner('dot', 'dot_'); defs_all.append(dot_d)
chars.insert(0, f'<svg x="560" y="190" width="150" height="150" viewBox="0 0 400 400" opacity="1">{dot_b}</svg>')

scene = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs>{''.join(defs_all)}
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{P['sky']}"/><stop offset="1" stop-color="{P['sky2']}"/></linearGradient>
<linearGradient id="h1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dc62"/><stop offset="1" stop-color="#6fbd3e"/></linearGradient>
<linearGradient id="h2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fcf55"/><stop offset="1" stop-color="#5aa832"/></linearGradient>
<linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7bc043"/><stop offset="1" stop-color="#4f9a2c"/></linearGradient></defs>
<rect width="{W}" height="{H}" fill="url(#sky)"/>
{cloud(180, 110, 1.0)}{cloud(760, 80, .8)}{cloud(1040, 150, 1.1)}
<ellipse cx="260" cy="470" rx="330" ry="210" fill="#82c94d" opacity=".7"/>
<ellipse cx="600" cy="500" rx="260" ry="200" fill="url(#h1)"/>
<ellipse cx="980" cy="480" rx="330" ry="210" fill="url(#h2)"/>
<ellipse cx="120" cy="520" rx="300" ry="170" fill="url(#h2)"/>
{house(560, 292, 1.0)}{tree(900, 296, 1.1)}{tree(950, 312, .8)}{tree(150, 360, 1.0)}{tree(210, 372, .8)}{tree(1080, 330, 1.0)}
<path d="M0 560 Q600 470 1200 560 L1200 675 L0 675 Z" fill="url(#gr)"/>
<path d="M430 675 Q560 600 640 560 Q700 530 760 560 Q860 610 1000 675 Z" fill="{P['road']}"/>
<path d="M610 675 Q630 620 660 585" fill="none" stroke="{P['yellow']}" stroke-width="10" stroke-dasharray="26 22" stroke-linecap="round" transform="translate(0 0)" opacity=".9"/>
{''.join(chars)}
</svg>'''
(OUT / 'scene.svg').write_text(scene, encoding='utf-8')
print('wrote', len(list(OUT.glob('*.svg'))), 'files to', OUT)
