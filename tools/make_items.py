"""Lesson art in the Little Lights style -> brand/kit/items/*.svg  (replaces emoji).
Run: tools/.venv/Scripts/python.exe tools/make_items.py

Animals follow the cast formula (chunky body, off-white face panel, glossy eyes, rosy cheeks).
Objects, planets and shapes are faceless, with the same soft shade + sheen.
"""
import math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from artlib import Art, mix, rrect, rpoly, star_pts, heart, SUN, SKY, MEADOW, CORAL, BLOSSOM, LAV, CREAM, INK, FACE  # noqa: E402

OUT = pathlib.Path(__file__).resolve().parent.parent / 'brand' / 'kit' / 'items'
OUT.mkdir(parents=True, exist_ok=True)
REG = {}


def item(name):
    def deco(fn):
        REG[name] = fn
        return fn
    return deco


# ---------------------------------------------------------------- generic animal builder
def critter(body, face_r=(70, 62), ears=None, extra_back=None, extra_front=None, legs=True, beak=False, belly=None, panel=True,
            head_y=170, body_ry=58, feet=None):
    a = Art(); a.ground(rx=90)
    if extra_back: extra_back(a)
    if ears: ears(a)
    if legs:
        fc = feet or mix(body, INK, .18)
        a.blob(166, 368, 26, 14, fc, hi=False); a.blob(234, 368, 26, 14, fc, hi=False)
    a.blob(200, 300, 70, body_ry, body)
    if belly: a.ell(200, 312, 40, 34, belly)
    a.blob(200, head_y, 90, 84, body)
    if panel:
        a.face(200, head_y + 6, face_r[0], face_r[1], beak=beak)
    if extra_front: extra_front(a)
    return a


@item('cow')
def cow():
    def back(a):
        a.blob(118, 122, 30, 16, '#F4EDE1', rot=-20, hi=False); a.blob(282, 122, 30, 16, '#F4EDE1', rot=20, hi=False)
        a.solid(rpoly([(150, 96), (140, 56), (168, 88)], 6), '#E9D9B8', off=(2, 2)); a.solid(rpoly([(250, 96), (260, 56), (232, 88)], 6), '#E9D9B8', off=(2, 2))

    def front(a):
        a.ell(150, 132, 22, 16, '#3A3F55', rot=-20); a.ell(262, 300, 22, 18, '#3A3F55'); a.ell(150, 290, 16, 14, '#3A3F55')
        a.blob(200, 224, 50, 26, '#FFC2D3', hi=False); a.ell(184, 224, 6, 8, '#E07A98'); a.ell(216, 224, 6, 8, '#E07A98')
    a = critter('#FFFFFF', face_r=(64, 54), extra_back=back, extra_front=front, feet='#3A3F55')
    return a


@item('dog')
def dog():
    def ears(a):
        a.blob(118, 176, 26, 52, '#8B5A3C', rot=18, hi=False); a.blob(282, 176, 26, 52, '#8B5A3C', rot=-18, hi=False)

    def front(a):
        a.ell(200, 196, 13, 9, INK)
    return critter('#E0A86A', ears=ears, extra_front=front, belly='#FBE3C3')


@item('cat')
def cat():
    def ears(a):
        a.solid(rpoly([(120, 140), (130, 66), (184, 108)], 12), '#FF9F5A', off=(3, 3)); a.solid(rpoly([(280, 140), (270, 66), (216, 108)], 12), '#FF9F5A', off=(3, 3))
        a.solid(rpoly([(136, 124), (140, 86), (168, 108)], 6), '#FFC2D3', off=(1, 1)); a.solid(rpoly([(264, 124), (260, 86), (232, 108)], 6), '#FFC2D3', off=(1, 1))

    def front(a):
        for sx in (-1, 1):
            for dy in (-6, 6):
                a.raw(f'<path d="M{200 + sx * 40} {206 + dy} l{sx * 40} {dy * .6}" stroke="#C97D45" stroke-width="3" stroke-linecap="round"/>')
        a.raw('<path d="M260 330 Q320 320 306 260" fill="none" stroke="#FF9F5A" stroke-width="16" stroke-linecap="round"/>')
    return critter('#FF9F5A', ears=ears, extra_front=front, belly='#FFE3C9')


@item('duck')
def duck():   # side-on body, round head with face panel, orange bill
    a = Art(); a.ground(rx=100)
    a.blob(176, 372, 26, 10, '#FF9A2A', hi=False); a.blob(232, 372, 26, 10, '#FF9A2A', hi=False)
    a.solid(rpoly([(300, 250), (350, 214), (334, 290)], 16), SUN, off=(3, 3))
    a.blob(214, 300, 112, 66, SUN)
    a.blob(232, 296, 54, 34, '#F2B21C', rot=-12, hi=False)
    a.blob(168, 178, 78, 74, SUN)
    a.face(168, 178, 56, 50, beak=True)
    return a


@item('sheep')
def sheep():
    a = Art(); a.ground(rx=90)
    a.raw('<rect x="164" y="320" width="26" height="58" rx="12" fill="#5A4A46"/><rect x="210" y="320" width="26" height="58" rx="12" fill="#5A4A46"/>')
    for x, y, r in [(200, 296, 60), (140, 288, 40), (260, 288, 40), (150, 252, 38), (250, 252, 38), (200, 330, 44)]:
        a.blob(x, y, r, r, '#FFFFFF', shade='#E8E0D2', hi=False)
    a.blob(124, 162, 30, 14, '#5A4A46', rot=22, hi=False); a.blob(276, 162, 30, 14, '#5A4A46', rot=-22, hi=False)
    a.blob(200, 172, 66, 66, '#5A4A46', hi=False)
    a.face(200, 178, 52, 48)
    for x, y, r in [(176, 112, 20), (224, 112, 20), (200, 100, 24)]:
        a.blob(x, y, r, r, '#FFFFFF', shade='#E8E0D2', hi=False)
    return a


