"""Little Lights brand-kit assets -> brand/kit/{cast,logo,world}/*.svg (+ app icon PNGs).
Run: tools/.venv/Scripts/python.exe tools/make_kit.py

Follows brand/Little_Lights_Brand_Kit.pdf: chunky 2-heads-tall bodies, off-white face panel (#FFFBF3),
glossy oval eyes with one catch-light, thin arched brows, open red mouth with pink tongue (birds: beak),
rosy cheeks, one signature item each. Flat vector concept style (the kit's 3D masters come later).
"""
import pathlib, subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = pathlib.Path(__file__).resolve().parent.parent
KIT = ROOT / 'brand' / 'kit'
CAST, LOGO, WORLD = KIT / 'cast', KIT / 'logo', KIT / 'world'
for d in (CAST, LOGO, WORLD):
    d.mkdir(parents=True, exist_ok=True)

SUN, SKY, MEADOW, CORAL, BLOSSOM, LAV, CREAM, INK = '#FFC93C', '#5EC8F2', '#6CC04A', '#FF7A59', '#FF8FB1', '#A98BEA', '#FFF7EA', '#2E3A59'
FACE, EYE, MOUTH, TONGUE, CHEEK, BEAK = '#FFFBF3', '#232A45', '#E8473F', '#FF95A8', '#FF8FB1', '#FFB52E'


