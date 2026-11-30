# Helpers for the brand kit layout: logo, page chrome, text, cards, phones, icons
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from art import *
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.pdfbase.pdfmetrics import stringWidth

W, H = 842, 595
M = 44
BRAND = 'Little Lights'

ST = {
    'body': ParagraphStyle('body', fontName='Pop', fontSize=9.6, leading=14.6, textColor=INK),
    'bodyc': ParagraphStyle('bodyc', fontName='Pop', fontSize=9.6, leading=14.6, textColor=INK, alignment=TA_CENTER),
    'small': ParagraphStyle('small', fontName='Pop', fontSize=8.2, leading=12, textColor=INK),
    'smallc': ParagraphStyle('smallc', fontName='Pop', fontSize=8.2, leading=12, textColor=INK, alignment=TA_CENTER),
    'tiny': ParagraphStyle('tiny', fontName='Pop', fontSize=7.2, leading=10.2, textColor=INK),
    'lead': ParagraphStyle('lead', fontName='Pop', fontSize=12, leading=18, textColor=INK),
    'h3': ParagraphStyle('h3', fontName='Pop-B', fontSize=11.5, leading=15, textColor=INK),
    'h3c': ParagraphStyle('h3c', fontName='Pop-B', fontSize=11.5, leading=15, textColor=INK, alignment=TA_CENTER),
    'quote': ParagraphStyle('quote', fontName='Pop-BI', fontSize=12.5, leading=17, textColor=INK),
    'mono': ParagraphStyle('mono', fontName='Pop', fontSize=7.9, leading=11.6, textColor=INK),
}


def P(c, txt, x, ytop, w, st='body', color=None):
    s = ST[st] if isinstance(st, str) else st
    if color is not None:
        s = ParagraphStyle('tmp', parent=s, textColor=color)
    p = Paragraph(txt, s)
    _, h = p.wrapOn(c, w, 2000)
    p.drawOn(c, x, ytop - h)
    return h


def Ph(c, txt, w, st='body'):
    s = ST[st] if isinstance(st, str) else st
    return Paragraph(txt, s).wrapOn(c, w, 2000)[1]


def txt(c, s, x, y, font='Pop', size=10, col=INK, anchor='l', cs=0):
    c.setFillColor(col); c.setFont(font, size)
    if cs:
        c.saveState()
        t = c.beginText(); t.setTextOrigin(x if anchor == 'l' else x - (stringWidth(s, font, size) + cs * (len(s) - 1)) / (2 if anchor == 'c' else 1), y)
        t.setFont(font, size); t.setCharSpace(cs); t.textOut(s); c.drawText(t); c.restoreState(); return
    if anchor == 'c':
        c.drawCentredString(x, y, s)
    elif anchor == 'r':
        c.drawRightString(x, y, s)
    else:
        c.drawString(x, y, s)


def label(c, s, x, y, col=INK, size=7.4, anchor='l'):
    txt(c, s.upper(), x, y, 'Pop-B', size, col, anchor, cs=1.1)


# ---------------- logo ----------------
def mark(c, cx, cy, s, glow=True, core=CORAL):
    """Flame-with-heart mark. s = overall height."""
    if glow:
        ell(c, cx, cy, s * 0.62, s * 0.62, hexa('#FFC93C', 0.22))
    flame(c, cx, cy + s * 0.04, s * 0.62, s * 0.86, SUN)
    flame(c, cx, cy - s * 0.04, s * 0.36, s * 0.5, H_('#FFE39A'))
    heart(c, cx, cy - s * 0.1, s * 0.26, core)


def wordmark(c, x, y, size, col=INK, flamecol=SUN, anchor='l', heart_col=CORAL):
    s = 'Lıttle Lıghts'
    f = 'Pop-B'
    w = stringWidth(s, f, size)
    if anchor == 'c':
        x -= w / 2
    c.setFillColor(col); c.setFont(f, size); c.drawString(x, y, s)
    for i, ch in enumerate(s):
        if ch == 'ı':
            px = x + stringWidth(s[:i], f, size) + stringWidth(ch, f, size) / 2
            flame(c, px, y + size * 0.84, size * 0.2, size * 0.3, flamecol)
            flame(c, px, y + size * 0.8, size * 0.1, size * 0.14, H_('#FFE39A') if flamecol == SUN else hexa('#FFFFFF', 0.6))
    return w