@item('pig')
def pig():
    def ears(a):
        a.solid(rpoly([(124, 130), (128, 74), (176, 110)], 14), '#FF8FB1', off=(3, 3)); a.solid(rpoly([(276, 130), (272, 74), (224, 110)], 14), '#FF8FB1', off=(3, 3))

    def front(a):
        a.blob(200, 216, 30, 20, '#FF7AA2', hi=False); a.ell(190, 216, 5, 7, '#C9466E'); a.ell(210, 216, 5, 7, '#C9466E')
        a.raw('<path d="M268 300 q24 -6 18 -24 q-6 -14 -18 -4" fill="none" stroke="#FF8FB1" stroke-width="8" stroke-linecap="round"/>')
    return critter('#FFB3CB', ears=ears, extra_front=front)


@item('horse')
def horse():
    def back(a):
        for i in range(5):
            a.blob(150 + i * 25, 92 + abs(i - 2) * 8, 22, 26, '#7A4A2E', hi=False)
        a.solid(rpoly([(132, 128), (142, 76), (176, 112)], 10), '#B9773F', off=(2, 2)); a.solid(rpoly([(268, 128), (258, 76), (224, 112)], 10), '#B9773F', off=(2, 2))

    def front(a):
        a.blob(200, 226, 46, 26, '#E8B98C', hi=False); a.ell(186, 228, 5, 6, '#7A4A2E'); a.ell(214, 228, 5, 6, '#7A4A2E')
    return critter('#C98A4F', face_r=(62, 52), extra_back=back, extra_front=front, feet='#5A3A26')


@item('chicken')
def chicken():
    a = Art(); a.ground(rx=86)
    a.blob(176, 372, 20, 9, SUN, hi=False); a.blob(224, 372, 20, 9, SUN, hi=False)
    for x, y, r in [(182, 112, 14), (200, 102, 17), (218, 112, 14)]:
        a.blob(x, y, r, r, '#E5413A', hi=False)
    a.blob(286, 236, 20, 44, '#EFE6D8', rot=30, hi=False)
    a.blob(200, 252, 94, 108, '#FFFFFF', shade='#EADFCC')
    a.face(200, 196, 56, 48, beak=True); a.ell(200, 236, 6, 10, '#E5413A')
    a.blob(122, 270, 22, 46, '#EFE6D8', rot=18, hi=False); a.blob(278, 270, 22, 46, '#EFE6D8', rot=-18, hi=False)
    return a


@item('rooster')
def rooster():
    a = chicken()
    a.raw('<path d="M286 210 q40 -40 30 -90 M292 222 q52 -20 60 -70 M290 236 q50 4 70 -30" fill="none" stroke="#3E8A63" stroke-width="14" stroke-linecap="round"/>'
          '<path d="M288 214 q36 -34 26 -84" fill="none" stroke="#FF7A59" stroke-width="10" stroke-linecap="round"/>')
    return a


@item('lion')
def lion():
    a = Art(); a.ground(rx=90)
    a.blob(166, 370, 28, 14, SUN, hi=False); a.blob(234, 370, 28, 14, SUN, hi=False)
    a.blob(200, 306, 62, 58, SUN)
    for i in range(12):
        t = i / 12 * 2 * math.pi
        a.blob(round(200 + 72 * math.cos(t)), round(172 + 70 * math.sin(t)), 32, 32, '#F59E2B', hi=False, k=.08)
    a.blob(200, 174, 68, 66, FACE, shade='#F1E5D2', k=0, hi=False)
    a.raw('<path d="M190 186 Q200 181 210 186 Q206 195 200 197 Q194 195 190 186 Z" fill="#8A5A44"/>')
    a.face(200, 172, 68, 64, panel=False, mouth_dy=12)
    return a


@item('elephant')
def elephant():
    a = Art(); a.ground(rx=96)
    G = '#9FB3D6'
    a.blob(108, 172, 56, 58, G, hi=False); a.ell(114, 174, 36, 40, '#FFC2D3')
    a.blob(292, 172, 56, 58, G, hi=False); a.ell(286, 174, 36, 40, '#FFC2D3')
    a.blob(166, 366, 28, 16, G, hi=False); a.blob(234, 366, 28, 16, G, hi=False)
    a.blob(200, 304, 68, 60, G)
    a.blob(200, 170, 78, 74, G)
    a.face(200, 166, 54, 48)
    a.raw(f'<path d="M222 210 C230 240 250 246 262 232" fill="none" stroke="{G}" stroke-width="20" stroke-linecap="round"/>')
    return a


@item('owl')
def owl():
    a = Art(); a.ground(rx=86)
    B = '#B98656'
    a.solid(rpoly([(120, 160), (130, 76), (178, 128)], 12), B, off=(3, 3)); a.solid(rpoly([(280, 160), (270, 76), (222, 128)], 12), B, off=(3, 3))
    a.blob(176, 366, 18, 10, SUN, hi=False); a.blob(224, 366, 18, 10, SUN, hi=False)
    a.blob(200, 246, 92, 116, B)
    a.ell(200, 292, 52, 56, '#F4DDB8')
    a.blob(112, 266, 26, 60, '#966A40', rot=12, hi=False); a.blob(288, 266, 26, 60, '#966A40', rot=-12, hi=False)
    a.face(200, 184, 68, 52, beak=True)
    return a


@item('frog')
def frog():
    a = Art(); a.ground(rx=100)
    G = MEADOW
    a.blob(124, 362, 40, 18, G, hi=False); a.blob(276, 362, 40, 18, G, hi=False)
    a.blob(200, 290, 110, 78, G)
    a.ell(200, 312, 66, 46, '#CDEBA8')
    a.blob(138, 172, 42, 42, G); a.blob(262, 172, 42, 42, G)
    a.circ = None
    a.blob(138, 172, 30, 30, FACE, shade='#F1E5D2', k=0, hi=False); a.blob(262, 172, 30, 30, FACE, shade='#F1E5D2', k=0, hi=False)
    a.eye(138, 174, 13, 17); a.eye(262, 174, 13, 17)
    a.raw('<path d="M150 254 Q200 300 250 254" fill="none" stroke="#3E8A2E" stroke-width="7" stroke-linecap="round"/>')
    a.ell(132, 240, 16, 10, '#FF8FB1', extra=' opacity=".55"'); a.ell(268, 240, 16, 10, '#FF8FB1', extra=' opacity=".55"')
    return a


