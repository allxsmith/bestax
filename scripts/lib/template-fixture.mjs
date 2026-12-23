/**
 * Fixture repositories for the tests of the tools that read templates/
 * through scripts/lib/templates.mjs: a git repository with the real
 * taxonomy and schemas, so a fixture's manifest is checked by the rules the
 * repo's own are, and a manifest that passes them, to break one field at a
 * time.
 *
 * A template is what git tracks, so a fixture stages what it writes, which
 * is all `git ls-files` reads.
 */
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BASE_DIR,
  BLOCK_MANIFEST,
  BLOCK_SCHEMA,
  MANIFEST,
  MANIFEST_SCHEMA,
  PART_KINDS,
  TAXONOMY,
  TAXONOMY_SCHEMA,
  parsePartId,
  trackedTemplates,
} from './templates.mjs';

const REPO = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/** A ported template's manifest that passes, as `login`'s would. */
export const PORT_MANIFEST = Object.freeze({
  $schema: '../template.schema.json',
  title: 'Login',
  description: 'A sign-in page.',
  kind: 'app-screens/auth',
  style: ['glass'],
  scheme: 'light',
  layout: ['full-bleed-hero'],
  level: 'starter',
  pages: [{ path: '/', title: 'Sign in' }],
  origin: {
    type: 'ported',
    author: { name: 'Aldi Duzha', url: 'https://github.com/aldi' },
    source: 'https://github.com/aldi/bulma-login-template',
    sourceSha: 'a'.repeat(40),
    demo: 'https://aldi.github.io/bulma-login-template/',
    copyright: 'Copyright (c) 2018 Aldi Duzha',
  },
  license: 'MIT',
  added: '2026-10-18',
});

/** `git` in `root`, its output as text. */
export const git = (root, ...args) =>
  execFileSync('git', ['-c', 'init.defaultBranch=main', '-C', root, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

/** Writes `content` at `path` under `root`, making its folders. */
export function writeFile(root, path, content, mode) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  if (mode) chmodSync(file, mode);
}

/** Writes a template's manifest, as JSON with its `$schema`. */
export function writeManifest(root, slug, manifest = PORT_MANIFEST) {
  writeFile(
    root,
    `templates/${slug}/${MANIFEST}`,
    typeof manifest === 'string' ? manifest : JSON.stringify(manifest)
  );
}

/**
 * Copies the repo's own base, templates/_base/ as git tracks it, into the
 * fixture at `root`, so a fixture's projects are composed from the files
 * every real template ships.
 */
export function writeBase(root) {
  for (const file of trackedTemplates(REPO)) {
    if (!file.startsWith(`${BASE_DIR}/`)) continue;
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(join(REPO, file), join(root, file));
  }
}

/** A block's or a scene's manifest that passes, for `id` (`block:hero`). */
export const partManifest = (id, fields = {}) => ({
  $schema: '../../block.schema.json',
  title: parsePartId(id).name,
  description: `The ${parsePartId(id).name} ${parsePartId(id).kind}.`,
  // A kit has to say so.
  ...(id.startsWith('scene:') && id.endsWith('-kit') && { internal: true }),
  ...fields,
});

/**
 * Writes a part's folder for `id` (`block:hero`): its manifest, with
 * `fields`, and `files` (path to content, relative to the folder), with a
 * src/index.tsx unless `files` gives an entry.
 */
export function writePart(root, id, { fields, files = {} } = {}) {
  const { kind, name } = parsePartId(id);
  const dir = `${PART_KINDS[kind].dir}/${name}`;
  writeFile(
    root,
    `${dir}/${BLOCK_MANIFEST}`,
    JSON.stringify(partManifest(id, fields))
  );
  const entry = Object.keys(files).some(f => /^src\/index\.tsx?$/.test(f));
  const all = entry
    ? files
    : { 'src/index.tsx': `export const name = '${name}';\n`, ...files };
  for (const [path, content] of Object.entries(all)) {
    writeFile(root, `${dir}/${path}`, content);
  }
}

/** Stages every addition and deletion under `root`. */
export const stage = root => git(root, 'add', '--all');

/**
 * A new git repository in a temporary folder, holding the repo's taxonomy
 * and the schemas, staged. `taxonomy`, given, replaces the real taxonomy.
 * The caller removes the folder.
 */
export function fixtureRepo({ taxonomy } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'templates-'));
  git(root, 'init', '--quiet');
  for (const file of [
    MANIFEST_SCHEMA,
    TAXONOMY_SCHEMA,
    TAXONOMY,
    BLOCK_SCHEMA,
  ]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(join(REPO, file), join(root, file));
  }
  if (taxonomy) writeFile(root, TAXONOMY, JSON.stringify(taxonomy));
  stage(root);
  return root;
}
