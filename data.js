// All learning content lives here so it is easy to edit. w = word, e = emoji, c = colour swatch.
// Brand palette (Little Lights Brand Kit p.6). Ink text on every colour.
const COLORS = ['#FFC93C', '#5EC8F2', '#6CC04A', '#FF7A59', '#FF8FB1', '#A98BEA', '#FFC93C', '#5EC8F2', '#6CC04A', '#FF7A59'];
const THINGS = ['🍎', '⭐', '🐥', '🎈', '🐟', '🌸', '🚗', '🍪', '🐞', '🦋'];
const NOAH = ['🐘', '🦒', '🦁', '🐑', '🐒', '🐢', '🦓', '🐻', '🐊', '🦆'];

const LETTERS = [
  { w: 'Apple', e: '🍎' }, { w: 'Ball', e: '⚽' }, { w: 'Cat', e: '🐱' }, { w: 'Dog', e: '🐶' }, { w: 'Elephant', e: '🐘' },
  { w: 'Fish', e: '🐟' }, { w: 'Grapes', e: '🍇' }, { w: 'Hat', e: '🎩' }, { w: 'Ice cream', e: '🍦' }, { w: 'Juice', e: '🧃' },
  { w: 'Kite', e: '🪁' }, { w: 'Lion', e: '🦁' }, { w: 'Moon', e: '🌙' }, { w: 'Nose', e: '👃' }, { w: 'Orange', e: '🍊' },
  { w: 'Pig', e: '🐷' }, { w: 'Queen', e: '👸' }, { w: 'Rabbit', e: '🐰' }, { w: 'Sun', e: '☀️' }, { w: 'Tree', e: '🌳' },
  { w: 'Umbrella', e: '☂️' }, { w: 'Van', e: '🚐' }, { w: 'Water', e: '💧' }, { w: 'X-ray', e: '🦴' }, { w: 'Yellow', e: '💛' }, { w: 'Zebra', e: '🦓' },
];

// Christian, non-denominational ABC
const FAITH_ABC = [
  { w: 'Angel', e: '👼' }, { w: 'Bible', e: '📖' }, { w: 'Cross', e: '✝️' }, { w: 'Dove', e: '🕊️' }, { w: 'Easter', e: '🐣' },
  { w: 'Family', e: '👨‍👩‍👧' }, { w: 'Gift', e: '🎁' }, { w: 'Heaven', e: '☁️' }, { w: 'Inn', e: '🏨' }, { w: 'Jesus', e: '❤️' },
  { w: 'King', e: '👑' }, { w: 'Lamb', e: '🐑' }, { w: 'Mary', e: '👩' }, { w: "Noah's ark", e: '🚢' }, { w: 'Olive branch', e: '🌿' },
  { w: 'Prayer', e: '🙏' }, { w: 'Quiet time', e: '🤫' }, { w: 'Rainbow', e: '🌈' }, { w: 'Star', e: '⭐' }, { w: 'Thankful', e: '😊' },
  { w: 'Us. God loves us', e: '💞' }, { w: 'Vine', e: '🍇' }, { w: 'Wise men', e: '🐪' }, { w: 'Christmas', e: '🎄' }, { w: 'Yes. Jesus loves me', e: '👍' }, { w: 'Zacchaeus', e: '🌳' },
];

const CATS = [
  { id: 'animals', name: 'Animals', icon: '🐶', color: '#f4a261', items: [
    { w: 'dog', e: '🐶' }, { w: 'cat', e: '🐱' }, { w: 'cow', e: '🐮' }, { w: 'pig', e: '🐷' }, { w: 'duck', e: '🦆' },
    { w: 'horse', e: '🐴' }, { w: 'sheep', e: '🐑' }, { w: 'chicken', e: '🐔' }, { w: 'lion', e: '🦁' }, { w: 'monkey', e: '🐵' }] },
  { id: 'colors', name: 'Colors', icon: '🎨', color: '#e8508a', items: [
    { w: 'red', c: '#e63946' }, { w: 'blue', c: '#2f80ed' }, { w: 'yellow', c: '#ffd23f' }, { w: 'green', c: '#2fb35f' }, { w: 'orange', c: '#ff8c1a' },
    { w: 'purple', c: '#8e4bd8' }, { w: 'pink', c: '#ff7eb6' }, { w: 'brown', c: '#8b5a2b' }, { w: 'black', c: '#222' }, { w: 'white', c: '#fff' }] },
  { id: 'fruits', name: 'Fruits', icon: '🍎', color: '#2a9d8f', items: [
    { w: 'apple', e: '🍎' }, { w: 'banana', e: '🍌' }, { w: 'orange', e: '🍊' }, { w: 'grapes', e: '🍇' }, { w: 'strawberry', e: '🍓' },
    { w: 'watermelon', e: '🍉' }, { w: 'pear', e: '🍐' }, { w: 'cherries', e: '🍒' }, { w: 'lemon', e: '🍋' }, { w: 'pineapple', e: '🍍' }] },
  { id: 'body', name: 'Body', icon: '🖐️', color: '#9b5de5', items: [
    { w: 'eyes', e: '👀' }, { w: 'ear', e: '👂' }, { w: 'nose', e: '👃' }, { w: 'mouth', e: '👄' }, { w: 'hand', e: '✋' },
    { w: 'foot', e: '🦶' }, { w: 'tooth', e: '🦷' }, { w: 'arm', e: '💪' }] },
  { id: 'vehicles', name: 'Vehicles', icon: '🚗', color: '#457b9d', items: [
    { w: 'car', e: '🚗' }, { w: 'bus', e: '🚌' }, { w: 'train', e: '🚂' }, { w: 'plane', e: '✈️' }, { w: 'boat', e: '⛵' },
    { w: 'bike', e: '🚲' }, { w: 'truck', e: '🚚' }, { w: 'helicopter', e: '🚁' }, { w: 'fire truck', e: '🚒' }, { w: 'rocket', e: '🚀' }] },
];

