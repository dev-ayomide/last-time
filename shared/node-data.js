import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { openIndex } from './engine.js';
export function openPack(dir) {
  const rd = (f) => zlib.gunzipSync(fs.readFileSync(path.join(dir, f)));
  const ix = openIndex(new Uint8Array(rd('index.bin')), new Uint8Array(rd('dots.bin')));
  const cache = new Map();
  const load = async (k) => {
    if (!cache.has(k)) cache.set(k, JSON.parse(rd(`r${k}.bin`)));
    return cache.get(k);
  };
  return { ix, load };
}
