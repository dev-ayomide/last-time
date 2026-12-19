// OSHA CSV -> compact data pack. Employer names, street addresses and coordinates are dropped here and never shipped.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { tokens } from '../shared/text.js';
import { zoneOf, ZONES } from '../shared/zones.js';
import { familyOf, FAMILIES } from '../shared/hazards.js';
const [src, out] = process.argv.slice(2);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const t = new TextDecoder('windows-1252').decode(fs.readFileSync(src));
const rows = [];
let row = [],
  s = 0,
  i = 0;
const N = t.length;
while (i < N) {
  let v;
  if (t[i] === '"') {
    let j = i + 1;
    for (;;) {
      j = t.indexOf('"', j);
      if (t[j + 1] === '"') j += 2;
      else break;
    }
    v = t.slice(i + 1, j).replace(/""/g, '"');
    i = j + 1;
  } else {
    s = i;
    while (i < N && t[i] !== ',' && t[i] !== '\n') i++;
    v = t.slice(s, i).replace(/\r$/, '');
  }
  row.push(v);
  while (t[i] === '\r') i++;
  if (t[i] === '\n' || i >= N) {
    rows.push(row);
    row = [];
  }
  i++;
}
const H = rows.shift();
const c = (n) => H.indexOf(n);
const K = Object.fromEntries(H.map((h) => [h, c(h)]));
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let redacted = 0;
let R = rows
  .filter((r) => r.length === H.length)
  .map((r) => {
    let n = r[K['Final Narrative']].replace(/\s+/g, ' ').trim();
    const emp = r[K.Employer].replace(/[,.]?\s*(inc|llc|corp|co|ltd|company|corporation)\.?$/i, '').trim();
    if (emp.length > 4) {
      const m = n.replace(new RegExp(esc(emp), 'ig'), '[employer]');
      if (m !== n) redacted++;
      n = m;
    }
    const side = (n.match(/\b(left|right)\b/i) || [])[1]?.toLowerCase();
    return {
      id: r[K.ID],
      y: +r[K.EventDate].slice(-4),
      st: r[K.State],
      n,
      z: zoneOf(r[K['Part of Body Title']]),
      sd: side === 'left' ? 1 : side === 'right' ? 2 : 0,
      f: familyOf(r[K.EventTitle], n),
      src: r[K.SourceTitle].trim(),
      ev: r[K.EventTitle].trim(),
      a: +r[K.Amputation] > 0,
      h: +r[K.Hospitalized] > 0,
    };
  });
// Similar reports sit together, so one search touches few files.
R.sort((a, b) => a.src.localeCompare(b.src) || a.ev.localeCompare(b.ev) || a.id.localeCompare(b.id));
const n = R.length,
  gz = (f, b) => fs.writeFileSync(path.join(out, f), zlib.gzipSync(b, { level: 9 }));
const CH = 2048;
let chunks = 0;
for (let k = 0; k < n; k += CH)
  gz(
    `r${chunks++}.bin`,
    JSON.stringify(R.slice(k, k + CH).map((r) => [r.id, r.n, r.st, (r.a ? 1 : 0) | (r.h ? 2 : 0)])),
  );
const meta = new Uint8Array(n * 3);
R.forEach((r, k) => {
  meta[k] = r.z | (r.sd << 5);
  meta[n + k] = r.f;
  meta[2 * n + k] = r.y - 2015;
});
gz('dots.bin', meta);
// Inverted index: term list (JSON) + delta-varint postings.
const idx = new Map(),
  len = new Uint8Array(n);
R.forEach((r, k) => {
  const body = tokens(r.n),
    set = new Set([...body, ...tokens(r.src)]);
  len[k] = Math.min(255, body.length);
  for (const w of set) {
    let a = idx.get(w);
    if (!a) idx.set(w, (a = []));
    a.push(k);
  }
});
const terms = [...idx.entries()].filter(([, a]) => a.length > 1).sort((a, b) => (a[0] < b[0] ? -1 : 1));
const buf = [],
  T = [];
for (const [w, a] of terms) {
  const st = buf.length;
  let p = 0;
  for (const d of a) {
    let x = d - p;
    p = d;
    while (x > 127) {
      buf.push((x & 127) | 128);
      x >>>= 7;
    }
    buf.push(x);
  }
  T.push([w, a.length, buf.length - st]);
}
const tj = Buffer.from(JSON.stringify({ n, chunk: CH, chunks, terms: T }));
const hd = Buffer.alloc(4);
hd.writeUInt32LE(tj.length);
gz('index.bin', Buffer.concat([hd, tj, Buffer.from(len), Buffer.from(buf)]));
const years = {};
R.forEach((r) => (years[r.y] = (years[r.y] || 0) + 1));
fs.writeFileSync(
  path.join(out, 'info.json'),
  JSON.stringify({
    reports: n,
    from: 'January 2015',
    to: 'December 2025',
    amputations: R.filter((r) => r.a).length,
    chunk: CH,
    chunks,
    years,
  }),
);
const cnt = (g, L) => L.map((x, k) => [x.id || x, R.filter((r) => r[g] === k).length]);
console.log(n, 'redacted', redacted, 'terms', T.length, 'side', R.filter((r) => r.sd).length);
console.log(cnt('z', ZONES).join(' '));
console.log(cnt('f', FAMILIES).join(' '));
