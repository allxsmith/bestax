/**
 * A template's glass keeps its blur once it is built.
 *
 * Vite's CSS minifier keeps the last of `backdrop-filter` and
 * `-webkit-backdrop-filter` when a rule writes the plain one first, so the
 * built page has only the prefixed one, which Chrome and Firefox don't read.
 * The dev server doesn't minify, so the page looks right until it is built.
 * A rule that writes `backdrop-filter` alone builds to both. This builds each
 * stylesheet that asks for a blur, the way a template's own build does, and
 * looks for every one of them in the result.
 */
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, it } from 'vitest';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = join(REPO, 'templates');

const { build } = await import(
  pathToFileURL(
    createRequire(join(REPO, 'bulma-ui', 'package.json')).resolve('vite')
  ).href
);

/** The blurs a stylesheet's rules declare, not one an `@supports` asks about. */
const blurs = css =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .match(/(?<=[{;]\s*)backdrop-filter\s*:/g) ?? [];

const sheets = globSync('**/*.css', {
  cwd: TEMPLATES,
  exclude: path => /(^|[\\/])(node_modules|dist)$/.test(path),
})
  .sort()
  .filter(file =>
    /backdrop-filter\s*:/.test(readFileSync(join(TEMPLATES, file), 'utf8'))
  );

describe('a template keeps its blur when it is built', () => {
  it('finds the stylesheets that ask for one', () => {
    assert.ok(sheets.length > 0);
  });

  for (const file of sheets) {
    it(file, async () => {
      const path = join(TEMPLATES, file);
      const { output } = await build({
        root: dirname(path),
        configFile: false,
        publicDir: false,
        logLevel: 'error',
        build: { write: false, rollupOptions: { input: path } },
      });
      const built = output.find(({ fileName }) => fileName.endsWith('.css'));
      const source = readFileSync(path, 'utf8');
      assert.equal(
        blurs(String(built.source)).length,
        blurs(source).length,
        'a blur is lost in the build: write `backdrop-filter` alone, and the build adds the prefix'
      );
    });
  }
});
