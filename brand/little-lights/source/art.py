# Drawing library: palette, fonts, faces, characters, scenery
import math
from reportlab.lib.colors import HexColor, Color, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily

FD = '/usr/share/fonts/truetype/google-fonts/'
for n, f in [('Pop', 'Poppins-Regular'), ('Pop-B', 'Poppins-Bold'), ('Pop-M', 'Poppins-Medium'),
             ('Pop-I', 'Poppins-Italic'), ('Pop-BI', 'Poppins-BoldItalic'), ('Pop-L', 'Poppins-Light')]:
    pdfmetrics.registerFont(TTFont(n, FD + f + '.ttf'))
registerFontFamily('Pop', normal='Pop', bold='Pop-B', italic='Pop-I', boldItalic='Pop-BI')

H_ = HexColor
# ---- Brand palette ----
SKY, MEADOW, SUN, CORAL = H_('#5EC8F2'), H_('#6CC04A'), H_('#FFC93C'), H_('#FF7A59')
PINK, LAV, CREAM, INK = H_('#FF8FB1'), H_('#A98BEA'), H_('#FFF7EA'), H_('#2E3A59')
DEEP = H_('#2F7D32')
# ---- Character / art support colours ----
FACE = H_('#FFFBF3'); EYE = H_('#1F2433'); MOUTH = H_('#E5484D'); TONGUE = H_('#FF9AA8')
COCOA = H_('#7A5A4C'); WOOL = H_('#FFFFFF'); WOOL_EDGE = H_('#E6D6BC'); LAMBFACE = H_('#FFF0E2')
SUN_D = H_('#F2B21B'); MANE = H_('#F59E2B'); DUSTY = H_('#9FA9C9'); DUSTY_D = H_('#8691B5')
PINK_D = H_('#F7789F'); PINK_L = H_('#FFC2D3'); LAV_L = H_('#CDBDF7'); LAV_D = H_('#8E6FE0')
OWL = H_('#4FA37A'); OWL_D = H_('#3E8A64'); TAN = H_('#F4DDB8'); CORAL_D = H_('#EC6345')
COMB = H_('#E5484D'); BEAK = H_('#FFB52E'); BLUSH = Color(1, 0.55, 0.62, alpha=0.40)


def hexa(h, a=1.0):
    c = HexColor(h) if isinstance(h, str) else h
    return Color(c.red, c.green, c.blue, alpha=a)


def ell(c, cx, cy, rx, ry, col, stroke=None, lw=1):
    c.setFillColor(col)
    if stroke is not None:
        c.setStrokeColor(stroke); c.setLineWidth(lw)
    c.ellipse(cx - rx, cy - ry, cx + rx, cy + ry, fill=1, stroke=1 if stroke is not None else 0)


def rot_ell(c, cx, cy, rx, ry, ang, col):
    c.saveState(); c.translate(cx, cy); c.rotate(ang); ell(c, 0, 0, rx, ry, col); c.restoreState()


def gloss(c, x, y, rx, ry, a=0.35):
    ell(c, x, y, rx, ry, Color(1, 1, 1, alpha=a))


SHADOW = True
EXPR_OVERRIDE = {}


def shadow(c, cx, y, w, a=0.13):
    if not SHADOW:
        return
    ell(c, cx, y, w / 2, w * 0.085, hexa('#2E3A59', a))


def rr(c, x, y, w, h, r, col):
    c.setFillColor(col); c.roundRect(x, y, w, h, r, fill=1, stroke=0)


# ---------------- face formula ----------------
def eye(c, x, y, rx, ry):
    ell(c, x, y, rx, ry, EYE)
    c.setFillColor(white); c.circle(x - rx * 0.32, y + ry * 0.42, rx * 0.34, fill=1, stroke=0)


def closed_eye(c, x, y, w, lw):
    c.setStrokeColor(EYE); c.setLineWidth(lw); c.setLineCap(1)
    p = c.beginPath(); p.moveTo(x - w / 2, y - w * 0.15)
    p.curveTo(x - w / 4, y + w * 0.45, x + w / 4, y + w * 0.45, x + w / 2, y - w * 0.15)
    c.drawPath(p, stroke=1, fill=0)


def brow(c, x, y, w, lw, lift=0.0):
    c.setStrokeColor(EYE); c.setLineWidth(lw); c.setLineCap(1)
    p = c.beginPath(); p.moveTo(x - w / 2, y - lift)
    p.curveTo(x - w / 4, y + w * 0.2, x + w / 4, y + w * 0.2, x + w / 2, y + lift)
    c.drawPath(p, stroke=1, fill=0)


def smile(c, cx, cy, w, h, teeth=False):
    p = c.beginPath(); p.moveTo(cx - w / 2, cy)
    p.curveTo(cx - w * 0.25, cy - h * 0.16, cx + w * 0.25, cy - h * 0.16, cx + w / 2, cy)
    p.curveTo(cx + w * 0.45, cy - h * 1.25, cx - w * 0.45, cy - h * 1.25, cx - w / 2, cy)
    p.close()
    c.setFillColor(MOUTH); c.drawPath(p, fill=1, stroke=0)
    c.saveState(); c.clipPath(p, stroke=0, fill=0)
    ell(c, cx, cy - h * 0.95, w * 0.28, h * 0.42, TONGUE)
    if teeth:
        c.setFillColor(white); c.roundRect(cx - w * 0.13, cy - h * 0.38, w * 0.26, h * 0.4, 1.2, fill=1, stroke=0)
    c.restoreState()


