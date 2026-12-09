"""Family-life, toddler-cute look -> brand/kit/cast/*.svg and brand/kit/world/*.svg.
Run: tools/.venv/Scripts/python.exe tools/make_family.py

Follows brand/visual-direction-family-life-prompts.md (section 1 + 1b "toddler-cute add-on"):
flat 2D shapes, no outlines, one soft shade per shape, chibi proportions (big head, small bean body,
short chubby limbs with paw pads), big glossy eyes with two sparkles or happy closed arcs, rosy cheeks,
tiny button nose, small soft mouth, never teeth or claws. Backgrounds: a sunny small-town backyard with a
house, washing line, shady tree with a swing, picket fence and a little white chapel, with dry-brush specks.
Same file names as before, so the app picks the new art up without code changes.
"""
import math
import pathlib
import random
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from artlib import Art, mix, rpoly, rrect  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
CAST, WORLD = ROOT / 'brand' / 'kit' / 'cast', ROOT / 'brand' / 'kit' / 'world'
CAST.mkdir(parents=True, exist_ok=True)
WORLD.mkdir(parents=True, exist_ok=True)

# Family-life palette (warm, slightly muted world; brighter characters so they pop).
INK = '#3B2B26'
EYE = '#2E211F'
MOUTH = '#A23E3A'
TONGUE = '#FF8F9C'
CHEEK = '#FF8E96'
BEAK = '#F7B444'
SAGE, LEAF, SKYB, SAND, TERRA, CREAM, CORAL = '#9CC58A', '#6FAE84', '#8FC8EA', '#F4C04E', '#D9775A', '#FFF3E2', '#F2846E'

EXPRS = ['happy', 'giggle', 'wonder', 'pray', 'sleepy', 'sad', 'scared', 'calm', 'brave']
# expression -> (eyes, mouth, brows)
EXPR = {
    'happy': ('open', 'open', None), 'giggle': ('laugh', 'big', None), 'wonder': ('wide', 'o', 'up'),
    'pray': ('closed', 'smile', None), 'sleepy': ('closed', 'smile', None), 'calm': ('closed', 'smile', None),
    'sad': ('open', 'frown', 'sad'), 'scared': ('wide', 'o', 'up'), 'brave': ('open', 'grin', 'brave'),
}