@item('bird')
def bird():
    a = Art(); a.ground(rx=70)
    a.blob(176, 366, 14, 8, '#FF9A2A', hi=False); a.blob(224, 366, 14, 8, '#FF9A2A', hi=False)
    a.blob(282, 270, 24, 46, '#3FA9DC', rot=40, hi=False)
    a.blob(200, 250, 104, 104, SKY)
    a.ell(200, 286, 56, 46, '#DFF4FC')
    a.blob(118, 264, 28, 48, '#3FA9DC', rot=24, hi=False)
    for x, y, rot in [(190, 142, -20), (206, 138, 18)]:
        a.blob(x, y, 8, 18, '#3FA9DC', rot=rot, hi=False)
    a.face(200, 220, 60, 50, beak=True)
    return a


@item('bee')
def bee():
    a = Art(); a.ground(rx=80)
    a.blob(140, 140, 48, 34, '#E6F6FD', rot=-30, hi=False); a.blob(260, 140, 48, 34, '#E6F6FD', rot=30, hi=False)
    cid = a.clip('<ellipse cx="200" cy="250" rx="118" ry="104"/>')
    a.blob(200, 250, 118, 104, SUN)
    a.raw(f'<g clip-path="url(#{cid})"><rect x="60" y="282" width="280" height="26" fill="{INK}"/><rect x="60" y="326" width="280" height="22" fill="{INK}"/></g>')
    a.face(200, 218, 64, 52)
    a.raw(f'<path d="M180 124 q-10 -30 -28 -36 M220 124 q10 -30 28 -36" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>'
          f'<circle cx="152" cy="86" r="8" fill="{INK}"/><circle cx="248" cy="86" r="8" fill="{INK}"/>')
    return a


@item('donkey')
def donkey():
    def ears(a):
        a.blob(156, 92, 22, 56, '#9FA9C9', rot=-12, hi=False); a.ell(158, 98, 10, 36, '#FFB3C7', rot=-12)
        a.blob(244, 92, 22, 56, '#9FA9C9', rot=12, hi=False); a.ell(242, 98, 10, 36, '#FFB3C7', rot=12)
    return critter('#9FA9C9', face_r=(60, 56), ears=ears, feet='#7A5A4C')


@item('monkey')
def monkey():
    def ears(a):
        a.blob(104, 178, 30, 30, '#A8703F', hi=False); a.ell(104, 178, 18, 18, '#F6D4AE')
        a.blob(296, 178, 30, 30, '#A8703F', hi=False); a.ell(296, 178, 18, 18, '#F6D4AE')

    def back(a):
        a.raw('<path d="M262 330 Q330 330 320 268 Q312 236 290 250" fill="none" stroke="#A8703F" stroke-width="14" stroke-linecap="round"/>')
    return critter('#A8703F', face_r=(66, 58), ears=ears, extra_back=back, belly='#F6D4AE')


@item('goat')
def goat():
    def back(a):
        a.raw('<path d="M160 104 q-30 -40 -10 -70 M240 104 q30 -40 10 -70" fill="none" stroke="#C9B89A" stroke-width="14" stroke-linecap="round"/>')
        a.blob(118, 156, 30, 14, '#EDE4D4', rot=20, hi=False); a.blob(282, 156, 30, 14, '#EDE4D4', rot=-20, hi=False)

    def front(a):
        a.solid(rpoly([(184, 252), (216, 252), (200, 296)], 8), '#EDE4D4', off=(2, 2))
    return critter('#FFFFFF', face_r=(62, 54), extra_back=back, extra_front=front, feet='#8A7A66')


# ---------------------------------------------------------------- fruit & food
def fruit(body, cx=200, cy=232, rx=110, ry=110, stem=True, leaf=MEADOW):
    a = Art(); a.ground(rx=90)
    if stem:
        a.raw(f'<path d="M{cx} {cy - ry + 10} q4 -36 26 -50" fill="none" stroke="#7A4A2E" stroke-width="12" stroke-linecap="round"/>')
        a.blob(cx + 48, cy - ry - 30, 34, 16, leaf, rot=-28, hi=False)
    a.blob(cx, cy, rx, ry, body)
    return a


@item('apple')
def apple():
    a = fruit('#F2453D')
    return a


@item('banana')
def banana():
    a = Art(); a.ground(rx=110)
    d = 'M80 150 C110 300 270 340 336 250 C346 236 330 222 318 232 C250 290 140 250 116 140 Z'
    a.solid(d, '#FFD84A', off=(6, 6), sheen=(170, 250, 50, 10, 30))
    a.raw('<path d="M74 152 l-10 -24" stroke="#7A5A2E" stroke-width="12" stroke-linecap="round"/>')
    return a


@item('orange')
def orange():
    a = fruit('#FF9A2A', stem=False)
    a.blob(214, 112, 30, 14, MEADOW, rot=-20, hi=False)
    for x, y in [(160, 200), (240, 190), (200, 270), (150, 260), (250, 262)]:
        a.ell(x, y, 3, 3, '#E07E10')
    return a


@item('grapes')
def grapes():
    a = Art(); a.ground(rx=80)
    a.raw('<path d="M200 96 q6 -30 30 -40" fill="none" stroke="#7A4A2E" stroke-width="10" stroke-linecap="round"/>')
    a.blob(244, 76, 30, 14, MEADOW, rot=-24, hi=False)
    for row, n in enumerate((4, 3, 2, 1)):
        for i in range(n):
            x = 200 + (i - (n - 1) / 2) * 52
            a.blob(round(x), 140 + row * 52, 30, 30, '#9B6BD8')
    return a