def face(c, cx, cy, u, smile_on=True, brows=True, blush=True, wink=False, edx=8, ery=4.2, erx=2.9,
         mw=14, mh=8, my=-6, teeth=False, browlw=1.1, brow_gap=3.4, closed=False, mouth='smile', tilt=0.0):
    if EXPR_OVERRIDE:
        L = dict(smile_on=smile_on, brows=brows, wink=wink, teeth=teeth, closed=closed, mouth=mouth, tilt=tilt)
        L.update({k: v for k, v in EXPR_OVERRIDE.items() if k in L})
        if not smile_on:
            L['smile_on'] = False
        smile_on, brows, wink, teeth, closed, mouth, tilt = (L[k] for k in ('smile_on', 'brows', 'wink', 'teeth', 'closed', 'mouth', 'tilt'))
    for sgn in (-1, 1):
        x = cx + sgn * edx * u; y = cy + 3 * u
        if closed or (wink and sgn == 1):
            closed_eye(c, x, y, 6 * u, 1.3 * u)
        else:
            eye(c, x, y, erx * u, ery * u)
        if brows:
            brow(c, x + sgn * 0.6 * u, y + (ery + brow_gap) * u, 6 * u, browlw * u, lift=-sgn * tilt * u)
        if blush:
            ell(c, x + sgn * 3.5 * u, y - 6.5 * u, 3.4 * u, 2.0 * u, BLUSH)
    if smile_on:
        if mouth == 'o':
            ell(c, cx, cy + (my - 2.5) * u, 3.2 * u, 3.8 * u, MOUTH)
            ell(c, cx, cy + (my - 4) * u, 2 * u, 1.6 * u, TONGUE)
        elif mouth == 'frown':
            c.setStrokeColor(MOUTH); c.setLineWidth(1.6 * u); c.setLineCap(1)
            p = c.beginPath(); p.moveTo(cx - mw * 0.22 * u, cy + (my - 2.6) * u)
            p.curveTo(cx - mw * 0.1 * u, cy + (my - 0.4) * u, cx + mw * 0.1 * u, cy + (my - 0.4) * u, cx + mw * 0.22 * u, cy + (my - 2.6) * u)
            c.drawPath(p, stroke=1, fill=0)
        elif mouth == 'soft':
            c.setStrokeColor(MOUTH); c.setLineWidth(1.6 * u); c.setLineCap(1)
            p = c.beginPath(); p.moveTo(cx - mw * 0.25 * u, cy + my * u)
            p.curveTo(cx - mw * 0.1 * u, cy + (my - 3) * u, cx + mw * 0.1 * u, cy + (my - 3) * u, cx + mw * 0.25 * u, cy + my * u)
            c.drawPath(p, stroke=1, fill=0)
        else:
            smile(c, cx, cy + my * u, mw * u, mh * u, teeth)


def beak(c, cx, cy, u, w=7, h=6):
    c.setFillColor(BEAK); c.setStrokeColor(BEAK); c.setLineWidth(1.6 * u); c.setLineJoin(1)
    p = c.beginPath(); p.moveTo(cx - w / 2 * u, cy); p.lineTo(cx + w / 2 * u, cy); p.lineTo(cx, cy - h * u); p.close()
    c.drawPath(p, fill=1, stroke=1)


# ---------------- the cast ----------------
def pip(c, cx, by, s, wink=False, **fk):
    u = s / 100.0
    if not fk.pop('noshadow', False):
        shadow(c, cx, by, 66 * u)
    for dx in (-12, 12):
        rr(c, cx + dx * u - 5 * u, by, 10 * u, 20 * u, 4.5 * u, COCOA)
    ccy, a, b, r = by + 40 * u, 27, 19, 10
    c.setStrokeColor(WOOL_EDGE); c.setLineWidth(1.2 * u); c.setFillColor(WOOL)
    for i in range(12):
        t = 2 * math.pi * i / 12
        c.circle(cx + a * u * math.cos(t), ccy + b * u * math.sin(t), r * u, fill=1, stroke=1)
    ell(c, cx, ccy, a * u, b * u, WOOL)
    ell(c, cx, ccy - 8 * u, 22 * u, 9 * u, hexa('#EFE3CF', 0.45))
    # scarf
    rr(c, cx - 21 * u, by + 46 * u, 42 * u, 8 * u, 4 * u, SKY)
    c.saveState(); c.translate(cx + 10 * u, by + 48 * u); c.rotate(-12)
    rr(c, -3.5 * u, -16 * u, 8 * u, 17 * u, 3.5 * u, H_('#46B6E4')); c.restoreState()
    # ears
    rot_ell(c, cx - 25 * u, by + 70 * u, 9 * u, 4.6 * u, 22, COCOA)
    rot_ell(c, cx + 25 * u, by + 70 * u, 9 * u, 4.6 * u, -22, COCOA)
    rot_ell(c, cx - 25 * u, by + 70 * u, 5.5 * u, 2.3 * u, 22, PINK_L)
    rot_ell(c, cx + 25 * u, by + 70 * u, 5.5 * u, 2.3 * u, -22, PINK_L)
    # head
    ell(c, cx, by + 68 * u, 21 * u, 19 * u, LAMBFACE, stroke=WOOL_EDGE, lw=1 * u)
    c.setStrokeColor(WOOL_EDGE); c.setLineWidth(1.1 * u); c.setFillColor(WOOL)
    for dx, dy, rad in [(-10, 86, 7), (10, 86, 7), (0, 89, 8)]:
        c.circle(cx + dx * u, by + dy * u, rad * u, fill=1, stroke=1)
    gloss(c, cx - 9 * u, by + 78 * u, 6 * u, 3 * u, 0.5)
    fk.setdefault('teeth', True)
    face(c, cx, by + 65 * u, u, wink=wink, **fk)


def dovey(c, cx, by, s, fly=22, sprig=True):
    u = s / 100.0
    shadow(c, cx, by, 34 * u, a=0.08)
    y0 = by + fly * u
    for ang in (-28, 0, 28):
        c.saveState(); c.translate(cx, y0 + 18 * u); c.rotate(ang)
        ell(c, 0, -8 * u, 5 * u, 12 * u, LAV_D); c.restoreState()
    for sgn in (-1, 1):
        p = c.beginPath()
        p.moveTo(cx + sgn * 22 * u, y0 + 50 * u)
        p.curveTo(cx + sgn * 42 * u, y0 + 68 * u, cx + sgn * 56 * u, y0 + 66 * u, cx + sgn * 54 * u, y0 + 54 * u)
        p.curveTo(cx + sgn * 52 * u, y0 + 40 * u, cx + sgn * 36 * u, y0 + 30 * u, cx + sgn * 20 * u, y0 + 32 * u)
        p.close(); c.setFillColor(LAV); c.drawPath(p, fill=1, stroke=0)
        c.setStrokeColor(hexa('#FFFFFF', 0.55)); c.setLineWidth(1.2 * u); c.setLineCap(1)
        for k in range(3):
            q = c.beginPath(); q.moveTo(cx + sgn * (30 + k * 7) * u, y0 + (40 + k * 2) * u)
            q.lineTo(cx + sgn * (36 + k * 6) * u, y0 + (54 + k * 2) * u); c.drawPath(q, stroke=1, fill=0)
    ell(c, cx, y0 + 42 * u, 27 * u, 26 * u, LAV_L)
    for dx, ang in ((-4, 18), (3, -12)):
        rot_ell(c, cx + dx * u, y0 + 70 * u, 3.5 * u, 7 * u, ang, LAV)
    gloss(c, cx - 12 * u, y0 + 56 * u, 7 * u, 4 * u, 0.45)
    ell(c, cx, y0 + 45 * u, 20 * u, 16 * u, FACE)
    face(c, cx, y0 + 46 * u, u, smile_on=False)
    beak(c, cx, y0 + 43 * u, u)
    if sprig:
        sx, sy = cx + 52 * u, y0 + 46 * u
        c.setStrokeColor(H_('#6E8B3D')); c.setLineWidth(1.4 * u)
        p = c.beginPath(); p.moveTo(sx - 6 * u, sy + 4 * u); p.curveTo(sx + 4 * u, sy - 2 * u, sx + 12 * u, sy - 6 * u, sx + 18 * u, sy - 14 * u)
        c.drawPath(p, stroke=1, fill=0)
        for i, (lx, ly, ang) in enumerate([(2, 0, 40), (8, -5, -30), (12, -8, 50), (17, -13, -20)]):
            rot_ell(c, sx + lx * u, sy + ly * u + (2 * u if i % 2 == 0 else -2 * u), 4.5 * u, 2 * u, ang, MEADOW)


