// Tokeniser shared by the index builder, the browser and the Rovo actions, so all three agree.
const STOP = new Set(
  (
    'a an and are as at be been being but by for from had has have he her hers him his i if in into is it its of off on or our out over she so than that the their them then there they this those to under up upon was we were what when where which while who will with you your new old do does did not no yes ' +
    'employee employees worker workers injured injury hospitalized hospitalised hospital resulting resulted sustained suffered job task work order need needs please'
  ).split(' '),
);

const IRREGULAR = {
  fell: 'fall',
  cut: 'cut',
  struck: 'strik',
  caught: 'catch',
  froze: 'freez',
  frozen: 'freez',
  knives: 'knif',
  shelves: 'shelf',
  shelving: 'shelf',
  mowing: 'mow',
  mower: 'mow',
  snowblower: 'snow blow',
  snowblowers: 'snow blow',
  snowblowing: 'snow blow',
  forklifts: 'forklift',
  lightbulb: 'light bulb',
  lightbulbs: 'light bulb',
  dishwasher: 'dishwash',
  tyre: 'tir',
  tyres: 'tir',
  lorry: 'truck',
  lorries: 'truck',
  aluminium: 'aluminum',
  replacement: 'replac',
  replacements: 'replac',
  installation: 'install',
  installations: 'install',
  repair: 'repair',
  maintenance: 'maintenanc',
  maintain: 'maintenanc',
  toner: 'toner',
  tower: 'tower',
  towers: 'tower',
};

export function stem(w) {
  if (IRREGULAR[w]) return IRREGULAR[w];
  if (w.length <= 3) return w;
  let s = w.replace(/ies$/, 'y').replace(/(?:ing|ers|er|ed|es|s)$/, '');
  if (s.length < 3) s = w;
  return s.replace(/([b-df-hj-np-tv-z])\1$/, '$1').replace(/[ey]$/, '');
}

export function tokens(text) {
  const out = [];
  for (const w of String(text || '')
    .toLowerCase()
    .match(/[a-z]+/g) || []) {
    if (w.length < 2 || STOP.has(w)) continue;
    for (const s of stem(w).split(' ')) out.push(s);
  }
  return out;
}

// Plain-language equivalents. A synonym counts for less than the word the person typed.
const GROUPS = [
  ['replac', 'chang', 'swap', 'install'],
  ['clean', 'wash', 'wip', 'clear'],
  ['repair', 'fix', 'servic', 'maintenanc'],
  ['unjam', 'jam', 'clog', 'unclog', 'clear'],
  ['trim', 'prun', 'cut'],
  ['restock', 'stock'],
  ['empt', 'drain', 'chang', 'dump'],
  ['freez', 'cool', 'refrigerator'],
  ['mov', 'carry', 'lift', 'relocat'],
  ['paint', 'stain'],
  ['photocopi', 'copi', 'printer'],
  ['gutter', 'downspout'],
  ['oil', 'greas'],
  ['truck', 'trailer'],
  ['lawn', 'grass'],
  ['roller', 'roll'],
  ['test', 'inspect', 'check'],
  ['bulb', 'fixtur', 'light', 'lamp'],
  ['ceil', 'overhead'],
].map((g) => g.map((w) => stem(w)));
export const ACTIONS = new Set(
  'replac chang swap install clean wash wip clear repair fix servic maintenanc unjam unclog trim prun restock stock empt drain dump mov carry lift relocat paint test inspect check cut set adjust load unload remov build open clos'
    .split(' ')
    .map(stem),
);

export function synonyms(term) {
  const out = new Set();
  for (const g of GROUPS) if (g.includes(term)) g.forEach((w) => w !== term && out.add(w));
  return [...out];
}
