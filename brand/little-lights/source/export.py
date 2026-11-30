"""Export the Little Lights cast exactly as drawn in the brand kit.
Outputs tightly-cropped transparent PNG (3 sizes), vector SVG and PDF for every character/expression."""
import sys, os, json, subprocess, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import art
from art import *
import kit
from reportlab.pdfgen import canvas
from PIL import Image

OUT = sys.argv[1]
TMP = '/tmp/llx'; shutil.rmtree(TMP, ignore_errors=True); os.makedirs(TMP)
PAD = 4  # pt of breathing room around each figure

EXPR = {
    'happy':  {},
    'giggle': dict(wink=True, teeth=True),
    'wonder': dict(mouth='o', teeth=False),
    'calm':   dict(mouth='soft', teeth=False),
    'pray':   dict(closed=True, mouth='soft', teeth=False),
    'sleepy': dict(closed=True, mouth='soft', teeth=False, brows=False),
    'sad':    dict(mouth='frown', teeth=False, tilt=1.6),
    'scared': dict(mouth='o', teeth=False, tilt=2.2),
    'brave':  dict(teeth=True, tilt=-0.9),
}

CAST = {
    'pip':    ('Pip the Lamb', lambda c: pip(c, 0, 0, 100)),
    'dovey':  ('Dovey the Dove', lambda c: dovey(c, 0, 0, 100, fly=0)),
    'leo':    ('Leo the Lion', lambda c: leo(c, 0, 0, 100)),
    'dusty':  ('Dusty the Donkey', lambda c: dusty(c, 0, 0, 100)),
    'ellie':  ('Ellie the Elephant', lambda c: ellie(c, 0, 0, 100)),
    'hoot':   ('Professor Hoot the Owl', lambda c: hoot(c, 0, 0, 100)),
    'hettie': ('Mama Hettie the Hen', lambda c: hen(c, 0, 0, 100)),
    'sunny':  ('Sunny the Chick', lambda c: chick(c, 0, 0, 100)),
}
EXTRAS = {
    'cast/group/hettie-and-peeps': ('Mama Hettie with Sunny and Dot', lambda c: hen(c, 0, 0, 100, chicks=True)),
    'cast/group/lineup': ('Full cast lineup', None),
    'faith/jesus-good-shepherd': ('Jesus the Good Shepherd holding Pip', lambda c: jesus(c, 0, 0, 100, pose='hold', glow=False)),
    'faith/jesus-welcome': ('Jesus with open, welcoming arms', lambda c: jesus(c, 0, 0, 100, pose='welcome', glow=False)),
    'faith/jesus-good-shepherd-glow': ('Jesus holding Pip, with soft light', lambda c: jesus(c, 0, 0, 100, pose='hold', glow=True)),
    'faith/holy-spirit-dove': ('Holy Spirit dove of light (no face, symbol)', lambda c: light_dove(c, 0, 0, 100, glow=False)),
    'logo/mark': ('Flame-with-heart mark', lambda c: kit.mark(c, 0, 0, 100, glow=False)),
    'logo/mark-glow': ('Mark with glow', lambda c: kit.mark(c, 0, 0, 100, glow=True)),
    'logo/lockup': ('Logo lockup with tagline', lambda c: kit.lockup(c, 0, 0, 60)),
    'logo/wordmark': ('Wordmark', lambda c: kit.wordmark(c, 0, 0, 60, anchor='c')),
    'logo/wordmark-white': ('Wordmark, white', lambda c: kit.wordmark(c, 0, 0, 60, white, anchor='c')),
    'logo/app-icon': ('App icon (square, rounded)', lambda c: kit.app_icon(c, 0, 0, 100)),
}


def lineup(c):
    xs = [0, 95, 190, 290, 392, 490, 590]
    hoot(c, xs[0], 0, 100); ellie(c, xs[1], 0, 100); leo(c, xs[2], 0, 100)
    pip(c, xs[3], 0, 118); dusty(c, xs[4], 0, 100); hen(c, xs[5], 0, 100, chicks=True)
    dovey(c, xs[6] + 20, 40, 90, fly=0)


EXTRAS['cast/group/lineup'] = ('Full cast lineup', lineup)


def draw_on(path, fn, w, h, ox, oy):
    c = canvas.Canvas(path, pagesize=(w, h))
    c.translate(ox, oy); fn(c); c.save()


def bbox(fn):
    """Find the true drawn bounds by rasterising on a big transparent page."""
    S, O = 1600, 800
    p = TMP + '/bb.pdf'
    draw_on(p, fn, S, S, O, O)
    subprocess.run(['pdftocairo', '-png', '-transp', '-r', '72', '-singlefile', p, TMP + '/bb'], check=True)
    im = Image.open(TMP + '/bb.png'); a = im.split()[-1].point(lambda v: 255 if v > 6 else 0)
    l, t, r, b = a.getbbox()
    return l - O, (S - b) - O, r - O, (S - t) - O   # x0, y0, x1, y1 in pt, origin at figure base


def export(rel, fn, manifest, label_):
    x0, y0, x1, y1 = bbox(fn)
    w, h = (x1 - x0) + 2 * PAD, (y1 - y0) + 2 * PAD
    base = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(base), exist_ok=True)
    pdf = base + '.pdf'
    draw_on(pdf, fn, w, h, PAD - x0, PAD - y0)
    subprocess.run(['pdftocairo', '-svg', pdf, base + '.svg'], check=True)
    for px, suf in ((256, '@256'), (512, '@512'), (1024, '@1024')):
        subprocess.run(['pdftocairo', '-png', '-transp', '-singlefile', '-scale-to', str(px), pdf, base + suf], check=True)
    manifest.append(dict(id=rel, name=label_, svg=rel + '.svg', pdf=rel + '.pdf',
                         png={k: '%s@%d.png' % (rel, k) for k in (256, 512, 1024)},
                         aspect=round(w / h, 4)))


def main():
    manifest = []
    art.SHADOW = False
    for key, (nm, fn) in CAST.items():
        for ex, ov in EXPR.items():
            if key in ('dovey', 'hettie', 'sunny') and ex in ('wonder', 'calm', 'scared'):
                pass  # beaked characters: mouth hidden, eyes/brows still change
            art.EXPR_OVERRIDE = dict(ov)
            rel = 'cast/%s/%s-%s' % (key, key, ex)
            export(rel, fn, manifest, '%s, %s' % (nm, ex))
        art.EXPR_OVERRIDE = {}
    # Dot = winking chick
    art.EXPR_OVERRIDE = {}
    export('cast/sunny/dot-giggle', lambda c: chick(c, 0, 0, 100, wink=True), manifest, 'Dot the Chick, giggle')
    for rel, (nm, fn) in EXTRAS.items():
        export(rel, fn, manifest, nm)
    # with ground shadow (default pose)
    art.SHADOW = True
    for key, (nm, fn) in CAST.items():
        export('cast/%s/%s-happy-shadow' % (key, key), fn, manifest, '%s, happy, with ground shadow' % nm)
    art.SHADOW = False
    json.dump(dict(brand='Little Lights', generated_from='brand kit vector source (art.py)', assets=manifest),
              open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
    print(len(manifest), 'assets')


if __name__ == '__main__':
    main()