def leo(c, cx, by, s):
    u = s / 100.0
    shadow(c, cx, by, 62 * u)
    c.setStrokeColor(SUN_D); c.setLineWidth(4 * u); c.setLineCap(1)
    p = c.beginPath(); p.moveTo(cx + 16 * u, by + 14 * u); p.curveTo(cx + 34 * u, by + 10 * u, cx + 38 * u, by + 24 * u, cx + 34 * u, by + 32 * u)
    c.drawPath(p, stroke=1, fill=0); ell(c, cx + 34 * u, by + 34 * u, 5 * u, 5 * u, MANE)
    rr(c, cx - 22 * u, by + 3 * u, 44 * u, 40 * u, 17 * u, SUN)
    ell(c, cx, by + 18 * u, 13 * u, 11 * u, H_('#FFE7A3'))
    for dx in (-12, 12):
        ell(c, cx + dx * u, by + 5 * u, 8 * u, 5 * u, H_('#FFD866'))
    for i in range(14):
        t = 2 * math.pi * i / 14
        c.setFillColor(MANE); c.circle(cx + 28 * u * math.cos(t), by + 64 * u + 26 * u * math.sin(t), 10 * u, fill=1, stroke=0)
    ell(c, cx, by + 64 * u, 28 * u, 26 * u, MANE)
    for sgn in (-1, 1):
        ell(c, cx + sgn * 17 * u, by + 82 * u, 7 * u, 7 * u, SUN)
        ell(c, cx + sgn * 17 * u, by + 82 * u, 3.6 * u, 3.6 * u, H_('#FFE7A3'))
    ell(c, cx, by + 63 * u, 22 * u, 20 * u, FACE)
    gloss(c, cx - 9 * u, by + 75 * u, 6 * u, 3 * u, 0.6)
    face(c, cx, by + 66 * u, u, my=-9, mw=13, mh=7.5, teeth=True)
    c.setFillColor(COCOA); c.setStrokeColor(COCOA); c.setLineWidth(1.5 * u); c.setLineJoin(1)
    p = c.beginPath(); p.moveTo(cx - 3 * u, by + 61 * u); p.lineTo(cx + 3 * u, by + 61 * u); p.lineTo(cx, by + 58 * u); p.close()
    c.drawPath(p, fill=1, stroke=1)


def dusty(c, cx, by, s):
    u = s / 100.0
    shadow(c, cx, by, 62 * u)
    for dx in (-14, 14):
        rr(c, cx + dx * u - 5.5 * u, by, 11 * u, 16 * u, 4 * u, DUSTY_D)
        rr(c, cx + dx * u - 5.5 * u, by, 11 * u, 5 * u, 2.5 * u, COCOA)
    rr(c, cx - 24 * u, by + 7 * u, 48 * u, 34 * u, 15 * u, DUSTY)
    rr(c, cx - 19 * u, by + 15 * u, 38 * u, 18 * u, 6 * u, CORAL)
    rr(c, cx - 19 * u, by + 15 * u, 38 * u, 4 * u, 2 * u, SUN)
    for sgn in (-1, 1):
        rot_ell(c, cx + sgn * 14 * u, by + 96 * u, 6.5 * u, 17 * u, -sgn * 16, DUSTY)
        rot_ell(c, cx + sgn * 14 * u, by + 96 * u, 3.4 * u, 12 * u, -sgn * 16, PINK_L)
    rr(c, cx - 22 * u, by + 38 * u, 44 * u, 50 * u, 20 * u, DUSTY)
    for dx, dy, rad in [(-5, 89, 5), (2, 91, 5.5), (8, 88, 4.5)]:
        c.setFillColor(INK); c.circle(cx + dx * u, by + dy * u, rad * u, fill=1, stroke=0)
    rr(c, cx - 18 * u, by + 42 * u, 36 * u, 33 * u, 14 * u, FACE)
    gloss(c, cx - 13 * u, by + 82 * u, 5 * u, 3 * u, 0.5)
    face(c, cx, by + 60 * u, u, my=-6.5)


def ellie(c, cx, by, s):
    u = s / 100.0
    shadow(c, cx, by, 70 * u)
    rr(c, cx - 25 * u, by + 3 * u, 50 * u, 38 * u, 18 * u, PINK)
    for dx in (-13, 13):
        ell(c, cx + dx * u, by + 5 * u, 9 * u, 5.5 * u, PINK_D)
        for t in (-3.5, 0, 3.5):
            ell(c, cx + (dx + t) * u, by + 3.5 * u, 1.6 * u, 1.3 * u, FACE)
    for sgn in (-1, 1):
        ell(c, cx + sgn * 29 * u, by + 62 * u, 17 * u, 19 * u, PINK_D)
        ell(c, cx + sgn * 30 * u, by + 62 * u, 11 * u, 13 * u, PINK_L)
    ell(c, cx, by + 60 * u, 26 * u, 25 * u, PINK)
    gloss(c, cx - 11 * u, by + 76 * u, 7 * u, 3.5 * u, 0.45)
    c.setStrokeColor(PINK); c.setLineWidth(9 * u); c.setLineCap(1)
    p = c.beginPath(); p.moveTo(cx, by + 50 * u); p.curveTo(cx + 2 * u, by + 36 * u, cx + 14 * u, by + 30 * u, cx + 19 * u, by + 40 * u)
    c.drawPath(p, stroke=1, fill=0)
    c.setStrokeColor(PINK_D); c.setLineWidth(1 * u)
    for t in (0.35, 0.55, 0.75):
        x = cx + 14 * u * t; y = by + (46 - 12 * t) * u
        q = c.beginPath(); q.moveTo(x - 3 * u, y); q.lineTo(x + 3 * u, y - 1 * u); c.drawPath(q, stroke=1, fill=0)
    ell(c, cx, by + 66 * u, 19 * u, 14 * u, FACE)
    face(c, cx, by + 65 * u, u, edx=7.5, my=-5.5, mw=11, mh=6.5)
    fx, fy = cx + 24 * u, by + 80 * u
    for i in range(5):
        t = 2 * math.pi * i / 5 + 0.3
        c.setFillColor(SUN); c.circle(fx + 4 * u * math.cos(t), fy + 4 * u * math.sin(t), 3.2 * u, fill=1, stroke=0)
    c.setFillColor(CORAL); c.circle(fx, fy, 2.4 * u, fill=1, stroke=0)


