// What a change to lib/ does to every spec: node regress.mjs save, edit lib/, node regress.mjs check
// Extracts every spec without its docs frame and compares the drawn variants with the saved ones.
import { spawn } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canon } from './lib/canon.mjs';
const KIT = dirname(fileURLToPath(import.meta.url)),
  KEEP = join(KIT, 'cache', 'regress');
const mode = process.argv[2],
  only = process.argv[3] === 'all' ? null : process.argv[3]?.split(',');
const names = readdirSync(join(KIT, 'specs'))
  .filter(f => f.endsWith('.tsx'))
  .map(f => f.slice(0, -4))
  .filter(n => !only || only.includes(n));
mkdirSync(KEEP, { recursive: true });
const file = n => join(KIT, 'out', n, 'payload.json'),
  kept = n => join(KEEP, n + '.json');
if (mode === 'save') {
  let c = 0;
  for (const n of names)
    if (existsSync(file(n))) {
      copyFileSync(file(n), kept(n));
      c++;
    }
  console.log(c, 'payloads saved');
  process.exit();
}
// a payload's trees with names for its variable numbers, which may move, and without what a copy of a component says by itself
const trees = P => {
  const name = canon({ dims: [], deps: {}, ids: {}, images: {}, ...P });
  const bare = t =>
    JSON.parse(JSON.stringify(t), (k, v) =>
      v && v.k === 'k' && (v.r || v.ts || v.no || v.nl)
        ? { ...v, r: undefined, ts: undefined, no: undefined, nl: undefined }
        : v
    );
  return new Map(
    P.sets.flatMap(s =>
      s.variants.map(v => [`${s.name} ${v.v}`, v.t && name(bare(v.t))])
    )
  );
};
const todo = names.filter(n => existsSync(kept(n)));
if (!todo.length) {
  console.error('nothing to compare: run node regress.mjs save first');
  process.exit(1);
}
let bad = 0;
const one = n =>
  new Promise(done => {
    const p = spawn(process.execPath, [join(KIT, 'kit.mjs'), 'extract', n], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let o = '';
    p.stdout.on('data', d => {
      o += d;
    });
    p.stderr.on('data', d => {
      o += d;
    });
    p.on('close', code => {
      const a = trees(JSON.parse(readFileSync(kept(n)))),
        b = trees(JSON.parse(readFileSync(file(n))));
      const keys = [...new Set([...a.keys(), ...b.keys()])],
        other = keys.filter(k => !b.get(k) || a.get(k) !== b.get(k)),
        all = keys.length,
        same = all - other.length,
        diff = other
          .slice(0, 3)
          .map(k =>
            !b.get(k) ? `${k} is gone` : !a.has(k) ? `${k} is new` : k
          );
      if (code || same !== all) {
        bad++;
        console.log(
          `${n}: ${all - same} of ${all} variants changed${code ? ', extract failed: ' + o.trim().split('\n').slice(-3).join(' ') : ''}${diff.length ? '  e.g. ' + diff.join(' | ') : ''}`
        );
      }
      done();
    });
  });
const queue = [...todo];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await one(queue.shift());
  })
);
console.log(`${todo.length - bad} of ${todo.length} specs unchanged`);
if (bad) process.exitCode = 1;
