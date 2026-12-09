"""Build Kit the Fox (Foxlings mascot) and the app icon as standalone SVG files.

Redrawn as vector art from the owner's brand board (brand/reference/). Every
letter is drawn as a stroke path, so the files need no font and work in <img>.

    python build_kit.py            # writes kit.svg and app-icon.svg next to this file
"""
from pathlib import Path

OUT = Path(__file__).parent
LINE = "#2A1430"      # outline: deep plum-brown
ORANGE = "#FF7417"
ORANGE_D = "#E85A06"
CREAM = "#FFE6C4"
TEAL = "#2BD6C3"
PINK = "#FF4F8B"
VIOLET = "#9A5BFF"
YELLOW = "#FFD123"


def mirror(d, w=260):
    """Mirror a path made of absolute M/C/L/Z commands with x,y pairs across x = w/2."""
    import re
    out, nums = [], re.findall(r"[A-Za-z]|-?\d+(?:\.\d+)?", d)
    i = 0
    while i < len(nums):
        t = nums[i]
        if t.isalpha():
            out.append(t); i += 1; continue
        x, y = float(nums[i]), nums[i + 1]
        out.append(f"{w - x:g} {y}"); i += 2
    return " ".join(out)


EAR = "M58 122 C44 86 40 50 46 20 C48 11 56 9 63 14 C86 32 106 56 118 86 Z"
EAR_IN = "M66 104 C58 80 55 56 57 34 C74 48 90 66 100 86 Z"
ARM = "M98 212 C80 218 66 230 60 246"

KIT_BODY = f"""
  <!-- tail -->
  <path d="M168 252 C214 256 242 228 240 188 C239 178 233 170 226 166 C224 196 208 214 176 222 Z" fill="url(#fur)"/>
  <path d="M240 188 C239 178 233 170 226 166 C225 178 222 188 217 197 L224 193 L225 203 L232 194 L238 200 C240 196 240 192 240 188 Z" fill="#FFF6EA"/>
  <!-- body -->
  <path d="M78 266 C74 226 96 202 130 202 C164 202 186 226 182 266 Z" fill="url(#fur)"/>
  <path d="M104 266 C104 234 114 216 130 216 C146 216 156 234 156 266 Z" fill="{CREAM}"/>
  <!-- ears -->
  <path d="{EAR}" fill="url(#fur)"/><path d="{EAR_IN}" fill="{CREAM}" stroke="none"/>
  <path d="{mirror(EAR)}" fill="url(#fur)"/><path d="{mirror(EAR_IN)}" fill="{CREAM}" stroke="none"/>
  <!-- head -->
  <path d="M130 70 C182 70 212 96 216 134 C218 150 226 158 222 168 C208 194 176 206 130 206 C84 206 52 194 38 168 C34 158 42 150 44 134 C48 96 78 70 130 70 Z" fill="url(#fur)"/>
  <path d="M39 170 C52 154 80 150 100 156 C114 160 120 158 130 158 C140 158 146 160 160 156 C180 150 208 154 221 170 C206 196 174 206 130 206 C86 206 54 196 39 170 Z" fill="{CREAM}" stroke="none"/>
  <path d="M130 70 C182 70 212 96 216 134 C218 150 226 158 222 168 C208 194 176 206 130 206 C84 206 52 194 38 168 C34 158 42 150 44 134 C48 96 78 70 130 70 Z" fill="none"/>
  <!-- face -->
  <path d="M84 146 Q98 130 112 146 M148 146 Q162 130 176 146" fill="none" stroke-width="7"/>
  <path d="M120 157 Q130 152 140 157 Q138 167 130 169 Q122 167 120 157 Z" fill="{LINE}"/>
  <path d="M130 169 L130 174" fill="none" stroke-width="3.5"/>
  <path d="M109 174 Q130 170 151 174 Q149 199 130 199 Q111 199 109 174 Z" fill="#6E1F2E"/>
  <path d="M117 191 Q130 181 143 191 Q138 199 130 199 Q122 199 117 191 Z" fill="#FF7A93" stroke="none"/>
  <!-- headphones: band, inner strap, cups with pink pads -->
  <path d="M40 136 C34 72 74 40 130 40 C186 40 226 72 220 136" fill="none" stroke-width="19"/>
  <path d="M40 136 C34 72 74 40 130 40 C186 40 226 72 220 136" fill="none" stroke="{TEAL}" stroke-width="12"/>
  <path d="M90 78 C98 64 112 59 130 59 C148 59 162 64 170 78" fill="none" stroke-width="14"/>
  <path d="M90 78 C98 64 112 59 130 59 C148 59 162 64 170 78" fill="none" stroke="{TEAL}" stroke-width="7"/>
  <rect x="20" y="112" width="42" height="70" rx="21" fill="{TEAL}"/>
  <rect x="44" y="119" width="19" height="56" rx="9.5" fill="{PINK}"/>
  <rect x="198" y="112" width="42" height="70" rx="21" fill="{TEAL}"/>
  <rect x="197" y="119" width="19" height="56" rx="9.5" fill="{PINK}"/>
  <path d="M28 128 Q31 121 38 119" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>
"""

