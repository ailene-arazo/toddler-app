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


import sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from artlib import Art, mix, rpoly, rrect, heart  # noqa: E402


def praying_paws(a, y, color, shade=None):
    """Brand Kit p.9: hands, wings or hooves folded when praying."""
    a.solid('M178 %d C176 %d 190 %d 200 %d C210 %d 224 %d 222 %d C220 %d 206 %d 200 %d C194 %d 180 %d 178 %d Z'
            % (y + 40, y + 6, y - 22, y - 30, y - 22, y + 6, y + 40, y + 52, y + 56, y + 50, y + 56, y + 52, y + 40), color, shade=shade, off=(2, 3))
    a.raw(f'<path d="M200 {y - 22} V{y + 50}" stroke="{mix(color, INK, .25)}" stroke-width="3" stroke-linecap="round" opacity=".6"/>')


def beak_mouth(a, cx, y, expr):
    """Small mouth tucked under the beak (lineup: Prof. Hoot smiles with an open mouth)."""
    m = {'happy': 'open', 'giggle': 'open', 'brave': 'open', 'wonder': 'o', 'scared': 'o', 'sad': 'frown'}.get(expr, 'smile')
    if m == 'open':
        d = f'M{cx - 13} {y} Q{cx} {y + 3} {cx + 13} {y} C{cx + 11} {y + 15} {cx - 11} {y + 15} {cx - 13} {y} Z'
        cid = a.clip(f'<path d="{d}"/>')
        a.raw(f'<path d="{d}" fill="{MOUTH}"/><g clip-path="url(#{cid})"><ellipse cx="{cx}" cy="{y + 13}" rx="8" ry="5" fill="{TONGUE}"/></g>')
    elif m == 'o':
        a.ell(cx, y + 5, 5, 6, MOUTH)
    elif m == 'frown':
        a.raw(f'<path d="M{cx - 9} {y + 8} Q{cx} {y + 1} {cx + 9} {y + 8}" fill="none" stroke="{MOUTH}" stroke-width="4" stroke-linecap="round"/>')
    else:
        a.raw(f'<path d="M{cx - 9} {y + 2} Q{cx} {y + 9} {cx + 9} {y + 2}" fill="none" stroke="{MOUTH}" stroke-width="4" stroke-linecap="round"/>')


def sleepy_z(a, expr, x=286, y=96):
    if expr == 'sleepy':
        a.zzz(x, y)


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
    a.face(200, 172, 72, 66, panel=False, expr=expr)
    if expr == 'pray':
        praying_paws(a, 262, COCOA)
    sleepy_z(a, expr, 270, 78)
    return a


def dovey(expr='happy'):
    a = Art(); a.ground(cy=386, rx=58)
    LIL, LAVD = '#CDBDF7', LAV
    for x, y, rot in [(182, 292, 18), (200, 298, 0), (218, 292, -18)]:
        a.blob(x, y, 15, 28, LAVD, rot=rot, hi=False)
    for x, y, rot in [(191, 116, -18), (209, 116, 18)]:   # lineup: two-feather V crest
        a.blob(x, y, 10, 22, LAVD, rot=rot, hi=False)
    if expr == 'pray':   # wings folded in front
        a.blob(168, 262, 40, 26, LAVD, rot=30); a.blob(232, 262, 40, 26, LAVD, rot=-30)
    else:
        a.blob(104, 178, 64, 36, LAVD, rot=-22); a.blob(296, 178, 64, 36, LAVD, rot=22)
    for sx in (-1, 1) if expr != 'pray' else ():
        for i in range(3):
            x = 200 + sx * (66 + i * 18)
            a.raw(f'<path d="M{x} {170 - i * 6} l{sx * 16} -10" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>')
    a.blob(200, 210, 80, 80, LIL)
    a.raw('<path d="M262 160 Q290 146 318 124" fill="none" stroke="#4E9A35" stroke-width="5" stroke-linecap="round"/>')
    for x, y, rot in [(286, 142, -40), (302, 128, 40), (310, 140, -10), (276, 150, 60)]:
        a.ell(x, y, 11, 6, MEADOW, rot=rot)
    a.face(200, 210, 56, 50, expr=expr, beak=True)
    if expr == 'pray':
        a.blob(168, 262, 40, 26, LAVD, rot=30); a.blob(232, 262, 40, 26, LAVD, rot=-30)
    sleepy_z(a, expr)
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
    a.face(200, 172, 70, 66, panel=False, expr=expr, mouth_dy=12)
    if expr == 'pray':
        praying_paws(a, 270, SUN, shade='#E8A92A')
    sleepy_z(a, expr)
    return a