# ------------------------------------------------------------------ shared parts
def face(a, cx, cy, s, expr, nose=None, beak=False, mouth_dy=0, cheeks=True, spread=1.0, mouth_dx=0):
    """The toddler-cute face. cy = eye line, s = scale (1.0 for a head of radius ~100)."""
    eyes, mth, brow = EXPR[expr]
    dx = 40 * s * spread
    big = 1.14 if eyes == 'wide' else 1.0
    erx, ery = 15 * s * big, 18 * s * big
    for sx in (-1, 1):
        x = cx + sx * dx
        if eyes in ('open', 'wide'):
            a.raw(f'<ellipse cx="{x:.1f}" cy="{cy:.1f}" rx="{erx:.1f}" ry="{ery:.1f}" fill="{EYE}"/>'
                  f'<circle cx="{x - erx * .34:.1f}" cy="{cy - ery * .38:.1f}" r="{erx * .44:.1f}" fill="#fff"/>'
                  f'<circle cx="{x + erx * .36:.1f}" cy="{cy + ery * .36:.1f}" r="{erx * .2:.1f}" fill="#fff"/>')
        elif eyes == 'laugh':     # happy upward arcs ^ ^
            a.raw(f'<path d="M{x - erx * 1.05:.1f} {cy + 4 * s:.1f} Q{x:.1f} {cy - ery * 1.05:.1f} {x + erx * 1.05:.1f} {cy + 4 * s:.1f}" '
                  f'fill="none" stroke="{EYE}" stroke-width="{6.5 * s:.1f}" stroke-linecap="round"/>')
        else:                     # content, closed: soft downward curves
            a.raw(f'<path d="M{x - erx * 1.05:.1f} {cy - 2 * s:.1f} Q{x:.1f} {cy + ery * .75:.1f} {x + erx * 1.05:.1f} {cy - 2 * s:.1f}" '
                  f'fill="none" stroke="{EYE}" stroke-width="{6 * s:.1f}" stroke-linecap="round"/>')
        if brow:
            by = cy - ery * 1.75
            if brow == 'up':
                d = f'M{x - erx * .9:.1f} {by:.1f} Q{x:.1f} {by - 8 * s:.1f} {x + erx * .9:.1f} {by:.1f}'
            elif brow == 'sad':     # inner end raised, gentle
                d = f'M{x + sx * erx:.1f} {by + 3 * s:.1f} Q{x:.1f} {by - 1 * s:.1f} {x - sx * erx * .8:.1f} {by - 6 * s:.1f}'
            else:                   # brave: inner end a little lower, still friendly
                d = f'M{x - sx * erx * .9:.1f} {by + 4 * s:.1f} Q{x:.1f} {by - 5 * s:.1f} {x + sx * erx:.1f} {by - 2 * s:.1f}'
            a.raw(f'<path d="{d}" fill="none" stroke="{EYE}" stroke-width="{4.2 * s:.1f}" stroke-linecap="round"/>')
        if cheeks:
            a.ell(round(cx + sx * dx * 1.55, 1), round(cy + 24 * s, 1), round(14 * s, 1), round(8.5 * s, 1), CHEEK, extra=' opacity=".5"')
    my = cy + 36 * s + mouth_dy
    cx = cx + mouth_dx
    if beak:
        w, h = 13 * s, 15 * s
        by = cy + 14 * s + mouth_dy * .3
        a.raw(f'<path d="M{cx - w:.1f} {by:.1f} Q{cx:.1f} {by - 5 * s:.1f} {cx + w:.1f} {by:.1f} Q{cx + w * .25:.1f} {by + h:.1f} {cx:.1f} {by + h * 1.08:.1f} '
              f'Q{cx - w * .25:.1f} {by + h:.1f} {cx - w:.1f} {by:.1f} Z" fill="{BEAK}"/>'
              f'<ellipse cx="{cx - w * .3:.1f}" cy="{by + 2 * s:.1f}" rx="{w * .32:.1f}" ry="{2.4 * s:.1f}" fill="#fff" opacity=".45"/>')
        my = by + h * 1.08 + 9 * s
        if mth in ('open', 'big', 'grin'):
            mth = 'smile'
    elif nose:
        ny = cy + 18 * s
        a.raw(f'<ellipse cx="{cx:.1f}" cy="{ny:.1f}" rx="{9 * s:.1f}" ry="{6.5 * s:.1f}" fill="{nose}"/>'
              f'<ellipse cx="{cx - 2.6 * s:.1f}" cy="{ny - 2.2 * s:.1f}" rx="{3 * s:.1f}" ry="{1.8 * s:.1f}" fill="#fff" opacity=".6"/>')
    if mth in ('open', 'big'):
        w = (11 if mth == 'open' else 14) * s
        h = (13 if mth == 'open' else 17) * s
        d = f'M{cx - w:.1f} {my:.1f} Q{cx:.1f} {my + 3 * s:.1f} {cx + w:.1f} {my:.1f} Q{cx + w * .9:.1f} {my + h:.1f} {cx:.1f} {my + h:.1f} Q{cx - w * .9:.1f} {my + h:.1f} {cx - w:.1f} {my:.1f} Z'
        cid = a.clip(f'<path d="{d}"/>')
        a.raw(f'<path d="{d}" fill="{MOUTH}"/><g clip-path="url(#{cid})"><ellipse cx="{cx:.1f}" cy="{my + h * 1.02:.1f}" rx="{w * .7:.1f}" ry="{h * .5:.1f}" fill="{TONGUE}"/></g>')
    elif mth in ('smile', 'grin'):
        w = (9 if mth == 'smile' else 14) * s
        a.raw(f'<path d="M{cx - w:.1f} {my:.1f} Q{cx:.1f} {my + w * .8:.1f} {cx + w:.1f} {my:.1f}" fill="none" stroke="{MOUTH}" stroke-width="{4.6 * s:.1f}" stroke-linecap="round"/>')
    elif mth == 'frown':
        w = 8 * s
        a.raw(f'<path d="M{cx - w:.1f} {my + 6 * s:.1f} Q{cx:.1f} {my - 1 * s:.1f} {cx + w:.1f} {my + 6 * s:.1f}" fill="none" stroke="{MOUTH}" stroke-width="{4.4 * s:.1f}" stroke-linecap="round"/>')
    elif mth == 'o':
        a.raw(f'<ellipse cx="{cx:.1f}" cy="{my + 5 * s:.1f}" rx="{6.5 * s:.1f}" ry="{8 * s:.1f}" fill="{MOUTH}"/>'
              f'<ellipse cx="{cx:.1f}" cy="{my + 9 * s:.1f}" rx="{4 * s:.1f}" ry="{2.6 * s:.1f}" fill="{TONGUE}"/>')


