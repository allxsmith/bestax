/**
 * Holds .github/workflows/demos-publish.yml to the code it runs and to the
 * one thing that matters most in it: the job that builds the templates, and
 * so runs their dependencies, holds no secret, and the one that deploys runs
 * main's code. It reads the workflow with the conformance check's YAML
 * reader, as the other workflow tests do.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import {
  yamlGet,
  yamlItems,
  yamlMap,
  yamlScalar,
} from './check-conformance.mjs';
import { PUBLISH_CODE } from './lib/demo-host.mjs';

const repoRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FILE = '.github/workflows/demos-publish.yml';
const source = fs.readFileSync(path.join(repoRoot, FILE), 'utf8');
const lines = source.split(/\r?\n/);
const jobs = yamlMap(yamlGet(lines, 'jobs').lines);
const jobText = name => jobs.get(name).lines.join('\n');

test('a change to the publishing code starts a run, on a PR and on main', () => {
  const on = yamlMap(yamlGet(lines, 'on').lines);
  for (const event of ['pull_request', 'push']) {
    const { lines: listed } = yamlMap(on.get(event).lines).get('paths');
    const paths = listed.map(line => line.trim().replace(/^- '(.*)'$/, '$1'));
    for (const file of [...PUBLISH_CODE, FILE]) {
      assert.ok(paths.includes(file), `${event} lists ${file}`);
      assert.ok(fs.existsSync(path.join(repoRoot, file)), file);
    }
  }
});

test('no secret is where the templates build', () => {
  assert.deepEqual([...jobs.keys()], ['build', 'deploy']);
  assert.ok(!jobText('build').includes('secrets.'));
  assert.match(jobText('deploy'), /secrets\.CLOUDFLARE_WORKERS_DEPLOY_TOKEN/);
  assert.ok(!jobText('deploy').includes('publish-demos'));
});

test('a deploy is of main, by code from main', () => {
  const gate = yamlGet(jobs.get('deploy').lines, 'if').lines.join(' ');
  assert.match(gate, /github\.event_name != 'pull_request'/);
  assert.match(gate, /github\.ref == 'refs\/heads\/main'/);
  const steps = yamlItems(yamlGet(jobs.get('deploy').lines, 'steps').lines).map(
    yamlMap
  );
  const checkout = steps.filter(step =>
    yamlScalar(step.get('uses') ?? null)?.startsWith('actions/checkout@')
  );
  assert.equal(checkout.length, 1);
  assert.equal(
    yamlScalar(yamlMap(checkout[0].get('with').lines).get('ref')),
    'main'
  );
});