def dusty(expr='happy'):
    a = Art(); a.ground(rx=84)
    D, PINK, HOOF = '#9FA9C9', '#FFB3C7', '#7A5A4C'
    a.blob(158, 96, 22, 56, D, rot=-12, hi=False); a.ell(160, 102, 10, 36, PINK, rot=-12)
    a.blob(242, 96, 22, 56, D, rot=12, hi=False); a.ell(240, 102, 10, 36, PINK, rot=12)
    a.raw(f'<rect x="164" y="322" width="28" height="50" rx="11" fill="{D}"/><rect x="208" y="322" width="28" height="50" rx="11" fill="{D}"/>'
          f'<rect x="163" y="362" width="30" height="18" rx="7" fill="{HOOF}"/><rect x="207" y="362" width="30" height="18" rx="7" fill="{HOOF}"/>')
    a.solid(rrect(130, 254, 140, 94, 40), D, off=(4, 5))     # lineup: rounded block body
    a.raw(f'<rect x="142" y="266" width="116" height="62" rx="18" fill="{CORAL}"/><rect x="144" y="312" width="112" height="11" rx="5.5" fill="{SUN}"/>')
    a.solid(rrect(132, 102, 136, 152, 62), D, off=(4, 5), sheen=(158, 124, 14, 8))   # hood-shaped head
    for x, y, r in [(180, 106, 16), (200, 96, 19), (220, 106, 16)]:
        a.blob(x, y, r, r, INK, hi=False, k=.0)
    a.face(200, 192, 56, 54, expr=expr)
    if expr == 'pray':
        praying_paws(a, 262, '#7A5A4C')
    sleepy_z(a, expr)
    return a


def ellie(expr='happy'):
    a = Art(); a.ground(rx=90)
    B, PETAL = BLOSSOM, '#FFC2D3'
    a.blob(110, 170, 60, 62, B, hi=False); a.ell(106, 172, 40, 44, PETAL)
    a.blob(290, 170, 60, 62, B, hi=False); a.ell(294, 172, 40, 44, PETAL)
    a.blob(166, 366, 30, 17, B, hi=False); a.blob(234, 366, 30, 17, B, hi=False)
    for x in (156, 166, 176, 224, 234, 244):
        a.raw(f'<circle cx="{x}" cy="{372}" r="3.6" fill="#fff"/>')
    a.blob(200, 300, 72, 68, B)
    a.blob(200, 170, 78, 76, B)
    a.blob(200, 164, 62, 52, FACE, shade='#F1E5D2', k=0, hi=False)
    for i in range(5):
        import math
        t = i / 5 * 2 * math.pi - math.pi / 2
        a.ell(round(264 + 12 * math.cos(t), 1), round(108 + 12 * math.sin(t), 1), 9, 9, SUN)
    a.ell(264, 108, 7, 7, CORAL)
    a.face(200, 164, 62, 52, panel=False, expr=expr)
    a.raw(f'<path d="M236 206 C252 222 258 244 250 262" fill="none" stroke="{B}" stroke-width="22" stroke-linecap="round"/>')   # lineup: short trunk on the chest
    for y in (228, 238):
        a.raw(f'<path d="M238 {y} q8 -2 14 2" fill="none" stroke="#E46E95" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>')
    if expr == 'pray':
        praying_paws(a, 272, B)
    sleepy_z(a, expr)
    return a


