import { FAMILIES, sentences } from './hazards.js';
/** The one-minute talk. Built from the reports and the procedure check; nothing is invented. */
export function briefing({ job, result, person, checks }) {
  const n = result.people.length;
  const rank = result.counts
    .map((c, i) => ({ c, f: FAMILIES[i] }))
    .filter((x) => x.c && x.f.ask)
    .sort((a, b) => b.c - a.c);
  const miss = (checks || []).filter((c) => !c.covered);
  const order = [
    ...miss.map((m) => FAMILIES.find((f) => f.id === m.id)),
    ...rank.filter((x, i) => !i || (x.c >= 3 && x.c / n >= 0.05)).map((x) => x.f),
  ];
  const asks = [...new Map(order.map((f) => [f.id, f.ask])).values()].slice(0, 3);
  const lines = [`Our job: ${job.replace(/[.\s]+$/, '')}.`];
  const some =
    n >= 4 ? ` ${rank[0] ? `${rank[0].c} of the ${n} closest reports: ${rank[0].f.label}.` : ''}` : '';
  lines.push(`${n === 1 ? 'Someone has' : 'People have'} been badly hurt doing work like this.${some}`);
  if (person) lines.push(`One of them, in ${person.year}: ${sentences(person.text).slice(0, 2).join(' ')}`);
  lines.push('Before we start:');
  return {
    lines,
    asks,
    close: 'What is different today? Anyone can stop the job.',
    source: person ? `OSHA report ${person.id}` : '',
  };
}