const PRAYERS = [
  { id: 'mealtime', name: 'Mealtime', e: '🍽️', text: 'Thank you God for our food. Thank you for mommy and daddy. Amen.' },
  { id: 'bedtime', name: 'Bedtime', e: '🌙', text: 'Dear God, thank you for today. Keep me safe tonight. I love you. Amen.' },
  { id: 'morning', name: 'Morning', e: '🌅', text: 'Good morning God! Thank you for a brand new day. Amen.' },
  { id: 'thanks', name: 'Thank you', e: '💛', text: 'Thank you God for my family, my friends, and all the animals. You made everything. Amen.' },
];

const STORIES = [
  { id: 'creation', ref: 'Genesis 1', name: 'Creation', e: '🌍', pages: [
    { s: '🌍', t: 'God made the world.' }, { s: '☀️🌙⭐', t: 'God made the sun and the moon and the stars.' },
    { s: '🐘🐠🦜🌸', t: 'God made the animals and the flowers.' }, { s: '👶👧👦', t: 'God made you and me. God loves us!' }] },
  { id: 'noah', ref: 'Genesis 6 to 9', name: 'Noah', e: '🚢', pages: [
    { s: '👴🔨🚢', t: 'God told Noah to build a big boat.' }, { s: '🐘🐘🦒🦒🦁🦁', t: 'Noah put two of every animal inside.' },
    { s: '🌧️🌧️🚢🌧️', t: 'It rained and rained and rained.' }, { s: '🌈🚢🕊️', t: 'Then God made a beautiful rainbow.' }] },
  { id: 'david', ref: '1 Samuel 16 and 17', name: 'David', e: '🐑', pages: [
    { s: '👦🐑🐑', t: 'David was a little shepherd boy.' }, { s: '👦💪', t: 'God helped David to be brave.' },
    { s: '👦🙏', t: 'David was small, but God was with him.' }, { s: '❤️👨‍👩‍👧', t: 'God is with us too!' }] },
  { id: 'christmas', ref: 'Luke 2', name: 'Christmas', e: '👶', pages: [
    { s: '👩👨🐴', t: 'Mary and Joseph went to Bethlehem.' }, { s: '👶🌾🐄', t: 'Baby Jesus was born in a manger.' },
    { s: '⭐✨🌟', t: 'A bright star shone in the sky.' }, { s: '👼🎶❤️', t: 'The angels sang! Jesus is God\'s gift of love.' }] },
];

// Things to count in the "How many?" game (plural word for the question).
const COUNT_THINGS = [
  { e: '🍎', w: 'apples' }, { e: '⭐', w: 'stars' }, { e: '🐥', w: 'ducks' },
  { e: '🎈', w: 'balloons' }, { e: '🐟', w: 'fish' }, { e: '🌸', w: 'flowers' },
];
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// Every fixed line the app speaks (Brand Kit voice: short, warm, "we" and "let's", never "wrong").
const LINES = {
  hello: "Hi! I'm Pip. Let's find out together!",
  learn: "Let's learn!", play: "Let's play!", pray: "Let's talk to God.",
  tryAnother: "Let's try another!",
  locked: 'Ask a grown-up to open this.',
  noah: 'Noah took the animals on the ark.',
  snuggle: 'Time to snuggle in!',
  goodbye: 'Time to rest. See you tomorrow, little light!',
  stars: 'You got three stars! Yay!',
  pip: "Let's find out together!", ellie: "I'll never forget!", leo: 'God is with me. ROAR!',
  dovey: "Let's talk to God.", hoot: 'Gather round, little listeners.', hettie: 'Time to snuggle in!',
  dusty: "Slow and steady, I'm ready!",
};
const PRAISE = ['Great job!', 'Yay!', 'Wonderful!', 'You did it!'];
