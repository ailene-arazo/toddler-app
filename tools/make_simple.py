"""Simple, premium flat-vector characters.  Run: python tools/make_simple.py -> brand/simple/*.svg

Rules: bold round shapes, ONE crescent of shade + ONE small highlight per shape, no outlines, no filters,
one face recipe (two glossy dot eyes, tiny smile, blush). Drawn from scratch; not traced from any reference.
"""
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / 'brand' / 'simple'
OUT.mkdir(parents=True, exist_ok=True)
INK = '#35203a'


def mix(h, o, t):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(o[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


class Art:
    def __init__(self):
        self.defs, self.body, self.n = [], [], 0

    def blob(self, cx, cy, rx, ry, base, rot=0, shade=None, hi=True):
        """Flat ellipse + a bottom-right crescent of shade + a small top-left highlight."""
        self.n += 1; cid = f'c{self.n}'
        shade = shade or mix(base, '#4a1d6e', .22)
        tf = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        self.defs.append(f'<clipPath id="{cid}"><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"{tf}/></clipPath>')
        k = min(rx, ry)
        g = (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{shade}"/>'
             f'<ellipse cx="{cx - k * .09:.1f}" cy="{cy - k * .11:.1f}" rx="{rx * .97:.1f}" ry="{ry * .96:.1f}" fill="{base}"/>')
        if hi and k > 16:
            g += f'<ellipse cx="{cx - rx * .42:.1f}" cy="{cy - ry * .52:.1f}" rx="{rx * .2:.1f}" ry="{ry * .1:.1f}" fill="#fff" opacity=".5" transform="rotate(-30 {cx - rx * .42:.1f} {cy - ry * .52:.1f})"/>'
        self.body.append(f'<g clip-path="url(#{cid})"{tf if False else ""}>{g}</g>' if not rot else f'<g clip-path="url(#{cid})">{g}</g>')

    def circ(self, cx, cy, r, base, **k):
        self.blob(cx, cy, r, r, base, **k)

    def raw(self, s):
        self.body.append(s)

    def ground(self, rx=104):
        self.body.insert(0, f'<ellipse cx="200" cy="384" rx="{rx}" ry="11" fill="#3a2a6e" opacity=".16"/>')

    def face(self, y, spread=38, cheek=62, smile=1.0, ey=15):
        for sx in (-1, 1):
            x = 200 + sx * spread
            self.raw(f'<ellipse cx="{x}" cy="{y}" rx="11.5" ry="{ey}" fill="{INK}"/>'
                     f'<ellipse cx="{x - 3.6}" cy="{y - ey * .42:.1f}" rx="4.4" ry="{ey * .3:.1f}" fill="#fff"/>')
            self.raw(f'<ellipse cx="{200 + sx * cheek}" cy="{y + 27}" rx="15" ry="9.5" fill="#ff6f9c" opacity=".38"/>')
        w = 17 * smile
        self.raw(f'<path d="M{200 - w} {y + 24} Q200 {y + 24 + 20 * smile} {200 + w} {y + 24}" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')

    def save(self, name):
        (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>', encoding='utf-8')


def lumi():
    a = Art(); a.ground()
    a.blob(158, 372, 30, 14, '#7b4bd8', hi=False); a.blob(242, 372, 30, 14, '#7b4bd8', hi=False)
    a.blob(200, 316, 84, 66, '#ffffff', shade='#cdbdf2')
    a.blob(138, 326, 34, 34, '#ffffff', shade='#cdbdf2'); a.blob(262, 326, 34, 34, '#ffffff', shade='#cdbdf2')
    a.blob(98, 188, 34, 21, '#ff9bbd', rot=-24); a.blob(302, 188, 34, 21, '#ff9bbd', rot=24)
    for x, y, r in [(112, 140, 30), (288, 140, 30), (146, 104, 36), (254, 104, 36), (200, 90, 42)]:
        a.circ(x, y, r, '#ffffff', shade='#cdbdf2')
    a.blob(200, 188, 88, 82, '#ffd9b0', shade='#f0b184')
    a.face(190)
    a.save('lumi')


def pip():
    a = Art(); a.ground()
    pk, dk = '#f46fa0', '#d84f87'
    a.blob(148, 84, 29, 78, pk, rot=-7, shade=dk); a.blob(148, 92, 14, 52, '#ffc2d8', rot=-7, hi=False)
    a.blob(252, 84, 29, 78, pk, rot=7, shade=dk); a.blob(252, 92, 14, 52, '#ffc2d8', rot=7, hi=False)
    a.blob(152, 372, 36, 15, pk, shade=dk, hi=False); a.blob(248, 372, 36, 15, pk, shade=dk, hi=False)
    a.blob(200, 316, 78, 64, pk, shade=dk); a.blob(200, 326, 46, 40, '#ffe2ee', shade='#f7bfd6', hi=False)
    a.blob(200, 192, 98, 88, pk, shade=dk)
    a.blob(200, 222, 46, 30, '#ffe2ee', shade='#f7bfd6', hi=False)
    a.face(178, 40, 70)
    a.blob(200, 207, 11, 8, '#c4235c', hi=False)
    a.save('pip')


def dot():
    a = Art(); a.ground()
    y, dk = '#ffcf33', '#f3a91b'
    a.blob(160, 374, 32, 12, '#ff962a', hi=False); a.blob(240, 374, 32, 12, '#ff962a', hi=False)
    a.blob(200, 310, 92, 68, y, shade=dk); a.blob(200, 322, 54, 42, '#fff0a8', shade='#ffdd6a', hi=False)
    a.blob(110, 308, 26, 44, '#ffbf24', rot=16, shade=dk); a.blob(290, 308, 26, 44, '#ffbf24', rot=-16, shade=dk)
    a.blob(200, 182, 90, 84, y, shade=dk)
    for x, yy, r in [(184, 102, 12), (208, 94, 14), (230, 104, 11)]:
        a.circ(x, yy, r, y, shade=dk, hi=False)
    a.face(164, 36, 64)
    a.blob(200, 214, 46, 24, '#ff8c1f', shade='#d96e0c', hi=False)
    a.save('dot')


def bo():
    a = Art(); a.ground()
    b, dk = '#e08a3b', '#c1692a'
    a.circ(120, 106, 38, b, shade=dk); a.circ(120, 110, 20, '#ffbb90', hi=False)
    a.circ(280, 106, 38, b, shade=dk); a.circ(280, 110, 20, '#ffbb90', hi=False)
    a.blob(148, 372, 38, 15, b, shade=dk, hi=False); a.blob(252, 372, 38, 15, b, shade=dk, hi=False)
    a.blob(200, 316, 84, 66, b, shade=dk); a.blob(200, 326, 50, 42, '#ffe2b9', shade='#f6c88e', hi=False)
    a.blob(200, 192, 98, 90, b, shade=dk)
    a.blob(200, 226, 50, 38, '#ffe2b9', shade='#f6c88e', hi=False)
    a.face(176, 40, 72)
    a.blob(200, 206, 15, 11, INK, hi=False)
    a.save('bo')


def mia():
    a = Art(); a.ground(94)
    sk, hair = '#f4b78f', '#53301c'
    a.blob(170, 378, 30, 12, '#e03a32', hi=False); a.blob(230, 378, 30, 12, '#e03a32', hi=False)
    a.blob(171, 346, 26, 38, '#2fa6df', shade='#1f86bd'); a.blob(229, 346, 26, 38, '#2fa6df', shade='#1f86bd')
    a.blob(200, 306, 80, 64, '#f7a025', shade='#d9840f')
    a.blob(124, 312, 20, 42, '#f7a025', rot=14, shade='#d9840f'); a.blob(276, 312, 20, 42, '#f7a025', rot=-14, shade='#d9840f')
    a.circ(112, 352, 15, sk, shade='#e09a70', hi=False); a.circ(288, 352, 15, sk, shade='#e09a70', hi=False)
    a.blob(200, 338, 66, 40, '#2fa6df', shade='#1f86bd', hi=False)
    a.raw('<rect x="158" y="284" width="16" height="40" rx="8" fill="#2fa6df"/><rect x="226" y="284" width="16" height="40" rx="8" fill="#2fa6df"/>')
    a.circ(166, 330, 7, '#ffd23f', hi=False); a.circ(234, 330, 7, '#ffd23f', hi=False)
    a.circ(122, 134, 32, hair, shade='#3a2010'); a.circ(278, 134, 32, hair, shade='#3a2010')
    a.circ(114, 194, 14, sk, hi=False, shade='#e09a70'); a.circ(286, 194, 14, sk, hi=False, shade='#e09a70')
    a.blob(200, 192, 88, 88, sk, shade='#e9a07a')
    a.blob(200, 116, 92, 50, hair, shade='#3a2010')
    a.circ(134, 104, 9, '#ff6f9c', hi=False); a.circ(266, 104, 9, '#ff6f9c', hi=False)
    a.face(194, 31, 58)
    a.save('mia')


for fn in (lumi, pip, dot, bo, mia):
    fn()

# lineup sheet
imgs = ''.join(f'<img src="{n}.svg">' for n in ['lumi', 'pip', 'dot', 'bo', 'mia'])
(OUT / 'lineup.html').write_text(f'<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{{margin:0;background:#fff8ec;width:1200px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding:10px}}img{{width:100%;background:#d9f0ff;border-radius:24px}}</style></head><body>{imgs}</body></html>', encoding='utf-8')
print('ok')
