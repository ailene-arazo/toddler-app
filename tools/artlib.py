"""Shared drawing kit for Little Lights art (brand/Little_Lights_Brand_Kit.pdf).
Flat vector concept style: every form gets a soft bottom-right shade and a small top-left sheen.
Characters/animals: off-white face panel, glossy oval eyes, rosy cheeks, open happy mouth (birds: beak).
Objects (fruit, planets, vehicles...) are faceless.
"""
import math

SUN, SKY, MEADOW, CORAL, BLOSSOM, LAV, CREAM, INK = '#FFC93C', '#5EC8F2', '#6CC04A', '#FF7A59', '#FF8FB1', '#A98BEA', '#FFF7EA', '#2E3A59'
FACE, EYE, MOUTH, TONGUE, CHEEK, BEAK = '#FFFBF3', '#232A45', '#E8473F', '#FF95A8', '#FF8FB1', '#FFB52E'

# expression -> (eyes, mouth, brows, eye scale)
EXPR = {
    'happy': ('open', 'open', 'normal', 1.0), 'giggle': ('wink', 'open', 'normal', 1.0), 'wonder': ('open', 'o', 'up', 1.1),
    'pray': ('closed', 'smile', None, 1.0), 'sleepy': ('closed', 'smile', None, 1.0), 'calm': ('closed', 'smile', None, 1.0),
    'sad': ('open', 'frown', 'sad', .95), 'scared': ('open', 'o', 'up', 1.18), 'brave': ('open', 'grin', 'normal', 1.0),
}


