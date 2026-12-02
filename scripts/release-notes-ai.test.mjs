/**
 * Holds bestax-ai's release notes to its own commits.
 *
 * A first release has no earlier tag, so its range is the whole history of
 * main, and notes written from every commit in it outgrow the 125,000
 * characters GitHub takes as a release body. bestax-charts' 1.0.0 published
 * to npm and then failed there, which stopped the publish job before the
 * steps after it. bestax-ai's config writes only commits scoped to it, and
 * these run a history of the shape main has through the notes generator
 * semantic-release loads, resolved the way its plugin loader resolves it, so
 * an upgrade that drops the writer's filter shows up here.
 */
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';

import { pluginOptions } from './lib/release-config.mjs';

const NOTES = '@semantic-release/release-notes-generator';
const PACKAGE = fileURLToPath(new URL('../bestax-ai/', import.meta.url));

const semanticRelease = createRequire(import.meta.url).resolve(
  'semantic-release'
);
const { generateNotes } = await import(
  pathToFileURL(createRequire(semanticRelease).resolve(NOTES)).href
);

const AI = await pluginOptions('bestax-ai', NOTES);

/** GitHub's limit on a release body, in characters. */
const GITHUB_BODY_LIMIT = 125_000;

const BREAKING = '\n\nBREAKING CHANGE: a prop was renamed';

/**
 * A history of the shape a first release reads: many commits of every kind
 * from before the package, unscoped and under other scopes, some breaking,
 * and a few of the package's own among them.
 */
function history() {
  const others = [];
  const kinds = [
    'feat',
    'fix',
    'perf',
    'feat(bulma-ui)',
    'fix(bulma-ui)',
    'feat(create-bestax)',
    'fix(bestax-charts)',
    'docs',
    'chore(release)',
  ];
  for (let i = 0; i < 1500; i++) {
    const kind = kinds[i % kinds.length];
    const footer = i % 50 === 0 ? BREAKING : '';
    others.push(
      `${kind}: other-${i} change something in the library and say why (#${1000 + i})${footer}`
    );
  }
  const own = [
    'feat(bestax-ai): add the Markdown renderer',
    'fix(bestax-ai): escape a link that opens a script',
    `feat(bestax-ai): rename the chat hook${BREAKING.replace('a prop', 'useChat')}`,
  ];
  const messages = [...others.slice(0, 700), ...own, ...others.slice(700)];
  return messages.map((message, i) => ({
    message,
    hash: i.toString(16).padStart(40, '0'),
  }));
}

/** The notes these plugin options write for a first release of `commits`. */
function notes(options, commits) {
  return generateNotes(options, {
    cwd: PACKAGE,
    commits,
    lastRelease: {},
    nextRelease: { version: '1.0.0', gitTag: '@allxsmith/bestax-ai@1.0.0' },
    options: { repositoryUrl: 'https://github.com/allxsmith/bestax.git' },
  });
}

test("a first release's notes hold bestax-ai's commits and nothing else", async () => {
  const commits = history();
  const written = await notes(AI, commits);
  for (const subject of [
    'add the Markdown renderer',
    'escape a link that opens a script',
    'rename the chat hook',
    // The breaking note of its own commit stays.
    'useChat was renamed',
  ]) {
    assert.ok(written.includes(subject), `the notes leave out "${subject}"`);
  }
  assert.ok(!written.includes('other-'), 'the notes list another commit');
  assert.ok(
    !written.includes('a prop was renamed'),
    "the notes keep another commit's breaking note"
  );
  assert.ok(
    written.length < 2_000,
    `the notes run to ${written.length} characters`
  );
});

test('the same history unfiltered outgrows the GitHub release body', async () => {
  // What the config guards against: without its filter, the preset writes
  // every feature, fix and breaking note in the history.
  const written = await notes({ preset: AI.preset }, history());
  assert.ok(
    written.length > GITHUB_BODY_LIMIT,
    `the sample history writes only ${written.length} characters unfiltered, ` +
      'so it no longer shows what the filter is for'
  );
});
