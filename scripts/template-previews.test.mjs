/**
 * Runs the step of template-previews.yml that chooses what a run captures,
 * under bash, for each trigger, in a repository of its own. Each PR case has
 * a base SHA in its event older than the main its test merge was built on.
 *
 * It reads the workflow with the conformance check's YAML reader, as the
 * other workflow tests do, since the root declares no YAML dependency.
 */
import { afterAll, beforeAll, test } from 'vitest';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  yamlGet,
  yamlItems,
  yamlMap,
  yamlScalar,
} from './check-conformance.mjs';

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const file = path.join(repoRoot, '.github/workflows/template-previews.yml');
const ZERO = '0'.repeat(40);

/** The script of the step "Choose the templates". */
function chooseScript() {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const jobs = yamlMap(yamlGet(lines, 'jobs').lines);
  const steps = yamlItems(yamlGet(jobs.get('capture').lines, 'steps').lines);
  const step = steps
    .map(yamlMap)
    .find(s => yamlScalar(s.get('name') ?? null) === 'Choose the templates');
  assert.ok(step, 'capture has the step');
  return yamlScalar(step.get('run'));
}

let repo;
let script;
const shas = {};

function git(...args) {
  const result = spawnSync(
    'git',
    ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args],
    { cwd: repo, encoding: 'utf8' }
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

const commit = message => {
  git('commit', '-q', '--no-verify', '--allow-empty', '-m', message);
  return git('rev-parse', 'HEAD');
};

beforeAll(() => {
  script = chooseScript();
  repo = fs.mkdtempSync(path.join(os.tmpdir(), 'template-previews-'));
  git('init', '-q', '-b', 'main');
  shas.oldBase = commit('the base SHA in the event');
  git('checkout', '-q', '-b', 'pr');
  shas.head = commit('the PR');
  git('checkout', '-q', 'main');
  shas.main = commit('main moves on');
  git('checkout', '-q', '--detach');
  git('merge', '-q', '--no-ff', '--no-verify', '-m', 'the test merge', 'pr');
  shas.merge = git('rev-parse', 'HEAD');
});

afterAll(() => fs.rmSync(repo, { recursive: true, force: true }));

/** The step's output and log for `env`, with `head` checked out. */
function choose(env, head = shas.merge) {
  git('checkout', '-q', '--detach', head);
  const output = path.join(repo, '.git', 'step-output');
  fs.writeFileSync(output, '');
  const result = spawnSync('bash', ['-c', script], {
    cwd: repo,
    encoding: 'utf8',
    env: {
      PATH: process.env.PATH,
      GITHUB_OUTPUT: output,
      MISSING: '',
      STORED: '',
      ...env,
    },
  });
  assert.equal(result.status, 0, result.stderr);
  return { args: fs.readFileSync(output, 'utf8').trim(), log: result.stdout };
}

const PR = () => ({ EVENT: 'pull_request', PR_BASE: shas.oldBase });

test('a pull request is compared with the main its test merge was built on', () => {
  for (const MISSING of ['', 'true']) {
    const { args, log } = choose({ ...PR(), MISSING, STORED: 'success' });
    assert.equal(args, `args=--since ${shas.main}`);
    assert.equal(log, '');
  }
});

test("a checkout that is no merge falls back to the event's base SHA, and says so", () => {
  const { args, log } = choose(PR(), shas.head);
  assert.equal(args, `args=--since ${shas.oldBase}`);
  assert.match(log, /^::warning::The checkout is not a merge/);
});

test('a base SHA that is not one never reaches the command line', () => {
  const env = { ...PR(), PR_BASE: 'main --out /tmp' };
  assert.equal(choose(env, shas.head).args, 'args=--all');
});

test('a push is compared with the commit before it', () => {
  const env = { EVENT: 'push', BEFORE: shas.oldBase };
  assert.equal(choose(env).args, `args=--since ${shas.oldBase}`);
  assert.equal(choose({ ...env, BEFORE: ZERO }).args, 'args=--all');
  assert.equal(choose({ ...env, MISSING: 'true' }).args, 'args=--all');
});

test('a push that read the index in storage also captures what is behind it', () => {
  const env = { EVENT: 'push', BEFORE: shas.oldBase, STORED: 'success' };
  assert.equal(choose(env).args, `args=--since ${shas.oldBase} --stale`);
  assert.equal(choose({ ...env, BEFORE: ZERO }).args, 'args=--all');
  assert.equal(choose({ ...env, MISSING: 'true' }).args, 'args=--all');
  assert.equal(
    choose({ ...env, STORED: 'skipped' }).args,
    `args=--since ${shas.oldBase}`
  );
});

test('a scheduled run and a dispatch capture every template', () => {
  for (const EVENT of ['schedule', 'workflow_dispatch']) {
    assert.equal(choose({ EVENT, STORED: 'success' }).args, 'args=--all');
  }
});