def mix(h, o, t):
    a = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; b = [int(o[i:i + 2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return (f'M{x + r} {y} H{x + w - r} A{r} {r} 0 0 1 {x + w} {y + r} V{y + h - r} A{r} {r} 0 0 1 {x + w - r} {y + h} '
            f'H{x + r} A{r} {r} 0 0 1 {x} {y + h - r} V{y + r} A{r} {r} 0 0 1 {x + r} {y} Z')


def rpoly(pts, r):
    """Polygon with rounded corners."""
    d, n = [], len(pts)

    def towards(a, b, dist):
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; t = min(dist, L / 2) / L
        return a[0] + dx * t, a[1] + dy * t
    for i in range(n):
        p0, p1, p2 = pts[i - 1], pts[i], pts[(i + 1) % n]
        a, b = towards(p1, p0, r), towards(p1, p2, r)
        d.append(('M' if i == 0 else 'L') + f'{a[0]:.1f} {a[1]:.1f} Q{p1[0]:.1f} {p1[1]:.1f} {b[0]:.1f} {b[1]:.1f}')
    return ' '.join(d) + ' Z'


def star_pts(cx, cy, R, r, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n); rad = R if i % 2 == 0 else r
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    return pts


def heart(cx, cy, s):
    return (f'M{cx} {cy + 70 * s} C{cx - 30 * s} {cy + 46 * s} {cx - 82 * s} {cy + 14 * s} {cx - 82 * s} {cy - 26 * s} '
            f'C{cx - 82 * s} {cy - 62 * s} {cx - 40 * s} {cy - 80 * s} {cx} {cy - 42 * s} '
            f'C{cx + 40 * s} {cy - 80 * s} {cx + 82 * s} {cy - 62 * s} {cx + 82 * s} {cy - 26 * s} '
            f'C{cx + 82 * s} {cy + 14 * s} {cx + 30 * s} {cy + 46 * s} {cx} {cy + 70 * s} Z')


class Art:
    def __init__(self):
        self.defs, self.body, self.n = [], [], 0

    def nid(self):
        self.n += 1
        return f'k{self.n}'

    def clip(self, inner):
        cid = self.nid(); self.defs.append(f'<clipPath id="{cid}">{inner}</clipPath>'); return cid

    def blob(self, cx, cy, rx, ry, fill, rot=0, shade=None, k=.1, hi=True):
        """Ellipse with a soft bottom-right shade crescent and a small top-left sheen."""
        shade = shade or mix(fill, INK, k)
        tf = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        cid = self.clip(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"{tf}/>')
        m = min(rx, ry)
        g = (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{shade}"/>'
             f'<ellipse cx="{cx - m * .07:.1f}" cy="{cy - m * .09:.1f}" rx="{rx * .97:.1f}" ry="{ry * .965:.1f}" fill="{fill}"/>')
        if hi and m > 22:
            hx, hy = cx - rx * .42, cy - ry * .5
            g += f'<ellipse cx="{hx:.1f}" cy="{hy:.1f}" rx="{rx * .2:.1f}" ry="{ry * .09:.1f}" fill="#fff" opacity=".42" transform="rotate(-32 {hx:.1f} {hy:.1f})"/>'
        self.body.append(f'<g clip-path="url(#{cid})"><g{tf}>{g}</g></g>')

    def solid(self, d, fill, shade=None, k=.12, off=(5, 6), sheen=None, extra=''):
        """Any path, with the same shade-rim treatment. sheen=(cx, cy, rx, ry, rot)."""
        shade = shade or mix(fill, INK, k)
        cid = self.clip(f'<path d="{d}"/>')
        g = f'<path d="{d}" fill="{shade}"/><path d="{d}" fill="{fill}" transform="translate({-off[0]} {-off[1]})"/>'
        if sheen:
            sx, sy, srx, sry, sr = (list(sheen) + [-30])[:5]
            g += f'<ellipse cx="{sx}" cy="{sy}" rx="{srx}" ry="{sry}" fill="#fff" opacity=".42" transform="rotate({sr} {sx} {sy})"/>'
        self.body.append(f'<g clip-path="url(#{cid})"{extra}>{g}</g>')
        return cid

    def ell(self, cx, cy, rx, ry, fill, rot=0, extra=''):
        tf = f' transform="rotate({rot} {cx} {cy})"' if rot else ''
        self.body.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}"{tf}{extra}/>')

    def raw(self, s):
        self.body.append(s)

    def ground(self, cx=200, cy=384, rx=96):
        self.body.insert(0, f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="12" fill="{INK}" opacity=".14"/>')

    def eye(self, x, y, erx, ery):
        self.raw(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{erx:.1f}" ry="{ery:.1f}" fill="{EYE}"/>'
                 f'<circle cx="{x - erx * .3:.1f}" cy="{y - ery * .42:.1f}" r="{erx * .4:.1f}" fill="#fff"/>')

    def face(self, cx, cy, rx, ry, expr='happy', beak=False, panel=True, brows=True, mouth_dy=0, eye_scale=1.0, teeth=True, mouth=None):
        eyes, mth, brow, es = EXPR[expr]
        mth = mouth or mth
        if panel:
            self.blob(cx, cy, rx, ry, FACE, shade='#F1E5D2', k=0, hi=False)
        ey, sp = cy - ry * .1, rx * .4
        erx, ery = rx * .125 * eye_scale * es, rx * .175 * eye_scale * es
        pos = []
        for sx in (-1, 1):
            x = cx + sx * sp
            pos.append((x, ey, erx, ery))
            wink = eyes == 'wink' and sx == 1
            if eyes == 'open' or (eyes == 'wink' and not wink):
                self.eye(x, ey, erx, ery)
            else:
                self.raw(f'<path d="M{x - erx * 1.15:.1f} {ey + ery * .15:.1f} Q{x:.1f} {ey - ery * .95:.1f} {x + erx * 1.15:.1f} {ey + ery * .15:.1f}" '
                         f'fill="none" stroke="{EYE}" stroke-width="{max(3.5, erx * .5):.1f}" stroke-linecap="round"/>')
            if brows and brow:
                lift = {'normal': 0, 'up': ery * .55, 'sad': 0}[brow]
                if brow == 'sad':   # inner end raised: worried but still gentle
                    ix, ox = x - sx * erx * 1.1, x + sx * erx * 1.1
                    self.raw(f'<path d="M{ox:.1f} {ey - ery * 1.6:.1f} Q{x:.1f} {ey - ery * 1.75:.1f} {ix:.1f} {ey - ery * 2.15:.1f}" '
                             f'fill="none" stroke="{EYE}" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>')
                else:
                    self.raw(f'<path d="M{x - erx * 1.15:.1f} {ey - ery * 1.7 - lift:.1f} Q{x:.1f} {ey - ery * 2.25 - lift:.1f} {x + erx * 1.15:.1f} {ey - ery * 1.7 - lift:.1f}" '
                             f'fill="none" stroke="{EYE}" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>')
            self.raw(f'<ellipse cx="{cx + sx * rx * .66:.1f}" cy="{ey + ery * 1.45:.1f}" rx="{erx * 1.3:.1f}" ry="{erx * .78:.1f}" fill="{CHEEK}" opacity=".55"/>')
        my = ey + ery * 1.55 + mouth_dy
        if beak:
            w, h = rx * .15, rx * .2
            by = ey + ery * .95 + mouth_dy
            self.raw(f'<path d="M{cx - w:.1f} {by:.1f} Q{cx:.1f} {by - h * .35:.1f} {cx + w:.1f} {by:.1f} Q{cx + w * .2:.1f} {by + h:.1f} {cx:.1f} {by + h * 1.05:.1f} '
                     f'Q{cx - w * .2:.1f} {by + h:.1f} {cx - w:.1f} {by:.1f} Z" fill="{BEAK}"/>')
            if mth in ('open', 'grin'):
                self.raw(f'<path d="M{cx - w * .55:.1f} {by + h * .45:.1f} Q{cx:.1f} {by + h * .62:.1f} {cx + w * .55:.1f} {by + h * .45:.1f}" fill="none" stroke="#C97A12" stroke-width="2" stroke-linecap="round" opacity=".7"/>')
        elif mth == 'open':
            w, h = rx * .25, rx * .27
            cid = self.nid()
            d = (f'M{cx - w:.1f} {my:.1f} Q{cx:.1f} {my + w * .12:.1f} {cx + w:.1f} {my:.1f} '
                 f'C{cx + w * .92:.1f} {my + h * 1.25:.1f} {cx - w * .92:.1f} {my + h * 1.25:.1f} {cx - w:.1f} {my:.1f} Z')
            self.defs.append(f'<clipPath id="{cid}"><path d="{d}"/></clipPath>')
            t = (f'<rect x="{cx - w * .3:.1f}" y="{my - 1:.1f}" width="{w * .28:.1f}" height="{h * .3:.1f}" rx="2" fill="#fff"/>'
                 f'<rect x="{cx + w * .02:.1f}" y="{my - 1:.1f}" width="{w * .28:.1f}" height="{h * .3:.1f}" rx="2" fill="#fff"/>') if teeth else ''
            self.raw(f'<path d="{d}" fill="{MOUTH}"/><g clip-path="url(#{cid})"><ellipse cx="{cx:.1f}" cy="{my + h * 1.05:.1f}" rx="{w * .62:.1f}" ry="{h * .52:.1f}" fill="{TONGUE}"/>{t}</g>')
        elif mth in ('smile', 'grin'):
            w = rx * (.2 if mth == 'smile' else .28)
            self.raw(f'<path d="M{cx - w:.1f} {my:.1f} Q{cx:.1f} {my + w * (.85 if mth == "smile" else .7):.1f} {cx + w:.1f} {my:.1f}" fill="none" stroke="{MOUTH}" stroke-width="{4.5 if mth == "smile" else 6}" stroke-linecap="round"/>')
        elif mth == 'frown':
            w = rx * .17
            self.raw(f'<path d="M{cx - w:.1f} {my + 8:.1f} Q{cx:.1f} {my - w * .4:.1f} {cx + w:.1f} {my + 8:.1f}" fill="none" stroke="{MOUTH}" stroke-width="4.5" stroke-linecap="round"/>')
        elif mth == 'o':
            self.raw(f'<ellipse cx="{cx}" cy="{my + 4:.1f}" rx="{rx * .09:.1f}" ry="{rx * .12:.1f}" fill="{MOUTH}"/>')
        return pos

    def zzz(self, x, y):
        for i, s in enumerate((1.0, .8, .6)):
            xx, yy, w = x + i * 22, y - i * 26, 16 * s
            self.raw(f'<path d="M{xx} {yy} h{w} l{-w} {w} h{w}" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>')

    def svg(self, w=400, h=400):
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}"><defs>{"".join(self.defs)}</defs>{"".join(self.body)}</svg>'

    def save(self, path, w=400, h=400):
        path.write_text(self.svg(w, h), encoding='utf-8')
