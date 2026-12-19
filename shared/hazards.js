// What hurt people, and the words a written procedure would use if it already dealt with that danger.
// Deliberately rule-based: every verdict can be traced to a sentence (or to the absence of one).
export const FAMILIES = [
  { id: 'other', label: 'something else', say: 'other causes' },
  { id: 'machine', label: 'caught in or hit by a running machine', gap: 'making sure the machine cannot start', ask: 'Switch it off, lock it, then try to start it before hands go near.',
    ev: /running (equipment|machinery|powered equipment)|moving part of machinery|entangled|machinery or equipment.*(operation|maintenance|cleaning)/i,
    ok: /lock\s?-?\s?(ed|ing)?\s?-?(out|off)|tag\s?-?(ged)?\s?-?out|\bloto\b|isolat|unplug|disconnect|de-?\s?energi[sz]|(power|switch|turn|shut)(s|ed|ing)?\s+(it\s+|the\s+[\w\s]{1,25}\s+)?(off|down)|shut\s?(down|off)|zero energy|cannot (re)?start|can't (re)?start|prevent[\w\s]{0,20}start/i },
  { id: 'fall', label: 'fell from a height', gap: 'stopping a fall from height', ask: 'Agree how nobody falls: guardrail, harness, or a footed and tied ladder.',
    ev: /fall.*(lower level|through|from)|fall or jump from|ladder|scaffold/i,
    ok: /harness|fall[\s-]?(protection|arrest|restraint)|guard\s?rail|hand\s?rail|lanyard|anchor|tie(d|s)?[\s-]?off|(three|3)[\s-]points?|(foot|secure|hold|tie|steady|stabili[sz])\w*\s+(the\s+)?(\w+\s+)?ladder|ladder\s+(is\s+|must be\s+)?(foot|secure|held|tied|stable|level)|scaffold|work(ing)? platform|scissor lift|edge protection|cover(s|ed)?\s+(the\s+)?(hole|opening|skylight)/i },
  { id: 'slip', label: 'slipped or tripped', gap: 'keeping the floor clear and dry', ask: 'Clear the route and dry the floor before starting.',
    ev: /same level|slip|trip/i,
    ok: /slip|trip|wet floor|dry(ing)? the floor|clear(ed|ing)? (the )?(floor|walkway|path|route|area|aisle)|spill|housekeeping|salt|grit|mop/i },
  { id: 'electric', label: 'shocked or burned by electricity', gap: 'proving the power is dead', ask: 'Breaker off and locked, then test for voltage before touching.',
    ev: /electric/i,
    ok: /(test|check|verif|prov)\w*\s+(that\s+|for\s+|the\s+|it\s+is\s+|it's\s+|no\s+)*(dead|voltage|live|power|circuit)|breaker|de-?\s?energi[sz]|lock\s?-?(ed)?\s?-?out|insulated (glove|tool)|\bgfci\b|\brcd\b|isolat|(safe|approach|clearance) distance|(power|switch|turn)(ed|ing)?\s+(it\s+|the\s+[\w\s]{1,25}\s+)?off/i },
  { id: 'burn', label: 'burned by heat, steam or fire', gap: 'letting it cool and handling heat', ask: 'Let it cool, check the temperature, cover skin and face.',
    ev: /hot objects|steam|scald|ignition|fire|flame|burn|welding/i,
    ok: /cool(s|ed|ing)?(\s+down)?\b|temperature|heat[\s-]?(proof|resistant)|oven glove|face shield|hot work|fire (watch|blanket|extinguisher)|extinguisher|flammable|ventilat/i },
  { id: 'heat', label: 'collapsed from working in heat', gap: 'working in hot weather', ask: 'Set water and shade breaks before you start, and watch each other.',
    ev: /environmental heat/i, ok: /shade|hydrat|drink(ing)? water|water break|rest break|heat (stress|illness|index|plan)|acclimat/i },
  { id: 'vehicle', label: 'hit, crushed or thrown by a vehicle', gap: 'keeping people and vehicles apart', ask: 'Park and chock it, name a spotter, and agree where people stand.',
    ev: /vehicle|pedestrian|roadway|overturn|forklift|jack-?knif/i,
    ok: /spotter|banks?man|high[\s-]?vis|exclusion zone|(wheel )?chock|seat\s?-?belt|parking brake|hand\s?brake|traffic (control|plan|cone)|cones?\b|pedestrian|walkway|eye contact|horn/i },
  { id: 'struck', label: 'hit by something that fell or flew', gap: 'staying out from under the load', ask: 'Secure what can fall, and keep everyone out from under it.',
    ev: /falling object|dislodged|flying|discharged|swinging|struck by (other )?(falling|object)|dropped/i,
    ok: /hard\s?hat|helmet|exclusion zone|barricad|cordon|secur(e|ed|ing) (the )?(load|tool|material|item|panel)|tag\s?line|tether|stand clear|keep clear|clear of the load|(safety|protective) (glasses|goggles|eyewear)|eye protection|stay(ing)? out from under/i },
  { id: 'crush', label: 'crushed or pinched by something heavy', gap: 'holding the weight so hands stay clear', ask: 'Block or support the weight first, then say where hands go.',
    ev: /compressed|pinched|caught (in|between|or)|wedged|slipping or swinging object held|swinging door/i,
    ok: /pinch|hands? (clear|out of|away)|block(ed|ing)? (it|up|the)|prop(ped)?\b|support(ed|ing)? (the )?(weight|load|battery|panel|unit|frame)|(two|2)[\s-](person|people)|team lift|clamp|hoist|jack stand|lifting (aid|equipment|gear)/i },
  { id: 'pressure', label: 'hit by a sudden release of pressure', gap: 'bleeding off the pressure', ask: 'Release the pressure and watch the gauge reach zero.',
    ev: /pressure|explosion|bursting/i, ok: /bleed|bled|depressur|reliev(e|ed|ing)|vent(ed|ing)?\b|zero pressure|pressure gauge|release (the |any )?pressure/i },
  { id: 'toxic', label: 'poisoned or burned by a chemical', gap: 'the chemicals and the air', ask: 'Read the label, ventilate, and wear the right gloves and mask.',
    ev: /harmful substance|inhalation|chemical|intact skin|oxygen|toxic|corrosive/i, ok: /ventilat|respirator|\bmask\b|gas (monitor|test|detector)|safety data sheet|\bm?sds\b|(nitrile|chemical|rubber) glove|fume|eye ?wash/i },
  { id: 'blade', label: 'cut by a blade or hand tool', gap: 'guarding the blade', ask: 'Guard on, cut-resistant gloves on, cut away from yourself.',
    ev: /held or wielded|handheld|hand tool|knife|blade|struck against/i, ok: /cut[\s-]?(resistant|proof)|chain\s?mail|mesh glove|blade (guard|cover)|guards? (is |are |in |on|fitted|closed)|push stick|retract|sheath|blade (to|at|set to) zero/i },
  { id: 'strain', label: 'hurt by lifting or overdoing it', gap: 'sharing the lift', ask: 'Use a lifting aid or a second person.',
    ev: /overexertion|lifting|bending|repetitive|bodily/i, ok: /(two|2)[\s-](person|people)|team lift|lifting (aid|equipment|gear)|trolley|dolly|hoist|bend your knees|lift with/i },
  { id: 'attack', label: 'hurt by a person or an animal', gap: 'what to do if someone or something attacks', ask: 'Do not go alone, and know the way out.',
    ev: /hitting, kicking|\banimal|\bbites?\b|\bstings?\b|\bshooting|\bstabbing|assault|violence|restrain|contact with person/i, ok: /not (go |work )?alone|buddy|de-?escalat|panic|insect|repellent|nest|wasp|bee|\bdog\b/i },
  { id: 'buried', label: 'buried or crushed by a collapse', gap: 'stopping the sides or structure collapsing', ask: 'Shore, slope or box it, and nobody goes in until it is checked.',
    ev: /excavation|trench|cave-?in|engulf|collaps/i, ok: /shor(e|ed|ing)\b|trench box|shield(ed|ing)?|slop(e|ed|ing) (the )?(sides?|walls?|back)|benching|brac(e|ed|ing)\b|competent person/i },
];
const ORDER = ['buried', 'heat', 'electric', 'attack', 'machine', 'vehicle', 'fall', 'slip', 'pressure', 'burn', 'toxic', 'struck', 'crush', 'strain', 'blade'];
const AT = Object.fromEntries(FAMILIES.map((f, i) => [f.id, i]));
export function familyOf(event, narrative = '') {
  const e = event || '';
  if (/same level/i.test(e)) return AT.slip;
  if (/lower level|fall through/i.test(e)) return AT.fall;
  for (const id of ORDER) if (FAMILIES[AT[id]].ev.test(e)) return AT[id];
  // OSHA left the cause vague: take it from the description only when the wording is plain.
  if (/\b(shocked|electrocuted|arc flash)\b/i.test(narrative)) return AT.electric;
  if (/\bfell (from|off|through|approximately|\d+)/i.test(narrative)) return AT.fall;
  if (/\b(amputat|caught in|pulled into)\w*/i.test(narrative) && /\b(machine|saw|conveyor|blade|roller|press|slicer|mixer)\b/i.test(narrative)) return AT.machine;
  return AT.other;
}

const NEG = /\b(no need to|not necessary to|don'?t (need to|have to|bother)|do not (need to|have to)|without|skip|never mind|unless)\b[^.;]*$/i;
export function sentences(text) {
  return String(text || '').split(/\n+|(?<=[.!?;])\s+/).map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s.length > 2);
}
/** Which dangers does this procedure already deal with? counts: reports per family index among the closest matches. */
export function checkProcedure(text, counts) {
  const S = sentences(text); const total = counts.reduce((a, b) => a + b, 0) || 1;
  return FAMILIES.map((f, i) => ({ f, n: counts[i] })).filter(({ f, n }) => f.ok && n >= 2 && n / total >= 0.08).sort((a, b) => b.n - a.n).map(({ f, n }) => {
    const hit = S.find((s) => { const m = s.match(f.ok); return m && !NEG.test(s.slice(0, m.index)); });
    return { id: f.id, label: f.label, gap: f.gap, ask: f.ask, count: n, total, covered: !!hit, quote: hit || null };
  });
}
