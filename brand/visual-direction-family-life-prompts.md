# Visual direction: warm family-life 2D style

This style is inspired by the feel of modern preschool family shows: flat, simple characters, painterly sunlit backgrounds, and everyday moments at home. Every prompt below describes the look in plain words. **Don't type the name of any existing show or character into a prompt.** Many image tools block it, and it pushes results toward copies you couldn't use as your own brand.

---

## 1. Style block (paste first, every time)

```
Flat 2D digital animation still from a gentle preschool TV series. Characters are original anthropomorphic animals standing upright, built from a few simple rounded flat-colour shapes, no outlines, one soft shadow tone per shape, big heads, short limbs, small simple eyes, expressive eyebrows and mouths, clear readable silhouettes, natural relaxed poses caught mid-play. Backgrounds are soft painterly illustrations with a subtle gouache and dry-brush texture, warm afternoon sunlight, dappled leaf shadows and long soft shadows. Slightly muted warm palette: sage and leaf green, sky blue, sandy yellow, terracotta, cream and soft coral. Eye-level camera at a child's height, simple staging, lots of breathing room, uncluttered. Funny, heartfelt, calm everyday family moment. High-quality TV animation key frame.
```

### 1b. Toddler-cute add-on (paste right after the style block, ages 2–5)

```
Make every character extra cute and toddler-friendly: chibi proportions with the head about half of the total height, a soft round bean-shaped body, short chubby limbs with round paw-pad feet, big glossy dark eyes with two white sparkles (or happy closed-eye arcs), rosy blush cheeks, a tiny button nose, small soft smiles. No teeth, no claws, no sharp corners, rounded ear tips. Slightly brighter, warmer, higher-contrast colours on the characters so they pop from the softer background. Gentle, cosy, safe feeling; at most three characters and one clear action per scene.
```

Extra negative terms for this version: `realistic proportions, long limbs, small eyes, teeth, claws, frowning, crying, tall thin characters`.

**Sample:** `family-life-samples/sample-toddler-picnic.png` ("Thank-you picnic": Mum, Ruby and little Pip say grace on a gingham blanket, and Pip peeks at the watermelon with one eye open).

## 2. Setting (pick one and add it after the style block)

- **Sunny small town (default):** `Setting: a cosy family home in a sunny small-town neighbourhood, a big backyard with a lawn, a shady tree, a swing, washing on the line, a white chapel at the end of the street.`
- **Filipino town:** `Setting: a Filipino provincial town, a two-storey family house with capiz-shell windows and potted plants on the porch, a mango tree in the yard, a small sari-sari store, a white chapel with a bell, rice fields and green hills in the distance.`
- **Indoors:** `Setting: a lived-in family living room with a soft couch, cushions, a rug, children's drawings on the fridge, a small cross and family photos on the wall, afternoon light through the window.`

## 3. Negative prompt

```
3D, CGI, photorealistic, glossy plastic, heavy gradients, thick black outlines, anime, manga, neon colours, busy cluttered background, text, letters, watermark, logo, dogs, puppies, blue dog, existing cartoon characters, scary, angry, sharp teeth, weapons, dark mood
```

The "dogs" terms are there on purpose: they steer the model away from producing a lookalike of a famous cartoon dog family.

## 4. Character sheet template

Create a character sheet for each family member first, then reuse it as a reference image in every scene.

```
[STYLE BLOCK]
Character model sheet of ONE original character: [NAME], a [AGE]-year-old [SPECIES], main colour [COLOUR + HEX], markings [e.g. cream belly and muzzle, darker ear tips], wearing [one simple item, e.g. a yellow T-shirt with a small star]. Personality: [e.g. curious, bossy in a funny way, kind]. Show front, 3/4, side and back views plus 4 expressions (laughing, thinking, cheeky grin, sleepy). Plain warm-cream background, even lighting.
```

Example family to start with (rename freely): Mum, Dad, a 6-year-old big sister and a 3-year-old little brother, all **red pandas**, in rust orange, cream and dark brown. Red pandas read well in flat shapes and aren't tied to an existing show.

## 5. Scene prompts (faith in everyday life)

Paste the style block, then the setting, then one of these.

1. **Mealtime grace:** `The family sits around a wooden dinner table, holding hands with eyes closed, the little brother peeking at the food with one eye open, steam rising from a pot of rice, warm evening light.`
2. **Bedtime prayer:** `Big sister and little brother kneel by a bunk bed in pyjamas, hands folded, Dad sitting on the floor beside them smiling, a night-light glowing, stars through the window.`
3. **Imaginative play, Noah's ark:** `The children have built a giant ark out of couch cushions and a blanket, stuffed toy animals lined up two by two, little brother wearing a towel as a beard pretending to be Noah, Mum laughing in the doorway.`
4. **Helping a neighbour:** `The family carries grocery bags for an elderly neighbour up her porch steps, the little brother proudly carrying one small bag of bread, golden afternoon light.`
5. **Sunday morning:** `The family walks along the street toward the small white chapel in their Sunday clothes, big sister skipping ahead, the bell ringing, neighbours waving.`
6. **Church picnic:** `A picnic on the grass behind the chapel, kids running with a kite, grown-ups sharing food on a long table, a big shady tree, relaxed and joyful.`
7. **Thank-you picnic (toddler-cute sample):** `Mum, big sister Ruby and little brother Pip sit on a pink gingham picnic blanket on the lawn, paws together and eyes closed saying thank you for the food, Pip peeking at a plate of watermelon and sandwiches with one big sparkly eye, a wicker basket and a cup of juice beside them, a swing on the shady tree, gentle morning sunlight.`

## 6. Tips

- **Lock the characters first.** Generate the character sheets, pick the best, and attach them as references (Midjourney `--cref [url] --cw 100`, or image upload in ChatGPT, Gemini or Firefly).
- **Midjourney settings:** `--ar 16:9 --style raw --v 7`. Reuse one `--seed` per batch for a consistent look.
- **Keep the palette fixed.** Repeat the same colour words and hex codes in every prompt.
- **What makes this style work:** small everyday stories (sharing, waiting, saying sorry, saying thank you) told with gentle humour, rather than big adventures. Faith shows up as part of normal family life.
- **This would be a third look** alongside `little-lights` (soft 3D) and `little-lights-v2` (Jump for Joy). Use one look per app.