def hoot(c, cx, by, s):
    u = s / 100.0
    shadow(c, cx, by, 66 * u)
    for dx in (-11, 11):
        ell(c, cx + dx * u, by + 3 * u, 7 * u, 3.5 * u, BEAK)
    for sgn in (-1, 1):
        c.setFillColor(OWL); p = c.beginPath()
        p.moveTo(cx + sgn * 26 * u, by + 76 * u); p.lineTo(cx + sgn * 30 * u, by + 98 * u); p.lineTo(cx + sgn * 12 * u, by + 84 * u); p.close()
        c.setStrokeColor(OWL); c.setLineWidth(3 * u); c.setLineJoin(1); c.drawPath(p, fill=1, stroke=1)
    rr(c, cx - 28 * u, by + 4 * u, 56 * u, 84 * u, 26 * u, OWL)
    gloss(c, cx - 16 * u, by + 78 * u, 6 * u, 3 * u, 0.35)
    ell(c, cx, by + 28 * u, 19 * u, 21 * u, TAN)
    c.setStrokeColor(H_('#E3C79A')); c.setLineWidth(1 * u)
    for row, n in ((36, 3), (28, 4), (20, 3)):
        for k in range(n):
            x = cx + (k - (n - 1) / 2) * 8 * u
            p = c.beginPath(); p.moveTo(x - 3 * u, by + row * u); p.curveTo(x - 1.5 * u, by + (row - 2.5) * u, x + 1.5 * u, by + (row - 2.5) * u, x + 3 * u, by + row * u)
            c.drawPath(p, stroke=1, fill=0)
    ell(c, cx, by + 62 * u, 25 * u, 18 * u, FACE)
    face(c, cx, by + 61 * u, u, smile_on=True, blush=True, edx=10, my=-11, mw=10, mh=5.5, browlw=2.2, brow_gap=6)
    c.setStrokeColor(CORAL); c.setLineWidth(2.2 * u)
    for sgn in (-1, 1):
        c.circle(cx + sgn * 10 * u, by + 64 * u, 7.5 * u, fill=0, stroke=1)
    p = c.beginPath(); p.moveTo(cx - 2.5 * u, by + 65 * u); p.curveTo(cx - 1 * u, by + 67 * u, cx + 1 * u, by + 67 * u, cx + 2.5 * u, by + 65 * u)
    c.drawPath(p, stroke=1, fill=0)
    beak(c, cx, by + 58 * u, u, w=6, h=5)
    rr(c, cx - 14 * u, by + 12 * u, 28 * u, 19 * u, 3 * u, H_('#8B4A3A'))
    rr(c, cx - 12.5 * u, by + 13.5 * u, 25 * u, 16 * u, 2 * u, H_('#A85B47'))
    heart(c, cx, by + 21.5 * u, 9 * u, SUN)
    for sgn in (-1, 1):
        rot_ell(c, cx + sgn * 20 * u, by + 30 * u, 9 * u, 18 * u, sgn * 20, OWL_D)


def hen(c, cx, by, s, chicks=False):
    u = s / 100.0
    shadow(c, cx, by, 70 * u)
    for dx in (-10, 10):
        ell(c, cx + dx * u, by + 3 * u, 7 * u, 3.5 * u, BEAK)
    for ang, dy in ((-30, 52), (-55, 44), (-10, 58)):
        rot_ell(c, cx + 30 * u, by + dy * u, 6 * u, 15 * u, ang, CORAL_D)
    ell(c, cx, by + 36 * u, 33 * u, 32 * u, CORAL)
    for sgn in (-1, 1):
        rot_ell(c, cx + sgn * 28 * u, by + 34 * u, 8 * u, 15 * u, sgn * 18, CORAL_D)
    rr(c, cx - 15 * u, by + 10 * u, 30 * u, 24 * u, 10 * u, CREAM)
    heart(c, cx, by + 22 * u, 9 * u, PINK)
    for dx, dy, rad in [(-7, 91, 5), (0, 95, 6), (7, 91, 5)]:
        c.setFillColor(COMB); c.circle(cx + dx * u, by + dy * u, rad * u, fill=1, stroke=0)
    ell(c, cx, by + 70 * u, 23 * u, 21 * u, CORAL)
    gloss(c, cx - 10 * u, by + 82 * u, 6 * u, 3 * u, 0.4)
    ell(c, cx, by + 70 * u, 18 * u, 14.5 * u, FACE)
    face(c, cx, by + 70 * u, u, smile_on=False, wink=False, edx=7.5)
    ell(c, cx, by + 60 * u, 2.6 * u, 3.6 * u, COMB)
    beak(c, cx, by + 66 * u, u, w=7, h=5.5)
    if chicks:
        chick(c, cx - 46 * u, by, s * 0.32)
        chick(c, cx + 50 * u, by, s * 0.30, wink=True)


def chick(c, cx, by, s, wink=False):
    u = s / 100.0
    shadow(c, cx, by, 70 * u)
    for dx in (-10, 10):
        ell(c, cx + dx * u, by + 3 * u, 7 * u, 4 * u, H_('#F59E2B'))
    ell(c, cx, by + 42 * u, 38 * u, 38 * u, SUN)
    rot_ell(c, cx - 4 * u, by + 82 * u, 4 * u, 9 * u, 20, SUN)
    rot_ell(c, cx + 4 * u, by + 82 * u, 4 * u, 9 * u, -20, SUN)
    ell(c, cx, by + 48 * u, 27 * u, 22 * u, FACE)
    face(c, cx, by + 46 * u, u * 1.5, smile_on=False, brows=False, wink=wink, edx=7)
    beak(c, cx, by + 42 * u, u * 1.5, w=6, h=5)