def feet(a, color, pad, y=372, dx=30, rx=27, ry=16):
    for sx in (-1, 1):
        x = 200 + sx * dx
        a.blob(x, y, rx, ry, color, hi=False, k=.1)
        a.ell(x, y + 3, round(rx * .5), round(ry * .5), pad)
        for i in (-1, 0, 1):
            a.ell(x + i * rx * .38, y - ry * .45, round(rx * .14, 1), round(ry * .2, 1), pad)


def arms(a, color, expr, y=300, spread=58, rx=16, ry=27):
    if expr == 'pray':
        a.blob(191, y - 6, rx * .95, ry * .95, color, rot=18, hi=False)
        a.blob(209, y - 6, rx * .95, ry * .95, color, rot=-18, hi=False)
        a.raw(f'<path d="M200 {y - 26} V{y + 14}" stroke="{mix(color, INK, .22)}" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>')
    else:
        lift = 14 if expr in ('giggle', 'brave') else 0
        for sx in (-1, 1):
            a.blob(200 + sx * spread, y - lift, rx, ry, color, rot=sx * (38 + lift * 2), hi=False)


def wings(a, color, expr, y=292, spread=62):
    if expr == 'pray':
        a.blob(186, y, 22, 34, color, rot=24, hi=False)
        a.blob(214, y, 22, 34, color, rot=-24, hi=False)
    else:
        up = 18 if expr in ('giggle', 'brave') else 0
        for sx in (-1, 1):
            a.blob(200 + sx * spread, y - up, 20, 36, color, rot=sx * (30 + up * 2), hi=False)


def zzz(a, expr, x=292, y=78):
    if expr != 'sleepy':
        return
    for i, sc in enumerate((1.0, .8, .62)):
        xx, yy, w = x + i * 22, y - i * 26, 17 * sc
        a.raw(f'<path d="M{xx} {yy} h{w} l{-w} {w} h{w}" fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>')


def flower(a, x, y, r=9, petal='#FFFFFF', mid=SAND):
    for i in range(5):
        t = i / 5 * 2 * math.pi - math.pi / 2
        a.ell(round(x + r * 1.15 * math.cos(t), 1), round(y + r * 1.15 * math.sin(t), 1), r, r, petal)
    a.ell(x, y, round(r * .8, 1), round(r * .8, 1), mid)


# ------------------------------------------------------------------ the cast
def pip(expr='happy'):
    """Pip the lamb: white wool, cocoa ears and legs, sky-blue scarf."""
    a = Art(); a.ground(rx=86)
    COCOA, WOOL, WSH = '#8A6552', '#FFFFFF', '#E7DACA'
    feet(a, COCOA, '#B48A73', y=370, dx=28, rx=24, ry=15)
    for x, y, r in [(200, 322, 52), (156, 312, 30), (244, 312, 30), (168, 344, 28), (232, 344, 28), (200, 350, 30)]:
        a.blob(x, y, r, r, WOOL, shade=WSH, hi=False)
    arms(a, COCOA, expr, y=304, spread=58, rx=14, ry=22)
    a.raw(f'<path d="M140 262 Q200 286 260 262 L262 280 Q200 304 138 280 Z" fill="{SKYB}"/>'
          f'<rect x="218" y="272" width="22" height="46" rx="11" fill="#6FB2DC" transform="rotate(14 229 272)"/>')
    for sx in (-1, 1):   # floppy ears
        a.blob(200 + sx * 98, 160, 34, 17, COCOA, rot=sx * 24, hi=False)
        a.ell(200 + sx * 94, 162, 20, 8, '#FFB8C6', rot=sx * 24)
    a.blob(200, 170, 96, 92, CREAM, shade='#F1E2CC', hi=False)
    for x, y, r in [(150, 92, 30), (250, 92, 30), (178, 72, 34), (222, 72, 34), (200, 92, 32)]:
        a.blob(x, y, r, r, WOOL, shade=WSH, hi=False)
    face(a, 200, 178, 1.0, expr, nose='#8A6552')
    zzz(a, expr, 296, 70)
    return a


