export function adfToText(n) {
  if (!n) return '';
  if (n.type === 'text') return n.text || '';
  if (n.type === 'hardBreak') return '\n';
  const s = (n.content || []).map(adfToText).join('');
  return ['paragraph', 'heading', 'listItem', 'tableCell', 'codeBlock'].includes(n.type) ? `${s}\n` : s;
}
const ENT = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  deg: '°',
};
export const storageToText = (h) =>
  String(h || '')
    .replace(/<ac:parameter[\s\S]*?<\/ac:parameter>/g, '')
    .replace(/<\/(p|li|h[1-6]|tr|td|th|div)>|<br\s*\/?>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&(\w+);/g, (m, e) => ENT[e] ?? m)
    .replace(/\n{2,}/g, '\n')
    .trim();
export const xml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const p = (t, strong) => ({
  type: 'paragraph',
  content: [{ type: 'text', text: t, ...(strong ? { marks: [{ type: 'strong' }] } : {}) }],
});
export const briefAdf = (b) => ({
  type: 'doc',
  version: 1,
  content: [
    {
      type: 'panel',
      attrs: { panelType: 'warning' },
      content: [
        p('Crew briefing from Last Time', true),
        ...b.lines.map((l) => p(l)),
        { type: 'orderedList', content: b.asks.map((a) => ({ type: 'listItem', content: [p(a)] })) },
        p(b.close, true),
      ],
    },
    ...(b.source ? [p(`Source: ${b.source}. Supports your risk assessment; does not replace it.`)] : []),
  ],
});
export const MARK = 'Before you start: what hurt people doing this job';
export const warningStorage = (job, gaps) =>
  `<ac:structured-macro ac:name="warning"><ac:rich-text-body><p><strong>${MARK}</strong></p><ul>${gaps.map((g) => `<li><strong>${xml(g.ask)}</strong> ${g.count} of ${g.total} people in the closest OSHA severe injury reports were ${xml(g.label)}.</li>`).join('')}</ul><p>Added with Last Time for “${xml(job)}”. Reports cover January 2015 to December 2025.</p></ac:rich-text-body></ac:structured-macro>`;
