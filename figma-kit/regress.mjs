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
const KIT = dirname(fileURLToPath(import.meta.url)),
  KEEP = join(KIT, 'cache', 'regress');
const mode = process.argv[2],
  only = process.argv[3]?.split(',');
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
const vars = s =>
  JSON.stringify(JSON.parse(s), (k, v) =>
    v && v.k === 'k' && (v.r || v.ts || v.no || v.nl)
      ? { ...v, r: undefined, ts: undefined, no: undefined, nl: undefined }
      : v
  ).replace(/"(c|bg)":(\d+)/g, '"$1":#'); // indexes into the variable list may move
const todo = names.filter(n => existsSync(kept(n)));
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
      const a = JSON.parse(readFileSync(kept(n))),
        b = JSON.parse(readFileSync(file(n)));
      let same = 0,
        all = 0;
      const diff = [];
      b.sets.forEach((s, i) =>
        s.variants.forEach((v, j) => {
          all++;
          if (!v) {
            diff.push(`${s.name} variant ${j} missing`);
            return;
          }
          if (
            a.sets[i]?.variants[j] &&
            vars(JSON.stringify(a.sets[i].variants[j].t)) ===
              vars(JSON.stringify(v.t))
          )
            same++;
          else if (diff.length < 3) diff.push(`${s.name} ${v.v}`);
        })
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