KIT_BOOK = f"""
  <!-- arms behind the book -->
  <path d="{ARM}" fill="none" stroke-width="30"/><path d="{ARM}" fill="none" stroke="{ORANGE}" stroke-width="23"/>
  <path d="{mirror(ARM)}" fill="none" stroke-width="30"/><path d="{mirror(ARM)}" fill="none" stroke="{ORANGE}" stroke-width="23"/>
  <!-- book held up: cream page block, teal and violet pages, striped spine -->
  <path d="M56 216 C84 208 110 212 130 224 C150 212 176 208 204 216 L204 272 L56 272 Z" fill="#FFF6EA"/>
  <path d="M60 224 C84 217 108 219 127 230 L127 272 L60 272 Z" fill="{TEAL}"/>
  <path d="M133 230 C152 219 176 217 200 224 L200 272 L133 272 Z" fill="{VIOLET}"/>
  <rect x="124" y="228" width="12" height="46" rx="3" fill="#5B2FC9"/>
  <rect x="124" y="248" width="12" height="6" fill="{YELLOW}" stroke="none"/>
  <!-- A and 1, drawn as soft strokes -->
  <path d="M82 266 L95 236 L108 266 M88 256 L102 256" fill="none" stroke-width="14"/>
  <path d="M82 266 L95 236 L108 266 M88 256 L102 256" fill="none" stroke="{YELLOW}" stroke-width="8"/>
  <path d="M158 242 L169 236 L169 266" fill="none" stroke-width="14"/>
  <path d="M158 242 L169 236 L169 266" fill="none" stroke="{PINK}" stroke-width="8"/>
  <!-- paws on the book edges -->
  <ellipse cx="58" cy="248" rx="17" ry="19" fill="{ORANGE}"/>
  <path d="M48 252 Q50 258 55 258 M60 254 Q62 260 67 259" fill="none" stroke-width="3"/>
  <ellipse cx="202" cy="248" rx="17" ry="19" fill="{ORANGE}"/>
  <path d="M212 252 Q210 258 205 258 M200 254 Q198 260 193 259" fill="none" stroke-width="3"/>
"""

DEFS = f"""
  <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8A3A"/><stop offset="1" stop-color="{ORANGE_D}"/></linearGradient>
  <filter id="sticker" x="-15%" y="-15%" width="130%" height="130%">
    <feMorphology in="SourceAlpha" operator="dilate" radius="7" result="w"/>
    <feGaussianBlur in="w" stdDeviation="1"/><feComponentTransfer result="ws"><feFuncA type="linear" slope="3"/></feComponentTransfer>
    <feFlood flood-color="#ffffff"/><feComposite in2="ws" operator="in" result="white"/>
    <feMerge><feMergeNode in="white"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
"""


def kit_group(book=True):
    return (f'<g filter="url(#sticker)"><g stroke="{LINE}" stroke-width="4" '
            f'stroke-linejoin="round" stroke-linecap="round">{KIT_BODY}{KIT_BOOK if book else ""}</g></g>')


def sparkle(x, y, s, c):
    return (f'<path transform="translate({x} {y}) scale({s / 20})" fill="{c}" '
            'd="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0Z"/>')


def note(x, y, s, c):
    return (f'<g transform="translate({x} {y}) scale({s / 40})" fill="{c}">'
            '<ellipse cx="10" cy="34" rx="10" ry="8" transform="rotate(-20 10 34)"/>'
            '<rect x="16" y="2" width="5" height="32" rx="2.5"/>'
            '<path d="M19 2 C28 6 34 12 32 24 C30 16 26 12 19 12 Z"/></g>')


def star(x, y, s, c):
    return (f'<path transform="translate({x} {y}) scale({s / 100})" fill="{c}" stroke="{LINE}" stroke-width="5" stroke-linejoin="round" '
            'd="M50 4 C55 4 57 30 64 34 C71 38 96 34 97 40 C98 46 76 58 74 66 C72 74 84 96 79 99 C74 102 56 84 50 84 '
            'C44 84 26 102 21 99 C16 96 28 74 26 66 C24 58 2 46 3 40 C4 34 29 38 36 34 C43 30 45 4 50 4 Z"/>')


kit_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -4 276 284" role="img" aria-label="Kit the Fox, the Foxlings mascot">
<defs>{DEFS}</defs>
{kit_group()}
</svg>
"""

icon_svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="Foxlings app icon">
<defs>{DEFS}
  <radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#6B3FE0"/><stop offset=".6" stop-color="#4A27B0"/><stop offset="1" stop-color="#2E1878"/></radialGradient>
  <clipPath id="sq"><rect width="1024" height="1024" rx="230"/></clipPath>
</defs>
<g clip-path="url(#sq)">
  <rect width="1024" height="1024" fill="url(#bg)"/>
  {sparkle(290, 70, 56, "#fff")}{sparkle(840, 110, 58, "#fff")}{sparkle(70, 620, 42, "#fff")}
  <circle cx="150" cy="150" r="9" fill="#FFD9A0"/><circle cx="590" cy="60" r="9" fill="#FFD9A0"/><circle cx="930" cy="380" r="9" fill="#9EC8FF"/>
  {note(55, 260, 120, PINK)}{note(650, 55, 110, TEAL)}{note(870, 210, 110, YELLOW)}
  <g transform="translate(83 128) scale(3.3)">{kit_group(book=False)}</g>
  {star(40, 640, 130, YELLOW)}
</g>
</svg>
"""

(OUT / "kit.svg").write_text(kit_svg, encoding="utf-8")
(OUT / "app-icon.svg").write_text(icon_svg, encoding="utf-8")
print("wrote", OUT / "kit.svg", "and", OUT / "app-icon.svg")

# Full-bleed square version (no rounded corners) for PNG app icons: iOS and Android round the corners themselves.
(OUT / "app-icon-square.svg").write_text(
    icon_svg.replace('<g clip-path="url(#sq)">', '<g>'), encoding="utf-8")
# Kit's head only (for small spots such as the favicon).
head_svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 0 252 222" role="img" aria-label="Kit the Fox">'
            f'<defs>{DEFS}</defs>{kit_group(book=False)}</svg>\n')
(OUT / "kit-head.svg").write_text(head_svg, encoding="utf-8")
print("wrote app-icon-square.svg and kit-head.svg")
