// All learning content lives here so it is easy to edit.
// i = picture in brand/kit/items/, w = the word, f = a short spoken fact, s = sound file in sounds/.
// "Backyard Buddies" pastel palette (story-guide/visual-direction-prompt.md): mint, bubblegum pink, sky blue,
// warm orange, cream, sunshine yellow. Gentle, low contrast, never neon. Ink text on every colour.
const COLORS = ['#FF6B1A', '#FFD123', '#00E5C8', '#FF407D', '#8A3FFC', '#FF8A3D', '#FFE14D', '#2EF0D6', '#FF6F9C', '#A574FF'];   // Foxlings palette
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// ---------------- LEARN topics. Every topic runs Meet -> Play -> Sticker. ----------------
const ANIMALS = [
  { i: 'cow', w: 'cow', s: 'cow', say: 'moo' }, { i: 'dog', w: 'dog', s: 'dog', say: 'woof woof' },
  { i: 'cat', w: 'cat', s: 'cat', say: 'meow' }, { i: 'duck', w: 'duck', s: 'duck', say: 'quack quack' },
  { i: 'sheep', w: 'sheep', s: 'sheep', say: 'baa' }, { i: 'pig', w: 'pig', s: 'pig', say: 'oink oink' },
  { i: 'horse', w: 'horse', s: 'horse', say: 'neigh' }, { i: 'chicken', w: 'chicken', s: 'chicken', say: 'cluck cluck' },
  { i: 'rooster', w: 'rooster', s: 'rooster', say: 'cock a doodle doo' }, { i: 'lion', w: 'lion', s: 'lion', say: 'roar' },
  { i: 'elephant', w: 'elephant', s: 'elephant', say: 'toot toot' }, { i: 'owl', w: 'owl', s: 'owl', say: 'hoo hoo' },
  { i: 'frog', w: 'frog', s: 'frog', say: 'ribbit' }, { i: 'bird', w: 'bird', s: 'bird', say: 'tweet tweet' },
  { i: 'bee', w: 'bee', s: 'bee', say: 'buzz' }, { i: 'donkey', w: 'donkey', s: 'donkey', say: 'hee haw' },
  { i: 'monkey', w: 'monkey', s: 'monkey', say: 'ooh ooh ah ah' }, { i: 'goat', w: 'goat', s: 'goat', say: 'maa' },
];

// Sky & Space with Professor Hoot. Level 1 for 2 to 3 year olds, level 2 adds the 8 planets.
const SKY_ITEMS = [
  { i: 'sun', w: 'sun', f: 'The sun keeps us warm.' },
  { i: 'moon', w: 'moon', f: 'The moon shines at night.' },
  { i: 'star', w: 'star', f: 'Stars twinkle in the sky.' },
  { i: 'earth', w: 'Earth', f: 'Earth is our home.' },
  { i: 'cloud', w: 'cloud', f: 'Clouds bring the rain.' },
  { i: 'rainbow', w: 'rainbow', f: 'A rainbow comes after rain.' },
];
const PLANETS = [   // in order from the sun
  { i: 'mercury', w: 'Mercury', f: 'Mercury is closest to the sun.', c: 'grey' },
  { i: 'venus', w: 'Venus', f: 'Venus is very bright.', c: 'yellow' },
  { i: 'earth', w: 'Earth', f: 'Earth is our home.', c: 'blue' },
  { i: 'mars', w: 'Mars', f: 'Mars is the red planet.', c: 'red' },
  { i: 'jupiter', w: 'Jupiter', f: 'Jupiter is the biggest planet.', c: 'orange' },
  { i: 'saturn', w: 'Saturn', f: 'Saturn has big rings.', c: 'gold' },
  { i: 'uranus', w: 'Uranus', f: 'Uranus is light blue.', c: 'light blue' },
  { i: 'neptune', w: 'Neptune', f: 'Neptune is far, far away.', c: 'dark blue' },
];