def ellie(expr='happy'):
    """Ellie the elephant: pink, big round ears, short curly trunk, a flower on one ear."""
    a = Art(); a.ground(rx=92)
    B, IN, SH = '#F598B5', '#FFC8D6', '#E07F9E'
    for sx in (-1, 1):
        a.blob(200 + sx * 96, 168, 62, 66, B, shade=SH, hi=False)
        a.ell(200 + sx * 100, 172, 42, 46, IN)
    feet(a, B, '#FFD6E0', y=370)
    a.blob(200, 316, 62, 56, B, shade=SH, hi=False)
    arms(a, B, expr)
    a.blob(200, 172, 98, 94, B, shade=SH, hi=False)
    flower(a, 286, 116, 10, '#FFFFFF', SAND)
    face(a, 200, 166, 1.0, expr, nose=None, mouth_dy=14, spread=1.1, mouth_dx=-32)
    # short trunk between the eyes, curling up at the tip; a darker edge so it reads against the face
    T = 'M200 172 C200 200 202 220 220 230 C232 236 242 228 240 218'
    a.raw(f'<path d="{T}" fill="none" stroke="{SH}" stroke-width="30" stroke-linecap="round" transform="translate(2 3)"/>'
          f'<path d="{T}" fill="none" stroke="{B}" stroke-width="26" stroke-linecap="round"/>'
          f'<path d="M190 192 q10 -3 20 0 M191 206 q9 -3 18 0" fill="none" stroke="{SH}" stroke-width="3" stroke-linecap="round" opacity=".8"/>'
          f'<ellipse cx="241" cy="217" rx="5" ry="3.5" fill="{SH}"/>')
    zzz(a, expr, 300, 76)
    return a


def leo(expr='happy'):
    """Leo the lion: sunny yellow, fluffy scalloped orange mane, cream muzzle, tufted tail."""
    a = Art(); a.ground(rx=92)
    Y, YS, MANE, MS, BUTTER = '#F8C653', '#E3AE3C', '#F08A4B', '#DC743A', '#FFEBBE'
    a.raw(f'<path d="M248 344 Q310 350 312 292" fill="none" stroke="{Y}" stroke-width="13" stroke-linecap="round"/>')
    a.blob(312, 282, 18, 18, MANE, shade=MS, hi=False)
    feet(a, Y, BUTTER, y=370)
    a.blob(200, 316, 62, 56, Y, shade=YS, hi=False)
    a.ell(200, 326, 36, 32, BUTTER)
    arms(a, Y, expr)
    for i in range(14):
        t = i / 14 * 2 * math.pi
        a.blob(round(200 + 98 * math.cos(t)), round(168 + 96 * math.sin(t)), 36, 36, MANE, shade=MS, hi=False)
    a.blob(200, 168, 100, 98, MANE, shade=MS, hi=False)
    for sx in (-1, 1):
        a.blob(200 + sx * 60, 96, 22, 22, Y, shade=YS, hi=False); a.ell(200 + sx * 60, 98, 11, 11, BUTTER)
    a.blob(200, 176, 80, 76, Y, shade=YS, hi=False)
    a.ell(200, 210, 40, 30, BUTTER)
    face(a, 200, 166, .92, expr, nose='#8A5A44', mouth_dy=4)
    zzz(a, expr)
    return a


def dusty(expr='happy'):
    """Dusty the donkey: soft blue-grey, long pink-lined ears, dark tuft, pale muzzle, coral blanket."""
    a = Art(); a.ground(rx=88)
    D, DS, MUZ, HOOF = '#A7AFD0', '#8E97BD', '#E2E4F1', '#7A5A4C'
    for sx in (-1, 1):
        a.blob(200 + sx * 54, 74, 22, 56, D, shade=DS, rot=sx * 18, hi=False)
        a.ell(200 + sx * 54, 80, 10, 38, '#FFB8C6', rot=sx * 18)
    feet(a, HOOF, '#9C7A6A', y=372, rx=24, ry=14)
    a.blob(200, 316, 62, 56, D, shade=DS, hi=False)
    a.raw(f'<path d="M150 296 Q200 284 250 296 L246 340 Q200 352 154 340 Z" fill="{CORAL}"/><path d="M153 326 Q200 338 247 326 L246 336 Q200 348 154 336 Z" fill="{SAND}"/>')
    arms(a, D, expr)
    a.blob(200, 172, 94, 94, D, shade=DS, hi=False)
    for x, y, r in [(182, 82, 18), (200, 74, 21), (218, 82, 18)]:
        a.blob(x, y, r, r, '#5B4A54', hi=False, k=.05)
    a.ell(200, 222, 56, 40, MUZ)
    face(a, 200, 160, .95, expr, nose=None, mouth_dy=20)
    for sx in (-1, 1):
        a.ell(200 + sx * 16, 210, 5, 7, '#8E7F96')
    zzz(a, expr)
    return a


