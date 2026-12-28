/**
 * Holds .github/workflows/demos-publish.yml to the code it runs and to the
 * one thing that matters most in it: the job that builds the templates, and
 * so runs their dependencies, holds no secret, and the one that deploys runs
 * main's code. It reads the workflow with the conformance check's YAML
 * reader, as the other workflow tests do. It also hands
 * docs/scripts/deploy-demos.mjs folders it must refuse.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import {
  yamlGet,
  yamlItems,
  yamlMap,
  yamlScalar,
} from './check-conformance.mjs';
import {
  DEPLOY_MARK,
  PUBLISH_CODE,
  demoHash,
  emptyIndex,
} from './lib/demo-host.mjs';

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

test('a folder that holds more than demos is refused before any deploy', () => {
  const page = { path: 'index.html', content: Buffer.from('<p>CRM</p>') };
  const index = emptyIndex();
  index.templates.crm = {
    source: '0'.repeat(16),
    build: demoHash([page]),
    commit: 'a'.repeat(40),
    bestax: '5.88.0',
  };
  /** What the script says of a good folder that `spoil` has changed. */
  const refusal = spoil => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'handed-'));
    try {
      fs.mkdirSync(path.join(dir, 'c/crm'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'c', DEPLOY_MARK), '');
      fs.writeFileSync(path.join(dir, 'c/crm', page.path), page.content);
      fs.writeFileSync(path.join(dir, 'demos.json'), JSON.stringify(index));
      spoil(dir);
      const { status, stderr } = spawnSync(
        process.execPath,
        ['docs/scripts/deploy-demos.mjs', dir, '--dry-run'],
        // With no PATH there is no wrangler to run, should one get through.
        { cwd: repoRoot, encoding: 'utf8', env: { PATH: '' } }
      );
      assert.equal(status, 1);
      return stderr.trim();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  const said = problem => `::error::deploy-demos: ${problem}`;
  assert.equal(
    refusal(() => {}),
    said('bestax-templates-c was not deployed')
  );
  assert.equal(
    refusal(dir => fs.mkdirSync(path.join(dir, 'zz'))),
    said('"zz" is an empty folder')
  );
  assert.equal(
    refusal(dir => {
      fs.rmSync(path.join(dir, 'c'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'c'));
    }),
    said('"c" is an empty folder')
  );
  assert.equal(
    refusal(dir => fs.symlinkSync('crm', path.join(dir, 'c/crn'))),
    said('"c/crn" is not a file')
  );
  assert.equal(
    refusal(dir => fs.appendFileSync(path.join(dir, 'c/crm/index.html'), 'x')),
    said("crm's files aren't the ones the index has")
  );
});