const COLOR_ITEMS = [
  { w: 'red', c: '#F2453D', i: 'apple' }, { w: 'blue', c: '#3D8BF2', i: 'ball' }, { w: 'yellow', c: '#FFD23F', i: 'banana' },
  { w: 'green', c: '#4FB847', i: 'frog' }, { w: 'orange', c: '#FF962A', i: 'orange' }, { w: 'purple', c: '#9B6BD8', i: 'grapes' },
  { w: 'pink', c: '#FF8FB1', i: 'pig' }, { w: 'brown', c: '#8B5A3C', i: 'horse' }, { w: 'white', c: '#FFFFFF', i: 'sheep' },
];

const SHAPE_ITEMS = [
  { i: 'circle', w: 'circle' }, { i: 'square', w: 'square' }, { i: 'triangle', w: 'triangle' }, { i: 'star-shape', w: 'star' },
  { i: 'heart', w: 'heart' }, { i: 'rectangle', w: 'rectangle' }, { i: 'oval', w: 'oval' }, { i: 'diamond', w: 'diamond' },
];

const WORD_SETS = [
  { id: 'food', name: 'Food', icon: 'apple', color: '#FF7A59', items: [
    { i: 'apple', w: 'apple' }, { i: 'banana', w: 'banana' }, { i: 'orange', w: 'orange' }, { i: 'grapes', w: 'grapes' },
    { i: 'strawberry', w: 'strawberry' }, { i: 'watermelon', w: 'watermelon' }, { i: 'pear', w: 'pear' }, { i: 'cherries', w: 'cherries' },
    { i: 'carrot', w: 'carrot' }, { i: 'bread', w: 'bread' }, { i: 'milk', w: 'milk' }, { i: 'cookie', w: 'cookie' }] },
  { id: 'go', name: 'Things that go', icon: 'car', color: '#5EC8F2', items: [
    { i: 'car', w: 'car' }, { i: 'bus', w: 'bus' }, { i: 'train', w: 'train' }, { i: 'plane', w: 'plane' }, { i: 'boat', w: 'boat' },
    { i: 'bike', w: 'bike' }, { i: 'truck', w: 'truck' }, { i: 'helicopter', w: 'helicopter' }, { i: 'fire-truck', w: 'fire truck' }, { i: 'rocket', w: 'rocket' }] },
  { id: 'body', name: 'My Body', icon: 'hand', color: '#FF8FB1', items: [
    { i: 'eyes', w: 'eyes', f: 'Touch your eyes!' }, { i: 'nose', w: 'nose', f: 'Touch your nose!' }, { i: 'mouth', w: 'mouth', f: 'Touch your mouth!' },
    { i: 'ear', w: 'ear', f: 'Touch your ear!' }, { i: 'hand', w: 'hand', f: 'Wave your hand!' }, { i: 'foot', w: 'foot', f: 'Stomp your foot!' },
    { i: 'tooth', w: 'tooth', f: 'Show your teeth!' }, { i: 'arm', w: 'arm', f: 'Make strong arms!' }] },
];

// Letters (Andika font shows school-style a and g). A few letters still use emoji until art exists.
const LETTERS = [
  { w: 'Apple', i: 'apple' }, { w: 'Ball', i: 'ball' }, { w: 'Cat', i: 'cat' }, { w: 'Dog', i: 'dog' }, { w: 'Elephant', i: 'elephant' },
  { w: 'Fish', i: 'fish' }, { w: 'Grapes', i: 'grapes' }, { w: 'Horse', i: 'horse' }, { w: 'Ice cream', e: '🍦' }, { w: 'Juice', e: '🧃' },
  { w: 'Kite', e: '🪁' }, { w: 'Lion', i: 'lion' }, { w: 'Moon', i: 'moon' }, { w: 'Nest', e: '🪺' }, { w: 'Orange', i: 'orange' },
  { w: 'Pig', i: 'pig' }, { w: 'Queen', e: '👸' }, { w: 'Rocket', i: 'rocket' }, { w: 'Sun', i: 'sun' }, { w: 'Train', i: 'train' },
  { w: 'Umbrella', e: '☂️' }, { w: 'Van', e: '🚐' }, { w: 'Watermelon', i: 'watermelon' }, { w: 'Xylophone', i: 'xylophone' }, { w: 'Yo-yo', e: '🪀' }, { w: 'Zebra', e: '🦓' },
];