def hoot(expr='happy'):
    """Professor Hoot the owl: leafy green, ear tufts, tan face discs, coral round glasses, a little book."""
    a = Art(); a.ground(rx=92)
    G, GS, DARK, TAN, BOOK = '#73B58A', '#5E9C74', '#5A9670', '#F6E2BE', '#A0694A'
    feet(a, BEAK, '#FFD58A', y=372, rx=20, ry=11, dx=26)
    a.blob(200, 312, 72, 64, G, shade=GS, hi=False)
    a.ell(200, 322, 46, 44, TAN)
    for row, y in enumerate((300, 318, 336)):
        for i in range(3 - (row == 2)):
            x = 178 + i * 22 + (11 if row == 2 else 0)
            a.raw(f'<path d="M{x - 8} {y} q8 8 16 0" fill="none" stroke="#E4C796" stroke-width="3" stroke-linecap="round"/>')
    wings(a, DARK, expr, y=304, spread=68)
    if expr != 'pray':
        a.raw(f'<rect x="164" y="320" width="72" height="50" rx="9" fill="{BOOK}"/><rect x="198" y="320" width="4" height="50" fill="#7C4D33"/>'
              f'<path d="M200 354 C188 346 188 336 194 334 C197 333 200 336 200 338 C200 336 203 333 206 334 C212 336 212 346 200 354 Z" fill="{SAND}"/>')
    for sx in (-1, 1):
        a.solid(rpoly([(200 + sx * 92, 116), (200 + sx * 98, 50), (200 + sx * 44, 86)], 14), G, shade=GS, off=(2, 3))
    a.blob(200, 168, 100, 92, G, shade=GS, hi=False)
    for sx in (-1, 1):
        a.ell(200 + sx * 40, 168, 42, 44, TAN)
    face(a, 200, 166, 1.0, expr, beak=True, cheeks=True)
    for sx in (-1, 1):
        a.raw(f'<circle cx="{200 + sx * 40}" cy="166" r="30" fill="none" stroke="{CORAL}" stroke-width="6"/>')
    a.raw(f'<path d="M180 160 Q200 152 220 160" fill="none" stroke="{CORAL}" stroke-width="5" stroke-linecap="round"/>')
    zzz(a, expr, 300, 60)
    return a


def dovey(expr='happy'):
    """Dovey the dove: soft lavender, little V crest, olive branch."""
    a = Art(); a.ground(cy=384, rx=62)
    L, LS, W = '#C9B9F2', '#AF9DE2', '#B3A0EA'
    feet(a, '#F59E5A', '#FFC79A', y=374, rx=16, ry=9, dx=20)
    for x, y, rot in [(178, 352, 24), (200, 358, 0), (222, 352, -24)]:
        a.blob(x, y, 14, 26, W, rot=rot, hi=False)
    a.blob(200, 318, 58, 52, L, shade=LS, hi=False)
    a.ell(200, 330, 34, 28, '#E6DDFB')
    for x, rot in [(190, -20), (210, 20)]:
        a.blob(x, 78, 10, 24, W, rot=rot, hi=False)
    if expr != 'pray':
        a.raw('<path d="M248 300 Q286 284 312 254" fill="none" stroke="#5F9A4A" stroke-width="5" stroke-linecap="round"/>')
        for x, y, rot in [(276, 284, -40), (294, 270, 40), (306, 262, -10), (264, 294, 60)]:
            a.ell(x, y, 12, 6, SAGE, rot=rot)
    wings(a, W, expr, y=300, spread=60)
    a.blob(200, 176, 92, 88, L, shade=LS, hi=False)
    face(a, 200, 172, .98, expr, beak=True)
    zzz(a, expr, 292, 84)
    return a


def hettie(expr='happy'):
    """Mama Hettie the hen: warm coral, red comb, cream apron with a heart."""
    a = Art(); a.ground(rx=96)
    C, CS, RED, WING = '#F2846E', '#DB6E59', '#E2574B', '#E26F5A'
    for x, y, rot in [(286, 262, 30), (302, 284, 52), (308, 310, 74)]:
        a.blob(x, y, 16, 38, WING, rot=rot, hi=False)
    feet(a, BEAK, '#FFD58A', y=374, rx=20, ry=10, dx=28)
    a.blob(200, 312, 76, 64, C, shade=CS, hi=False)
    a.raw(f'<rect x="160" y="290" width="80" height="66" rx="24" fill="{CREAM}"/>'
          f'<path d="M200 336 C184 326 184 312 192 310 C196 309 200 313 200 316 C200 313 204 309 208 310 C216 312 216 326 200 336 Z" fill="#F7A6BA"/>')
    wings(a, WING, expr, y=300, spread=74)
    for x, y, r in [(180, 82, 17), (200, 72, 20), (220, 82, 17)]:
        a.blob(x, y, r, r, RED, hi=False, k=.06)
    a.blob(200, 172, 96, 90, C, shade=CS, hi=False)
    face(a, 200, 166, .98, expr, beak=True)
    a.ell(200, 214, 7, 11, RED)
    zzz(a, expr, 296, 76)
    return a


