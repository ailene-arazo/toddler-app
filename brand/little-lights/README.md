# Little Lights: character assets

These are exact exports of the characters drawn in `Little_Lights_Brand_Kit.pdf`, made from the same vector source code, so they match the kit pixel for pixel.

## Formats (every asset)

| File | Use |
|---|---|
| `name.svg` | Vector for web and React Native (`react-native-svg`). Scales without blur. |
| `name.pdf` | Vector for Xcode asset catalogs, print and design tools. |
| `name@256.png`, `@512.png`, `@1024.png` | Transparent PNG. The number is the longest side in pixels. |

Every file is cropped tight with a small margin, with a transparent background and no ground shadow (except the `-shadow` files). The aspect ratio of each asset is in `manifest.json`.

## Folders

- `cast/<character>/` holds 9 expressions per character: `happy, giggle, wonder, calm, pray, sleepy, sad, scared, brave`, plus `-happy-shadow`.
  - Characters: `pip` (lamb, hero), `dovey` (dove), `leo` (lion), `dusty` (donkey), `ellie` (elephant), `hoot` (owl), `hettie` (hen), `sunny` (chick; `dot-giggle` is the second chick).
  - Birds have beaks, so their mouth-based expressions (wonder, calm, scared) differ only in the eyes and brows.
- `cast/group/` holds `lineup` (the whole cast) and `hettie-and-peeps`.
- `faith/` holds `jesus-good-shepherd` (holding Pip), `jesus-welcome`, a `-glow` version, and `holy-spirit-dove` (a faceless white dove of light; place it on a coloured or sky background).
- `logo/` holds `mark`, `mark-glow`, `lockup`, `wordmark`, `wordmark-white` and `app-icon`.

`contact-sheet.png` shows every asset at a glance.

## Regenerating or adding poses

`source/` has the drawing code. To re-export everything, run:

```
pip install reportlab pillow
python3 source/export.py <output-folder>
```

You also need `pdftocairo` (poppler-utils) and the Poppins font at the path set in `art.py`. Add new expressions in the `EXPR` table in `export.py`.

## Notes

- The text in the logo SVGs is converted to outlines, so no font is needed to display them.
- The app icon is square with rounded corners baked in. For iOS, export a full-bleed square (iOS rounds the corners itself) before submitting.
- These are flat vector concept masters. Have an illustrator or 3D artist build the final production masters so your company clearly owns the character IP.
