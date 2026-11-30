"""BRANDING.md -> BRANDING.html -> BRANDING.pdf (headless Chrome).  Run: tools/.venv/Scripts/python.exe tools/make_pdf.py"""
import pathlib, re, subprocess, markdown

ROOT = pathlib.Path(__file__).resolve().parent.parent
B = ROOT / 'brand'
md = (B / 'BRANDING.md').read_text(encoding='utf-8')

# The cast image placeholder becomes a real 2x2 cast sheet; the sample section gets a contact sheet.
cast = ''.join(f'<figure><img src="illustrations/{n}.svg"><figcaption>{c}</figcaption></figure>'
               for n, c in [('lumi', 'Lumi the lamb'), ('pip', 'Pip the bunny'), ('dot', 'Dot the duckling'), ('bo', 'Bo the bear')])
objs = ''.join(f'<figure><img src="illustrations/{n}.svg"><figcaption>{c}</figcaption></figure>'
               for n, c in [('apple', 'Apple · A'), ('star', 'Star'), ('balloon', 'Balloon'), ('dove', 'Dove · Faith')])
md = md.replace('![Cast](illustrations/lumi.svg)', '@@CAST@@')
md = md.replace('**Please check:**', '@@OBJS@@\n\n**Please check:**')
html_body = markdown.markdown(md, extensions=['tables'])
html_body = html_body.replace('<p>@@CAST@@</p>', f'<div class="sheet">{cast}</div>').replace('<p>@@OBJS@@</p>', f'<div class="sheet">{objs}</div>')
html_body = re.sub(r'<h1>', '<h1 class="title">', html_body, count=1)

page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Branding proposal</title>
<style>
@font-face {{ font-family: Fredoka; src: url("../Fredoka.ttf"); font-weight: 300 700; }}
@page {{ size: A4; margin: 16mm 14mm; }}
body {{ font-family: Fredoka, system-ui, sans-serif; color: #3b2a63; font-size: 11.5pt; line-height: 1.5; }}
h1.title {{ font-size: 30pt; margin: 0 0 4px; background: linear-gradient(90deg,#7b4bd8,#e8508a,#f7a334); -webkit-background-clip: text; color: transparent; }}
h2 {{ font-size: 17pt; margin-top: 26px; border-bottom: 3px solid #f7c948; padding-bottom: 4px; break-after: avoid; }}
table {{ border-collapse: collapse; width: 100%; margin: 10px 0; break-inside: avoid; }}
th, td {{ border: 1px solid #e4d8ff; padding: 6px 9px; text-align: left; vertical-align: top; }}
th {{ background: #f4edff; }}
code {{ background: #f4edff; border-radius: 4px; padding: 0 4px; }}
hr {{ border: 0; border-top: 2px dashed #e4d8ff; margin: 18px 0; }}
.sheet {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 12px 0; break-inside: avoid; }}
figure {{ margin: 0; background: #fff8ec; border-radius: 18px; padding: 6px; text-align: center; }}
figure img {{ width: 100%; }} figcaption {{ font-size: 9.5pt; font-weight: 600; padding-bottom: 4px; }}
</style></head><body>{html_body}</body></html>'''
(B / 'BRANDING.html').write_text(page, encoding='utf-8')

chrome = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
subprocess.run([chrome, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=4000',
                f'--print-to-pdf={B / "BRANDING.pdf"}', (B / 'BRANDING.html').as_uri()], check=True, capture_output=True)
(B / 'BRANDING.html').unlink()
print('wrote', B / 'BRANDING.pdf', (B / 'BRANDING.pdf').stat().st_size // 1024, 'KB')