# ---------------- shapes & scenery ----------------
def heart(c, cx, cy, s, col):
    p = c.beginPath(); p.moveTo(cx, cy - s * 0.45)
    p.curveTo(cx + s * 0.15, cy - s * 0.3, cx + s * 0.55, cy - s * 0.05, cx + s * 0.5, cy + s * 0.22)
    p.curveTo(cx + s * 0.45, cy + s * 0.5, cx + s * 0.08, cy + s * 0.52, cx, cy + s * 0.25)
    p.curveTo(cx - s * 0.08, cy + s * 0.52, cx - s * 0.45, cy + s * 0.5, cx - s * 0.5, cy + s * 0.22)
    p.curveTo(cx - s * 0.55, cy - s * 0.05, cx - s * 0.15, cy - s * 0.3, cx, cy - s * 0.45)
    p.close(); c.setFillColor(col); c.drawPath(p, fill=1, stroke=0)


def star(c, cx, cy, r, col, inner=0.5):
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        rad = r if i % 2 == 0 else r * inner
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    p = c.beginPath(); p.moveTo(*pts[0])
    for q in pts[1:]:
        p.lineTo(*q)
    p.close(); c.setFillColor(col); c.setStrokeColor(col); c.setLineWidth(r * 0.25); c.setLineJoin(1)
    c.drawPath(p, fill=1, stroke=1)


def flame(c, cx, cy, w, h, col=SUN, core=None):
    p = c.beginPath(); p.moveTo(cx, cy + h / 2)
    p.curveTo(cx + w * 0.15, cy + h * 0.2, cx + w / 2, cy + h * 0.05, cx + w / 2, cy - h * 0.18)
    p.curveTo(cx + w / 2, cy - h * 0.42, cx + w * 0.25, cy - h / 2, cx, cy - h / 2)
    p.curveTo(cx - w * 0.25, cy - h / 2, cx - w / 2, cy - h * 0.42, cx - w / 2, cy - h * 0.18)
    p.curveTo(cx - w / 2, cy + h * 0.05, cx - w * 0.15, cy + h * 0.2, cx, cy + h / 2)
    p.close(); c.setFillColor(col); c.drawPath(p, fill=1, stroke=0)
    if core is not None:
        flame(c, cx, cy - h * 0.14, w * 0.5, h * 0.5, core)


def cloud(c, cx, cy, s, col=white):
    c.setFillColor(hexa('#D6ECF8', 0.9))
    for dx, dy, r in [(0, -0.12, 1), (-1.05, -0.32, 0.68), (1.05, -0.3, 0.72), (0.5, 0.36, 0.72), (-0.45, 0.25, 0.62)]:
        c.circle(cx + dx * s, cy + dy * s - s * 0.08, r * s, fill=1, stroke=0)
    c.setFillColor(col)
    for dx, dy, r in [(0, 0, 1), (-1.05, -0.2, 0.68), (1.05, -0.18, 0.72), (0.5, 0.45, 0.72), (-0.45, 0.35, 0.62)]:
        c.circle(cx + dx * s, cy + dy * s, r * s, fill=1, stroke=0)


def hill(c, cx, base, w, h, top, bot):
    x0, x1 = cx - w / 2, cx + w / 2
    p = c.beginPath(); p.moveTo(x0, base)
    p.curveTo(x0 + w * 0.02, base + h * 0.92, cx - w * 0.3, base + h, cx, base + h)
    p.curveTo(cx + w * 0.3, base + h, x1 - w * 0.02, base + h * 0.92, x1, base); p.close()
    c.saveState(); c.clipPath(p, stroke=0, fill=0)
    c.linearGradient(cx, base + h, cx, base, (top, bot), extend=True)
    c.restoreState()


def pine(c, cx, by, s, col=H_('#3E9B4F')):
    c.setFillColor(col); c.setStrokeColor(col); c.setLineWidth(s * 0.12); c.setLineJoin(1)
    rr(c, cx - s * 0.08, by, s * 0.16, s * 0.3, s * 0.05, COCOA)
    for i, (w, y) in enumerate([(1.0, 0.25), (0.8, 0.7), (0.58, 1.1)]):
        p = c.beginPath(); p.moveTo(cx - w * s / 2, by + y * s); p.lineTo(cx + w * s / 2, by + y * s); p.lineTo(cx, by + (y + 0.7) * s); p.close()
        c.setFillColor(col if i % 2 == 0 else H_('#4DAE5B')); c.setStrokeColor(c._fillColorObj)
        c.drawPath(p, fill=1, stroke=1)


def lolly(c, cx, by, s, col=H_('#58B548')):
    rr(c, cx - s * 0.07, by, s * 0.14, s * 0.6, s * 0.05, COCOA)
    ell(c, cx, by + s * 0.85, s * 0.42, s * 0.4, col)
    gloss(c, cx - s * 0.14, by + s * 1.0, s * 0.14, s * 0.08, 0.35)


def chapel(c, cx, by, s):
    rr(c, cx - 16 * s, by, 32 * s, 20 * s, 2 * s, white)
    c.setFillColor(CORAL); p = c.beginPath(); p.moveTo(cx - 19 * s, by + 19 * s); p.lineTo(cx + 19 * s, by + 19 * s); p.lineTo(cx, by + 31 * s); p.close()
    c.drawPath(p, fill=1, stroke=0)
    rr(c, cx - 5 * s, by + 20 * s, 10 * s, 18 * s, 1 * s, white)
    p = c.beginPath(); p.moveTo(cx - 6.5 * s, by + 37 * s); p.lineTo(cx + 6.5 * s, by + 37 * s); p.lineTo(cx, by + 46 * s); p.close()
    c.drawPath(p, fill=1, stroke=0)
    c.setFillColor(SUN); c.rect(cx - 0.7 * s, by + 46 * s, 1.4 * s, 7 * s, fill=1, stroke=0)
    c.rect(cx - 2.6 * s, by + 50.5 * s, 5.2 * s, 1.4 * s, fill=1, stroke=0)
    ell(c, cx, by + 30 * s, 2.4 * s, 2.4 * s, SUN)
    c.setFillColor(SKY); c.roundRect(cx - 3.5 * s, by, 7 * s, 11 * s, 3.4 * s, fill=1, stroke=0)
    for dx in (-11, 11):
        c.setFillColor(H_('#FFE39A')); c.roundRect(cx + dx * s - 2.2 * s, by + 8 * s, 4.4 * s, 6.5 * s, 2.2 * s, fill=1, stroke=0)