// How to write each capital letter, one SVG path per stroke, in school order (top to bottom, left to right).
// Drawn on a 100 x 100 grid. Used by Trace (follow each stroke) and Letter Puzzle (strokes become pieces).
const LETTER_STROKES = {
  A: ['M50 10 L18 90', 'M50 10 L82 90', 'M31 62 H69'],
  B: ['M26 10 V90', 'M26 10 H50 C76 10 76 48 50 48 H26', 'M26 48 H54 C84 48 84 90 54 90 H26'],
  C: ['M78 26 A32 40 0 1 0 78 74'],
  D: ['M26 10 V90', 'M26 10 H44 C88 10 88 90 44 90 H26'],
  E: ['M30 10 V90', 'M30 10 H72', 'M30 50 H64', 'M30 90 H72'],
  F: ['M30 10 V90', 'M30 10 H72', 'M30 50 H64'],
  G: ['M78 26 A32 40 0 1 0 82 58', 'M56 58 H82'],
  H: ['M26 10 V90', 'M74 10 V90', 'M26 50 H74'],
  I: ['M50 10 V90', 'M32 10 H68', 'M32 90 H68'],
  J: ['M66 10 V64 C66 98 24 98 24 68'],
  K: ['M30 10 V90', 'M74 10 L30 56', 'M44 42 L76 90'],
  L: ['M32 10 V90 H72'],
  M: ['M20 90 V10 L50 60 L80 10 V90'],
  N: ['M24 90 V10 L76 90 V10'],
  O: ['M50 10 A30 40 0 0 0 50 90 A30 40 0 0 0 50 10'],
  P: ['M28 10 V90', 'M28 10 H52 C82 10 82 54 52 54 H28'],
  Q: ['M50 10 A30 40 0 0 0 50 90 A30 40 0 0 0 50 10', 'M58 68 L82 94'],
  R: ['M28 10 V90', 'M28 10 H52 C82 10 82 54 52 54 H28', 'M50 54 L76 90'],
  S: ['M75 23 C66 6 26 6 26 30 C26 52 74 46 74 70 C74 95 30 96 22 77'],
  T: ['M20 10 H80', 'M50 10 V90'],
  U: ['M24 10 V58 C24 98 76 98 76 58 V10'],
  V: ['M20 10 L50 90 L80 10'],
  W: ['M12 10 L31 90 L50 32 L69 90 L88 10'],
  X: ['M24 10 L76 90', 'M76 10 L24 90'],
  Y: ['M22 10 L50 50', 'M78 10 L50 50', 'M50 50 V90'],
  Z: ['M24 10 H76 L24 90 H76'],
};

// ---------------- PLAY ----------------
const COUNT_THINGS = [
  { i: 'apple', w: 'apples' }, { i: 'star', w: 'stars' }, { i: 'duck', w: 'ducks' }, { i: 'balloon', w: 'balloons' },
  { i: 'fish', w: 'fish' }, { i: 'flower', w: 'flowers' }, { i: 'strawberry', w: 'strawberries' }, { i: 'bee', w: 'bees' },
];
const BIG_SMALL = ['elephant', 'ball', 'sun', 'apple', 'cow', 'star', 'car', 'balloon'];
// Each card opens a playable instrument (kit = which screen; name = its title; line = what Leo says).
const INSTRUMENTS = [
  { i: 'piano', w: 'piano', s: null, kit: 'piano', name: 'Piano', line: 'Play the piano! Slide your finger along the keys!' },
  { i: 'guitar', w: 'guitar', s: null, kit: 'guitar', name: 'Guitar', line: 'Swipe across the strings to strum the guitar!' },
  { i: 'drum', w: 'drum', s: 'drum', kit: 'drums', name: 'Drum kit', line: 'Bang the drums!' },
  { i: 'bell', w: 'bell', s: 'bell', kit: 'bells', name: 'Bells', line: 'Ring the bells!' },
  { i: 'xylophone', w: 'xylophone', s: 'xylophone', kit: 'xylophone', name: 'Xylophone', line: 'Tap the xylophone!' },
  { i: 'shaker', w: 'shaker', s: 'shaker', kit: 'shakers', name: 'Shakers', line: 'Shake, shake, shake!' },
];

