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
  MANIFEST,
  MANIFEST_SCHEMA,
  TAXONOMY,
  TAXONOMY_SCHEMA,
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

/** Stages every addition and deletion under `root`. */
export const stage = root => git(root, 'add', '--all');

/**
 * A new git repository in a temporary folder, holding the repo's taxonomy
 * and both schemas, staged. `taxonomy`, given, replaces the real taxonomy.
 * The caller removes the folder.
 */
export function fixtureRepo({ taxonomy } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'templates-'));
  git(root, 'init', '--quiet');
  for (const file of [MANIFEST_SCHEMA, TAXONOMY_SCHEMA, TAXONOMY]) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    copyFileSync(join(REPO, file), join(root, file));
  }
  if (taxonomy) writeFile(root, TAXONOMY, JSON.stringify(taxonomy));
  stage(root);
  return root;
}
