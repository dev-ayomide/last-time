import { build } from 'esbuild';
import fs from 'node:fs';
const mock = process.argv.includes('--mock');
const out = mock ? 'preview' : 'static/app';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(`${out}/fonts`, { recursive: true });
await build({
  entryPoints: ['ui/app.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  outfile: `${out}/app.js`,
  plugins: mock
    ? [
        {
          name: 'mock',
          setup: (b) =>
            b.onResolve({ filter: /\/host\.js$/ }, () => ({
              path: new URL('../ui/host.mock.js', import.meta.url).pathname.replace(/%20/g, ' '),
            })),
        },
      ]
    : [],
});
for (const f of ['index.html', 'app.css', 'icon.svg']) fs.copyFileSync(`ui/${f}`, `${out}/${f}`);
for (const w of [400, 700, 900])
  fs.copyFileSync(
    `node_modules/@fontsource/overpass/files/overpass-latin-${w}-normal.woff2`,
    `${out}/fonts/overpass-latin-${w}-normal.woff2`,
  );
fs.cpSync('data', `${out}/data`, { recursive: true });
console.log(out, (fs.statSync(`${out}/app.js`).size / 1024).toFixed(0) + ' KB js');