@item('strawberry')
def strawberry():
    a = Art(); a.ground(rx=80)
    a.solid('M200 360 C120 300 90 200 130 150 C160 120 240 120 270 150 C310 200 280 300 200 360 Z', '#F2453D', sheen=(160, 180, 26, 12))
    for x, y in [(160, 190), (200, 180), (240, 190), (180, 230), (220, 230), (200, 280), (164, 262), (236, 262)]:
        a.ell(x, y, 4, 7, '#FFE27A')
    a.solid(rpoly([(150, 140), (200, 110), (250, 140), (224, 156), (200, 136), (176, 156)], 10), MEADOW, off=(2, 3))
    return a


@item('watermelon')
def watermelon():
    a = Art(); a.ground(rx=120)
    a.solid('M60 170 A140 140 0 0 0 340 170 Z', MEADOW, off=(4, 4))
    a.solid('M78 170 A122 122 0 0 0 322 170 Z', '#F2F7E4', off=(2, 2))
    a.solid('M90 170 A110 110 0 0 0 310 170 Z', '#FF5A6E', off=(3, 3))
    for x, y in [(150, 200), (200, 220), (250, 200), (175, 250), (225, 250)]:
        a.ell(x, y, 6, 9, INK)
    return a


@item('pear')
def pear():
    a = Art(); a.ground(rx=80)
    a.raw('<path d="M200 100 q4 -30 22 -40" fill="none" stroke="#7A4A2E" stroke-width="10" stroke-linecap="round"/>')
    a.blob(232, 76, 26, 12, MEADOW, rot=-24, hi=False)
    a.blob(200, 160, 56, 62, '#B8D94A'); a.blob(200, 268, 96, 94, '#B8D94A')
    return a


@item('cherries')
def cherries():
    a = Art(); a.ground(rx=90)
    a.raw('<path d="M150 260 Q170 150 220 90 M260 270 Q240 160 220 90" fill="none" stroke="#5E8A2E" stroke-width="8" stroke-linecap="round"/>')
    a.blob(238, 86, 30, 12, MEADOW, rot=-30, hi=False)
    a.blob(144, 286, 58, 58, '#D9263B'); a.blob(262, 296, 58, 58, '#D9263B')
    return a


@item('lemon')
def lemon():
    a = Art(); a.ground(rx=100)
    a.solid('M60 230 C70 150 160 120 200 120 C240 120 330 150 340 230 C330 300 250 330 200 330 C150 330 70 300 60 230 Z', '#FFE04A', sheen=(140, 180, 36, 12))
    return a


@item('pineapple')
def pineapple():
    a = Art(); a.ground(rx=80)
    for i, rot in enumerate((-30, -10, 10, 30)):
        a.blob(180 + i * 13, 96, 14, 42, MEADOW, rot=rot, hi=False)
    cid = a.clip('<ellipse cx="200" cy="260" rx="88" ry="112"/>')
    a.blob(200, 260, 88, 112, '#FFC93C')
    a.raw(f'<g clip-path="url(#{cid})" stroke="#E0A11E" stroke-width="5">' + ''.join(f'<path d="M{80 + i * 40} 140 l160 240 M{320 - i * 40} 140 l-160 240"/>' for i in range(-2, 5)) + '</g>')
    return a


@item('cookie')
def cookie():
    a = Art(); a.ground(rx=100)
    a.blob(200, 230, 120, 118, '#E0A86A')
    for x, y, r in [(150, 190, 14), (230, 170, 12), (250, 250, 15), (170, 270, 13), (210, 220, 10)]:
        a.ell(x, y, r, r * .8, '#6E4229')
    return a


@item('bread')
def bread():
    a = Art(); a.ground(rx=110)
    a.solid(rrect(80, 160, 240, 180, 40), '#E8A85A')
    a.solid('M70 190 C70 110 330 110 330 190 C330 220 70 220 70 190 Z', '#F0BE76', sheen=(150, 150, 40, 12))
    return a


@item('carrot')
def carrot():
    a = Art(); a.ground(rx=60)
    for rot in (-24, 0, 24):
        a.blob(200 + rot, 100, 16, 46, MEADOW, rot=rot, hi=False)
    a.solid('M140 150 C150 136 250 136 260 150 L210 360 C206 372 194 372 190 360 Z', '#FF8A2A', sheen=(170, 190, 14, 30))
    return a


@item('milk')
def milk():
    a = Art(); a.ground(rx=80)
    a.solid(rrect(130, 140, 140, 220, 22), '#FFFFFF', shade='#DCE6F0', sheen=(160, 200, 14, 40))
    a.solid(rpoly([(130, 150), (160, 90), (240, 90), (270, 150)], 10), '#5EC8F2', off=(3, 3))
    a.solid(rrect(150, 210, 100, 80, 16), SKY, off=(2, 2))
    return a


# ---------------------------------------------------------------- vehicles
def wheel(a, x, y, r=30):
    a.blob(x, y, r, r, '#3A3F55', hi=False); a.ell(x, y, r * .42, r * .42, '#C9D1E6')


@item('car')
def car():
    a = Art(); a.ground(rx=140)
    a.solid('M70 300 C70 250 110 236 140 232 L170 170 C178 156 196 150 214 150 L262 150 C280 150 294 160 302 176 L328 232 C350 238 340 300 340 300 Z', CORAL, sheen=(150, 250, 40, 12))
    a.solid(rpoly([(180, 222), (198, 176), (246, 176), (246, 222)], 8), '#DDF2FC', off=(2, 2))
    a.solid(rpoly([(260, 222), (260, 176), (284, 176), (306, 222)], 8), '#DDF2FC', off=(2, 2))
    wheel(a, 130, 306); wheel(a, 286, 306)
    return a


