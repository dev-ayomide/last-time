// Saves one real server answer, so the preview can run the server-first path (?server) that Jira uses.
import fs from 'node:fs';
import { openPack } from '../shared/node-data.js';
import { search } from '../shared/engine.js';
const { ix, load } = openPack('data');
const title = 'Replace conveyor belt roller on line 3';
fs.writeFileSync(
  'preview/server.json',
  JSON.stringify({ ...(await search(ix, title, load)), title, ms: 14 }),
);
