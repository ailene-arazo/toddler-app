# Brand System v3: Foxlings

**Status:** proposal for approval. Replaces the Lumi lamb (v1) and Little Lights (v2) looks.
**Source:** the "Fox & Phonics" brand board (fox with headphones, dark studio background, chunky multicolour type).
**Product goal (unchanged):** a toddler learning app (ages 1 to 4) for letters, phonics, numbers, songs and stories, with an optional Christian faith corner. Calm and safe for the parent, joyful for the child.

---

## 1. Brand idea

**"Learn to the beat."** A happy little fox wearing headphones turns every letter and number into a sound, a song and a dance.

| For the toddler | For the parent |
|---|---|
| One fox face they can point at and name | Premium, modern, not babyish |
| Bright, chunky letters and numbers | Phonics-first: real early-reading value |
| Music and rhythm on every tap | No ads, no tracking, no scoring pressure |

**Personality:** cheerful, musical, curious, cosy.
**Never:** loud, frantic, scary, sarcastic or competitive. No "wrong" buzzer.

---

## 2. Name (recommendation)

See section 10 for the shortlist. **Chosen: Foxlings**, with the mascot **Kit the Fox**, the lead Foxling.

- A *kit* is a baby fox, so the child is the "little kit" learning alongside Kit.
- One syllable, and one of the first sounds a toddler can say (k-i-t is a perfect first phonics word too).
- It isn't limited to phonics, so numbers, songs, stories and the faith corner all fit under it.
- It keeps the "Little" from Little Lights, so earlier work isn't wasted.
- **Store title:** *Foxlings: ABC, 123 & Songs*. **Subtitle:** *Phonics and numbers for ages 1 to 4.*

**Faith corner:** keep the name **Little Lights** for the prayer and Bible-story section ("This little light of mine"). The existing faith content, Jesus, dove and lamb art carry over.

---

## 3. Mascot: Kit the Fox

- Copied from the original brand board (saved in `reference/`): orange fox, cream lower face and chest, white tail tip, closed "happy" eyes, open smile, pink tongue, thick white sticker outline and a dark plum line.
- **Files:** `foxlings/kit.svg` (holding an A and 1 book) and `foxlings/app-icon.svg` (1024 px icon master). Rebuild both with `python foxlings/build_kit.py`.
- **Teal headphones with pink pads and an inner strap** are the signature. They appear on the icon, the logo and every screen.
- Always holding or near something to learn: an open book, a letter block, a microphone.
- **Style change from v1/v2:** a thick white sticker outline and a dark inner line, flat cel shading, and small sparkles and music notes around it. This replaces "no outlines". The white outline keeps Kit readable on the dark background.
- **Poses to draw:** wave, read (book), sing (mic), dance (beat), count (fingers), cheer, sleep (bedtime), pray (faith corner, headphones around the neck).
- **Sound buddies** (supporting cast, one per area):

| Buddy | Area | Colour |
|---|---|---|
| **Kit** the Fox | Home, guide, phonics songs | Fox Orange + Teal Tune |
| **Booky** the Book | ABC and letters, Story Beats | Pop Coral |
| **Twinkle** the Star | Rewards and awards | ABC Yellow |
| **Penny** the Pencil (with a number block) | 123 and counting, tracing | ABC Yellow + Play Violet |

---

## 4. Colour

| Name | Hex | Role |
|---|---|---|
| Fox Orange | `#FF6B1A` | Hero, energy, primary buttons |
| ABC Yellow | `#FFD123` | Letters, joy, rewards |
| Teal Tune | `#00E5C8` | Phonics, songs, headphones |
| Pop Coral | `#FF407D` | Numbers, accents |
| Play Violet | `#8A3FFC` | Rhythm, play, activities |
| Studio Indigo | `#2A1B5E` | Main background |
| Night Ink | `#1A1240` | Deepest background, text on light colours |
| Cream | `#FFF8EC` | Light surfaces, parent area |

**Section colours** (a child learns "colour = place"):

| Section | Colour | Icon |
|---|---|---|
| ABC & Letters | Play Violet | letter blocks |
| 123 & Counting | Pop Coral | number blocks |
| Phonics Songs | Teal Tune | music note |
| Story Beats | ABC Yellow | open book |
| Little Lights (faith) | soft gold glow on Indigo | candle / star |

### Readability (WCAG contrast, checked)

| Pair | Ratio | Use |
|---|---|---|
| White on Studio Indigo | 14.8 : 1 | All body text on dark screens |
| Yellow on Indigo | 10.2 : 1 | Headlines |
| Teal on Indigo | 9.2 : 1 | Headlines |
| Orange on Indigo | 5.2 : 1 | Headlines |
| Coral on Indigo | 4.4 : 1 | Large text only |
| Violet on Indigo | 3.0 : 1 | Large text only, never body text |
| Night Ink on Yellow | 12.0 : 1 | Button labels |
| Night Ink on Teal | 10.8 : 1 | Button labels |
| Night Ink on Orange | 6.1 : 1 | Button labels |
| White on Violet | 5.0 : 1 | Button labels |
| White on Coral | 3.3 : 1 | Large labels only |

**Fix from the board:** the board shows white text on the Yellow and Teal buttons. That fails (1.5 : 1 and 1.6 : 1). Use **Night Ink** text on Yellow, Teal and Orange buttons, and white on Violet and Coral.