// Phonics: the SOUND each letter makes (s = how it is written on screen), and a word that starts with that sound.
// v = how the voice must be spelled to make that sound: the voice reads "sss", "ks", "puh" and "zzz" as
// letter names ("S S S", "K S", "P U H"), so those use spellings it says as one sound.
// w overrides LETTERS when the picture word starts with a different sound (Ice cream, Orange, Xylophone).
const PHONICS = [
  { s: 'ah' }, { s: 'buh' }, { s: 'kuh' }, { s: 'duh' }, { s: 'eh' }, { s: 'fuh' }, { s: 'guh' }, { s: 'huh' },
  { s: 'ih', w: 'Insect', e: '🐛' }, { s: 'juh' }, { s: 'kuh' }, { s: 'luh' }, { s: 'mmm' }, { s: 'nuh' },
  { s: 'aw', w: 'Octopus', e: '🐙' }, { s: 'puh', v: 'pə' }, { s: 'kwuh' }, { s: 'ruh' }, { s: 'sss', v: 'suh' }, { s: 'tuh' },
  { s: 'uh' }, { s: 'vuh' }, { s: 'wuh' }, { s: 'ks', v: 'icks', w: 'Fox', e: '🦊' }, { s: 'yuh' }, { s: 'zzz', v: 'zuh' },
];
// "A says ah, ah, Apple!" - the line sung for each letter (the key app.js passes to say()).
const phonicsLine = i => { const L = String.fromCharCode(65 + i), p = PHONICS[i]; return `${L} says ${p.s}, ${p.s}, ${p.w || LETTERS[i].w}!`; };
// what the voice reads for a phonics line (letter name spelled out, sound in its voice spelling)
const phonicsVoice = (i, name) => { const p = PHONICS[i], v = p.v || p.s; return `${name} says ${v}, ${v}, ${p.w || LETTERS[i].w}!`; };
const phonicsPic = i => PHONICS[i].w ? PHONICS[i] : LETTERS[i];
// "This Little Light of Mine" (traditional spiritual, public domain). Played as tones, one line at a time.
const SONG = {
  lines: ['This little light of mine,', "I'm gonna let it shine.", 'This little light of mine,', "I'm gonna let it shine.",
    'Let it shine, let it shine, let it shine!'],
  notes: [[67, 67, 67, 67, 64, 67], [69, 67, 64, 62, 60], [67, 67, 67, 67, 64, 67], [69, 67, 64, 62, 64], [60, 62, 64, 65, 67, 69, 67, 64, 60]],
};