def chick(expr='happy'):
    """The chicks: one round sunny ball with tiny wings and a two-feather tuft."""
    a = Art(); a.ground(cy=386, rx=74)
    Y, YS = '#FFD45E', '#EDB93F'
    feet(a, '#F59E5A', '#FFC79A', y=376, rx=18, ry=9, dx=24)
    for x, rot in [(192, -20), (208, 20)]:
        a.blob(x, 120, 8, 18, YS, rot=rot, hi=False)
    wings(a, YS, expr, y=270, spread=98)
    a.blob(200, 250, 112, 116, Y, shade=YS, hi=False)
    face(a, 200, 236, 1.05, expr, beak=True)
    zzz(a, expr, 286, 130)
    return a


CAST_FNS = dict(pip=pip, ellie=ellie, leo=leo, dusty=dusty, hoot=hoot, dovey=dovey, hettie=hettie, chick=chick)


# ------------------------------------------------------------------ the world
def rnd_specks(rng, n, x0, x1, y0, y1, cols, rx=(4, 9), ry=(2, 4), op='.8'):
    return ''.join(f'<ellipse cx="{rng.randint(x0, x1)}" cy="{rng.randint(y0, y1)}" rx="{rng.randint(*rx)}" ry="{rng.randint(*ry)}" '
                   f'fill="{rng.choice(cols)}" opacity="{op}"/>' for _ in range(n))


def cloud(x, y, s=1.0, c='#fff', op='.92'):
    return (f'<g transform="translate({x} {y}) scale({s})" opacity="{op}"><ellipse rx="78" ry="22" fill="{c}"/>'
            f'<ellipse cx="-30" cy="-16" rx="38" ry="26" fill="{c}"/><ellipse cx="24" cy="-24" rx="46" ry="32" fill="{c}"/></g>')


def chapel(x, y, s, night):
    wall = '#F3EEF8' if night else '#FFFAF0'
    roof = '#A85E58' if night else '#E08A68'
    win = '#FFD86A' if night else '#B9DDEB'
    return (f'<g transform="translate({x} {y}) scale({s})">'
            f'<rect x="-40" y="0" width="80" height="72" fill="{wall}"/>'
            f'<polygon points="-52,4 0,-38 52,4" fill="{roof}" stroke="{roof}" stroke-width="8" stroke-linejoin="round"/>'
            f'<rect x="-14" y="-78" width="28" height="48" fill="{wall}"/><polygon points="-20,-76 0,-100 20,-76" fill="{roof}"/>'
            f'<rect x="-2.5" y="-126" width="5" height="28" fill="#D9B46E"/><rect x="-10" y="-117" width="20" height="5" fill="#D9B46E"/>'
            f'<circle cx="0" cy="-56" r="7" fill="{SAND}"/>'
            f'<path d="M-11 72 V50 a11 11 0 0 1 22 0 V72 Z" fill="#9C6B4C"/>'
            f'<rect x="-30" y="22" width="12" height="20" rx="6" fill="{win}"/><rect x="18" y="22" width="12" height="20" rx="6" fill="{win}"/></g>')


def house(night):
    wall, line = ('#C9B9A0', '#B7A68C') if night else ('#F5E1B3', '#E8CF98')
    roof = '#9E5848' if night else '#D9775A'
    glass = '#FFD86A' if night else '#A9D4E6'
    siding = ''.join(f'<line x1="-20" y1="{y}" x2="420" y2="{y}"/>' for y in range(452, 690, 24))
    return (f'<rect x="-20" y="430" width="440" height="270" fill="{wall}"/><g stroke="{line}" stroke-width="3">{siding}</g>'
            f'<polygon points="-50,440 170,316 470,440" fill="{roof}" stroke="{roof}" stroke-width="12" stroke-linejoin="round"/>'
            f'<rect x="60" y="480" width="124" height="96" rx="8" fill="#FFFAF0"/><rect x="69" y="489" width="106" height="78" rx="5" fill="{glass}"/>'
            f'<line x1="122" y1="489" x2="122" y2="567" stroke="#FFFAF0" stroke-width="6"/>'
            f'<rect x="262" y="532" width="84" height="168" rx="8" fill="#8FB38A"/><circle cx="330" cy="620" r="6" fill="{SAND}"/>'
            f'<rect x="-20" y="676" width="460" height="18" fill="{roof}"/>'
            f'<g><rect x="16" y="650" width="34" height="28" rx="6" fill="#C86E4F"/><circle cx="33" cy="638" r="20" fill="#7FB36A"/>'
            f'<rect x="384" y="650" width="34" height="28" rx="6" fill="#C86E4F"/><circle cx="401" cy="638" r="20" fill="#7FB36A"/></g>')