@item('bus')
def bus():
    a = Art(); a.ground(rx=150)
    a.solid(rrect(56, 140, 290, 170, 30), SUN, sheen=(110, 170, 40, 10))
    for i in range(4):
        a.solid(rrect(76 + i * 64, 166, 50, 50, 10), '#DDF2FC', off=(2, 2))
    a.raw(f'<rect x="56" y="244" width="290" height="14" fill="{CORAL}"/>')
    wheel(a, 120, 312); wheel(a, 286, 312)
    return a


@item('train')
def train():
    a = Art(); a.ground(rx=150)
    a.solid(rrect(60, 200, 210, 110, 20), CORAL)
    a.solid(rrect(200, 120, 110, 190, 20), '#E5413A', sheen=(230, 150, 18, 30))
    a.solid(rrect(220, 144, 70, 56, 10), '#DDF2FC', off=(2, 2))
    a.solid(rrect(90, 150, 40, 54, 10), INK, off=(2, 2))
    a.raw(f'<circle cx="110" cy="134" r="16" fill="#E6EEF8"/><circle cx="130" cy="112" r="12" fill="#E6EEF8"/>')
    for x in (110, 190, 270):
        wheel(a, x, 316, 26)
    return a


@item('plane')
def plane():
    a = Art(); a.ground(rx=130)
    a.solid('M130 170 L270 170 L170 70 L150 70 Z', '#DCE6F0', off=(3, 3))
    a.solid('M60 220 C60 196 80 184 104 184 L320 184 C352 184 360 210 350 222 C340 240 300 248 280 248 L104 248 C80 248 60 240 60 220 Z', '#FFFFFF', shade='#DCE6F0', sheen=(140, 196, 40, 8))
    a.solid('M70 220 L40 150 L80 150 L110 196 Z', CORAL, off=(2, 2))
    for i in range(4):
        a.ell(170 + i * 34, 212, 10, 10, SKY)
    a.solid('M130 238 L250 238 L170 320 L150 320 Z', '#DCE6F0', off=(3, 3))
    return a


@item('boat')
def boat():
    a = Art(); a.ground(rx=140)
    a.raw('<rect x="196" y="80" width="10" height="190" rx="5" fill="#7A4A2E"/>')
    a.solid('M206 90 L300 250 L206 250 Z', '#FFFFFF', shade='#DCE6F0', off=(3, 3))
    a.solid('M196 120 L120 250 L196 250 Z', SUN, off=(3, 3))
    a.solid('M60 270 L340 270 C330 320 290 340 250 340 L150 340 C110 340 70 320 60 270 Z', SKY, sheen=(120, 290, 40, 8))
    return a


@item('bike')
def bike():
    a = Art(); a.ground(rx=140)
    for x in (110, 290):
        a.raw(f'<circle cx="{x}" cy="290" r="62" fill="none" stroke="#3A3F55" stroke-width="16"/><circle cx="{x}" cy="290" r="8" fill="#3A3F55"/>')
    a.raw(f'<path d="M110 290 L180 190 L260 190 L290 290 M180 190 L200 290 L260 190 M200 290 L110 290" fill="none" stroke="{MEADOW}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>'
          f'<path d="M168 178 h40 M260 190 l-8 -40 h28" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>')
    return a


@item('truck')
def truck():
    a = Art(); a.ground(rx=150)
    a.solid(rrect(50, 150, 200, 160, 20), SKY)
    a.solid(rrect(240, 196, 110, 114, 24), CORAL, sheen=(270, 214, 18, 8))
    a.solid(rrect(264, 214, 64, 46, 10), '#DDF2FC', off=(2, 2))
    wheel(a, 110, 314); wheel(a, 290, 314)
    return a


@item('helicopter')
def helicopter():
    a = Art(); a.ground(rx=110)
    a.raw(f'<rect x="80" y="86" width="240" height="12" rx="6" fill="{INK}"/><rect x="194" y="96" width="12" height="40" fill="{INK}"/>')
    a.solid('M250 220 L350 196 L352 220 L260 250 Z', CORAL, off=(2, 2))
    a.blob(190, 220, 100, 82, CORAL)
    a.blob(160, 206, 46, 40, '#DDF2FC', hi=False)
    a.raw(f'<path d="M110 320 h170 M140 300 v20 M250 300 v20" fill="none" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>')
    return a


@item('fire truck')
def firetruck():
    a = truck()
    a.raw(f'<rect x="60" y="130" width="180" height="16" rx="8" fill="#C9D1E6"/><rect x="290" y="176" width="30" height="20" rx="8" fill="#5EC8F2"/>')
    a.body = [b.replace(SKY, '#E5413A') for b in a.body]
    return a


@item('rocket')
def rocket():
    a = Art(); a.ground(rx=70)
    a.solid('M170 290 L230 290 L216 362 C210 376 190 376 184 362 Z', SUN, off=(2, 2))
    a.solid('M138 222 L92 312 L142 300 Z', CORAL, off=(2, 2)); a.solid('M262 222 L308 312 L258 300 Z', CORAL, off=(2, 2))
    a.solid('M200 52 C266 96 276 190 266 296 L134 296 C124 190 134 96 200 52 Z', '#F4F8FC', shade='#B9CBE0', off=(6, 6), sheen=(168, 140, 14, 40))
    a.solid('M200 52 C228 70 246 96 254 124 L146 124 C154 96 172 70 200 52 Z', CORAL, off=(3, 3))
    a.blob(200, 196, 34, 34, SKY); a.ell(200, 196, 22, 22, '#DDF2FC')
    return a