// ---------------- PRAY ----------------
const FEELINGS = [
  { id: 'happy', w: 'happy', f: 'I feel happy! Thank you God!' },
  { id: 'sad', w: 'sad', f: "When I'm sad, God is with me." },
  { id: 'scared', w: 'scared', f: "When I'm scared, God keeps me safe." },
  { id: 'calm', w: 'calm', f: "Let's breathe slowly. In, and out." },
  { id: 'brave', w: 'brave', f: 'God helps me be brave!' },
];
const FAITH_ABC = [
  { w: 'Angel', e: '👼' }, { w: 'Bible', e: '📖' }, { w: 'Cross', e: '✝️' }, { w: 'Dove', i: 'bird' }, { w: 'Easter', e: '🐣' },
  { w: 'Family', e: '👨‍👩‍👧' }, { w: 'Gift', e: '🎁' }, { w: 'Heaven', i: 'cloud' }, { w: 'Inn', e: '🏠' }, { w: 'Jesus', i: 'heart-item' },
  { w: 'King', e: '👑' }, { w: 'Lamb', i: 'sheep' }, { w: 'Mary', e: '👩' }, { w: "Noah's ark", i: 'boat' }, { w: 'Olive branch', e: '🌿' },
  { w: 'Prayer', e: '🙏' }, { w: 'Quiet time', i: 'candle' }, { w: 'Rainbow', i: 'rainbow' }, { w: 'Star', i: 'star' }, { w: 'Thankful', i: 'heart-item' },
  { w: 'Us. God loves us', i: 'heart-item' }, { w: 'Vine', i: 'grapes' }, { w: 'Wise men', e: '🐪' }, { w: 'Christmas', e: '🎄' }, { w: 'Yes. Jesus loves me', i: 'sun' }, { w: 'Zacchaeus', e: '🌳' },
];
const NOAH = ['elephant', 'lion', 'sheep', 'cow', 'monkey', 'duck', 'horse', 'pig', 'frog', 'goat'];
const PRAYERS = [
  { id: 'mealtime', name: 'Mealtime', i: 'bread', text: 'Thank you God for our food. Thank you for mommy and daddy. Amen.' },
  { id: 'bedtime', name: 'Bedtime', i: 'moon', text: 'Dear God, thank you for today. Keep me safe tonight. I love you. Amen.' },
  { id: 'morning', name: 'Morning', i: 'sun', text: 'Good morning God! Thank you for a brand new day. Amen.' },
  { id: 'thanks', name: 'Thank you', i: 'heart-item', text: 'Thank you God for my family, my friends, and all the animals. You made everything. Amen.' },
  { id: 'lords', name: "Lord's Prayer", i: 'candle', text: 'Our Father in heaven, hallowed be your name. Your kingdom come, your will be done, on earth as in heaven. Give us today our daily bread. Forgive us our sins, as we forgive those who sin against us. Lead us not into temptation, but deliver us from evil. Amen.' },
];
// Bible stories (Brand Kit p.18: simplified, never changed, reference shown). Pages use lesson art.
const STORIES = [
  { id: 'creation', ref: 'Genesis 1', name: 'Creation', i: 'earth', pages: [
    { s: ['earth'], t: 'God made the world.' }, { s: ['sun', 'moon', 'star'], t: 'God made the sun and the moon and the stars.' },
    { s: ['elephant', 'fish', 'bird', 'flower'], t: 'God made the animals and the flowers.' }, { s: ['heart-item'], t: 'God made you and me. God loves us!' }] },
  { id: 'noah', ref: 'Genesis 6 to 9', name: 'Noah', i: 'boat', pages: [
    { s: ['boat'], t: 'God told Noah to build a big boat.' }, { s: ['elephant', 'elephant', 'lion', 'lion'], t: 'Noah put two of every animal inside.' },
    { s: ['cloud', 'boat', 'cloud'], t: 'It rained and rained and rained.' }, { s: ['rainbow', 'bird'], t: 'Then God made a beautiful rainbow.' }] },
  { id: 'david', ref: '1 Samuel 16 and 17', name: 'David', i: 'sheep', pages: [
    { s: ['sheep', 'sheep'], t: 'David was a little shepherd boy.' }, { s: ['star'], t: 'God helped David to be brave.' },
    { s: ['heart-item'], t: 'David was small, but God was with him.' }, { s: ['sun'], t: 'God is with us too!' }] },
  { id: 'christmas', ref: 'Luke 2', name: 'Christmas', i: 'star', pages: [
    { s: ['donkey'], t: 'Mary and Joseph went to Bethlehem.' }, { s: ['sheep', 'cow'], t: 'Baby Jesus was born in a manger.' },
    { s: ['star'], t: 'A bright star shone in the sky.' }, { s: ['heart-item'], t: "The angels sang! Jesus is God's gift of love." }] },
];

// Every fixed line the app speaks (Brand Kit voice: short, warm, "we" and "let's", never "wrong").
const LINES = {
  hello: "Hi! I'm Kit the fox. Let's learn to the beat!",
  learn: "Let's learn!", play: "Let's play!", pray: "Let's talk to God.", lightAdded: 'You added a little light!',
  tryAnother: "Let's try another!", together: "Uh-oh! Let's try that one together.",
  noah: 'Noah took the animals on the ark.',
  snuggle: 'Time to snuggle in!', goodbye: 'Time to rest. See you tomorrow, little fox!',
  stars: 'You got three stars! Yay!', sticker: 'You got a sticker!', meetDone: "Now let's play!",
  bigger: 'Which one is big?', smaller: 'Which one is small?',
  shapes: 'Put the shape in its home.', music: 'Tap to make music!', songTime: "Let's sing!",
  phonics: "Every letter makes a sound! Tap a letter, or let's sing!", phonicsEnd: 'Now you know all your letter sounds!',
  breathe: "Let's breathe with Dovey.", in: 'Breathe in.', out: 'And out.',
  planetsOrder: 'Tap the planets in order from the sun!',
  skyFact: 'God made the sun, moon and stars.',
  stickerBook: 'Here are all your stickers!', matchTwo: 'Find two the same!',
  pip: "Let's find out together!", ellie: "I'll never forget!", leo: 'God is with me. ROAR!',
  dovey: "Let's talk to God.", hoot: 'Gather round, little listeners.', hettie: 'Time to snuggle in!',
  dusty: "Slow and steady, I'm ready!",
  letterGames: "Let's play with letters!", traceHow: 'Follow the dots with your finger!',
  puzzleHow: 'Drag the pieces to make the letter!', matchLetters: 'Find the big letter and the little letter!',
};
const PRAISE = ['Great job!', 'Yay!', 'Wonderful!', 'You did it!', 'Hooray!'];