def lockup(c, cx, y, size, col=INK, tag=True, tagcol=None):
    """Mark above wordmark + tagline, centred on cx; y = wordmark baseline."""
    mark(c, cx, y + size * 1.72, size * 1.15)
    wordmark(c, cx, y, size, col, anchor='c')
    if tag:
        txt(c, 'LEARN  ·  PLAY  ·  PRAY', cx, y - size * 0.62, 'Pop-M', size * 0.3, tagcol or col, 'c', cs=size * 0.06)


def app_icon(c, x, y, s):
    c.saveState()
    p = c.beginPath(); p.roundRect(x, y, s, s, s * 0.23); c.clipPath(p, stroke=0, fill=0)
    c.linearGradient(x, y + s, x, y, (H_('#7FD3F6'), H_('#C9EEFF')), extend=True)
    hill(c, x + s * 0.5, y - s * 0.05, s * 1.5, s * 0.38, H_('#8ED36A'), H_('#6CC04A'))
    pip(c, x + s * 0.5, y - s * 0.62, s * 1.32)
    mark(c, x + s * 0.79, y + s * 0.8, s * 0.24, glow=True)
    c.restoreState()


# ---------------- page chrome ----------------
SECTIONS = {
    1: ('Brand foundation', SKY), 2: ('Visual identity', SUN), 3: ('Character style', CORAL),
    4: ('Cast bible', MEADOW), 5: ('App UI guidance', LAV), 6: ('Content & safety', PINK), 7: ('AI image prompts', SKY),
}


def page_bg(c, col=CREAM):
    c.setFillColor(col); c.rect(0, 0, W, H, fill=1, stroke=0)


def header(c, num, title, sub=None):
    page_bg(c)
    name, col = SECTIONS[num]
    rr(c, M, H - 48, 30, 18, 9, col)
    txt(c, '%02d' % num, M + 15, H - 42.5, 'Pop-B', 8.5, INK, 'c')
    label(c, name, M + 38, H - 42.5, INK)
    txt(c, title, M, H - 82, 'Pop-B', 25, INK)
    if sub:
        P(c, sub, M, H - 92, 560, 'body', H_('#56607E'))


def footer(c, n):
    mark(c, M + 5, 25, 13, glow=False)
    txt(c, BRAND + ' Brand Kit  ·  v1.0  ·  Draft for review', M + 16, 21.5, 'Pop', 7.2, H_('#7A829C'))
    txt(c, str(n), W - M, 21.5, 'Pop-B', 8, INK, 'r')


def card(c, x, y, w, h, col=white, r=14, border=None, shadow_a=0.06):
    rr(c, x + 1.5, y - 2.5, w, h, r, hexa('#2E3A59', shadow_a))
    rr(c, x, y, w, h, r, col)
    if border is not None:
        c.setStrokeColor(border); c.setLineWidth(1); c.roundRect(x, y, w, h, r, fill=0, stroke=1)


def text_card(c, x, ytop, w, title, body, col=white, accent=SKY, pad=14, st='small', min_h=0):
    hb = Ph(c, body, w - 2 * pad, st)
    ht = Ph(c, title, w - 2 * pad - 14, 'h3')
    h = max(min_h, pad + ht + 5 + hb + pad)
    card(c, x, ytop - h, w, h, col)
    ell(c, x + pad + 4, ytop - pad - 7.5, 4, 4, accent)
    P(c, title, x + pad + 14, ytop - pad, w - 2 * pad - 14, 'h3')
    P(c, body, x + pad, ytop - pad - ht - 5, w - 2 * pad, st)
    return h


def chip(c, x, y, s, col, tcol=INK, size=7.6):
    w = stringWidth(s.upper(), 'Pop-B', size) + 1.0 * (len(s) - 1) + 18
    rr(c, x, y, w, 17, 8.5, col)
    txt(c, s.upper(), x + 9, y + 5.4, 'Pop-B', size, tcol, cs=1.0)
    return w


# ---------------- icons ----------------
def ico_house(c, cx, cy, s, col=INK):
    c.setFillColor(col); c.setStrokeColor(col); c.setLineJoin(1); c.setLineWidth(s * 0.08)
    p = c.beginPath(); p.moveTo(cx - s * 0.5, cy); p.lineTo(cx, cy + s * 0.45); p.lineTo(cx + s * 0.5, cy); p.close(); c.drawPath(p, fill=1, stroke=1)
    c.roundRect(cx - s * 0.34, cy - s * 0.42, s * 0.68, s * 0.46, s * 0.06, fill=1, stroke=0)


