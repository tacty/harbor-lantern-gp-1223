// Harbor Lantern Grand Prix — shared constants and the starting grid.
window.HL = window.HL || {};

HL.WORLD = { width: 2600, height: 1800 };
HL.RACE = { laps: 3, racers: 8, roadHalfWidth: 118 };

// Eight original harbor racers. The player always starts in slot 5,
// so the opening laps are about fighting through the pack.
HL.RACERS = [
  { name: 'MIO',   color: '#ff5d73', dark: '#b92c42', helmet: '#ffe9ec', skill: 0.985 },
  { name: 'KAI',   color: '#2ec4b6', dark: '#147d72', helmet: '#e6fffb', skill: 0.972 },
  { name: 'SORA',  color: '#4d96ff', dark: '#2456b8', helmet: '#eaf2ff', skill: 0.965 },
  { name: 'YUKI',  color: '#f4f1de', dark: '#b8b09a', helmet: '#ff5d73', skill: 0.958 },
  { name: 'YOU',   color: '#ffb703', dark: '#c47f02', helmet: '#17324f', skill: 1.0, player: true },
  { name: 'REN',   color: '#9b5de5', dark: '#5e2b9e', helmet: '#f1e6ff', skill: 0.95 },
  { name: 'HANA',  color: '#f15bb5', dark: '#a81e74', helmet: '#fff0f8', skill: 0.943 },
  { name: 'TAO',   color: '#6a994e', dark: '#3f6b2c', helmet: '#f2f7e8', skill: 0.936 },
];

// Item crates hand out one of these. Names and art are original to
// this little harbor circuit.
HL.ITEMS = {
  nitro:  { label: 'NITRO',  icon: '▲', color: '#ff8c42', blurb: 'A lantern-flame boost' },
  shield: { label: 'BUBBLE', icon: '○', color: '#5ec8e6', blurb: 'A soap-bubble shield' },
  melon:  { label: 'MELON',  icon: '◐', color: '#7bc950', blurb: 'Drop a slippery rind' },
  magnet: { label: 'MAGNET', icon: '∩', color: '#ef476f', blurb: 'Yank yourself to the kart ahead' },
};
HL.ITEM_KEYS = Object.keys(HL.ITEMS);

// Palette for the dusk harbor: deep water, warm lanterns, dark asphalt.
HL.PALETTE = {
  water: '#0d3b54', waterLight: '#14506e', sand: '#e8cf9f',
  grass: '#2e7d5b', grassDark: '#256a4c', asphalt: '#33393f',
  asphaltLight: '#3d454d', curbRed: '#e4572e', curbWhite: '#f7f3e9',
  lantern: '#ffd166', ink: '#12212e', paper: '#fff8e7',
};

// Deterministic pseudo-random generator so scenery is identical on
// every load (and in every screenshot).
HL.seededRandom = function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

HL.clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
HL.lerp = (a, b, t) => a + (b - a) * t;
HL.angleWrap = function angleWrap(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
};
HL.formatTime = function formatTime(seconds) {
  if (!isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};