def rainbow(c, cx, cy, r, band, a=0.55):
    cols = [CORAL, SUN, MEADOW, SKY, LAV]
    for i, col in enumerate(cols):
        rad = r - i * band
        c.setStrokeColor(hexa(col, a)); c.setLineWidth(band * 1.02); c.setLineCap(0)
        p = c.beginPath(); p.arc(cx - rad, cy - rad, cx + rad, cy + rad, 0, 180); c.drawPath(p, stroke=1, fill=0)


def meadow_scene(c, x, y, w, h, r=18, path=True, rain=True, chap=True, night=False, moon=(0.5, 0.82)):
    c.saveState()
    p = c.beginPath(); p.roundRect(x, y, w, h, r); c.clipPath(p, stroke=0, fill=0)
    if night:
        c.linearGradient(x, y + h, x, y, (H_('#34478A'), H_('#7184CC')), extend=True)
        import random
        rnd = random.Random(7)
        for i in range(46):
            sx = x + rnd.random() * w
            sy = y + h * 0.5 + rnd.random() * h * 0.5
            star(c, sx, sy, 1.0 + rnd.random() * 2.0, hexa('#FFF3C4', 0.6 + rnd.random() * 0.4))
        mx, my = x + w * moon[0], y + h * moon[1]
        ell(c, mx, my, h * 0.13, h * 0.13, hexa('#FFF3C4', 0.18))
        ell(c, mx, my, h * 0.075, h * 0.075, H_('#FFF3C4'))
        ell(c, mx + h * 0.04, my + h * 0.025, h * 0.065, h * 0.065, H_('#34478A'))
    else:
        c.linearGradient(x, y + h, x, y, (H_('#7FD3F6'), H_('#E4F7FF')), extend=True)
        ell(c, x + w * 0.85, y + h * 0.86, h * 0.22, h * 0.22, hexa('#FFF4C2', 0.55))
        ell(c, x + w * 0.85, y + h * 0.86, h * 0.09, h * 0.09, H_('#FFE27A'))
    if rain and not night:
        rainbow(c, x + w * 0.5, y + h * 0.42, h * 0.48, h * 0.034, a=0.42)
    if not night:
        cloud(c, x + w * 0.16, y + h * 0.82, h * 0.06)
        cloud(c, x + w * 0.5, y + h * 0.9, h * 0.045)
        cloud(c, x + w * 0.68, y + h * 0.74, h * 0.04)
    g = (lambda a, b: (H_(a), H_(b))) if not night else (lambda a, b: (hexa(a, 1), hexa(b, 1)))
    if night:
        hill(c, x + w * 0.2, y + h * 0.3, w * 0.7, h * 0.32, H_('#3F7A6A'), H_('#2F5D57'))
        hill(c, x + w * 0.8, y + h * 0.3, w * 0.7, h * 0.36, H_('#3F7A6A'), H_('#2F5D57'))
    else:
        hill(c, x + w * 0.2, y + h * 0.3, w * 0.7, h * 0.32, *g('#B9E5A4', '#9AD385'))
        hill(c, x + w * 0.8, y + h * 0.3, w * 0.7, h * 0.36, *g('#B9E5A4', '#9AD385'))
    if chap:
        chapel(c, x + w * 0.8, y + h * 0.64, h * 0.0042)
    tc = H_('#2F6B4F') if night else H_('#3E9B4F')
    for i, fx in enumerate([0.05, 0.1, 0.15, 0.3, 0.36]):
        pine(c, x + w * fx, y + h * (0.5 + 0.03 * (i % 2)), h * 0.06, tc)
    hill(c, x + w * 0.05, y + h * 0.15, w * 0.6, h * 0.36, *((H_('#5B9C64'), H_('#3E7A50')) if night else g('#8ED36A', '#6CC04A')))
    hill(c, x + w * 0.95, y + h * 0.12, w * 0.7, h * 0.34, *((H_('#5B9C64'), H_('#3E7A50')) if night else g('#8ED36A', '#6CC04A')))
    for fx, fy, s in [(0.9, 0.42, 0.07), (0.96, 0.4, 0.05), (0.62, 0.42, 0.055)]:
        lolly(c, x + w * fx, y + h * fy, h * s, H_('#4E8F55') if night else H_('#58B548'))
    gp = c.beginPath(); gp.moveTo(x, y); gp.lineTo(x, y + h * 0.29)
    gp.curveTo(x + w * 0.3, y + h * 0.33, x + w * 0.7, y + h * 0.27, x + w, y + h * 0.31)
    gp.lineTo(x + w, y); gp.close()
    gcols = (H_('#5C9F60'), H_('#3F7C4E')) if night else (H_('#86CF62'), H_('#5DB33F'))
    c.setFillColor(gcols[0]); c.drawPath(gp, fill=1, stroke=0)
    gp2 = c.beginPath(); gp2.moveTo(x, y); gp2.lineTo(x, y + h * 0.29)
    gp2.curveTo(x + w * 0.3, y + h * 0.33, x + w * 0.7, y + h * 0.27, x + w, y + h * 0.31)
    gp2.lineTo(x + w, y); gp2.close()
    c.saveState(); c.clipPath(gp2, stroke=0, fill=0)
    c.linearGradient(x, y + h * 0.33, x, y, gcols, extend=True)
    c.restoreState()
    if path:
        p = c.beginPath()
        p.moveTo(x + w * 0.3, y)
        p.curveTo(x + w * 0.36, y + h * 0.12, x + w * 0.56, y + h * 0.2, x + w * 0.5, y + h * 0.302)
        p.lineTo(x + w * 0.535, y + h * 0.302)
        p.curveTo(x + w * 0.64, y + h * 0.2, x + w * 0.62, y + h * 0.1, x + w * 0.74, y)
        p.close()
        c.setFillColor(H_('#C9B48F') if night else H_('#F3DDB3')); c.drawPath(p, fill=1, stroke=0)
    c.restoreState()


# ---------------- Jesus (human figure, respectful) ----------------
J_SKIN = H_('#C68B5E'); J_SKIN_D = H_('#B07850'); J_HAIR = H_('#4A3326'); J_TUNIC = H_('#FFF6E8')
J_TUNIC_D = H_('#EFE2CC'); J_MANTLE = H_('#D9694F'); J_MANTLE_D = H_('#C25A42'); J_SANDAL = H_('#8B5A3C')


