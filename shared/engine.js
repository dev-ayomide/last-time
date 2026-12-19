// Search over every report. No AI and no network calls beyond the app's own files.
import { tokens, synonyms, ACTIONS } from './text.js';
import { FAMILIES } from './hazards.js';
import { ZONES } from './zones.js';

export function openIndex(bytes, dots) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tl = dv.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + tl)));
  const n = head.n;
  const len = bytes.subarray(4 + tl, 4 + tl + n);
  let off = 4 + tl + n;
  const terms = new Map();
  for (const [w, df, size] of head.terms) {
    terms.set(w, { df, off, size });
    off += size;
  }
  let sum = 0;
  for (const l of len) sum += l;
  return {
    n,
    chunk: head.chunk,
    len,
    avg: sum / n,
    terms,
    bytes,
    zone: (i) => dots[i] & 31,
    side: (i) => dots[i] >> 5,
    family: (i) => dots[n + i],
    year: (i) => 2015 + dots[2 * n + i],
  };
}
function postings(ix, t) {
  const b = ix.bytes,
    out = new Uint32Array(t.df);
  let p = t.off,
    prev = 0;
  for (let k = 0; k < t.df; k++) {
    let x = 0,
      s = 0,
      c;
    do {
      c = b[p++];
      x |= (c & 127) << s;
      s += 7;
    } while (c & 128);
    prev += x;
    out[k] = prev;
  }
  return out;
}
const idf = (ix, df) => Math.log(1 + (ix.n - df + 0.5) / (df + 0.5));