def hoot(expr='happy'):
    a = Art(); a.ground(rx=92)
    LEAF, DARK, TAN, BOOK = '#4FA37A', '#3E8A63', '#F4DDB8', '#8B5A3C'
    a.solid(rpoly([(106, 150), (114, 52), (170, 112)], 12), LEAF, off=(3, 4)); a.solid(rpoly([(294, 150), (286, 52), (230, 112)], 12), LEAF, off=(3, 4))
    a.blob(172, 366, 20, 11, SUN, hi=False); a.blob(228, 366, 20, 11, SUN, hi=False)
    a.solid(rrect(104, 86, 192, 284, 86), LEAF, off=(4, 5), sheen=(136, 112, 16, 8))   # lineup: tall rounded block
    a.ell(200, 292, 60, 66, TAN)
    for row, y in enumerate((262, 282, 302)):
        for i in range(3 - (row == 2)):
            x = 176 + i * 24 + (12 if row == 2 else 0)
            a.raw(f'<path d="M{x - 9} {y} q9 9 18 0" fill="none" stroke="#E0BF8E" stroke-width="3" stroke-linecap="round"/>')
    if expr == 'pray':
        a.blob(166, 290, 34, 60, DARK, rot=-28, hi=False); a.blob(234, 290, 34, 60, DARK, rot=28, hi=False)
    else:
        a.blob(116, 276, 32, 66, DARK, rot=10, hi=False); a.blob(284, 276, 32, 66, DARK, rot=-10, hi=False)
    if expr != 'pray': a.raw(f'<rect x="158" y="292" width="84" height="58" rx="10" fill="{BOOK}"/><rect x="198" y="292" width="4" height="58" fill="#6E4229"/>'
          f'<path d="M200 330 C186 321 186 309 193 307 C197 306 200 310 200 312 C200 310 203 306 207 307 C214 309 214 321 200 330 Z" fill="{SUN}"/>')
    pos = a.face(200, 168, 82, 58, expr=expr, beak=True)
    beak_mouth(a, 200, 212, expr)
    for x, y, erx, ery in pos:
        a.raw(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{ery * 1.6:.1f}" fill="none" stroke="{CORAL}" stroke-width="6"/>')
    (x1, y1, _, r1), (x2, _, _, _) = pos
    a.raw(f'<path d="M{x1 + r1 * 1.6:.1f} {y1:.1f} Q200 {y1 - 6:.1f} {x2 - r1 * 1.6:.1f} {y1:.1f}" fill="none" stroke="{CORAL}" stroke-width="5" stroke-linecap="round"/>')
    sleepy_z(a, expr)
    return a


def hettie(expr='happy'):
    a = Art(); a.ground(rx=96)
    C2, RED = '#EE6446', '#E5413A'
    for x, y, rot in [(284, 214, 26), (302, 234, 46), (310, 262, 68)]:   # lineup: fanned tail feathers
        a.blob(x, y, 17, 42, C2, rot=rot, hi=False)
    for x, y, r in [(184, 140, 15), (200, 130, 18), (216, 140, 15)]:
        a.blob(x, y, r, r, RED, hi=False)
    a.blob(170, 372, 22, 10, SUN, hi=False); a.blob(230, 372, 22, 10, SUN, hi=False)
    a.solid('M200 140 C242 140 262 172 262 206 C262 226 292 244 292 292 C292 346 252 376 200 376 C148 376 108 346 108 292 C108 244 138 226 138 206 C138 172 158 140 200 140 Z',
            CORAL, off=(4, 5), sheen=(162, 166, 14, 8))
    if expr != 'pray':
        a.blob(120, 292, 26, 50, C2, rot=16, hi=False); a.blob(280, 292, 26, 50, C2, rot=-16, hi=False)
    a.raw(f'<rect x="158" y="286" width="84" height="66" rx="22" fill="{CREAM}"/>'
          f'<path d="M200 334 C184 324 184 310 192 308 C196 307 200 311 200 314 C200 311 204 307 208 308 C216 310 216 324 200 334 Z" fill="{BLOSSOM}"/>')
    a.face(200, 200, 54, 46, expr=expr, beak=True)
    a.ell(200, 234, 6, 10, RED)
    if expr == 'pray':   # wings folded over the apron
        a.blob(174, 300, 32, 50, C2, rot=-30, hi=False); a.blob(226, 300, 32, 50, C2, rot=30, hi=False)
    sleepy_z(a, expr, 292, 120)
    return a


def chick(expr='happy'):
    a = Art(); a.ground(cy=386, rx=74)
    a.blob(176, 372, 18, 8, '#FF9A2A', hi=False); a.blob(224, 372, 18, 8, '#FF9A2A', hi=False)
    for x, y, rot in [(192, 132, -20), (208, 128, 20)]:
        a.blob(x, y, 7, 16, '#F2B21C', rot=rot, hi=False)
    a.blob(200, 256, 112, 114, SUN)
    a.face(200, 244, 70, 60, expr=expr, beak=True)
    sleepy_z(a, expr, 284, 150)
    return a


CAST_FNS = dict(pip=pip, dovey=dovey, leo=leo, dusty=dusty, ellie=ellie, hoot=hoot, hettie=hettie, chick=chick)
for name, fn in CAST_FNS.items():
    fn('happy').save(CAST / f'{name}.svg')
EXPRS = ['giggle', 'wonder', 'pray', 'sleepy', 'sad', 'scared', 'calm', 'brave']
for name, fn in CAST_FNS.items():
    for expr in EXPRS:
        fn(expr).save(CAST / f'{name}-{expr}.svg')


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