def mix(h, o, t):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(o[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


class Art:
    def __init__(self):
        self.defs, self.body, self.n = [], [], 0

    def nid(self):
        self.n += 1
        return f'k{self.n}'

    def blob(self, cx, cy, rx, ry, fill, rot=0, shade=None, k=.1, hi=True):
        """Flat ellipse with a soft bottom-right shade crescent and a small top-left sheen."""
        cid, shade = self.nid(), shade or mix(fill, INK, k)
        tf = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        self.defs.append(f'<clipPath id="{cid}"><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"{tf}/></clipPath>')
        m = min(rx, ry)
        g = (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{shade}"/>'
             f'<ellipse cx="{cx - m * .07:.1f}" cy="{cy - m * .09:.1f}" rx="{rx * .97:.1f}" ry="{ry * .965:.1f}" fill="{fill}"/>')
        if hi and m > 22:
            hx, hy = cx - rx * .42, cy - ry * .5
            g += f'<ellipse cx="{hx:.1f}" cy="{hy:.1f}" rx="{rx * .2:.1f}" ry="{ry * .09:.1f}" fill="#fff" opacity=".42" transform="rotate(-32 {hx:.1f} {hy:.1f})"/>'
        self.body.append(f'<g clip-path="url(#{cid})"><g{tf}>{g}</g></g>')

    def ell(self, cx, cy, rx, ry, fill, rot=0, extra=''):
        tf = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        self.body.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}"{tf}{extra}/>')

    def raw(self, s):
        self.body.append(s)

    def ground(self, cx=200, cy=384, rx=96):
        self.body.insert(0, f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="12" fill="{INK}" opacity=".14"/>')

    def face(self, cx, cy, rx, ry, eyes='open', mouth='open', teeth=True, beak=False, panel=True, brows=True,
             mouth_dy=0, eye_scale=1.0):
        if panel:
            self.blob(cx, cy, rx, ry, FACE, shade='#F1E5D2', k=0, hi=False)
        ey, sp = cy - ry * .1, rx * .4
        erx, ery = rx * .125 * eye_scale, rx * .175 * eye_scale
        pos = []
        for sx in (-1, 1):
            x = cx + sx * sp
            pos.append((x, ey, erx, ery))
            wink = eyes == 'wink' and sx == 1
            if eyes == 'open' or (eyes == 'wink' and not wink):
                self.raw(f'<ellipse cx="{x:.1f}" cy="{ey:.1f}" rx="{erx:.1f}" ry="{ery:.1f}" fill="{EYE}"/>'
                         f'<circle cx="{x - erx * .3:.1f}" cy="{ey - ery * .42:.1f}" r="{erx * .4:.1f}" fill="#fff"/>')
            else:  # closed, happy curve (praying, sleepy, wink)
                self.raw(f'<path d="M{x - erx * 1.15:.1f} {ey + ery * .15:.1f} Q{x:.1f} {ey - ery * .95:.1f} {x + erx * 1.15:.1f} {ey + ery * .15:.1f}" '
                         f'fill="none" stroke="{EYE}" stroke-width="{max(3.5, erx * .5):.1f}" stroke-linecap="round"/>')
            if brows and eyes != 'closed':
                self.raw(f'<path d="M{x - erx * 1.15:.1f} {ey - ery * 1.7:.1f} Q{x:.1f} {ey - ery * 2.25:.1f} {x + erx * 1.15:.1f} {ey - ery * 1.7:.1f}" '
                         f'fill="none" stroke="{EYE}" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>')
            self.raw(f'<ellipse cx="{cx + sx * rx * .66:.1f}" cy="{ey + ery * 1.45:.1f}" rx="{erx * 1.3:.1f}" ry="{erx * .78:.1f}" fill="{CHEEK}" opacity=".55"/>')
        my = ey + ery * 1.55 + mouth_dy
        if beak:
            w, h = rx * .15, rx * .2
            by = ey + ery * .95 + mouth_dy
            self.raw(f'<path d="M{cx - w:.1f} {by:.1f} Q{cx:.1f} {by - h * .35:.1f} {cx + w:.1f} {by:.1f} Q{cx + w * .2:.1f} {by + h:.1f} {cx:.1f} {by + h * 1.05:.1f} '
                     f'Q{cx - w * .2:.1f} {by + h:.1f} {cx - w:.1f} {by:.1f} Z" fill="{BEAK}"/>')
            if mouth == 'open':
                self.raw(f'<path d="M{cx - w * .55:.1f} {by + h * .45:.1f} Q{cx:.1f} {by + h * .62:.1f} {cx + w * .55:.1f} {by + h * .45:.1f}" fill="none" stroke="#C97A12" stroke-width="2" stroke-linecap="round" opacity=".7"/>')
        elif mouth == 'open':
            w, h = rx * .25, rx * .27
            cid = self.nid()
            d = (f'M{cx - w:.1f} {my:.1f} Q{cx:.1f} {my + w * .12:.1f} {cx + w:.1f} {my:.1f} '
                 f'C{cx + w * .92:.1f} {my + h * 1.25:.1f} {cx - w * .92:.1f} {my + h * 1.25:.1f} {cx - w:.1f} {my:.1f} Z')
            self.defs.append(f'<clipPath id="{cid}"><path d="{d}"/></clipPath>')
            t = (f'<rect x="{cx - w * .3:.1f}" y="{my - 1:.1f}" width="{w * .28:.1f}" height="{h * .3:.1f}" rx="2" fill="#fff"/>'
                 f'<rect x="{cx + w * .02:.1f}" y="{my - 1:.1f}" width="{w * .28:.1f}" height="{h * .3:.1f}" rx="2" fill="#fff"/>') if teeth else ''
            self.raw(f'<path d="{d}" fill="{MOUTH}"/><g clip-path="url(#{cid})"><ellipse cx="{cx:.1f}" cy="{my + h * 1.05:.1f}" rx="{w * .62:.1f}" ry="{h * .52:.1f}" fill="{TONGUE}"/>{t}</g>')
        elif mouth == 'smile':
            w = rx * .2
            self.raw(f'<path d="M{cx - w:.1f} {my:.1f} Q{cx:.1f} {my + w * .85:.1f} {cx + w:.1f} {my:.1f}" fill="none" stroke="{MOUTH}" stroke-width="4.5" stroke-linecap="round"/>')
        elif mouth == 'o':
            self.raw(f'<ellipse cx="{cx}" cy="{my + 4:.1f}" rx="{rx * .09:.1f}" ry="{rx * .12:.1f}" fill="{MOUTH}"/>')
        return pos

    def svg(self, w=400, h=400):
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>'

    def save(self, path, w=400, h=400):
        path.write_text(self.svg(w, h), encoding='utf-8')


def eyes_for(expr):
    return {'happy': ('open', 'open'), 'pray': ('closed', 'smile'), 'giggle': ('wink', 'open'), 'wonder': ('open', 'o'), 'sleepy': ('closed', 'smile')}[expr]


# ================================ the cast ================================
def pip(expr='happy'):
    a = Art(); a.ground(rx=88)
    COCOA, WOOL, LINE, SH = '#7A5A4C', '#FFFFFF', '#E6D9C2', '#EFE8DC'
    a.raw(f'<rect x="162" y="318" width="30" height="64" rx="13" fill="{COCOA}"/><rect x="208" y="318" width="30" height="64" rx="13" fill="{COCOA}"/>')
    puffs = [(200, 298, 62), (140, 288, 40), (260, 288, 40), (150, 252, 38), (250, 252, 38), (148, 326, 34), (252, 326, 34), (200, 338, 44), (200, 252, 48)]
    for x, y, r in puffs:
        a.raw(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{WOOL}" stroke="{LINE}" stroke-width="6"/>')
    for x, y, r in puffs:
        a.blob(x, y, r, r, WOOL, shade=SH, hi=False)
    a.ell(200, 300, 52, 24, '#F4EEE3')
    a.blob(128, 160, 36, 16, COCOA, rot=22, hi=False); a.ell(134, 162, 20, 8, '#FFB3C7', rot=22)
    a.blob(272, 160, 36, 16, COCOA, rot=-22, hi=False); a.ell(266, 162, 20, 8, '#FFB3C7', rot=-22)
    a.raw(f'<rect x="138" y="222" width="124" height="26" rx="13" fill="{SKY}"/>'
          f'<rect x="220" y="236" width="24" height="60" rx="12" fill="#43B3E0" transform="rotate(12 232 236)"/>')
    a.raw(f'<circle cx="200" cy="160" r="72" fill="{FACE}" stroke="{LINE}" stroke-width="6"/>')
    a.blob(200, 160, 72, 72, FACE, shade='#F3E8D6', hi=False)
    top = [(172, 98, 24), (228, 98, 24), (200, 82, 30), (200, 104, 20)]
    for x, y, r in top:
        a.raw(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{WOOL}" stroke="{LINE}" stroke-width="6"/>')
    for x, y, r in top:
        a.blob(x, y, r, r, WOOL, shade=SH, hi=False)
    e, m = eyes_for(expr)
    a.face(200, 172, 72, 66, panel=False, eyes=e, mouth=m)
    return a


def dovey(expr='happy'):
    a = Art(); a.ground(cy=386, rx=58)
    LIL, LAVD = '#CDBDF7', LAV
    for x, y, rot in [(182, 292, 18), (200, 298, 0), (218, 292, -18)]:
        a.blob(x, y, 15, 28, LAVD, rot=rot, hi=False)
    for x, y, rot in [(187, 118, -22), (200, 110, 0), (213, 118, 22)]:
        a.blob(x, y, 9, 21, LAVD, rot=rot, hi=False)
    a.blob(104, 178, 64, 36, LAVD, rot=-22); a.blob(296, 178, 64, 36, LAVD, rot=22)
    for sx in (-1, 1):
        for i in range(3):
            x = 200 + sx * (66 + i * 18)
            a.raw(f'<path d="M{x} {170 - i * 6} l{sx * 16} -10" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>')
    a.blob(200, 210, 80, 80, LIL)
    a.raw('<path d="M262 160 Q290 146 318 124" fill="none" stroke="#4E9A35" stroke-width="5" stroke-linecap="round"/>')
    for x, y, rot in [(286, 142, -40), (302, 128, 40), (310, 140, -10), (276, 150, 60)]:
        a.ell(x, y, 11, 6, MEADOW, rot=rot)
    e, m = eyes_for(expr)
    a.face(200, 210, 56, 50, eyes=e, mouth=m, beak=True)
    return a


def leo(expr='happy'):
    a = Art(); a.ground(rx=90)
    MANE, BUTTER = '#F59E2B', '#FFE7A3'
    a.raw(f'<path d="M252 334 Q316 336 314 276" fill="none" stroke="{SUN}" stroke-width="14" stroke-linecap="round"/>')
    a.blob(314, 266, 17, 17, MANE, hi=False)
    a.blob(166, 370, 30, 15, SUN, hi=False); a.blob(234, 370, 30, 15, SUN, hi=False)
    a.blob(200, 306, 64, 60, SUN); a.ell(200, 316, 38, 34, BUTTER)
    import math
    for i in range(12):
        t = i / 12 * 2 * math.pi
        a.blob(round(200 + 74 * math.cos(t)), round(172 + 72 * math.sin(t)), 34, 34, MANE, hi=False, k=.08)
    for sx in (-1, 1):
        a.blob(200 + sx * 62, 104, 22, 22, SUN, hi=False); a.ell(200 + sx * 62, 106, 11, 11, BUTTER)
    a.blob(200, 174, 70, 68, FACE, shade='#F1E5D2', k=0, hi=False)
    a.raw('<path d="M189 187 Q200 182 211 187 Q207 197 200 199 Q193 197 189 187 Z" fill="#8A5A44"/>')
    e, m = eyes_for(expr)
    a.face(200, 172, 70, 66, panel=False, eyes=e, mouth=m, mouth_dy=12)
    return a


def dusty(expr='happy'):
    a = Art(); a.ground(rx=84)
    D, PINK, HOOF = '#9FA9C9', '#FFB3C7', '#7A5A4C'
    a.blob(158, 96, 22, 56, D, rot=-12, hi=False); a.ell(160, 102, 10, 36, PINK, rot=-12)
    a.blob(242, 96, 22, 56, D, rot=12, hi=False); a.ell(240, 102, 10, 36, PINK, rot=12)
    a.raw(f'<rect x="164" y="322" width="28" height="50" rx="11" fill="{D}"/><rect x="208" y="322" width="28" height="50" rx="11" fill="{D}"/>'
          f'<rect x="163" y="362" width="30" height="18" rx="7" fill="{HOOF}"/><rect x="207" y="362" width="30" height="18" rx="7" fill="{HOOF}"/>')
    a.blob(200, 298, 64, 56, D)
    a.raw(f'<rect x="140" y="270" width="120" height="58" rx="20" fill="{CORAL}"/><rect x="140" y="310" width="120" height="12" fill="{SUN}"/>')
    a.blob(200, 170, 66, 76, D)
    for x, y, r in [(180, 104, 16), (200, 94, 19), (220, 104, 16)]:
        a.blob(x, y, r, r, INK, hi=False, k=.0)
    e, m = eyes_for(expr)
    a.face(200, 186, 50, 54, eyes=e, mouth=m)
    return a


def ellie(expr='happy'):
    a = Art(); a.ground(rx=90)
    B, PETAL = BLOSSOM, '#FFC2D3'
    a.blob(110, 170, 58, 58, B, hi=False); a.ell(116, 172, 38, 40, PETAL)
    a.blob(290, 170, 58, 58, B, hi=False); a.ell(284, 172, 38, 40, PETAL)
    a.blob(166, 366, 30, 17, B, hi=False); a.blob(234, 366, 30, 17, B, hi=False)
    for x in (156, 166, 176, 224, 234, 244):
        a.raw(f'<circle cx="{x}" cy="{372}" r="3.6" fill="#fff"/>')
    a.blob(200, 304, 66, 60, B)
    a.raw('<path d="M232 300 q10 -4 18 2 M236 312 q8 -3 14 1" fill="none" stroke="#E46E95" stroke-width="3" stroke-linecap="round"/>')
    a.blob(200, 170, 78, 76, B)
    a.blob(200, 166, 54, 48, FACE, shade='#F1E5D2', k=0, hi=False)
    for i in range(5):
        import math
        t = i / 5 * 2 * math.pi - math.pi / 2
        a.ell(round(264 + 12 * math.cos(t), 1), round(108 + 12 * math.sin(t), 1), 9, 9, SUN)
    a.ell(264, 108, 7, 7, CORAL)
    e, m = eyes_for(expr)
    a.face(200, 166, 54, 48, panel=False, eyes=e, mouth=m)
    a.raw(f'<path d="M222 210 C230 238 250 244 260 230" fill="none" stroke="{B}" stroke-width="18" stroke-linecap="round"/>'
          '<path d="M226 216 C232 234 246 240 254 232" fill="none" stroke="#E46E95" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>')
    return a


def hoot(expr='happy'):
    a = Art(); a.ground(rx=92)
    LEAF, DARK, TAN, BOOK = '#4FA37A', '#3E8A63', '#F4DDB8', '#8B5A3C'
    a.blob(150, 128, 16, 26, LEAF, rot=-34, hi=False); a.blob(250, 128, 16, 26, LEAF, rot=34, hi=False)
    a.blob(172, 366, 20, 11, SUN, hi=False); a.blob(228, 366, 20, 11, SUN, hi=False)
    a.blob(200, 244, 96, 120, LEAF)
    a.ell(200, 290, 58, 62, TAN)
    for row, y in enumerate((262, 282, 302)):
        for i in range(3 - (row == 2)):
            x = 176 + i * 24 + (12 if row == 2 else 0)
            a.raw(f'<path d="M{x - 9} {y} q9 9 18 0" fill="none" stroke="#E0BF8E" stroke-width="3" stroke-linecap="round"/>')
    a.blob(110, 268, 30, 64, DARK, rot=12, hi=False); a.blob(290, 268, 30, 64, DARK, rot=-12, hi=False)
    a.raw(f'<rect x="158" y="292" width="84" height="58" rx="10" fill="{BOOK}"/><rect x="198" y="292" width="4" height="58" fill="#6E4229"/>'
          f'<path d="M200 330 C186 321 186 309 193 307 C197 306 200 310 200 312 C200 310 203 306 207 307 C214 309 214 321 200 330 Z" fill="{SUN}"/>')
    e, m = eyes_for(expr)
    pos = a.face(200, 180, 70, 54, eyes=e, mouth=m, beak=True)
    for x, y, erx, ery in pos:
        a.raw(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{ery * 1.6:.1f}" fill="none" stroke="{CORAL}" stroke-width="6"/>')
    (x1, y1, _, r1), (x2, _, _, _) = pos
    a.raw(f'<path d="M{x1 + r1 * 1.6:.1f} {y1:.1f} Q200 {y1 - 6:.1f} {x2 - r1 * 1.6:.1f} {y1:.1f}" fill="none" stroke="{CORAL}" stroke-width="5" stroke-linecap="round"/>')
    return a


def hettie(expr='happy'):
    a = Art(); a.ground(rx=96)
    C2, RED = '#EE6446', '#E5413A'
    a.blob(298, 226, 22, 52, C2, rot=30, hi=False); a.blob(316, 258, 20, 46, C2, rot=52, hi=False)
    for x, y, r in [(182, 142, 16), (200, 132, 19), (218, 142, 16)]:
        a.blob(x, y, r, r, RED, hi=False)
    a.blob(170, 372, 22, 10, SUN, hi=False); a.blob(230, 372, 22, 10, SUN, hi=False)
    a.blob(200, 262, 98, 112, CORAL)
    a.blob(106, 282, 26, 54, C2, rot=18, hi=False); a.blob(294, 282, 26, 54, C2, rot=-18, hi=False)
    a.raw(f'<rect x="156" y="262" width="88" height="70" rx="22" fill="{CREAM}"/>'
          f'<path d="M200 312 C184 302 184 288 192 286 C196 285 200 289 200 292 C200 289 204 285 208 286 C216 288 216 302 200 312 Z" fill="{BLOSSOM}"/>')
    e, m = eyes_for(expr)
    a.face(200, 196, 58, 50, eyes=e, mouth=m, beak=True)
    a.ell(200, 236, 6, 10, RED)
    return a


def chick(expr='happy'):
    a = Art(); a.ground(cy=386, rx=74)
    a.blob(176, 372, 18, 8, '#FF9A2A', hi=False); a.blob(224, 372, 18, 8, '#FF9A2A', hi=False)
    for x, y, rot in [(192, 132, -20), (208, 128, 20)]:
        a.blob(x, y, 7, 16, '#F2B21C', rot=rot, hi=False)
    a.blob(200, 256, 112, 114, SUN)
    e, m = eyes_for(expr)
    a.face(200, 244, 70, 60, eyes=e, mouth=m, beak=True)
    return a


CAST_FNS = dict(pip=pip, dovey=dovey, leo=leo, dusty=dusty, ellie=ellie, hoot=hoot, hettie=hettie, chick=chick)
for name, fn in CAST_FNS.items():
    fn('happy').save(CAST / f'{name}.svg')
for name, expr in [('pip', 'pray'), ('pip', 'giggle'), ('pip', 'wonder'), ('pip', 'sleepy'), ('dovey', 'pray'), ('hettie', 'pray'),
                   ('hettie', 'sleepy'), ('chick', 'giggle'), ('chick', 'sleepy'), ('leo', 'giggle')]:
    CAST_FNS[name](expr).save(CAST / f'{name}-{expr}.svg')


# ================================ logo ================================
FLAME = 'M50 0 C62 22 92 48 92 86 A42 42 0 0 1 8 86 C8 48 38 22 50 0 Z'
HEART = 'M50 106 C30 94 30 78 40 76 C46 75 50 80 50 82 C50 80 54 75 60 76 C70 78 70 94 50 106 Z'


def mark(x, y, h, halo=True, halo_col='#FFF1C9'):
    """Flame with a heart at its centre. (x,y) top-left of the flame, h its height."""
    s = h / 128
    hal = f'<circle cx="{x + 50 * s:.1f}" cy="{y + 76 * s:.1f}" r="{78 * s:.1f}" fill="{halo_col}"/>' if halo else ''
    return (hal + f'<g transform="translate({x:.1f} {y:.1f}) scale({s:.4f})"><path d="{FLAME}" fill="{SUN}"/>'
            f'<path d="{FLAME}" fill="#FFE49A" transform="translate(50 92) scale(.6) translate(-50 -78)"/>'
            f'<path d="{HEART}" fill="{CORAL}" transform="translate(50 88) scale(.92) translate(-50 -90)"/></g>')


pb = TTFont(ROOT / 'fonts' / 'Poppins-Bold.ttf'); pm = TTFont(ROOT / 'fonts' / 'Poppins-Medium.ttf')


def outline(font, text, size, x0, base, track=0.0):
    gs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm
    sc, x, paths, spots = size / upm, x0, [], []
    for ch in text:
        g = gs[cmap[ord(ch)]]; pen = SVGPathPen(gs)
        g.draw(TransformPen(pen, (sc, 0, 0, -sc, x, base)))
        paths.append(pen.getCommands())
        if ch == 'ı':
            spots.append(x + g.width * sc / 2)
        x += g.width * sc + track * size
    return ''.join(paths), x - x0 - track * size, spots


XH = pb['OS/2'].sxHeight / pb['head'].unitsPerEm


def wordmark(x, base, size, color=INK):
    d, w, spots = outline(pb, 'Lıttle Lıghts', size, x, base)
    fl = ''.join(mark(sx - size * .095, base - size * XH - size * .36, size * .3, halo=False) for sx in spots)
    return f'<path d="{d}" fill="{color}"/>{fl}', w


def tagline(cx, base, size, color=INK):
    d, w, _ = outline(pm, 'LEARN  ·  PLAY  ·  PRAY', size, 0, base, track=.28)
    return f'<g transform="translate({cx - w / 2:.1f} 0)"><path d="{d}" fill="{color}"/></g>'


def logo_file(name, w, h, inner, bg=None, rx=0):
    r = f'<rect width="{w}" height="{h}" rx="{rx}" fill="{bg}"/>' if bg else ''
    (LOGO / name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{r}{inner}</svg>', encoding='utf-8')


wm, ww = wordmark(0, 0, 150)
W = int(ww + 60)
logo_file('lockup.svg', W, 470, mark(W / 2 - 55, 18, 140) + wordmark(30, 330, 150)[0] + tagline(W / 2, 420, 44))
logo_file('wordmark.svg', W, 200, wordmark(30, 170, 150)[0])
logo_file('wordmark-white.svg', W, 200, wordmark(30, 170, 150, '#ffffff')[0])
logo_file('reversed.svg', W, 470, mark(W / 2 - 55, 18, 140, halo_col='#3C4A70') + wordmark(30, 330, 150, '#ffffff')[0] + tagline(W / 2, 420, 44, SUN), bg=INK, rx=40)
logo_file('mark.svg', 200, 200, mark(55, 24, 140))


# ================================ world ================================
def cloud(x, y, s=1.0, top='#fff', under='#DDF2FC'):
    parts = [(0, 0, 50), (-50, 16, 36), (52, 14, 40), (-92, 30, 24), (94, 30, 26), (10, -26, 34)]
    o = ''.join(f'<circle cx="{x + dx * s:.0f}" cy="{y + dy * s + 10 * s:.0f}" r="{r * s:.0f}" fill="{under}"/>' for dx, dy, r in parts)
    return o + ''.join(f'<circle cx="{x + dx * s:.0f}" cy="{y + dy * s:.0f}" r="{r * s:.0f}" fill="{top}"/>' for dx, dy, r in parts)


def pine(x, y, s=1.0, c1='#3B9B58', c2='#4DB06A', trunk='#7A5A4C'):
    o = f'<rect x="{x - 6 * s:.0f}" y="{y:.0f}" width="{12 * s:.0f}" height="{22 * s:.0f}" rx="3" fill="{trunk}"/>'
    for i, (w, c) in enumerate([(46, c1), (38, c2), (28, c1)]):
        yy = y - i * 26 * s
        o += f'<path d="M{x - w * s:.0f} {yy:.0f} L{x:.0f} {yy - 50 * s:.0f} L{x + w * s:.0f} {yy:.0f} Z" fill="{c}" stroke="{c}" stroke-width="{10 * s:.0f}" stroke-linejoin="round"/>'
    return o


def lolly(x, y, s=1.0, c='#58B947', trunk='#7A5A4C'):
    return (f'<rect x="{x - 5 * s:.0f}" y="{y - 10 * s:.0f}" width="{10 * s:.0f}" height="{46 * s:.0f}" rx="4" fill="{trunk}"/>'
            f'<circle cx="{x}" cy="{y - 22 * s:.0f}" r="{30 * s:.0f}" fill="{c}"/><ellipse cx="{x - 10 * s:.0f}" cy="{y - 34 * s:.0f}" rx="{10 * s:.0f}" ry="{6 * s:.0f}" fill="#fff" opacity=".3"/>')


def chapel(x, y, s=1.0, win=SUN, door=SKY):
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<rect x="-14" y="-150" width="28" height="70" rx="4" fill="#fff"/><path d="M-22 -146 L0 -182 L22 -146 Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>'
            f'<rect x="-3" y="-214" width="6" height="34" rx="2" fill="{SUN}"/><rect x="-12" y="-204" width="24" height="6" rx="2" fill="{SUN}"/>'
            f'<circle cx="0" cy="-118" r="8" fill="{win}"/>'
            f'<path d="M-92 -76 L0 -132 L92 -76 Z" fill="{CORAL}" stroke="{CORAL}" stroke-width="10" stroke-linejoin="round"/>'
            f'<rect x="-76" y="-80" width="152" height="104" rx="8" fill="#fff"/>'
            f'<rect x="-14" y="-30" width="28" height="54" rx="14" fill="{door}"/>'
            f'<rect x="-58" y="-56" width="20" height="30" rx="10" fill="{win}" opacity=".7"/><rect x="38" y="-56" width="20" height="30" rx="10" fill="{win}" opacity=".7"/></g>')


def world(night=False):
    W, H = 1600, 1000
    if night:
        sky = '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2D3A78"/><stop offset="1" stop-color="#4A5BA6"/></linearGradient>'
        far, mid, near, path, pine1, pine2, lol, ccol = '#2F6B5A', '#3C7C60', '#4B8E63', '#C2AC82', '#24664A', '#2E7A55', '#3E8E58', ('#2E3A78', '#4A5BA6')
    else:
        sky = '<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74CFF5"/><stop offset=".7" stop-color="#C9EEFC"/></linearGradient>'
        far, mid, near, path, pine1, pine2, lol, ccol = '#B5E28F', '#94D56E', MEADOW, '#F3DDAE', '#3B9B58', '#4DB06A', '#58B947', None
    o = [f'<defs>{sky}</defs><rect width="{W}" height="{H}" fill="url(#s)"/>']
    if night:
        import random
        rnd = random.Random(4)
        o += [f'<circle cx="{rnd.randint(0, W)}" cy="{rnd.randint(0, 520)}" r="{rnd.choice([2, 2.5, 3, 4])}" fill="#FFF6D5" opacity="{rnd.choice([.6, .8, 1])}"/>' for _ in range(90)]
        o.append('<circle cx="300" cy="190" r="130" fill="#fff" opacity=".12"/><circle cx="300" cy="190" r="86" fill="#FFF1B8"/><circle cx="340" cy="160" r="78" fill="#2F3D7C"/>')
    else:
        o.append(f'<circle cx="1290" cy="190" r="170" fill="#fff" opacity=".35"/><circle cx="1290" cy="190" r="104" fill="#FFE27A"/>')
        for i, c in enumerate([CORAL, SUN, MEADOW, SKY, LAV]):
            o.append(f'<path d="M{420 + i * 24} 640 A{380 - i * 24} {380 - i * 24} 0 0 1 {1180 - i * 24} 640" fill="none" stroke="{c}" stroke-width="24" opacity=".28"/>')
        o += [cloud(260, 170, 1.0), cloud(820, 110, .8), cloud(1080, 300, .55)]
    o.append(f'<ellipse cx="280" cy="700" rx="520" ry="260" fill="{far}"/><ellipse cx="1260" cy="660" rx="560" ry="300" fill="{far}"/>')
    o.append(chapel(1290, 440, 1.0, win=('#FFD86A' if night else SUN), door=('#FFD86A' if night else SKY)))
    o += [pine(110, 520, 1.0, pine1, pine2), pine(200, 540, .85, pine2, pine1), pine(290, 524, .95, pine1, pine2), pine(600, 556, .8, pine1, pine2), pine(680, 566, .7, pine2, pine1)]
    o.append(f'<ellipse cx="420" cy="860" rx="760" ry="300" fill="{mid}"/><ellipse cx="1340" cy="860" rx="620" ry="290" fill="{mid}"/>')
    o += [lolly(1080, 620, 1.0, lol), lolly(1460, 640, .8, lol), lolly(860, 660, .7, lol)]
    o.append(f'<path d="M0 760 Q800 690 1600 760 L1600 1000 L0 1000 Z" fill="{near}"/>')
    o.append(f'<path d="M560 1000 C700 920 760 860 760 800 C760 776 790 766 812 766 L842 766 C820 776 808 790 812 810 C820 880 960 930 1080 1000 Z" fill="{path}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">{"".join(o)}</svg>'


(WORLD / 'meadow.svg').write_text(world(False), encoding='utf-8')
(WORLD / 'night.svg').write_text(world(True), encoding='utf-8')


# ================================ app icon ================================
pip_inner = pip('happy').svg().split('>', 1)[1].rsplit('</svg>', 1)[0]
icon = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="is" x1="0" y1="0" x2="0" y2="1">'
        f'<stop offset="0" stop-color="#8ED9F8"/><stop offset="1" stop-color="{SKY}"/></linearGradient></defs>'
        f'<rect width="512" height="512" fill="url(#is)"/><ellipse cx="256" cy="560" rx="380" ry="150" fill="{MEADOW}"/>'
        f'{mark(392, 44, 82, halo_col="#ffffff")}'
        f'<svg x="36" y="70" width="440" height="440" viewBox="60 40 280 280">{pip_inner}</svg></svg>')
(LOGO / 'icon.svg').write_text(icon, encoding='utf-8')

chrome = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
png512 = LOGO / 'icon-512.png'
subprocess.run([chrome, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=512,512', '--force-device-scale-factor=1',
                f'--screenshot={png512}', (LOGO / 'icon.svg').as_uri()], capture_output=True)
try:
    from PIL import Image
    im = Image.open(png512).convert('RGB')
    for s in (192, 180):
        im.resize((s, s), Image.LANCZOS).save(LOGO / f'icon-{s}.png', optimize=True)
except ImportError:
    print('Pillow missing: icon-192/180 not written')
print('cast', len(list(CAST.glob('*.svg'))), '| logo', len(list(LOGO.glob('*'))), '| world', len(list(WORLD.glob('*.svg'))))