def washing(night):
    op = ' opacity=".75"' if night else ''
    return (f'<g{op}><path d="M420 520 Q640 548 880 540" fill="none" stroke="#fff" stroke-width="3"/>'
            f'<rect x="876" y="530" width="8" height="190" fill="#E8DCC0"/>'
            f'<path d="M476 526 h64 l10 18 -14 5 v30 h-56 v-30 l-14 -5 z" fill="{SAND}"/>'
            f'<rect x="584" y="536" width="42" height="40" rx="5" fill="{SKYB}"/>'
            f'<path d="M664 540 h68 l10 18 -14 5 v30 h-60 v-30 l-14 -5 z" fill="{CORAL}"/>'
            f'<rect x="776" y="542" width="40" height="34" rx="5" fill="#FFFAF0"/></g>')


def tree(rng, night):
    c = ['#4F7F57', '#57895E', '#5F936A', '#679C70'] if night else ['#5F9E5A', '#68A862', '#5A9654', '#74B36B', '#7CBA70']
    o = ('<path d="M1360 760 Q1378 560 1350 400 L1404 400 Q1422 560 1432 760 Z" fill="#8F6446"/>'
         '<path d="M1372 500 Q1300 440 1236 412" stroke="#8F6446" stroke-width="20" fill="none" stroke-linecap="round"/>')
    for (x, y, r), col in zip([(1390, 300, 160), (1252, 360, 108), (1532, 362, 124), (1420, 210, 116), (1286, 254, 82)], c * 2):
        o += f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"/>'
    o += ''.join(f'<circle cx="{rng.randint(1180, 1600)}" cy="{rng.randint(160, 470)}" r="{rng.randint(6, 13)}" fill="{"#86B47C" if night else "#A3CC7A"}" opacity=".7"/>' for _ in range(46))
    o += ('<line x1="1262" y1="422" x2="1262" y2="660" stroke="#EFE3C8" stroke-width="3.5"/>'
          '<line x1="1330" y1="452" x2="1330" y2="660" stroke="#EFE3C8" stroke-width="3.5"/>'
          f'<rect x="1246" y="656" width="100" height="14" rx="6" fill="{TERRA}"/>')
    return o