def ico_speaker(c, cx, cy, s, col=INK):
    c.setFillColor(col); c.roundRect(cx - s * 0.45, cy - s * 0.15, s * 0.22, s * 0.3, s * 0.04, fill=1, stroke=0)
    p = c.beginPath(); p.moveTo(cx - s * 0.28, cy - s * 0.16); p.lineTo(cx + s * 0.02, cy - s * 0.38); p.lineTo(cx + s * 0.02, cy + s * 0.38); p.lineTo(cx - s * 0.28, cy + s * 0.16); p.close()
    c.drawPath(p, fill=1, stroke=0)
    c.setStrokeColor(col); c.setLineCap(1); c.setLineWidth(s * 0.08)
    for r in (0.2, 0.36):
        p = c.beginPath(); p.arc(cx + s * 0.05 - s * r, cy - s * r, cx + s * 0.05 + s * r, cy + s * r, -45, 90); c.drawPath(p, stroke=1, fill=0)


def ico_lock(c, cx, cy, s, col=INK):
    c.setStrokeColor(col); c.setLineWidth(s * 0.12)
    p = c.beginPath(); p.arc(cx - s * 0.24, cy - s * 0.02, cx + s * 0.24, cy + s * 0.5, 0, 180); c.drawPath(p, stroke=1, fill=0)
    c.setFillColor(col); c.roundRect(cx - s * 0.36, cy - s * 0.4, s * 0.72, s * 0.56, s * 0.1, fill=1, stroke=0)


def ico_play(c, cx, cy, s, col=INK):
    c.setFillColor(col); c.setStrokeColor(col); c.setLineJoin(1); c.setLineWidth(s * 0.1)
    p = c.beginPath(); p.moveTo(cx - s * 0.3, cy - s * 0.38); p.lineTo(cx + s * 0.42, cy); p.lineTo(cx - s * 0.3, cy + s * 0.38); p.close(); c.drawPath(p, fill=1, stroke=1)


def ico_book(c, cx, cy, s):
    rr(c, cx - s * 0.5, cy - s * 0.34, s, s * 0.68, s * 0.08, H_('#8B4A3A'))
    rr(c, cx - s * 0.45, cy - s * 0.28, s * 0.42, s * 0.58, s * 0.05, white)
    rr(c, cx + s * 0.03, cy - s * 0.28, s * 0.42, s * 0.58, s * 0.05, white)
    heart(c, cx, cy + s * 0.02, s * 0.22, SUN)


def apple(c, cx, cy, r, col=H_('#E5484D')):
    ell(c, cx - r * 0.35, cy, r * 0.75, r * 0.9, col); ell(c, cx + r * 0.35, cy, r * 0.75, r * 0.9, col)
    gloss(c, cx - r * 0.45, cy + r * 0.35, r * 0.25, r * 0.16, 0.45)
    rr(c, cx - r * 0.06, cy + r * 0.7, r * 0.12, r * 0.4, r * 0.05, COCOA)
    rot_ell(c, cx + r * 0.3, cy + r * 1.0, r * 0.32, r * 0.15, 25, MEADOW)


def phone(c, x, y, w, h, fn):
    rr(c, x + 3, y - 5, w, h, 26, hexa('#2E3A59', 0.12))
    rr(c, x, y, w, h, 26, INK)
    sx, sy, sw, sh = x + 7, y + 7, w - 14, h - 14
    c.saveState(); p = c.beginPath(); p.roundRect(sx, sy, sw, sh, 20); c.clipPath(p, stroke=0, fill=0)
    fn(c, sx, sy, sw, sh)
    c.restoreState()
    rr(c, x + w / 2 - 22, y + h - 17, 44, 9, 4.5, INK)


def round_btn(c, cx, cy, r, col, icon=None, ring=True):
    ell(c, cx + 1, cy - 2, r, r, hexa('#2E3A59', 0.15))
    ell(c, cx, cy, r, r, col)
    if ring:
        c.setStrokeColor(white); c.setLineWidth(2.2); c.circle(cx, cy, r - 1.1, fill=0, stroke=1)
    if icon:
        icon(c, cx, cy, r * 0.95)


def swatch_dot(c, x, y, col, hexs, r=7):
    ell(c, x + r, y + r, r, r, col, stroke=hexa('#2E3A59', 0.15), lw=0.6)
    txt(c, hexs, x + 2 * r + 5, y + r - 3, 'Pop-M', 7.6, INK)