### Calm rules (toddler safety)

The board is bright neon on dark, which is more stimulating than our earlier pastel look. To keep it calm:
- Only one bright colour fills a large area per screen. The others stay as small accents.
- No flashing and no glow pulses faster than about once per second.
- **Bedtime and Little Lights screens** use Indigo with soft gold only, no neon.
- **Parent area** uses Cream with Night Ink text and the Nunito font.

---

## 5. Typography

| Use | Font | Notes |
|---|---|---|
| The "Foxlings" logo only | **Baloo 2 ExtraBold** (bundled as `fonts/Baloo2.ttf`, SIL OFL) | Heavy and energetic. Never used for other text. |
| Titles, buttons, big numbers, labels | **Fredoka Bold** (bundled) | Every corner and stroke end is rounded, so nothing looks sharp or pointy. |
| Letters we teach (A to Z, a to z) | **Andika Bold** (already bundled) | Single-storey **a** and **g**, the shapes a child will write. Never teach letters in the decorative logo style. |
| Parent area, settings | **Nunito** (already bundled) | Calm and readable, at least 16 px. |

**One-colour rule:** every word is one colour, never a rainbow. The logo is Fox Orange. Section titles take their section colour. Lesson letters are one colour each.

---

## 6. Logo

- **Wordmark:** "Foxlings" in Baloo 2 ExtraBold, all Fox Orange, with a thick white outline, a deep-orange 3D edge (`#C24A05`), a thin Night Ink line and a soft shadow. Letters tilt about 3 degrees up and down, like they are bouncing to the beat. One-colour white version for print.
- **Lockup:** Kit on the left, wordmark on the right, tagline below: *LETTERS · NUMBERS · BEATS · AGES 1 TO 4*.
- **App icon:** copied from the original icon: Kit (head, headphones, chest, tail) on a glowing violet rounded square, with white sparkles, pink, teal and yellow music notes and a gold star.
- **Never:** put the logo on a photo, recolour outside the palette, or drop the white outline on dark backgrounds.

---

## 7. App UI system

- **Background:** Studio Indigo, with faint doodles (letters, numbers, notes, stars) at about 8% opacity.
- **Cards:** rounded panels (24 px radius), a 2 px violet-tinted border, a slightly lighter indigo fill.
- **Section buttons:** pill buttons with a 3D bottom edge (a darker shade of the button colour, 6 px), a small block icon on the left, ALL-CAPS label. Minimum tap target 80 px tall.
- **Bottom nav (4 tabs):** STUDY · PLAY · PARENTS · AWARDS. The active tab gets a lighter indigo tile behind it. PARENTS stays behind the existing hold-to-open gate.
- **Motion:** squish on press, a bounce on the beat for correct answers, notes and stars float up on a win.
- **Sound:** every tap is a soft musical note (a pentatonic scale, so random taps always sound nice). A correct answer plays a short jingle. A miss is a gentle "hmm?", never a buzzer.

---

## 8. Voice and tone

| Say | Never say |
|---|---|
| "Yay! You found B!" · "Let's sing it!" · "Clap with me!" | "Wrong" · "No" · "Incorrect" |
| "B says buh!" (phonics sound first, then the name) | "Hurry" · "Time's up" |
| "Try again with Kit" | Scores, rankings, countdowns |

Short sentences, 4 to 8 words. Faith content in Little Lights stays simple and reverent: "Thank you, God, for my family."

---

## 9. What changes in the app (when approved)

1. `style.css`: swap the pastel tokens for the palette above, Indigo background, new pill buttons and bottom nav.
2. `index.html` and `manifest.webmanifest`: new name, `theme_color` `#2A1B5E`.
3. Home screen: Kit with headphones in place of the meadow scene; four section buttons and the bottom nav.
4. New icon set (180/192/512, maskable) from the Kit mark.
5. Sounds: add the pentatonic tap notes and win jingle.
6. Little Lights faith section: keep its content, restyle it to the calm Indigo-and-gold theme.

---

## 10. Name shortlist

| Name | Why it works | Watch out |
|---|---|---|
| **Foxlings** (chosen) | fox + "-lings" (little ones); means "little foxes"; same one-word rhythm as Lingokids; covers every section | Check the stores, domains and trademarks |
| **Little Kit** | Kit = baby fox; tiny, sayable, covers every section; keeps "Little" continuity | Short generic word; check the stores and trademarks |
| **Fox & Phonics** | The board's name; says exactly what it is | Leaves out numbers, songs and faith; sounds like a phonics-only app |
| **Kit's Beats** | Fox + music in two words | Less clear that it's a learning app |
| **Phonics Fox** | Strong store search term | Same narrowness as Fox & Phonics |
| **Fox Tunes ABC** | Music + letters, playful | "ABC" leaves out numbers |
| **Hello Kit** | Warm greeting, a toddler can say it | Close to a well-known brand name; likely confusing, avoid |

Also avoid **"Foxy"**: it has adult meanings in English.

**Before committing:** search the App Store and Google Play, domain names and trademark databases for the final name and for "Kit the Fox".

---

## 11. Licensing

- The brand board is our own concept. The fox and buddies are original characters for this project.
- Have an illustrator produce the final Kit master (all poses) from this brief, and keep the source files.
- The generated test voice must still be replaced by a licensed voice or a parent recording before selling.
