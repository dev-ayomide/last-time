import { openPack } from '../shared/node-data.js';
import { search } from '../shared/engine.js';
import { FAMILIES } from '../shared/hazards.js';
const { ix, load } = openPack('data');
const show = +(process.argv[2] || 4);
for (const q of process.argv.slice(3)) {
  const t = performance.now();
  const r = await search(ix, q, load);
  console.log(
    `\n## ${q} | ${r.strength} close=${r.close} ${r.broadened ? 'BROADENED:' + r.broadened : ''} ${(performance.now() - t).toFixed(0)}ms | ${r.counts
      ?.map((n, i) => [n, FAMILIES[i].id])
      .filter((x) => x[0])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 4)
      .map((x) => x[1] + ':' + x[0])
      .join(' ')}`,
  );
  r.people
    .slice(0, show)
    .forEach((p) => console.log(`- ${p.fit.toFixed(2)} [${p.zone}] ${p.text.slice(0, 135)}`));
}
