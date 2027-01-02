// Compiles the stylesheets a bestax app loads into cache/kit.css, and again when one of their sources changed.
import { createRequire } from 'node:module';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
export const KIT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ROOT = join(KIT, '..');
const req = createRequire(join(ROOT, 'bulma-ui/package.json'));
const time = f => (existsSync(f) ? statSync(f).mtimeMs : Infinity);
export async function buildCss({ force = false } = {}) {
  const out = join(KIT, 'cache/kit.css'),
    from = join(KIT, 'cache/kit.css.json');
  if (
    !force &&
    existsSync(out) &&
    existsSync(from) &&
    JSON.parse(readFileSync(from, 'utf8')).every(f => time(f) <= time(out))
  )
    return out;
  const sass = req('sass');
  const load = [
    join(ROOT, 'bulma-ui/node_modules'),
    join(ROOT, 'node_modules'),
  ];
  const importers = [
    {
      findFileUrl: url =>
        url.startsWith('@allxsmith/bestax-bulma/scss/')
          ? new URL(
              'file://' +
                join(
                  ROOT,
                  'bulma-ui/src/scss',
                  url.slice('@allxsmith/bestax-bulma/scss/'.length)
                )
            )
          : null,
    },
  ];
  const sources = new Set();
  const one = p => {
    const r = sass.compile(join(ROOT, p), {
      loadPaths: load,
      importers,
      quietDeps: true,
      logger: sass.Logger.silent,
    });
    for (const u of r.loadedUrls)
      if (u.protocol === 'file:') sources.add(fileURLToPath(u));
    return r.css;
  };
  const css = [
    one('bulma-ui/src/scss/bestax.scss'),
    one('bestax-ai/src/scss/bestax-ai.scss'),
  ].join('\n');
  mkdirSync(join(KIT, 'cache'), { recursive: true });
  // several extracts can run at once, so each file appears whole
  for (const [f, text] of [
    [out, css],
    [from, JSON.stringify([...sources])],
  ]) {
    writeFileSync(f + process.pid, text);
    renameSync(f + process.pid, f);
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  console.log(await buildCss({ force: true }));
