"""Draws the proposed 'soft puffy' illustration set -> brand/illustrations/*.svg   Run: python tools/make_illustrations.py

Style: every shape is a glossy, rounded 'blob' (radial gradient: light top-left, base colour, soft shade bottom-right),
big round eyes with two highlights, pink cheeks, a soft ground shadow. No outlines, no sharp corners.
"""
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / 'brand' / 'illustrations'
OUT.mkdir(parents=True, exist_ok=True)
INK = '#2b1d4a'


def mix(hex_, other, t):
    a = [int(hex_[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(other[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


class Art:
    def __init__(self):
        self.defs, self.body, self.n = [], [], 0

    def grad(self, base, dark=None):
        self.n += 1
        gid = f'g{self.n}'
        dark = dark or mix(base, '#3b1d6a', .28)
        self.defs.append(
            f'<radialGradient id="{gid}" cx=".34" cy=".28" r=".85">'
            f'<stop offset="0" stop-color="{mix(base, "#ffffff", .5)}"/><stop offset=".5" stop-color="{base}"/>'
            f'<stop offset="1" stop-color="{dark}"/></radialGradient>')
        return f'url(#{gid})'

    def shape(self, tag, attrs, base, dark=None, rot=None, cx=0, cy=0):
        t = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        self.body.append(f'<{tag} {attrs} fill="{self.grad(base, dark)}"{t}/>')

    def ell(self, cx, cy, rx, ry, base, dark=None, rot=None):
        self.shape('ellipse', f'cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"', base, dark, rot, cx, cy)

    def circ(self, cx, cy, r, base, dark=None):
        self.ell(cx, cy, r, r, base, dark)

    def raw(self, s):
        self.body.append(s)

    def shadow(self, cx=200, cy=376, rx=110, ry=13):
        self.body.insert(0, f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#2b1d4a" opacity=".13"/>')

    def eyes(self, y, spread, r=15):
        for sx in (-1, 1):
            x = 200 + sx * spread
            self.raw(f'<ellipse cx="{x}" cy="{y}" rx="{r * .85:.1f}" ry="{r}" fill="{INK}"/>'
                     f'<circle cx="{x - r * .3:.1f}" cy="{y - r * .38:.1f}" r="{r * .36:.1f}" fill="#fff"/>'
                     f'<circle cx="{x + r * .32:.1f}" cy="{y + r * .38:.1f}" r="{r * .17:.1f}" fill="#fff" opacity=".85"/>')

    def blush(self, y, spread, r=15):
        for sx in (-1, 1):
            self.raw(f'<ellipse cx="{200 + sx * spread}" cy="{y}" rx="{r * 1.2}" ry="{r * .8}" fill="#ff7aa8" opacity=".5"/>')

    def smile(self, y, w=22, depth=18):
        self.raw(f'<path d="M{200 - w} {y} Q200 {y + depth * 2} {200 + w} {y}" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>')

    def save(self, name, size=400):
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">'
               f'<defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>')
        (OUT / f'{name}.svg').write_text(svg, encoding='utf-8')


# ---------------- characters ----------------
def lumi():
    a = Art(); a.shadow()
    a.ell(160, 352, 26, 20, '#7b4bd8'); a.ell(240, 352, 26, 20, '#7b4bd8')
    wool = '#fbf7ff', '#d9c9f5'
    for x, y, r in [(128, 292, 56), (272, 292, 56), (200, 305, 66), (160, 246, 56), (240, 246, 56)]:
        a.circ(x, y, r, *wool)
    a.ell(108, 168, 32, 19, '#ff9ebd', rot=-28); a.ell(292, 168, 32, 19, '#ff9ebd', rot=28)
    a.ell(200, 172, 80, 72, '#ffe3c4', '#f3b98c')
    for x, y, r in [(152, 112, 30), (248, 112, 30), (200, 98, 36)]:
        a.circ(x, y, r, *wool)
    a.eyes(176, 33, 16); a.blush(204, 52)
    a.ell(200, 198, 12, 9, '#ee5a90'); a.smile(214, 20, 12)
    a.save('lumi')


def pip():  # bunny
    a = Art(); a.shadow()
    pink, inner = '#f48fb1', '#ffd3e0'
    a.ell(150, 76, 28, 74, pink, rot=-8); a.ell(150, 84, 14, 52, inner, rot=-8)
    a.ell(250, 76, 28, 74, pink, rot=8); a.ell(250, 84, 14, 52, inner, rot=8)
    a.ell(150, 362, 38, 18, pink); a.ell(250, 362, 38, 18, pink)
    a.ell(200, 292, 82, 78, pink); a.ell(200, 304, 50, 50, '#ffe7ee')
    a.ell(298, 268, 22, 40, pink, rot=-28)
    a.ell(200, 186, 94, 82, pink)
    a.ell(200, 216, 40, 30, '#ffe7ee')
    a.eyes(176, 42, 16); a.blush(206, 66)
    a.ell(200, 202, 11, 8, '#d6336c')
    a.raw(f'<path d="M200 210 L200 220 M200 220 Q186 234 174 224 M200 220 Q214 234 226 224" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
    a.raw('<rect x="190" y="223" width="20" height="16" rx="6" fill="#fff"/>')
    a.save('pip')


def dot():  # duck
    a = Art(); a.shadow()
    yel = '#ffd23f'
    a.ell(160, 362, 32, 13, '#ff8c1a'); a.ell(240, 362, 32, 13, '#ff8c1a')
    a.ell(200, 288, 102, 80, yel); a.ell(200, 304, 62, 50, '#fff1a8')
    a.ell(104, 286, 30, 48, '#ffc21a', rot=18); a.ell(296, 286, 30, 48, '#ffc21a', rot=-18)
    a.ell(200, 170, 80, 76, yel)
    a.circ(186, 96, 12, yel); a.circ(208, 90, 14, yel); a.circ(228, 98, 11, yel)
    a.eyes(160, 34, 15); a.blush(196, 58)
    a.ell(200, 206, 44, 22, '#ff8c1a', '#e06a00')
    a.raw('<path d="M178 204 Q200 214 222 204" fill="none" stroke="#c75b00" stroke-width="5" stroke-linecap="round" opacity=".6"/>')
    a.save('dot')


def bo():  # bear
    a = Art(); a.shadow()
    br, cream = '#c07a45', '#f7dcb5'
    a.circ(126, 106, 36, br); a.circ(126, 110, 19, '#ffb3a7')
    a.circ(274, 106, 36, br); a.circ(274, 110, 19, '#ffb3a7')
    a.ell(146, 366, 38, 17, br); a.ell(254, 366, 38, 17, br)
    a.ell(146, 368, 20, 9, cream); a.ell(254, 368, 20, 9, cream)
    a.ell(200, 302, 86, 76, br); a.ell(200, 312, 52, 50, cream)
    a.ell(104, 292, 26, 44, br, rot=22); a.ell(296, 292, 26, 44, br, rot=-22)
    a.circ(200, 186, 90, br)
    a.ell(200, 216, 42, 31, cream)
    a.eyes(170, 38, 16); a.blush(204, 70)
    a.ell(200, 202, 15, 11, INK)
    a.raw(f'<path d="M200 212 L200 224 M200 224 Q184 238 170 228 M200 224 Q216 238 230 228" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>')
    a.save('bo')


# ---------------- lesson art ----------------
def apple():
    a = Art(); a.shadow(rx=95)
    a.ell(160, 214, 82, 90, '#ff4d5e'); a.ell(240, 214, 82, 90, '#ff4d5e'); a.ell(200, 230, 90, 92, '#ff4d5e')
    a.raw('<path d="M200 128 Q204 92 232 76" fill="none" stroke="#7a4a21" stroke-width="14" stroke-linecap="round"/>')
    a.ell(250, 92, 40, 20, '#4cc96a', rot=-28)
    a.raw('<ellipse cx="150" cy="186" rx="16" ry="30" fill="#fff" opacity=".4" transform="rotate(24 150 186)"/>')
    a.save('apple')


def star():
    a = Art(); a.shadow(rx=95)
    pts = '200,52 238,148 340,152 260,216 288,314 200,258 112,314 140,216 60,152 162,148'
    a.shape('polygon', f'points="{pts}" stroke="#ffcf3f" stroke-width="30" stroke-linejoin="round"', '#ffcf3f', '#f0a21a')
    a.eyes(205, 30, 13); a.smile(232, 16, 10); a.blush(230, 56, 12)
    a.save('star')


def balloon():
    a = Art(); a.shadow(rx=70)
    a.raw('<path d="M200 292 Q176 330 206 352 Q222 364 204 380" fill="none" stroke="#7b4bd8" stroke-width="7" stroke-linecap="round" opacity=".7"/>')
    a.ell(200, 172, 92, 110, '#4d9bff'); a.ell(200, 286, 14, 14, '#2f7be0', rot=45)
    a.raw('<ellipse cx="156" cy="128" rx="18" ry="34" fill="#fff" opacity=".45" transform="rotate(24 156 128)"/>')
    a.save('balloon')


def dove():
    a = Art(); a.shadow(rx=105)
    W = '#ffffff', '#d3c3f3'
    a.ell(312, 292, 70, 28, *W, rot=18)                      # tail
    a.ell(206, 272, 108, 84, *W)                              # body
    a.ell(236, 266, 66, 44, '#efe6ff', '#c9b6ee', rot=-18)    # wing
    a.ell(206, 354, 8, 20, '#ffb347'); a.ell(240, 354, 8, 20, '#ffb347')
    a.circ(150, 168, 66, *W)                                  # head
    a.ell(92, 182, 26, 13, '#ffb347', '#e8890a', rot=10)      # beak
    a.raw(f'<ellipse cx="140" cy="160" rx="11" ry="13" fill="{INK}"/><circle cx="136" cy="154" r="4.5" fill="#fff"/>')
    a.raw('<ellipse cx="120" cy="190" rx="15" ry="10" fill="#ff7aa8" opacity=".5"/>')
    a.raw('<path d="M72 188 Q56 214 40 214" fill="none" stroke="#4cc96a" stroke-width="8" stroke-linecap="round"/>')
    a.ell(34, 206, 20, 10, '#4cc96a', rot=-30); a.ell(52, 222, 18, 9, '#4cc96a', rot=30)
    a.save('dove')


for fn in (lumi, pip, dot, bo, apple, star, balloon, dove):
    fn()
print('wrote', len(list(OUT.glob('*.svg'))), 'illustrations to', OUT)
