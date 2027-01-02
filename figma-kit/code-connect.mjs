/**
 * Writes the Code Connect templates, code-connect/<Component>.<Set>.figma.ts,
 * so that Figma's Dev Mode shows the code of a kit component. README.md, "Code
 * in Dev Mode", says what goes in and what publishing takes.
 *
 *   node figma-kit/code-connect.mjs [Name …]    write the files, all of them or a component's
 *   node figma-kit/code-connect.mjs --check     fail when the committed files are out of date
 *   node figma-kit/code-connect.mjs --types     type-check the code they give
 *
 * It reads the specs, the registry and the MCP index, and needs no browser, no
 * Figma and no build.
 */
import { readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { outOfDate } from './lib/code-connect/check.mjs';
import { generate } from './lib/code-connect/generate.mjs';
import { KIT } from './lib/code-connect/specs.mjs';

const DIR = join(KIT, 'code-connect');
const flags = process.argv.slice(2).filter(a => a.startsWith('--'));
const names = process.argv.slice(2).filter(a => !a.startsWith('--'));
const unknown = flags.filter(f => f !== '--check' && f !== '--types');
if (unknown.length) {
  console.error(`no such option: ${unknown.join(' ')}`);
  process.exit(2);
}

/** The generated files on disk: what is written by hand is jsx.ts and the config. */
const committed = Object.fromEntries(
  readdirSync(DIR)
    .filter(f => /\.figma(\.batch)?\.(ts|json)$|^figma-only\.json$/.test(f))
    .map(f => [f, readFileSync(join(DIR, f), 'utf8')])
);

const all = await generate();
const wanted = names.length
  ? all.sets.filter(s => names.includes(s.component))
  : all.sets;
const missing = names.filter(n => !all.sets.some(s => s.component === n));
if (missing.length) {
  console.error(`no set in Figma for ${missing.join(', ')}`);
  process.exit(2);
}
const count = `${wanted.filter(s => s.file).length} sets with code, ${wanted.filter(s => s.reason).length} that only Figma has`;

if (flags.includes('--check')) {
  const lines = [
    ...all.problems,
    ...outOfDate(
      // a set with a problem has no file to compare with
      Object.fromEntries(
        Object.entries(committed).filter(([f]) => !all.broken.has(f))
      ),
      all.files,
      new Map(all.sets.map(s => [s.file, `${s.component} (${s.name})`]))
    ),
  ];
  if (lines.length) {
    console.error(
      `The Code Connect templates are out of date:\n${lines.map(l => `  ${l}`).join('\n')}\n` +
        'Run `node figma-kit/code-connect.mjs` and commit what it writes. For a property with no code, see `code` in figma-kit/lib/kit.ts.'
    );
    process.exit(1);
  }
  console.log(`up to date: ${count}`);
} else if (!flags.includes('--types')) {
  const files = Object.entries(all.files).filter(
    ([f]) => !names.length || wanted.some(s => s.file === f)
  );
  let changed = 0;
  for (const [f, source] of files)
    if (committed[f] !== source) {
      writeFileSync(join(DIR, f), source);
      changed++;
    }
  if (!names.length)
    for (const f of Object.keys(committed))
      if (!(f in all.files) && !all.broken.has(f)) {
        unlinkSync(join(DIR, f));
        changed++;
      }
  for (const p of all.problems) console.error(p);
  console.log(`${count}, ${changed} files changed`);
  if (all.problems.length) process.exitCode = 1;
}

if (flags.includes('--types')) {
  const { typeCheck } = await import('./lib/code-connect/types.mjs');
  const snippets = await typeCheck({ files: all.files, sets: wanted });
  for (const s of snippets.filter(x => x.errors.length))
    console.error(
      `${s.set} ${JSON.stringify(s.env.variant)}\n${s.code}\n  ${s.errors.join('\n  ')}\n`
    );
  const good = list =>
    `${list.filter(s => !s.errors.length).length} of ${list.length}`;
  console.log(
    `${good(snippets.filter(s => s.first))} default variants type-check, ${good(snippets)} snippets in all`
  );
  if (snippets.some(s => s.errors.length)) process.exitCode = 1;
}