/** Work item titles carry locations and tags that say nothing about the task: "[URGENT] ... on line 3". */
export const plainJob = (q) => {
  const t = String(q || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(
      /\b(?:on|in|at|for|to)?\s*(?:the\s+)?(?:line|bay|unit|building|bldg|floor|room|area|zone|level|store|site|dock|cell|aisle|no\.?|number)\s*#?\s*(?:\d+\w*|[a-z])\b/gi,
      ' ',
    )
    .replace(/#?\b\d+\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return tokens(t).length ? t : String(q || '');
};

/** First pass: which reports mention this job at all. */
export function candidates(ix, query) {
  const all = [...new Set(tokens(query))];
  const known = all.filter((w) => ix.terms.has(w));
  const score = new Float32Array(ix.n),
    cover = new Float32Array(ix.n),
    touched = [];
  let total = 0;
  const nounCount = known.filter((w) => !ACTIONS.has(w)).length;
  const parts = known.map((w) => {
    const t = ix.terms.get(w);
    let weight = idf(ix, t.df);
    if (ACTIONS.has(w) && nounCount) weight *= 0.6;
    total += weight;
    return { w, weight };
  });
  for (const w of all) if (!ix.terms.has(w) && !synonyms(w).some((s) => ix.terms.has(s))) total += 6; // a word no report uses makes every match weaker
  for (const { w, weight } of parts) {
    const best = new Map();
    for (const [v, k] of [[w, 1], ...synonyms(w).map((s) => [s, 0.75])]) {
      const t = ix.terms.get(v);
      if (!t) continue;
      for (const i of postings(ix, t)) if ((best.get(i) || 0) < k) best.set(i, k);
    }
    for (const [i, k] of best) {
      if (!score[i]) touched.push(i);
      score[i] += weight * k * (2.2 / (1 + 1.2 * (0.4 + (0.6 * ix.len[i]) / ix.avg)));
      cover[i] += weight * k;
    }
  }
  touched.sort((a, b) => cover[b] * 2 + score[b] - (cover[a] * 2 + score[a]) || a - b);
  return {
    terms: known,
    unknown: all.filter((w) => !ix.terms.has(w)),
    total: total || 1,
    list: touched,
    score,
    cover,
  };
}

// "An employee was cleaning a slicer when ..." -> the part before the accident is the job itself.
export function jobClause(text) {
  const first = text
    .split(/(?<=[a-z0-9)]\.)\s+/)
    .slice(0, 2)
    .join(' ');
  const m = first.search(
    /\b(when|causing|and (fell|was struck|amputated|lacerated|sustained|suffered|injured)|resulting)\b/i,
  );
  return m > 25 ? first.slice(0, m) : first;
}
/** Second pass: read the text, reward reports where the job words sit together in the job itself. */
function closeness(terms, text) {
  const eq = terms.map((t) => new Set([t, ...synonyms(t)]));
  const clause = tokens(jobClause(text));
  const pos = eq.map((s) => clause.flatMap((w, i) => (s.has(w) ? [i] : [])));
  const inJob = pos.filter((p) => p.length).length / terms.length;
  if (terms.length === 1) return inJob;
  let near = 0;
  for (let k = 1; k < pos.length; k++) {
    let d = 99;
    for (const a of pos[k - 1]) for (const b of pos[k]) d = Math.min(d, Math.abs(a - b));
    near += d <= 2 ? 1 : d <= 5 ? 0.6 : d < 99 ? 0.2 : 0;
  }
  return inJob * 0.6 + (near / (pos.length - 1)) * 0.4;
}

export const CLOSE = 0.72;
/**
 * loadChunk(k) -> [[oshaId, narrative, state, flags], ...]
 * Returns the people this happened to, and an honest strength for the match.
 */
async function searchOnce(ix, query, loadChunk, { read = 240, show = 60 } = {}) {
  const c = candidates(ix, query);
  if (!c.terms.length)
    return { query, people: [], strength: 'none', families: [], terms: [], unknown: c.unknown, mentions: 0 };
  const pool = c.list.slice(0, read);
  const need = [...new Set(pool.map((i) => Math.floor(i / ix.chunk)))];
  const loaded = new Map(await Promise.all(need.map(async (k) => [k, await loadChunk(k)])));
  const seen = new Set();
  const people = pool
    .map((i) => {
      const [id, text, state, flags] = loaded.get(Math.floor(i / ix.chunk))[i % ix.chunk];
      const cov = Math.min(1, c.cover[i] / c.total);
      const near = closeness(c.terms, text);
      return {
        i,
        id,
        text,
        state,
        amputation: !!(flags & 1),
        hospital: !!(flags & 2),
        year: ix.year(i),
        zone: ZONES[ix.zone(i)],
        side: ['', 'left', 'right'][ix.side(i)],
        family: ix.family(i),
        fit: cov * 0.62 + near * 0.38,
        cov,
      };
    })
    .filter((p) => {
      const k = p.text.slice(0, 160);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => b.fit - a.fit || b.year - a.year);
  const close = people.filter((p) => p.fit >= CLOSE);
  const strength = close.length >= 12 ? 'strong' : close.length >= 4 ? 'some' : 'few';
  const shown = close.slice(0, show); // never pad with unrelated reports
  const counts = FAMILIES.map((_, f) => shown.filter((p) => p.family === f).length);
  return {
    query,
    people: shown,
    close: close.length,
    capped: close.length >= pool.length,
    strength,
    counts,
    terms: c.terms,
    unknown: c.unknown,
    mentions: c.list.filter((i) => c.cover[i] / c.total >= 0.95).length,
  };
}

/** If very few reports match every word, drop one word, say so, and never drop the thing being worked on. */
export async function search(ix, title, loadChunk, opts = {}) {
  const query = plainJob(title);
  const full = await searchOnce(ix, query, loadChunk, opts);
  if (full.strength !== 'few' || full.terms.length < 3 || full.unknown.length)
    return { ...full, broadened: null };
  const words = [
    ...new Map(
      (query.toLowerCase().match(/[a-z]+/g) || []).flatMap((w) => tokens(w).map((t) => [t, w])),
    ).entries(),
  ].filter(([t]) => full.terms.includes(t));
  // "Clean the commercial oven" is about the oven: the last thing named before for/from/on/in is never dropped.
  const phrase = query.split(/\b(?:for|from|on|onto|in|into|with|near|at|by|of|using)\b/i)[0];
  const things = tokens(phrase).filter((t) => full.terms.includes(t) && !ACTIONS.has(t));
  const rare = things.at(-1) || full.terms.at(-1);
  let best = null;
  for (const [drop] of words) {
    if (drop === rare) continue;
    const kept = words.filter(([t]) => t !== drop).map(([, w]) => w);
    const r = await searchOnce(ix, kept.join(' '), loadChunk, opts);
    if (r.close >= 4 && (!best || r.close > best.close)) best = { ...r, broadened: kept.join(' ') };
  }
  return best ? { ...best, query, exact: full.close } : { ...full, broadened: null };
}
