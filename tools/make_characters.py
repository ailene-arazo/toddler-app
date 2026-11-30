"""Premium toy characters, rendered like a soft 3D vinyl toy using only gradients + blur (no lighting filters).
Run: python tools/make_characters.py  ->  brand/characters/*.svg + lineup.html

Each shape gets: a radial base gradient (light top-left), a blurred core shadow (bottom-right),
a sky-blue bounce light on its lower edge, a soft gloss and a tiny sharp highlight.
Ambient occlusion is painted where parts meet. Drawn from scratch; not traced from any reference.
"""
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / 'brand' / 'characters'
OUT.mkdir(parents=True, exist_ok=True)


def mix(h, o, t):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(o[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


class Art:
    def __init__(self):
        self.defs, self.body, self.n, self.blurs = [], [], 0, {}
        self.defs.append('<radialGradient id="eye" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#7a4a34"/>'
                         '<stop offset=".55" stop-color="#2a150e"/><stop offset="1" stop-color="#0c0503"/></radialGradient>'
                         '<linearGradient id="mo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8e1f33"/><stop offset="1" stop-color="#4a0d1a"/></linearGradient>')

    def blur(self, std):
        std = max(.6, round(std, 1))
        if std not in self.blurs:
            fid = f'b{len(self.blurs)}'; self.blurs[std] = fid
            self.defs.append(f'<filter id="{fid}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="{std}"/></filter>')
        return self.blurs[std]

    def nid(self, p):
        self.n += 1
        return f'{p}{self.n}'

    def shape(self, base, cx, cy, rx, ry, rot=0, d=None, shade=None, light=None, bounce='#cdeaff', gloss=1.0, core=.42):
        k = min(rx, ry)
        shade = shade or mix(base, '#3a1238', .42)
        light = light or mix(base, '#ffffff', .4)
        g, c = self.nid('g'), self.nid('c')
        self.defs.append(f'<radialGradient id="{g}" gradientUnits="userSpaceOnUse" cx="{cx - rx * .3:.1f}" cy="{cy - ry * .36:.1f}" r="{max(rx, ry) * 1.5:.1f}">'
                         f'<stop offset="0" stop-color="{light}"/><stop offset=".42" stop-color="{base}"/><stop offset="1" stop-color="{shade}"/></radialGradient>')
        geom = f'<path d="{d}"/>' if d else f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"/>'
        self.defs.append(f'<clipPath id="{c}">{geom}</clipPath>')
        s = geom.replace('/>', f' fill="url(#{g})"/>')
        s += f'<ellipse cx="{cx + rx * .45:.1f}" cy="{cy + ry * .52:.1f}" rx="{rx * .9:.1f}" ry="{ry * .72:.1f}" fill="{shade}" opacity="{core}" filter="url(#{self.blur(k * .3)})"/>'
        s += f'<ellipse cx="{cx + rx * .08:.1f}" cy="{cy + ry * 1.02:.1f}" rx="{rx * .78:.1f}" ry="{ry * .24:.1f}" fill="{bounce}" opacity=".55" filter="url(#{self.blur(k * .13)})"/>'
        if gloss:
            hx, hy = cx - rx * .36, cy - ry * .5
            s += (f'<ellipse cx="{hx:.1f}" cy="{hy:.1f}" rx="{rx * .36:.1f}" ry="{ry * .2:.1f}" fill="#fff" opacity="{.48 * gloss:.2f}" '
                  f'filter="url(#{self.blur(k * .1)})" transform="rotate(-26 {hx:.1f} {hy:.1f})"/>'
                  f'<ellipse cx="{hx - rx * .05:.1f}" cy="{hy - ry * .04:.1f}" rx="{rx * .1:.1f}" ry="{ry * .05:.1f}" fill="#fff" opacity="{min(.85, .8 * gloss):.2f}" '
                  f'transform="rotate(-26 {hx:.1f} {hy:.1f})"/>')
        t = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        self.body.append(f'<g{t}><g clip-path="url(#{c})">{s}</g></g>')
        return c

    def ao(self, clip, cx, cy, rx, ry, op=.4, color='#5a1f20'):
        self.body.append(f'<g clip-path="url(#{clip})"><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{color}" opacity="{op}" '
                         f'filter="url(#{self.blur(ry * .45)})"/></g>')

    def ground(self, rx=108, cy=388):
        self.body.insert(0, f'<ellipse cx="200" cy="{cy}" rx="{rx}" ry="14" fill="#2b1a4a" opacity=".22" filter="url(#{self.blur(9)})"/>'
                            f'<ellipse cx="200" cy="{cy - 1}" rx="{rx * .6:.0f}" ry="6" fill="#1a0f30" opacity=".35" filter="url(#{self.blur(4)})"/>')

    def eyes(self, y, spread, rx=12.5, ry=17):
        for sx in (-1, 1):
            x = 200 + sx * spread
            self.body.append(
                f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#eye)"/>'
                f'<ellipse cx="{x}" cy="{y + ry * .5:.1f}" rx="{rx * .55:.1f}" ry="{ry * .2:.1f}" fill="#d6955f" opacity=".35" filter="url(#{self.blur(1.6)})"/>'
                f'<ellipse cx="{x - rx * .3:.1f}" cy="{y - ry * .38:.1f}" rx="{rx * .42:.1f}" ry="{ry * .3:.1f}" fill="#fff"/>'
                f'<circle cx="{x + rx * .34:.1f}" cy="{y + ry * .3:.1f}" r="{rx * .15:.1f}" fill="#fff" opacity=".8"/>')

    def blush(self, y, spread, r=14):
        for sx in (-1, 1):
            self.body.append(f'<ellipse cx="{200 + sx * spread}" cy="{y}" rx="{r * 1.3:.1f}" ry="{r * .8:.1f}" fill="#ff5f8e" opacity=".42" filter="url(#{self.blur(5)})"/>')

    def mouth(self, cx, cy, w, h):
        c = self.nid('m')
        d = (f'M{cx - w} {cy} Q{cx} {cy + h * .25:.1f} {cx + w} {cy} '
             f'C{cx + w * .9:.1f} {cy + h * 1.6:.1f} {cx - w * .9:.1f} {cy + h * 1.6:.1f} {cx - w} {cy} Z')
        self.defs.append(f'<clipPath id="{c}"><path d="{d}"/></clipPath>')
        self.body.append(f'<path d="{d}" fill="url(#mo)"/><g clip-path="url(#{c})"><ellipse cx="{cx}" cy="{cy + h * 1.25:.1f}" rx="{w * .62:.1f}" ry="{h * .55:.1f}" fill="#ff8aa3"/></g>')

    def save(self, name):
        (OUT / f'{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>', encoding='utf-8')


def bo():  # bear
    a = Art(); a.ground()
    br, cr, pad = '#dc8a43', '#ffe2bd', '#ffb48c'
    for sx in (-1, 1):
        a.shape(br, 200 + sx * 78, 96, 40, 40); a.shape(pad, 200 + sx * 78, 100, 22, 22, gloss=.4)
    body = a.shape(br, 200, 302, 84, 72)
    a.shape(br, 116, 298, 26, 46, rot=24); a.shape(br, 284, 298, 26, 46, rot=-24)
    a.shape(cr, 200, 318, 50, 44, gloss=.5, core=.25)
    a.shape(br, 150, 366, 40, 22); a.shape(br, 250, 366, 40, 22)
    a.shape(pad, 150, 370, 20, 10, gloss=.3); a.shape(pad, 250, 370, 20, 10, gloss=.3)
    a.ao(body, 200, 246, 92, 32, .45, '#6b2c08')
    a.shape(br, 200, 182, 112, 100)
    a.shape(cr, 200, 228, 54, 38, gloss=.5, core=.25)
    a.shape('#3a1e12', 200, 210, 16, 11, gloss=1.3)
    a.eyes(166, 46); a.blush(210, 78); a.mouth(200, 232, 15, 13)
    a.save('bo')


def pip():  # bunny
    a = Art(); a.ground()
    pk, inn, wh = '#f57aa8', '#ffc6da', '#fff0f5'
    for sx in (-1, 1):
        a.shape(pk, 200 + sx * 48, 80, 30, 78, rot=sx * 9); a.shape(inn, 200 + sx * 48, 90, 15, 54, rot=sx * 9, gloss=.3, core=.2)
    body = a.shape(pk, 200, 306, 78, 68)
    a.shape(pk, 126, 302, 22, 40, rot=22); a.shape(pk, 274, 302, 22, 40, rot=-22)
    a.shape(wh, 200, 320, 46, 40, gloss=.4, core=.22)
    a.shape(pk, 154, 368, 40, 20); a.shape(pk, 246, 368, 40, 20)
    a.ao(body, 200, 252, 86, 28, .42, '#7a1e48')
    a.shape(pk, 200, 192, 104, 94)
    a.shape(wh, 200, 236, 46, 30, gloss=.4, core=.22)
    a.shape('#e0457e', 200, 220, 11, 8, gloss=1.2)
    a.eyes(178, 42); a.blush(216, 72); a.mouth(200, 238, 14, 12)
    a.save('pip')


def dot():  # duckling
    a = Art(); a.ground()
    y = '#ffd02e'
    for x, yy, r in [(184, 96, 13), (206, 88, 15), (228, 98, 12)]:
        a.shape(y, x, yy, r, r, gloss=.6)
    body = a.shape(y, 200, 304, 94, 72)
    a.shape('#ffc21f', 108, 302, 26, 46, rot=18); a.shape('#ffc21f', 292, 302, 26, 46, rot=-18)
    a.shape('#fff1a6', 200, 318, 56, 44, gloss=.4, core=.22)
    a.shape('#ff9a2a', 160, 372, 36, 14); a.shape('#ff9a2a', 240, 372, 36, 14)
    a.ao(body, 200, 246, 82, 26, .36, '#a8580a')
    a.shape(y, 200, 178, 100, 92)
    a.eyes(162, 38); a.blush(204, 68)
    a.shape('#ff9a26', 200, 214, 46, 22, shade='#c2570a')
    a.body.append('<path d="M172 214 Q200 230 228 214" fill="none" stroke="#a3430a" stroke-width="4" stroke-linecap="round" opacity=".6"/>')
    a.save('dot')


def lumi():  # lamb
    a = Art(); a.ground()
    W = dict(shade='#bba9ec', light='#ffffff', bounce='#d9edff', core=.5)
    a.shape('#6f4fc7', 160, 362, 22, 26); a.shape('#6f4fc7', 240, 362, 22, 26)
    for x, yy, r in [(128, 300, 46), (272, 300, 46), (200, 322, 60), (158, 270, 48), (242, 270, 48), (200, 282, 52)]:
        a.shape('#ffffff', x, yy, r, r, **W)
    a.shape('#ff9fc0', 102, 188, 36, 20, rot=-26); a.shape('#ff9fc0', 298, 188, 36, 20, rot=26)
    a.shape('#ffdcb3', 200, 192, 86, 80, shade='#d98a5a')
    for x, yy, r in [(122, 142, 30), (278, 142, 30), (152, 112, 36), (248, 112, 36), (200, 98, 42), (176, 86, 26), (224, 86, 26)]:
        a.shape('#ffffff', x, yy, r, r, **W)
    a.eyes(196, 32); a.blush(226, 58); a.mouth(200, 226, 14, 12)
    a.save('lumi')


def mia():  # toddler
    a = Art(); a.ground(96)
    sk, hair, blue, shirt = '#f6bd96', '#5b3422', '#2f9fe0', '#ffb020'
    a.shape(hair, 96, 150, 34, 34); a.shape(hair, 304, 150, 34, 34)
    a.shape('#ff6f9c', 120, 170, 10, 10, gloss=.8); a.shape('#ff6f9c', 280, 170, 10, 10, gloss=.8)
    a.shape('#e5413a', 170, 376, 30, 13); a.shape('#e5413a', 230, 376, 30, 13)
    a.shape(blue, 172, 346, 22, 30); a.shape(blue, 228, 346, 22, 30)
    body = a.shape(shirt, 200, 304, 76, 60)
    a.shape(shirt, 126, 310, 20, 40, rot=16); a.shape(shirt, 274, 310, 20, 40, rot=-16)
    a.shape(sk, 114, 350, 14, 14, shade='#d9825e'); a.shape(sk, 286, 350, 14, 14, shade='#d9825e')
    a.shape(blue, 200, 336, 60, 36, d='M140 300 H260 V336 C260 374 140 374 140 336 Z')
    a.shape(blue, 166, 294, 9, 22, gloss=.4); a.shape(blue, 234, 294, 9, 22, gloss=.4)
    a.shape('#ffd23f', 166, 312, 6, 6, gloss=.8); a.shape('#ffd23f', 234, 312, 6, 6, gloss=.8)
    a.ao(body, 200, 252, 70, 22, .4, '#7a3a10')
    a.shape(sk, 104, 198, 14, 18, shade='#d9825e'); a.shape(sk, 296, 198, 14, 18, shade='#d9825e')
    a.shape(sk, 200, 190, 100, 94, shade='#d9825e')
    a.shape(hair, 200, 134, 102, 62, d='M98 196 C92 112 150 72 200 72 C250 72 308 112 302 196 '
            'C292 158 262 140 228 142 C214 120 186 120 172 142 C138 140 108 158 98 196 Z')
    a.eyes(196, 34, 11.5, 15.5); a.blush(228, 62); a.mouth(200, 230, 14, 12)
    a.save('mia')


CAST = [('lumi', 'Lumi', '#efe7ff', '#cbb6ff'), ('pip', 'Pip', '#ffe6f0', '#ffbcd6'), ('dot', 'Dot', '#fff6cf', '#ffe07a'),
        ('bo', 'Bo', '#ffeedd', '#ffc98f'), ('mia', 'Mia', '#e2f4ff', '#9fd8fb')]
for fn in (lumi, pip, dot, bo, mia):
    fn()

cards = ''.join(f'<div class="card" style="background:radial-gradient(circle at 50% 38%,{a} 0,{b} 100%)"><img src="{n}.svg"><b>{t}</b></div>' for n, t, a, b in CAST)
(OUT / 'lineup.html').write_text(f'''<!DOCTYPE html><html><head><meta charset="UTF-8"><style>
@font-face{{font-family:F;src:url("../../Fredoka.ttf");font-weight:300 700}}
body{{margin:0;background:#fffaf2;width:1200px;padding:14px;box-sizing:border-box;display:grid;grid-template-columns:repeat(5,1fr);gap:14px;font-family:F}}
.card{{border-radius:30px;padding:10px 10px 14px;text-align:center;box-shadow:0 14px 30px rgba(60,30,90,.12)}}
img{{width:100%;display:block}} b{{font-size:30px;color:#3b2a63}}</style></head><body>{cards}</body></html>''', encoding='utf-8')
print('ok')
