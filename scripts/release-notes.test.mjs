/**
 * Holds each package's release notes, and the CHANGELOG.md written from them,
 * to its own commits (#2601).
 *
 * A release's notes come from every commit since the package's last tag, and
 * the angular preset writes each feature, fix and breaking note among them,
 * whatever package it names. Unfiltered, bulma-ui's CHANGELOG listed the
 * charts' and the codemod's changes, and a library release could carry another
 * package's breaking change under BREAKING CHANGES. A first release has no
 * earlier tag, so its range is the whole history of main, and notes written
 * from all of it outgrow the 125,000 characters GitHub takes as a release
 * body: bestax-charts' 1.0.0 published to npm and then failed there, which
 * stopped the publish job before the steps after it.
 *
 * So each config writes only the commits scoped to its package, and bestax-mcp
 * also those of the packages its index documents, since it releases with them.
 * These run a history of the shape main has through the notes generator
 * semantic-release loads, resolved the way its plugin loader resolves it, so
 * an upgrade that drops the writer's filter shows up here.
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';

import { publishablePackages } from './check-conformance.mjs';
import { pluginOptions } from './lib/release-config.mjs';

const ANALYZER = '@semantic-release/commit-analyzer';
const NOTES = '@semantic-release/release-notes-generator';
const REPO = fileURLToPath(new URL('..', import.meta.url));

const semanticRelease = createRequire(import.meta.url).resolve(
  'semantic-release'
);
const { generateNotes } = await import(
  pathToFileURL(createRequire(semanticRelease).resolve(NOTES)).href
);

/**
 * Every published package, from the list the conformance checks read, so a
 * new package is held here from its first commit.
 */
const DIRS = (await publishablePackages()).packages.map(({ dir }) => dir);

/** Every scope commitlint takes: a package's, or `docs`. */
const SCOPES = [...DIRS, 'docs'];

/**
 * The scopes a package releases on, read from its release rules: its own, and
 * for bestax-mcp those of the packages its index documents. Its notes list
 * exactly these, so a package that comes to release on another's commits has
 * to list them too.
 */
async function listed(dir) {
  const { releaseRules } = await pluginOptions(dir, ANALYZER);
  const scopes = releaseRules
    .filter(r => r.release && r.scope)
    .map(r => r.scope);
  assert.ok(scopes.includes(dir), `${dir} releases on no commit of its own`);
  return [...new Set(scopes)];
}

/** A package's notes options, which the tests below can't do without. */
async function notesOptions(dir) {
  const options = await pluginOptions(dir, NOTES);
  assert.ok(options, `${dir}/release.config.js has no ${NOTES}`);
  return options;
}

/** GitHub's limit on a release body, in characters. */
const GITHUB_BODY_LIMIT = 125_000;

const BREAKING = '\n\nBREAKING CHANGE: a prop was renamed';

/**
 * A history of the shape a first release reads: many commits of every kind,
 * unscoped and under each scope the package doesn't list, some breaking, and
 * a feature, a fix, a breaking change and a revert under each scope it lists
 * among them. Every subject the notes must leave out starts `other-`.
 */
function history(own) {
  const kinds = [
    'feat',
    'fix',
    'perf',
    'FEAT',
    ...SCOPES.filter(scope => !own.includes(scope)).flatMap(scope => [
      `feat(${scope})`,
      `fix(${scope})`,
      // A bang header with no footer: its subject is the breaking note.
      `perf(${scope})!`,
    ]),
    'chore(release)',
  ];
  const others = [];
  for (let i = 0; i < 1500; i++) {
    const kind = kinds[i % kinds.length];
    const footer = i % 50 === 0 ? BREAKING : '';
    others.push(
      `${kind}: other-${i} change something and say why (#${1000 + i})${footer}`
    );
  }
  // git's own revert form names no package, so no package's notes list it.
  others.push(
    `Revert "fix(${own[0]}): other-revert mend a bug"\n\nThis reverts commit ${'f'.repeat(40)}.`
  );
  const mine = own.flatMap(scope => [
    `feat(${scope}): add-${scope} a feature`,
    `fix(${scope}): mend-${scope} a bug`,
    `perf(${scope})!: speed-${scope} up${BREAKING.replace('a prop', `${scope}'s prop`)}`,
    // A revert in the scoped form commitlint takes.
    `revert(${scope}): undo-${scope} a feature`,
  ]);
  const messages = [...others.slice(0, 700), ...mine, ...others.slice(700)];
  return messages.map((message, i) => ({
    message,
    hash: i.toString(16).padStart(40, '0'),
  }));
}

/** The notes these plugin options write for a first release of `commits`. */
function notes(dir, options, commits) {
  return generateNotes(options, {
    cwd: join(REPO, dir),
    commits,
    lastRelease: {},
    nextRelease: { version: '1.0.0', gitTag: `${dir}@1.0.0` },
    options: { repositoryUrl: 'https://github.com/allxsmith/bestax.git' },
  });
}

test.each(DIRS)(
  '%s: a first release lists the commits of its scopes and nothing else',
  async dir => {
    const own = await listed(dir);
    const written = await notes(dir, await notesOptions(dir), history(own));
    for (const scope of own) {
      for (const subject of [
        `add-${scope} a feature`,
        `mend-${scope} a bug`,
        `speed-${scope} up`,
        `undo-${scope} a feature`,
        // The breaking note of its own commit stays.
        `${scope}'s prop was renamed`,
      ]) {
        assert.ok(
          written.includes(subject),
          `the notes leave out "${subject}"`
        );
      }
    }
    assert.ok(!written.includes('other-'), 'the notes list another commit');
    assert.ok(
      !written.includes('a prop was renamed'),
      "the notes keep another commit's breaking note"
    );
    assert.ok(
      written.length < 5_000,
      `the notes run to ${written.length} characters`
    );
  }
);

test.each(DIRS)(
  '%s: the same history unfiltered outgrows the GitHub release body',
  async dir => {
    // What each config guards against: without its filter, the preset writes
    // every feature, fix and breaking note in the history.
    const { writerOpts, ...unfiltered } = await notesOptions(dir);
    assert.ok(writerOpts?.skip, `${dir}'s notes have no filter to take away`);
    const written = await notes(dir, unfiltered, history(await listed(dir)));
    assert.ok(
      written.length > GITHUB_BODY_LIMIT,
      `the sample history writes only ${written.length} characters unfiltered, ` +
        'so it no longer shows what the filter is for'
    );
  }
);
