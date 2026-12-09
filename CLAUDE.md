# Foxlings (toddler-app)

Offline-first PWA for ages 1 to 4: letters, numbers, phonics, songs, and a faith section. Plain JS, no build step.
Serve with `python tools/serve.py <port> .` (needs Range support for iOS audio).

## Art style rule: everything is 3D, like Kit the Fox

**Every character, animal and object a child sees is a live 3D model built with three.js in the same style as
Kit the Fox.** Do not add flat SVG or emoji pictures of animals, characters or things.

- Build models in `chars3d/`: cast members in `cast.js`, animals and objects in `things.js`, shared parts and
  materials in `kit3d.js` (`fur`, `gloss`, `ball`, `face`, `body`, `feet`, `arms`, …). Reuse these so every model
  has the same soft, rounded, glossy toy look: chubby shapes, big shiny eyes with a white highlight, pink cheeks,
  a small smile, a soft ground shadow.
- Each model must look clearly like the real animal or thing, first at a glance, to a 2-year-old: get the
  silhouette and the one or two features that identify it right (cow: black-and-white patches, horns, pink snout;
  duck: flat orange bill, webbed feet; elephant: trunk and big ears). Never a generic body with a different head.
- Show models with `thing3d()` / `buddy3d()` in `app.js`. These show the flat SVG only as a fallback while 3D loads
  or when WebGL is missing. Menu tiles pass `still: true` so many models on one screen don't slow the page.
- Flat SVG in `brand/kit/items/` is fine only for abstract UI art: shapes, number and letter blocks, icons.
- Before calling art done, look at it in the app on a phone size and an iPad size, and check the page stays smooth
  (no long tasks) with every model on screen.

## Other rules

- Brand colours, fonts and UI: `brand/BRAND-FOX.md`.
- After adding or removing any asset, run `node tools/build_assets.js` and bump `CACHE` in `sw.js`.
- Several sessions often edit this folder at once. Check `git status` before committing, and commit only your own changes.