def soft_glow(c, cx, cy, r, col='#FFE9A8', steps=14, a=0.05):
    for i in range(steps):
        rad = r * (1 - i / (steps + 2.0))
        ell(c, cx, cy, rad, rad, hexa(col, a))


def jesus(c, cx, by, s, pose='hold', glow=True):
    """Gentle Good Shepherd figure. pose: 'hold' (cradling Pip) or 'welcome' (open arms)."""
    u = s / 100.0
    if glow:
        soft_glow(c, cx, by + 70 * u, 58 * u)
    shadow(c, cx, by, 56 * u, a=0.10)
    # hair falling behind shoulders
    rr(c, cx - 16.5 * u, by + 58 * u, 33 * u, 26 * u, 9 * u, J_HAIR)
    # mantle (cloak) behind body
    p = c.beginPath()
    p.moveTo(cx - 20 * u, by + 62 * u)
    p.curveTo(cx - 30 * u, by + 50 * u, cx - 34 * u, by + 20 * u, cx - 31 * u, by + 6 * u)
    p.lineTo(cx + 31 * u, by + 6 * u)
    p.curveTo(cx + 34 * u, by + 20 * u, cx + 30 * u, by + 50 * u, cx + 20 * u, by + 62 * u)
    p.close(); c.setFillColor(J_MANTLE); c.drawPath(p, fill=1, stroke=0)
    # sandals
    for dx in (-9, 9):
        ell(c, cx + dx * u, by + 3 * u, 6.5 * u, 3.2 * u, J_SANDAL)
        ell(c, cx + dx * u, by + 4.5 * u, 4.5 * u, 2.4 * u, J_SKIN)
    # tunic
    p = c.beginPath()
    p.moveTo(cx - 6 * u, by + 67 * u)
    p.curveTo(cx - 14 * u, by + 66 * u, cx - 19 * u, by + 63 * u, cx - 20 * u, by + 56 * u)
    p.curveTo(cx - 22 * u, by + 40 * u, cx - 26 * u, by + 18 * u, cx - 26 * u, by + 6 * u)
    p.curveTo(cx - 10 * u, by + 3 * u, cx + 10 * u, by + 3 * u, cx + 26 * u, by + 6 * u)
    p.curveTo(cx + 26 * u, by + 18 * u, cx + 22 * u, by + 40 * u, cx + 20 * u, by + 56 * u)
    p.curveTo(cx + 19 * u, by + 63 * u, cx + 14 * u, by + 66 * u, cx + 6 * u, by + 67 * u)
    p.close(); c.setFillColor(J_TUNIC); c.drawPath(p, fill=1, stroke=0)
    c.saveState(); c.clipPath(p, stroke=0, fill=0)
    c.setFillColor(J_TUNIC_D); c.rect(cx - 30 * u, by, 60 * u, 9 * u, fill=1, stroke=0)
    c.setFillColor(SUN); c.rect(cx - 30 * u, by + 9 * u, 60 * u, 2.2 * u, fill=1, stroke=0)
    c.restoreState()
    # mantle sash over the left shoulder
    p = c.beginPath()
    p.moveTo(cx - 20 * u, by + 58 * u); p.curveTo(cx - 16 * u, by + 66 * u, cx - 8 * u, by + 66 * u, cx - 4 * u, by + 64 * u)
    p.lineTo(cx + 22 * u, by + 26 * u); p.lineTo(cx + 23 * u, by + 16 * u); p.close()
    c.setFillColor(J_MANTLE_D); c.drawPath(p, fill=1, stroke=0)
    # neck
    rr(c, cx - 4.5 * u, by + 62 * u, 9 * u, 9 * u, 3 * u, J_SKIN_D)

    def sleeve(pts, w=10.5):
        c.setStrokeColor(J_TUNIC_D); c.setLineWidth((w + 1.4) * u); c.setLineCap(1); c.setLineJoin(1)
        q = c.beginPath(); q.moveTo(*pts[0])
        for pt in pts[1:]:
            q.lineTo(*pt)
        c.drawPath(q, stroke=1, fill=0)
        c.setStrokeColor(J_TUNIC); c.setLineWidth(w * u); c.drawPath(q, stroke=1, fill=0)

    def hand(x, y, r=4.4):
        ell(c, x, y, r * u, r * 0.9 * u, J_SKIN)

    if pose == 'hold':
        sleeve([(cx - 18 * u, by + 58 * u), (cx - 22 * u, by + 40 * u)])
        sleeve([(cx + 18 * u, by + 58 * u), (cx + 23 * u, by + 44 * u)])
        pip(c, cx - 1 * u, by + 25 * u, 37 * u, noshadow=True)
        sleeve([(cx - 22 * u, by + 40 * u), (cx - 14 * u, by + 30 * u), (cx + 6 * u, by + 29 * u)])
        sleeve([(cx + 23 * u, by + 44 * u), (cx + 17 * u, by + 37 * u)], w=9.5)
        hand(cx + 9 * u, by + 30 * u); hand(cx + 14 * u, by + 37 * u, 4)
    else:
        sleeve([(cx - 18 * u, by + 58 * u), (cx - 28 * u, by + 46 * u), (cx - 36 * u, by + 50 * u)])
        sleeve([(cx + 18 * u, by + 58 * u), (cx + 28 * u, by + 46 * u), (cx + 36 * u, by + 50 * u)])
        hand(cx - 40 * u, by + 52 * u); hand(cx + 40 * u, by + 52 * u)
    # head
    hy = by + 80 * u
    ell(c, cx, hy, 13.5 * u, 15 * u, J_SKIN)
    for sgn in (-1, 1):
        ell(c, cx + sgn * 13.2 * u, hy - 1 * u, 2.4 * u, 3.4 * u, J_SKIN_D)
    # beard
    p = c.beginPath()
    p.moveTo(cx - 13.4 * u, hy - 1 * u)
    p.curveTo(cx - 13.5 * u, hy - 10 * u, cx - 7 * u, hy - 17.5 * u, cx, hy - 17.5 * u)
    p.curveTo(cx + 7 * u, hy - 17.5 * u, cx + 13.5 * u, hy - 10 * u, cx + 13.4 * u, hy - 1 * u)
    p.curveTo(cx + 11 * u, hy - 4 * u, cx + 9 * u, hy - 6 * u, cx + 6 * u, hy - 6.5 * u)
    p.curveTo(cx + 3 * u, hy - 10 * u, cx - 3 * u, hy - 10 * u, cx - 6 * u, hy - 6.5 * u)
    p.curveTo(cx - 9 * u, hy - 6 * u, cx - 11 * u, hy - 4 * u, cx - 13.4 * u, hy - 1 * u)
    p.close(); c.setFillColor(J_HAIR); c.drawPath(p, fill=1, stroke=0)
    # mouth: calm, warm smile
    c.setStrokeColor(H_('#8E3B33')); c.setLineWidth(1.2 * u); c.setLineCap(1)
    q = c.beginPath(); q.moveTo(cx - 3.2 * u, hy - 7.6 * u); q.curveTo(cx - 1.2 * u, hy - 9.4 * u, cx + 1.2 * u, hy - 9.4 * u, cx + 3.2 * u, hy - 7.6 * u)
    c.drawPath(q, stroke=1, fill=0)
    # moustache
    for sgn in (-1, 1):
        rot_ell(c, cx + sgn * 3.4 * u, hy - 5.6 * u, 3.8 * u, 1.5 * u, -sgn * 14, J_HAIR)
    # nose
    c.setStrokeColor(J_SKIN_D); c.setLineWidth(1.1 * u)
    q = c.beginPath(); q.moveTo(cx - 0.4 * u, hy + 0.5 * u); q.curveTo(cx + 1.8 * u, hy - 1.5 * u, cx + 1.2 * u, hy - 3 * u, cx - 0.8 * u, hy - 3 * u)
    c.drawPath(q, stroke=1, fill=0)
    # eyes, brows, cheeks
    for sgn in (-1, 1):
        ex = cx + sgn * 5.2 * u
        eye(c, ex, hy + 2 * u, 1.9 * u, 2.6 * u)
        brow(c, ex + sgn * 0.4 * u, hy + 6.4 * u, 4.6 * u, 1.0 * u)
        ell(c, ex + sgn * 2.2 * u, hy - 2.2 * u, 2.6 * u, 1.4 * u, hexa('#E8826E', 0.35))
    # front hair, centre parting
    for sgn in (-1, 1):
        p = c.beginPath()
        p.moveTo(cx + sgn * 0.6 * u, hy + 15.2 * u)
        p.curveTo(cx + sgn * 10 * u, hy + 16 * u, cx + sgn * 16 * u, hy + 10 * u, cx + sgn * 16 * u, hy - 4 * u)
        p.curveTo(cx + sgn * 16 * u, hy - 12 * u, cx + sgn * 15 * u, hy - 18 * u, cx + sgn * 16.5 * u, hy - 22 * u)
        p.lineTo(cx + sgn * 13.6 * u, hy - 20 * u)
        p.curveTo(cx + sgn * 12.6 * u, hy - 12 * u, cx + sgn * 13 * u, hy + 4 * u, cx + sgn * 11 * u, hy + 8.5 * u)
        p.curveTo(cx + sgn * 8 * u, hy + 11.5 * u, cx + sgn * 3 * u, hy + 11 * u, cx + sgn * 0.6 * u, hy + 15.2 * u)
        p.close(); c.setFillColor(J_HAIR); c.drawPath(p, fill=1, stroke=0)
    gloss(c, cx - 6 * u, hy + 12.4 * u, 3.4 * u, 1.3 * u, 0.22)