// Kit's Sticker Book: one sticker per finished activity (collect only, never lose).
const STICKERS = ['star', 'heart-item', 'rainbow', 'sun', 'moon', 'flower', 'balloon', 'apple', 'rocket', 'saturn', 'earth', 'bee',
  'duck', 'lion', 'cow', 'fish', 'boat', 'candle', 'strawberry', 'bell', 'drum', 'cloud', 'train', 'owl'];

// ---------------- NEW: Pop It, Do as I do, Read with Hettie (screens in play-learn.js) ----------------
// Pop It: rows use these COLOR_ITEMS words, top to bottom.
const POP_ROWS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];
// Pop It letters: the first phonics set (s a t p i n, then m d), sound first: "Find S! S says sss."
const POP_LETTERS = ['S', 'A', 'T', 'P', 'I', 'N', 'M', 'D'];
const popAsk = L => { const p = PHONICS[L.charCodeAt(0) - 65]; return `Find ${L}! ${L} says ${p.s}.`; };
const popAskVoice = (L, name) => { const p = PHONICS[L.charCodeAt(0) - 65]; return `Find ${name}! ${name} says ${p.v || p.s}.`; };

// Do as I do: Kit acts each phrase out in 3D, says it, then the child copies. p = praise that names the action.
// act = a looping action in chars3d/kit3d.js (Character.act), mood = a mood (wave, dance, sleep), part = show(part).
// Safe to do with a tablet nearby: no fast spinning and no jumping.
const ACTIONS = [
  { t: 'Clap your hands!', act: 'clap', p: 'Great clapping!' },
  { t: 'Stomp your feet!', act: 'stomp', p: 'Super stomping!' },
  { t: 'March, march, march!', act: 'march', p: 'Great marching!' },
  { t: 'Wave hello!', mood: 'wave', p: 'Hello to you too!' },
  { t: 'Turn around slowly!', act: 'turn', p: 'Lovely turning!' },
  { t: 'Reach for the sky!', act: 'reach', p: 'So tall!' },
  { t: 'Nod your head!', act: 'nod', p: 'Great nodding!' },
  { t: 'Shake your head!', act: 'shake', p: 'Great shaking!' },
  { t: 'Flap like a bird!', act: 'flap', p: 'You can fly!' },
  { t: 'Hug yourself tight!', act: 'hug', p: 'What a big hug!' },
  { t: 'Touch your nose!', part: 'nose', p: 'You found your nose!' },
  { t: "Let's dance!", mood: 'dance', p: 'Great dancing!' },
];
const ACTION_SET = 4;                                     // actions per round, then the calm cool-down below
const ACTION_REST = { t: 'Shh! Now lie down and rest.', mood: 'sleep' };

// Read with Hettie: decodable words. g = the letter tiles, one sound each (sh, ck, oo, ee: two letters, one sound).
// m = the 3D model shown once the word is read (chars3d: an animal/thing key, or cast:<name>).
// Teaching order follows Letters and Sounds: s a t p i n first, then other single letters, then digraphs, then clusters.
// IMPORTANT: a text-to-speech voice cannot say a lone phonics sound reliably (it reads "ah" as the "a" in "car", adds
// "uh" to b/d/g/t). The right source is a person: Grown-ups > My voice > "Reading sounds" records each one, and the
// lesson plays those recordings. READ_VOICE is only the stand-in the computer voice reads until a sound is recorded.
const READ_SOUNDS = { a: 'a', b: 'b', c: 'c', d: 'd', e: 'e', f: 'f', g: 'g', h: 'h', i: 'i', m: 'm', n: 'n', o: 'o',
  p: 'p', r: 'r', s: 's', t: 't', u: 'u', v: 'v', sh: 'sh', ck: 'ck', oo: 'oo', ee: 'ee' };
