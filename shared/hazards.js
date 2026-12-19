// What hurt people, and the words a written procedure would use if it already dealt with that danger.
// Deliberately rule-based: every verdict can be traced to a sentence (or to the absence of one).
export const FAMILIES = [
  { id: 'other', label: 'something else', say: 'other causes' },
  {
    id: 'machine',
    label: 'caught in or hit by a running machine',
    gap: 'making sure the machine cannot start',
    ask: 'Switch it off, lock it, then try to start it before hands go near.',
    ev: /running (equipment|machinery|powered equipment)|moving part of machinery|entangled|machinery or equipment.*(operation|maintenance|cleaning)/i,
    ok: /lock\s?-?\s?(ed|ing)?\s?-?(out|off)|tag\s?-?(ged)?\s?-?out|\bloto\b|isolat(e|es|ed|ing|ors?)\b|isolation (valve|point|switch|lock|procedure)|unplug|disconnect|de-?\s?energi[sz]|(power|switch|turn|shut)(s|ed|ing)?\s+(it\s+|the\s+[\w\s]{1,25}\s+)?(off|down)|shut\s?(down|off)|zero energy|(cannot|can't|nobody can|no one can) (re)?start|prevent[\w\s]{0,20}start/i,
  },
  {
    id: 'fall',
    label: 'fell from a height',
    gap: 'stopping a fall from height',
    ask: 'Agree how nobody falls: guardrail, harness, or a footed and tied ladder.',
    ev: /fall.*(lower level|through|from)|fall or jump from|ladder|scaffold/i,
    ok: /harness|fall[\s-]?(protection|arrest|restraint)|guard\s?rail|hand\s?rail|lanyard|anchor|tie(d|s)?[\s-]?off|(three|3)[\s-]points?|(foot|secure|hold|tie|steady|stabili[sz])\w*\s+(the\s+)?(\w+\s+)?ladder|ladder\s+(is\s+|must be\s+)?(foot|secure|held|tied|stable|level)|(use|erect|build|inspect|check|from)\w*\s+(a\s+|an\s+|the\s+)?(\w+\s+)?scaffold|scaffold\w*\s+(tag|guard|is|must|has|with)|work(ing)? platform|scissor lift|edge protection|cover(s|ed)?\s+(the\s+)?(hole|opening|skylight)/i,
  },
  {
    id: 'slip',
    label: 'slipped or tripped',
    gap: 'keeping the floor clear and dry',
    ask: 'Clear the route and dry the floor before starting.',
    ev: /same level|slip|trip/i,
    ok: /(slip|trip)(s|ping|pery)?\s+(and\s+\w+\s+)?hazard|slippery|(avoid|prevent|watch|non|anti)\w*[\s-]+(\w+\s+){0,3}(slip|trip)|slip[\s-]resist|wet floor|dry(ing)? the floor|clear(ed|ing)? (the )?(floor|walkway|path|route|area|aisle)|(floor|walkway|path|route|aisle)s?\s+(is\s+|are\s+)?(clear|dry)|(clean|mop|wipe|clear|absorb)\w*\s+(up\s+)?(\w+\s+){0,2}spill|spill kit|housekeeping|(spread|put down|apply)\w*\s+(\w+\s+)?(salt|grit|sand)|(salt|grit)\s+the|mop\w*\s+(up|the|any)\b/i,
  },
  {
    id: 'electric',
    label: 'shocked or burned by electricity',
    gap: 'proving the power is dead',
    ask: 'Breaker off and locked, then test for voltage before touching.',
    ev: /electric/i,
    ok: /(test|check|verif|prov)\w*\s+(that\s+|for\s+|the\s+|it\s+is\s+|it's\s+|no\s+)*(dead|voltage|live|power|circuit)|breaker|de-?\s?energi[sz]|lock\s?-?(ed)?\s?-?out|insulated (glove|tool)|\bgfci\b|\brcd\b|isolat(e|es|ed|ing|ors?)\b|(safe|approach|clearance) distance|(power|switch|turn)(ed|ing)?\s+(it\s+|the\s+[\w\s]{1,25}\s+)?off/i,
  },
  {
    id: 'burn',
    label: 'burned by heat, steam or fire',
    gap: 'letting it cool and handling heat',
    ask: 'Let it cool, check the temperature, cover skin and face.',
    ev: /hot objects|steam|scald|ignition|fire|flame|burn|welding/i,
    ok: /cool(s|ed|ing)?(\s+down)?\b|(check|test|measur|confirm|verif)\w*\s+(\w+\s+){0,3}temperature|temperature\s+(is|must be|has)\s+(\w+\s+)?(below|under|safe|dropped)|heat[\s-]?(proof|resistant)|oven glove|face shield|hot work|fire (watch|blanket|extinguisher)|extinguisher|flammable|ventilat/i,
  },
  {
    id: 'heat',
    label: 'collapsed from working in heat',
    gap: 'working in hot weather',
    ask: 'Set water and shade breaks before you start, and watch each other.',
    ev: /environmental heat/i,
    ok: /shade|hydrat|drink(ing)? water|water break|rest break|heat (stress|illness|index|plan)|acclimat/i,
  },
  {
    id: 'vehicle',
    label: 'hit, crushed or thrown by a vehicle',
    gap: 'keeping people and vehicles apart',
    ask: 'Park and chock it, name a spotter, and agree where people stand.',
    ev: /vehicle|pedestrian|roadway|overturn|forklift|jack-?knif/i,
    ok: /spotter|banks?man|high[\s-]?vis|exclusion zone|(wheel )?chock|seat\s?-?belt|parking brake|hand\s?brake|traffic (control|plan|cone)|(place|put|set|use)\w*\s+(out\s+)?(\w+\s+)?cones?\b|pedestrian|marked walkway|(keep|stay|stick)\w*\s+to\s+(the\s+)?(\w+\s+)?walkway|eye contact|(sound|use|blow)\w*\s+(the\s+|your\s+)?horn\s+(before|when|at\s+(every\s+|each\s+|the\s+|all\s+)?(corner|crossing|blind|junction))/i,
  },
  {
    id: 'struck',
    label: 'hit by something that fell or flew',
    gap: 'staying out from under the load',
    ask: 'Secure what can fall, and keep everyone out from under it.',
    ev: /falling object|dislodged|flying|discharged|swinging|struck by (other )?(falling|object)|dropped/i,
    ok: /hard\s?hat|helmet|exclusion zone|barricad|cordon|secur(e|ed|ing) (the )?(load|tool|material|item|panel)|tag\s?line|tether|stand clear|keep clear|clear of the load|(safety|protective) (glasses|goggles|eyewear)|eye protection|(stay|keep)(ing)?\s+(\w+\s+)?out from under|secur(e|ed|ing) (what|anything|everything|whatever)/i,
  },
  {
    id: 'crush',
    label: 'crushed or pinched by something heavy',
    gap: 'holding the weight so hands stay clear',
    ask: 'Block or support the weight first, then say where hands go.',
    ev: /compressed|pinched|caught (in|between|or)|wedged|slipping or swinging object held|swinging door/i,
    ok: /pinch|hands? (clear|out of|away)|block(ed|ing|s)? (it|up|the (load|weight|wheel|machine|part|panel|unit|frame|roller|arm|bed|lift|jack))|prop(ped)?\b|support(ed|ing)? (the )?(weight|load|battery|panel|unit|frame)|(two|2)[\s-](person|people)|team lift|clamp|hoist|jack stand|lifting (aid|equipment|gear)/i,
  },
  {
    id: 'pressure',
    label: 'hit by a sudden release of pressure',
    gap: 'bleeding off the pressure',
    ask: 'Release the pressure and watch the gauge reach zero.',
    ev: /pressure|explosion|bursting/i,
    ok: /bleed|bled|depressur|reliev(e|ed|ing)|vent(ed|ing)?\b|zero pressure|pressure gauge|release (the |any )?pressure/i,
  },
  {
    id: 'toxic',
    label: 'poisoned or burned by a chemical',
    gap: 'the chemicals and the air',
    ask: 'Read the label, ventilate, and wear the right gloves and mask.',
    ev: /harmful substance|inhalation|chemical|intact skin|oxygen|toxic|corrosive/i,
    ok: /ventilat|respirator|\bmask\b|gas (monitor|test|detector)|safety data sheet|\bm?sds\b|(nitrile|chemical|rubber) glove|fume|eye ?wash/i,
  },
  {
    id: 'blade',
    label: 'cut by a blade or hand tool',
    gap: 'guarding the blade',
    ask: 'Guard on, cut-resistant gloves on, cut away from yourself.',
    ev: /held or wielded|handheld|hand tool|knife|blade|struck against/i,
    ok: /cut[\s-]?(resistant|proof)|chain\s?mail|mesh glove|blade (guard|cover)|guards? (is |are |in |on|fitted|closed)|push stick|retract|sheath|blade (to|at|set to) zero/i,
  },
  {
    id: 'strain',
    label: 'hurt by lifting or overdoing it',
    gap: 'sharing the lift',
    ask: 'Use a lifting aid or a second person.',
    ev: /overexertion|lifting|bending|repetitive|bodily/i,
    ok: /(two|2)[\s-](person|people)|team lift|lifting (aid|equipment|gear)|trolley|dolly|hoist|bend your knees|lift with/i,
  },
  {
    id: 'attack',
    label: 'hurt by a person or an animal',
    gap: 'what to do if someone or something attacks',
    ask: 'Do not go alone, and know the way out.',
    ev: /hitting, kicking|\banimal|\bbites?\b|\bstings?\b|\bshooting|\bstabbing|assault|violence|restrain|contact with person/i,
    ok: /not (go |work )?alone|buddy|de-?escalat|panic (button|alarm)|(check|look|watch)\w*\s+(\w+\s+){0,3}(insect|nest|wasp|bees?|dogs?|animal|snake)s?\b|repellent/i,
  },
  {
    id: 'buried',
    label: 'buried or crushed by a collapse',
    gap: 'stopping the sides or structure collapsing',
    ask: 'Shore, slope or box it, and nobody goes in until it is checked.',
    ev: /excavation|trench|cave-?in|engulf|collaps/i,
    ok: /shor(e|ed|ing)\b|trench box|shield(ed|ing)?|slop(e|ed|ing) (the )?(sides?|walls?|back)|benching|brac(e|ed|ing)\b|competent person/i,
  },
];
const ORDER = [
  'buried',
  'heat',
  'electric',
  'attack',
  'machine',
  'vehicle',
  'fall',
  'slip',
  'pressure',
  'burn',
  'toxic',
  'struck',
  'crush',
  'strain',
  'blade',
];
const AT = Object.fromEntries(FAMILIES.map((f, i) => [f.id, i]));
export function familyOf(event, narrative = '') {
  const e = event || '';
  if (/same level/i.test(e)) return AT.slip;
  if (/lower level|fall through/i.test(e)) return AT.fall;
  for (const id of ORDER) if (FAMILIES[AT[id]].ev.test(e)) return AT[id];
  // OSHA left the cause vague: take it from the description only when the wording is plain.
  if (/\b(shocked|electrocuted|arc flash)\b/i.test(narrative)) return AT.electric;
  if (/\bfell (from|off|through|approximately|\d+)/i.test(narrative)) return AT.fall;
  if (
    /\b(amputat|caught in|pulled into)\w*/i.test(narrative) &&
    /\b(machine|saw|conveyor|blade|roller|press|slicer|mixer)\b/i.test(narrative)
  )
    return AT.machine;
  return AT.other;
}

// Things people switch off that have nothing to do with the danger.
const EVERYDAY =
  /\b(turn|switch|shut|power)\w*\s+(off|down)?\s*((all|the|any|your)\s+)*(office\s+|work\s+)?(lights?|lamps?|taps?|faucets?|computers?|laptops?|phones?|radios?|music|tvs?|monitors?|screens?)\b(\s+(off|down))?/gi;
const SKIPPED =
  /\b(no need (to|for)|not necessary to|(don'?t|do not|never) (need|have|bother)( to)?|skip(ping)?|never mind|unless)\b[^.;]*$/i;
const FORBIDDEN = /\b(don'?t|do not|never|no|not)\s+(\w+\s+)?$/i;
const WITHOUT = /\bwithout\b[^.;]*$/i,
  NEVER_WITHOUT = /\b(never|not|don'?t|no one|nobody|cannot|can'?t)\b.*\bwithout\b/i;
const NOT_NEEDED =
  /^[^.;]*\b((is|are)\s+(not|never)\s+(needed|required|necessary)|isn'?t needed|aren'?t needed|optional)\b/i;
/** True only when the sentence tells people to do it. "Do not lock out for quick jobs" does not count. */
function tellsYouTo(sentence, pattern) {
  const s = sentence.replace(EVERYDAY, ' ');
  const m = s.match(pattern);
  if (!m) return false;
  const before = s.slice(0, m.index),
    after = s.slice(m.index + m[0].length);
  if (NEVER_WITHOUT.test(before + m[0])) return true;
  return !SKIPPED.test(before) && !FORBIDDEN.test(before) && !WITHOUT.test(before) && !NOT_NEEDED.test(after);
}
export function sentences(text) {
  return String(text || '')
    .split(/\n+|(?<=[.!?;])\s+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length > 2);
}
/** Which dangers does this procedure already deal with? counts: reports per family index among the closest matches. */
export function checkProcedure(text, counts) {
  const S = sentences(text);
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  return FAMILIES.map((f, i) => ({ f, n: counts[i] }))
    .filter(({ f, n }) => f.ok && n >= 2 && n / total >= 0.08)
    .sort((a, b) => b.n - a.n)
    .map(({ f, n }) => {
      const hit = S.find((s) => tellsYouTo(s, f.ok));
      return {
        id: f.id,
        label: f.label,
        gap: f.gap,
        ask: f.ask,
        count: n,
        total,
        covered: !!hit,
        quote: hit || null,
      };
    });
}
