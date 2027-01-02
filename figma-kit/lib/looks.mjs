// What each drawn variant shows by itself, for the specs that put whole screens together (specs/_screens.tsx): cache/looks.json.
// And the layout components that such a screen keeps as plain frames: cache/plain.ts. It reads the payloads, so extract the
// components first. Run it again after a component changed: node lib/looks.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KIT } from './css.mjs';
import { looks } from './template.mjs';

const json = (f, d) =>
  existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d;
const regs = () =>
  readdirSync(join(KIT, 'registry'))
    .filter(f => f.endsWith('.set.json'))
    .map(f => json(join(KIT, 'registry', f)));

const known = looks({ json, regs });
const icons = Object.keys(json(join(KIT, 'registry/icons.json'), {}));
writeFileSync(
  join(KIT, 'cache/looks.json'),
  JSON.stringify({ known, icons })
);

const layout = readdirSync(join(KIT, 'published')).filter(
  f =>
    f.endsWith('.tsx') &&
    !/^(_|Patterns)/.test(f) &&
    /name: '(Layout|Columns|Grid)\//.test(
      readFileSync(join(KIT, 'published', f), 'utf8')
    )
);
const lines = layout.map(
  (f, i) => `import l${i} from '../published/${f.slice(0, -4)}';`
);
writeFileSync(
  join(KIT, 'cache/plain.ts'),
  `${lines.join('\n')}\nexport default [${layout.map((_, i) => `...l${i}.sets`).join(', ')}];\n`
);
console.log(Object.keys(known).length, 'sets,', layout.length, 'for layout');