const READ_VOICE = { a: 'ah', b: 'buh', c: 'kuh', d: 'duh', e: 'eh', f: 'fff', g: 'guh', h: 'huh', i: 'ih', m: 'mmm', n: 'nnn', o: 'o',
  p: 'pə', r: 'rrr', s: 'sss', t: 'tuh', u: 'uh', v: 'vvv', sh: 'shh', ck: 'kuh', oo: 'ooo', ee: 'eee' };
// what a grown-up should say when recording each sound (a word to copy the sound from)
const READ_SOUND_HINT = { a: 'a as in ant', b: 'b as in bat', c: 'c as in cat', d: 'd as in dog', e: 'e as in egg', f: 'f as in fish',
  g: 'g as in goat', h: 'h as in hat', i: 'i as in insect', m: 'm as in moon', n: 'n as in net', o: 'o as in octopus',
  p: 'p as in pig', r: 'r as in rabbit', s: 's as in sun', t: 't as in tap', u: 'u as in up', v: 'v as in van',
  sh: 'sh as in ship', ck: 'ck as in duck', oo: 'oo as in moon', ee: 'ee as in bee' };
const READ_LEVELS = [[1, 'First words'], [2, 'More words'], [3, 'Two letters, one sound'], [4, 'Big reader words']];
const READ_WORDS = [
  { w: 'cat', g: ['c', 'a', 't'], m: 'cat', lvl: 1 }, { w: 'pig', g: ['p', 'i', 'g'], m: 'pig', lvl: 1 },
  { w: 'sun', g: ['s', 'u', 'n'], m: 'sun', lvl: 1 }, { w: 'dog', g: ['d', 'o', 'g'], m: 'dog', lvl: 1 },
  { w: 'hen', g: ['h', 'e', 'n'], m: 'cast:hettie', lvl: 2 }, { w: 'van', g: ['v', 'a', 'n'], m: 'van', lvl: 2 },
  { w: 'fish', g: ['f', 'i', 'sh'], m: 'fish', lvl: 3 }, { w: 'duck', g: ['d', 'u', 'ck'], m: 'duck', lvl: 3 },
  { w: 'bee', g: ['b', 'ee'], m: 'bee', lvl: 3 }, { w: 'moon', g: ['m', 'oo', 'n'], m: 'moon', lvl: 3 },
  { w: 'nest', g: ['n', 'e', 's', 't'], m: 'nest', lvl: 4 }, { w: 'frog', g: ['f', 'r', 'o', 'g'], m: 'frog', lvl: 4 },
];
// the key say() uses for one sound / one word, in Hettie's own voice (so no other cast member answers for her)
const HK = t => 'hettie|' + t;
const SK = g => 'sound|' + g;
const READ_LINES = w => ({
  proud: [`You read ${w.w}! I'm so proud of you!`, `Yes! It says ${w.w}!`],
  yes: `Yes! That says ${w.w}!`, look: `That says ${w.w}. Listen again.` });

Object.assign(LINES, {
  popCount: 'Pop the bubbles and count with me!', popTen: 'Ten! You counted to ten!', popFlip: "Let's flip it over!",
  popColors: 'Pop the colors I say!', popLetters: 'Pop the sound I say!', popPick: 'Pick a pop it game!',
  doAsIDo: 'Watch me, then you try!', yourTurn: 'Your turn!', restDone: 'Night night. Great moving today!',
  readHello: "Hello, sweetheart! Let's read together.", readTap: 'Tap each letter. Listen to its sound.',
  readFast: "Now let's blend the sounds!", readSayIt: 'What word is it?', readFind: "Let's find the words you read!",
  readTwo: 'Two letters, one sound!', readListen: 'Listen. Which word is it?',
  readAll: "You're a reader! Well done.", readPick: 'Pick a word to read with me.', readFirst: "Let's read three words first!",
});