def scene(night=False):
    """Home backdrop: the family backyard (1600 x 1000, anchored bottom-centre)."""
    rng = random.Random(7)
    W, H = 1600, 1000
    if night:
        sky = '<stop offset="0" stop-color="#2B3466"/><stop offset=".7" stop-color="#4C5C9C"/><stop offset="1" stop-color="#6E6FA8"/>'
        hills, hills2, lawn0, lawn1, fence, path = '#47628A', '#3F6B6A', '#4F8460', '#447652', '#C8C3D6', '#8E8A86'
        specks = ['#5C9468', '#3E6C4C', '#6AA074']
    else:
        sky = '<stop offset="0" stop-color="#B8E0F0"/><stop offset=".62" stop-color="#E6F2E6"/><stop offset="1" stop-color="#FBEFD2"/>'
        hills, hills2, lawn0, lawn1, fence, path = '#C9DFA8', '#B6D492', '#ACD486', '#8FC06A', '#F4E6C6', '#F1DDAE'
        specks = ['#B9DB92', '#93C06D', '#C4E3A0']
    o = [f'<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">{sky}</linearGradient>'
         f'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{lawn0}"/><stop offset="1" stop-color="{lawn1}"/></linearGradient>'
         '<radialGradient id="sun" cx="1320" cy="150" r="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF8D2" stop-opacity=".95"/><stop offset="1" stop-color="#FFF8D2" stop-opacity="0"/></radialGradient></defs>',
         f'<rect width="{W}" height="{H}" fill="url(#s)"/>']
    if night:
        o += [f'<circle cx="{rng.randint(0, W)}" cy="{rng.randint(0, 460)}" r="{rng.choice([2, 2.5, 3, 4])}" fill="#FFF6D5" opacity="{rng.choice([.6, .8, 1])}"/>' for _ in range(90)]
        o.append('<circle cx="1250" cy="170" r="130" fill="#fff" opacity=".1"/><circle cx="1250" cy="170" r="74" fill="#FFF1B8"/><circle cx="1284" cy="146" r="66" fill="#2E3769"/>')
    else:
        o.append('<rect width="1600" height="1000" fill="url(#sun)"/>')
        o += [cloud(250, 150, 1.0), cloud(820, 110, .8), cloud(1100, 250, .6)]
    o.append(f'<path d="M0 600 Q260 520 560 570 T1100 548 T1600 572 V1000 H0 Z" fill="{hills}"/>')
    o.append(chapel(1010, 556, 1.0, night))
    o.append(f'<path d="M0 652 Q300 600 700 630 T1600 616 V1000 H0 Z" fill="{hills2}"/>')
    o.append(house(night))
    o.append(washing(night))
    pickets = ''.join(f'<path d="M{x} 760 V676 a11 11 0 0 1 22 0 V760 Z"/>' for x in range(436, 1290, 36))
    o.append(f'<g fill="{fence}">{pickets}<rect x="436" y="700" width="854" height="11"/></g>')
    o.append(tree(rng, night))
    o.append(f'<path d="M0 744 Q500 722 900 742 T1600 736 V1000 H0 Z" fill="url(#g)"/>')
    o.append(f'<ellipse cx="1390" cy="806" rx="250" ry="62" fill="{"#2F5640" if night else "#6FA456"}" opacity=".32"/>')
    if not night:
        o.append(rnd_specks(rng, 30, 1150, 1600, 770, 840, ['#E8F5C8'], rx=(10, 26), ry=(5, 10), op='.5'))
    o.append(f'<path d="M560 1000 C690 930 744 880 750 830 C754 806 780 794 802 794 L840 794 C818 806 808 820 812 840 C820 900 960 950 1080 1000 Z" fill="{path}"/>')
    o.append(rnd_specks(rng, 300, 0, W, 760, H, specks))
    if not night:
        for _ in range(26):
            x, y = rng.randint(30, 520), rng.randint(760, 860)
            c = rng.choice(['#fff', '#FF9EA0', '#FFD35A'])
            o.append(f'<circle cx="{x}" cy="{y}" r="7" fill="{c}"/><circle cx="{x}" cy="{y}" r="2.6" fill="#FFD35A"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">{"".join(o)}</svg>'


def strip(variant='day'):
    """A low backyard strip for every inner screen (sits at the bottom behind the content)."""
    rng = random.Random(3)
    W, H = 1600, 360
    if variant == 'dusk':
        hills, hills2, lawn, fence, specks, chap = '#D9CDEB', '#C6CFA4', '#B5CC8C', '#F6EEDD', ['#C6DAA0', '#A9C383'], True
    else:
        hills, hills2, lawn, fence, specks, chap = '#D6E8BC', '#C2DDA2', '#AED488', '#F7EDD6', ['#C2E0A0', '#9CC77A'], True
    pickets = ''.join(f'<path d="M{x} 300 V226 a10 10 0 0 1 20 0 V300 Z"/>' for x in range(0, W, 34))
    o = [f'<path d="M0 150 Q300 90 640 130 T1240 110 T1600 130 V{H} H0 Z" fill="{hills}"/>']
    if chap:
        o.append(chapel(1240, 120, .62, False))
    o.append(f'<path d="M0 200 Q400 160 800 190 T1600 180 V{H} H0 Z" fill="{hills2}"/>')
    o.append(f'<g fill="{fence}" opacity=".95">{pickets}<rect x="0" y="246" width="{W}" height="9"/></g>')
    o.append(f'<path d="M0 290 Q500 276 900 288 T1600 284 V{H} H0 Z" fill="{lawn}"/>')
    o.append(rnd_specks(rng, 120, 0, W, 292, H, specks))
    for _ in range(14):
        x, y = rng.randint(10, W - 10), rng.randint(300, 350)
        c = rng.choice(['#fff', '#FF9EA0', '#FFD35A'])
        o.append(f'<circle cx="{x}" cy="{y}" r="6" fill="{c}"/><circle cx="{x}" cy="{y}" r="2.2" fill="#FFD35A"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice">{"".join(o)}</svg>'


if __name__ == '__main__':
    for name, fn in CAST_FNS.items():
        fn('happy').save(CAST / f'{name}.svg')
        for expr in EXPRS[1:]:
            fn(expr).save(CAST / f'{name}-{expr}.svg')
    (WORLD / 'meadow.svg').write_text(scene(False), encoding='utf-8')
    (WORLD / 'night.svg').write_text(scene(True), encoding='utf-8')
    (WORLD / 'yard.svg').write_text(strip('day'), encoding='utf-8')
    (WORLD / 'yard-dusk.svg').write_text(strip('dusk'), encoding='utf-8')
    print('cast', len(list(CAST.glob('*.svg'))), '| world', len(list(WORLD.glob('*.svg'))))