def light_rays(c, cx, cy, r, n=12, col='#FFF3C4', a=0.22, spread=0.09, a0=200, a1=340):
    for i in range(n):
        ang = math.radians(a0 + (a1 - a0) * i / max(1, n - 1))
        p = c.beginPath(); p.moveTo(cx, cy)
        for d in (-spread, spread):
            p.lineTo(cx + r * math.cos(ang + d), cy + r * math.sin(ang + d))
        p.close(); c.setFillColor(hexa(col, a)); c.drawPath(p, fill=1, stroke=0)


def wind_swirl(c, x, y, w, col='#FFFFFF', a=0.8, lw=2.2):
    c.setStrokeColor(hexa(col, a)); c.setLineWidth(lw); c.setLineCap(1)
    p = c.beginPath(); p.moveTo(x, y)
    p.curveTo(x + w * 0.3, y + w * 0.12, x + w * 0.6, y - w * 0.05, x + w * 0.8, y + w * 0.02)
    p.curveTo(x + w * 1.0, y + w * 0.09, x + w * 0.98, y + w * 0.25, x + w * 0.86, y + w * 0.24)
    p.curveTo(x + w * 0.76, y + w * 0.23, x + w * 0.76, y + w * 0.12, x + w * 0.84, y + w * 0.12)
    c.drawPath(p, stroke=1, fill=0)


def light_dove(c, cx, cy, s, glow=True):
    """Holy Spirit symbol: faceless white dove of light, wings spread, descending."""
    u = s / 100.0
    if glow:
        soft_glow(c, cx, cy, 70 * u, col='#FFF6D6', steps=12, a=0.07)
        light_rays(c, cx, cy, 120 * u, n=9, col='#FFF6D6', a=0.14, spread=0.05, a0=215, a1=325)
    col = white
    for sgn in (-1, 1):
        p = c.beginPath()
        p.moveTo(cx + sgn * 6 * u, cy + 4 * u)
        p.curveTo(cx + sgn * 20 * u, cy + 26 * u, cx + sgn * 40 * u, cy + 34 * u, cx + sgn * 58 * u, cy + 30 * u)
        p.curveTo(cx + sgn * 50 * u, cy + 24 * u, cx + sgn * 52 * u, cy + 20 * u, cx + sgn * 46 * u, cy + 16 * u)
        p.curveTo(cx + sgn * 40 * u, cy + 12 * u, cx + sgn * 40 * u, cy + 6 * u, cx + sgn * 32 * u, cy + 4 * u)
        p.curveTo(cx + sgn * 22 * u, cy, cx + sgn * 14 * u, cy - 4 * u, cx + sgn * 6 * u, cy - 4 * u)
        p.close(); c.setFillColor(col); c.drawPath(p, fill=1, stroke=0)
    ell(c, cx, cy, 8 * u, 15 * u, col)
    ell(c, cx, cy - 16 * u, 6 * u, 6.5 * u, col)
    p = c.beginPath(); p.moveTo(cx - 6 * u, cy + 12 * u); p.lineTo(cx + 6 * u, cy + 12 * u); p.lineTo(cx, cy + 26 * u); p.close()
    c.setFillColor(col); c.drawPath(p, fill=1, stroke=0)