# ---------------------------------------------------------------- body parts (on a toddler face)
def kid_face(focus):
    a = Art()
    a.blob(200, 210, 150, 150, '#F6C9A6', shade='#E7AE86')
    a.blob(200, 120, 150, 80, '#6E4229', hi=False)
    a.blob(52, 214, 22, 30, '#F0B892', hi=False); a.blob(348, 214, 22, 30, '#F0B892', hi=False)
    a.eye(150, 200, 16, 22); a.eye(250, 200, 16, 22)
    a.ell(200, 244, 12, 9, '#E7A17E')
    a.raw('<path d="M166 282 Q200 312 234 282" fill="none" stroke="#C24A4A" stroke-width="8" stroke-linecap="round"/>')
    a.ell(120, 256, 20, 12, '#FF8FB1', extra=' opacity=".5"'); a.ell(280, 256, 20, 12, '#FF8FB1', extra=' opacity=".5"')
    spots = {'eyes': (200, 200, 120, 48), 'nose': (200, 244, 30, 28), 'mouth': (200, 290, 54, 30), 'ear': (348, 214, 36, 44)}
    x, y, rx, ry = spots[focus]
    a.raw(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="none" stroke="{SUN}" stroke-width="9" stroke-dasharray="2 16" stroke-linecap="round"/>')
    return a


for f in ('eyes', 'nose', 'mouth', 'ear'):
    REG[f] = (lambda ff: (lambda: kid_face(ff)))(f)


@item('hand')
def hand():
    a = Art()
    a.solid('M120 380 L120 220 C120 200 150 200 150 220 L150 120 C150 98 182 98 182 120 L182 100 C182 78 214 78 214 100 L214 116 C214 94 246 94 246 116 '
            'L246 150 C246 130 278 130 278 150 L278 280 C278 340 240 380 200 380 Z', '#F6C9A6', shade='#E7AE86', sheen=(170, 160, 12, 30))
    return a


@item('foot')
def foot():
    a = Art()
    a.blob(200, 250, 100, 120, '#F6C9A6', shade='#E7AE86')
    for x, y, r in [(130, 112, 26), (176, 96, 22), (214, 96, 19), (248, 106, 16), (276, 124, 14)]:
        a.blob(x, y, r, r, '#F6C9A6', shade='#E7AE86', hi=False)
    return a


@item('tooth')
def tooth():
    a = Art(); a.ground(rx=70)
    a.raw('<circle cx="200" cy="200" r="150" fill="#DFF4FC"/>')
    a.solid('M110 140 C110 90 170 80 200 110 C230 80 290 90 290 140 C290 220 270 330 246 330 C224 330 222 250 200 250 C178 250 176 330 154 330 C130 330 110 220 110 140 Z',
            '#FFFFFF', shade='#B9CBE0', off=(6, 7), sheen=(150, 130, 20, 10))
    a.face(200, 176, 60, 50, panel=False, brows=False)
    return a


@item('arm')
def arm():   # a flexing arm: "strong arms!"
    a = Art()
    a.solid('M60 330 L60 250 C60 230 80 220 110 220 L190 220 C196 170 210 120 250 100 C290 80 330 100 330 140 C330 170 300 180 280 176 '
            'C262 172 250 186 250 210 C250 290 210 340 150 340 L80 340 C66 340 60 336 60 330 Z', '#F6C9A6', shade='#E0A27A', sheen=(250, 120, 24, 10))
    a.raw('<path d="M210 230 Q236 196 266 214" fill="none" stroke="#E0A27A" stroke-width="7" stroke-linecap="round"/>')
    a.raw(f'<rect x="40" y="216" width="40" height="128" rx="16" fill="{SKY}"/>')
    return a


# ---------------------------------------------------------------- sky & space
def planet(body, r, bands=None, ring=None, spots=None, glow=None):
    a = Art()
    if glow:
        a.raw(f'<circle cx="200" cy="200" r="{r + 40}" fill="{glow}" opacity=".35"/><circle cx="200" cy="200" r="{r + 20}" fill="{glow}" opacity=".35"/>')
    if ring:
        a.raw(f'<ellipse cx="200" cy="200" rx="{r * 1.8}" ry="{r * .5}" fill="none" stroke="{ring}" stroke-width="{r * .22:.0f}" transform="rotate(-18 200 200)"/>')
    cid = a.clip(f'<circle cx="200" cy="200" r="{r}"/>')
    a.blob(200, 200, r, r, body)
    if bands:
        a.raw(f'<g clip-path="url(#{cid})" opacity=".75">' + ''.join(f'<rect x="0" y="{200 + dy * r:.0f}" width="400" height="{h * r:.0f}" fill="{c}"/>' for dy, h, c in bands) + '</g>')
    if spots:
        a.raw(f'<g clip-path="url(#{cid})">' + ''.join(f'<ellipse cx="{200 + dx * r:.0f}" cy="{200 + dy * r:.0f}" rx="{rr * r:.0f}" ry="{rr * r * .8:.0f}" fill="{c}"/>' for dx, dy, rr, c in spots) + '</g>')
        a.raw(f'<g clip-path="url(#{cid})"><circle cx="{200 + r * .45:.0f}" cy="{200 + r * .5:.0f}" r="{r}" fill="{INK}" opacity=".12"/></g>')
    if ring:   # front half of the ring over the planet
        a.raw(f'<path d="M{200 - r * 1.8:.0f} 200 A{r * 1.8:.0f} {r * .5:.0f} 0 0 0 {200 + r * 1.8:.0f} 200" fill="none" stroke="{ring}" stroke-width="{r * .22:.0f}" transform="rotate(-18 200 200)"/>')
    return a


@item('sun')
def sun_():
    a = Art()
    for i in range(12):
        t = math.radians(i * 30)
        a.raw(f'<path d="M{200 + 120 * math.cos(t):.0f} {200 + 120 * math.sin(t):.0f} L{200 + 170 * math.cos(t):.0f} {200 + 170 * math.sin(t):.0f}" stroke="{SUN}" stroke-width="22" stroke-linecap="round"/>')
    a.blob(200, 200, 106, 106, '#FFD24A', shade='#F5A623')
    a.face(200, 206, 70, 64, panel=False, brows=False)
    return a


@item('moon')
def moon_():
    a = Art()
    a.raw('<circle cx="200" cy="200" r="150" fill="#FFF1B8" opacity=".35"/>')
    a.solid('M240 64 A140 140 0 1 0 336 260 A110 110 0 1 1 240 64 Z', '#FFE9A0', shade='#F2C94C', sheen=(130, 160, 18, 40, 20))
    a.raw('<path d="M150 210 Q166 196 182 210" fill="none" stroke="#232A45" stroke-width="7" stroke-linecap="round"/>'
          '<path d="M162 250 Q180 268 200 254" fill="none" stroke="#E8473F" stroke-width="6" stroke-linecap="round"/><ellipse cx="146" cy="240" rx="14" ry="8" fill="#FF8FB1" opacity=".55"/>')
    return a


@item('star')
def star_():
    a = Art()
    a.solid(rpoly(star_pts(200, 210, 170, 76), 26), SUN, shade='#F0A21A', sheen=(150, 150, 26, 10))
    a.face(200, 224, 58, 50, panel=False, brows=False)
    return a


@item('earth')
def earth():
    return planet('#4FA8E8', 120, spots=[(-.35, -.3, .42, MEADOW), (.45, .1, .36, MEADOW), (-.1, .55, .3, MEADOW), (.1, -.82, .28, '#FFFFFF')])


@item('mercury')
def mercury():
    return planet('#B7A89A', 70, spots=[(-.3, -.2, .2, '#9C8C7E'), (.35, .3, .16, '#9C8C7E'), (.1, -.5, .1, '#9C8C7E')])


@item('venus')
def venus():
    return planet('#F2C46D', 100, bands=[(-.5, .18, '#E9A94A'), (.1, .22, '#F7D795'), (.5, .16, '#E9A94A')])


@item('mars')
def mars():
    return planet('#E8613F', 86, spots=[(-.3, -.1, .3, '#C94A2E'), (.35, .35, .22, '#C94A2E'), (.0, -.85, .3, '#FFFFFF')])


@item('jupiter')
def jupiter():
    return planet('#E8B98A', 150, bands=[(-.7, .16, '#C98A5A'), (-.35, .2, '#F2D6B2'), (0, .18, '#C98A5A'), (.35, .2, '#F2D6B2'), (.66, .14, '#C98A5A')],
                  spots=[(.35, .22, .16, '#E07A4F')])


@item('saturn')
def saturn():
    return planet('#F2D38A', 96, bands=[(-.4, .18, '#E0B860'), (.2, .2, '#E0B860')], ring='#D9B26A')


@item('uranus')
def uranus():
    a = planet('#8EE0E8', 96, bands=[(-.2, .14, '#B8EEF2')])
    a.raw('<ellipse cx="200" cy="200" rx="42" ry="150" fill="none" stroke="#C9F2F5" stroke-width="10" transform="rotate(-12 200 200)" opacity=".8"/>')
    return a


@item('neptune')
def neptune():
    return planet('#4A6FE0', 96, bands=[(-.3, .16, '#6E8FF0'), (.3, .14, '#3A5AC9')], spots=[(.3, .1, .16, '#2E46A8')])


@item('rainbow')
def rainbow():
    a = Art()
    for i, c in enumerate([CORAL, SUN, MEADOW, SKY, LAV]):
        r = 170 - i * 26
        a.raw(f'<path d="M{200 - r} 300 A{r} {r} 0 0 1 {200 + r} 300" fill="none" stroke="{c}" stroke-width="28" stroke-linecap="round"/>')
    for x in (40, 360):
        for dx, dy, r in [(0, 0, 34), (-26, 10, 24), (26, 10, 26)]:
            a.blob(x + dx, 300 + dy, r, r, '#FFFFFF', shade='#DDF2FC', hi=False)
    return a


@item('cloud')
def cloud_():
    a = Art()
    a.raw('<circle cx="200" cy="200" r="170" fill="#BFE6F8"/>')
    for dx, dy, r in [(0, 0, 80), (-80, 30, 56), (84, 26, 62), (-140, 60, 38), (144, 60, 40)]:
        a.blob(200 + dx, 200 + dy, r, r, '#FFFFFF', shade='#C9E4F5', k=0, hi=False)
    a.face(200, 220, 64, 50, panel=False, brows=False)
    return a


# ---------------------------------------------------------------- shapes (Dusty)
SHAPES = {
    'circle': (CORAL, lambda: '<circle cx="200" cy="200" r="130"/>'),
    'square': (SKY, lambda: f'<path d="{rrect(80, 80, 240, 240, 34)}"/>'),
    'triangle': (SUN, lambda: f'<path d="{rpoly([(200, 64), (340, 320), (60, 320)], 30)}"/>'),
    'star shape': (LAV, lambda: f'<path d="{rpoly(star_pts(200, 212, 160, 72), 20)}"/>'),
    'heart': (BLOSSOM, lambda: f'<path d="{heart(200, 190, 1.75)}"/>'),
    'rectangle': (MEADOW, lambda: f'<path d="{rrect(50, 120, 300, 170, 30)}"/>'),
    'oval': ('#FF9A2A', lambda: '<ellipse cx="200" cy="200" rx="150" ry="104"/>'),
    'diamond': ('#4FA37A', lambda: f'<path d="{rpoly([(200, 50), (330, 200), (200, 350), (70, 200)], 26)}"/>'),
}


def shape_art(name, outline=False):
    col, geom = SHAPES[name]
    a = Art()
    g = geom()
    if outline:   # the slot to drop the shape into
        a.raw(g.replace('/>', ' fill="#EDE6D8" stroke="#D6CCB8" stroke-width="10" stroke-dasharray="20 14"/>'))
        return a
    d = g
    a.raw(d.replace('/>', f' fill="{mix(col, INK, .14)}" transform="translate(6 8)"/>'))
    a.raw(d.replace('/>', f' fill="{col}"/>'))
    a.raw('<ellipse cx="150" cy="140" rx="34" ry="12" fill="#fff" opacity=".42" transform="rotate(-30 150 140)"/>')
    return a


for n in SHAPES:
    REG[n] = (lambda nn: (lambda: shape_art(nn)))(n)
    REG[n + '-slot'] = (lambda nn: (lambda: shape_art(nn, True)))(n)


# ---------------------------------------------------------------- music (Leo)
@item('drum')
def drum():
    a = Art(); a.ground(rx=110)
    a.solid(rrect(90, 170, 220, 160, 30), CORAL, sheen=(130, 200, 20, 40))
    a.raw(f'<path d="M90 200 L140 330 L200 200 L260 330 L310 200" fill="none" stroke="{SUN}" stroke-width="10" stroke-linejoin="round"/>')
    a.blob(200, 170, 112, 34, '#FFF7EA', shade='#E8DCC6', hi=False)
    a.raw(f'<path d="M110 110 L180 160 M290 110 L220 160" stroke="#8B5A3C" stroke-width="12" stroke-linecap="round"/><circle cx="104" cy="106" r="16" fill="{SUN}"/><circle cx="296" cy="106" r="16" fill="{SUN}"/>')
    return a


@item('bell')
def bell():
    a = Art(); a.ground(rx=80)
    a.solid('M200 70 C270 70 290 150 290 230 C290 270 320 290 330 310 L70 310 C80 290 110 270 110 230 C110 150 130 70 200 70 Z', SUN, shade='#E0A11E', sheen=(160, 140, 18, 40, -10))
    a.blob(200, 330, 30, 30, '#E0A11E', hi=False)
    a.raw('<rect x="184" y="44" width="32" height="34" rx="12" fill="#E0A11E"/>')
    return a


@item('xylophone')
def xylophone():
    a = Art(); a.ground(rx=150)
    cols = [CORAL, '#FF9A2A', SUN, MEADOW, SKY, LAV]
    for i, c in enumerate(cols):
        h = 220 - i * 22
        a.solid(rrect(60 + i * 48, 200 - h / 2, 40, h, 14), c, off=(3, 4))
    a.raw(f'<path d="M50 140 L340 160 M50 270 L340 250" stroke="#8B5A3C" stroke-width="10" stroke-linecap="round"/>')
    return a


@item('shaker')
def shaker():   # maraca
    a = Art(); a.ground(rx=80)
    a.solid(rrect(184, 236, 32, 140, 14), '#8B5A3C', off=(3, 3))
    cid = a.clip('<ellipse cx="200" cy="160" rx="104" ry="116"/>')
    a.blob(200, 160, 104, 116, CORAL)
    a.raw(f'<g clip-path="url(#{cid})"><path d="M96 130 Q200 170 304 130 L304 150 Q200 190 96 150 Z" fill="{SUN}"/>'
          f'<path d="M96 196 Q200 236 304 196 L304 216 Q200 256 96 216 Z" fill="{MEADOW}"/></g>')
    for sx in (-1, 1):
        a.raw(f'<path d="M{200 + sx * 130} 120 q{sx * 18} 40 0 80" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round" opacity=".5"/>')
    return a


# ---------------------------------------------------------------- big & small, misc
@item('ball')
def ball():
    a = Art(); a.ground(rx=100)
    cid = a.clip('<circle cx="200" cy="210" r="140"/>')
    a.blob(200, 210, 140, 140, SKY)
    a.raw(f'<g clip-path="url(#{cid})"><rect x="0" y="150" width="400" height="44" fill="{CORAL}"/><rect x="0" y="230" width="400" height="44" fill="{SUN}"/></g>')
    return a


@item('flower')
def flower():
    a = Art(); a.ground(rx=60)
    a.raw(f'<path d="M200 220 C200 280 200 330 200 370" stroke="{MEADOW}" stroke-width="14" stroke-linecap="round"/>')
    a.blob(240, 310, 36, 16, MEADOW, rot=-30, hi=False)
    for i in range(6):
        t = math.radians(i * 60 - 90)
        a.blob(round(200 + 60 * math.cos(t)), round(160 + 60 * math.sin(t)), 46, 46, BLOSSOM, hi=False)
    a.blob(200, 160, 48, 48, SUN)
    return a


@item('fish')
def fish():
    a = Art(); a.ground(rx=110)
    a.solid(rpoly([(290, 210), (370, 140), (370, 280)], 20), '#FF9A2A', off=(3, 3))
    a.blob(190, 210, 130, 96, '#FF9A2A')
    a.eye(120, 190, 13, 17); a.ell(140, 230, 16, 9, '#FF8FB1', extra=' opacity=".55"')
    a.raw('<path d="M96 236 Q112 250 128 238" fill="none" stroke="#E8473F" stroke-width="5" stroke-linecap="round"/>')
    return a


@item('balloon')
def balloon():
    a = Art(); a.ground(rx=50)
    a.raw(f'<path d="M200 300 q-20 30 6 50 q20 20 -6 40" fill="none" stroke="{INK}" stroke-width="4" opacity=".6"/>')
    a.blob(200, 170, 112, 132, '#F2453D')
    a.solid(rpoly([(186, 300), (214, 300), (200, 318)], 4), '#C9362F', off=(1, 1))
    return a


@item('heart-item')
def heart_item():
    a = Art(); a.ground(rx=90)
    a.solid(heart(200, 190, 1.75), BLOSSOM, sheen=(130, 130, 30, 12))
    return a


@item('candle')
def candle():
    a = Art(); a.ground(rx=60)
    a.solid(rrect(150, 170, 100, 200, 24), '#FFF7EA', shade='#E8DCC6', sheen=(170, 200, 10, 30))
    a.raw('<path d="M200 70 C214 100 236 118 236 140 A36 36 0 0 1 164 140 C164 118 186 100 200 70 Z" fill="#FFC93C"/>'
          '<path d="M200 106 C206 120 216 128 216 140 A16 16 0 0 1 184 140 C184 128 194 120 200 106 Z" fill="#FFE49A"/>')
    return a


for name, fn in REG.items():
    fn().save(OUT / f'{name.replace(" ", "-")}.svg')
print(len(REG), 'items ->', OUT)
