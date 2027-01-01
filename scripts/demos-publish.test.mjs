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

test('the site is built again once new demos are up, from their index', () => {
  const deploy = fs
    .readFileSync(path.join(repoRoot, '.github/workflows/deploy.yml'), 'utf8')
    .split(/\r?\n/);
  const after = yamlGet(deploy, 'on', 'workflow_run', 'workflows').value;
  assert.ok(after.includes(`'${yamlScalar(yamlGet(lines, 'name'))}'`), after);
  const steps = yamlItems(
    yamlGet(deploy, 'jobs', 'build-and-deploy', 'steps').lines
  ).map(yamlMap);
  const fetched = steps.find(
    step => yamlScalar(step.get('name')) === 'Fetch the template demo index'
  );
  const run = fetched.get('run').lines.join('\n');
  assert.match(run, /scripts\/lib\/demo-host\.mjs'\)/);
  assert.match(run, /m\.HOST_INDEX_URL/);
});

const PAGE = { path: 'index.html', content: Buffer.from('<p>A demo</p>') };

/**
 * Runs deploy-demos.mjs on a good folder, of the demos agency and crm, that
 * `spoil` has changed. In place of wrangler is a stand-in that fails for the
 * Worker named `failing`. Gives back the exit status, what it said of any
 * problem, and each Worker it was asked to deploy: its name, the files at its
 * top and the demos its index has, if it holds one.
 */
function runDeploy({ spoil = () => {}, failing = '' }) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'handed-'));
  const [dir, bin] = ['demos', 'bin'].map(name => path.join(work, name));
  const log = path.join(work, 'log');
  const index = emptyIndex();
  try {
    for (const slug of ['agency', 'crm']) {
      fs.mkdirSync(path.join(dir, slug[0], slug), { recursive: true });
      fs.writeFileSync(path.join(dir, slug[0], DEPLOY_MARK), '');
      fs.writeFileSync(path.join(dir, slug[0], slug, PAGE.path), PAGE.content);
      index.templates[slug] = {
        source: '1'.repeat(16),
        build: demoHash([PAGE]),
        commit: 'a'.repeat(40),
        bestax: '5.88.0',
      };
    }
    fs.writeFileSync(path.join(dir, 'demos.json'), JSON.stringify(index));
    const { agency } = index.templates;
    const live = { ...index, templates: { about: agency, agency } };
    fs.writeFileSync(path.join(dir, 'live.json'), JSON.stringify(live));
    spoil(dir);
    fs.mkdirSync(bin);
    fs.writeFileSync(
      path.join(bin, 'pnpm'),
      `#!${process.execPath}
const fs = require('node:fs');
const config = process.argv[process.argv.indexOf('--config') + 1];
const { name, assets } = JSON.parse(fs.readFileSync(config, 'utf8'));
const held = fs.readdirSync(assets.directory).sort();
const demos = held.includes('demos.json')
  ? Object.keys(JSON.parse(fs.readFileSync(assets.directory + '/demos.json', 'utf8')).templates)
  : null;
fs.appendFileSync(process.env.LOG, JSON.stringify({ name, held, demos }) + '\\n');
process.exit(name === process.env.FAILING ? 1 : 0);
`,
      { mode: 0o755 }
    );
    const { status, stderr } = spawnSync(
      process.execPath,
      ['docs/scripts/deploy-demos.mjs', dir],
      {
        cwd: repoRoot,
        encoding: 'utf8',
        env: { PATH: bin, LOG: log, FAILING: failing },
      }
    );
    const workers = fs.existsSync(log)
      ? fs.readFileSync(log, 'utf8').trim().split('\n').map(JSON.parse)
      : [];
    return { status, stderr: stderr.trim(), workers };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

test('each Worker is deployed with its demos, and the index last', () => {
  const { status, stderr, workers } = runDeploy({});
  assert.deepEqual([status, stderr], [0, '']);
  assert.deepEqual(
    workers.map(({ name, demos }) => [name, demos]),
    [
      ['bestax-templates-a', null],
      ['bestax-templates-c', null],
      ['bestax-templates', ['agency', 'crm']],
    ]
  );
  assert.ok(workers[0].held.includes('agency'));
  assert.ok(!workers[0].held.includes(DEPLOY_MARK));
});

test('a Worker that fails has the index keep what it served before', () => {
  const { status, stderr, workers } = runDeploy({
    failing: 'bestax-templates-a',
  });
  assert.equal(status, 1);
  assert.equal(
    stderr,
    "::error::deploy-demos: bestax-templates-a wasn't deployed"
  );
  assert.equal(workers.length, 3);
  assert.deepEqual(workers[2].demos, ['crm', 'about', 'agency']);
});

test('a folder that holds more than demos is refused before any deploy', () => {
  const page = 'c/crm/index.html';
  for (const [spoil, problem] of [
    [dir => fs.mkdirSync(path.join(dir, 'zz')), '"zz" is an empty folder'],
    [
      dir => {
        fs.rmSync(path.join(dir, 'c'), { recursive: true });
        fs.mkdirSync(path.join(dir, 'c'));
      },
      '"c" is an empty folder',
    ],
    [
      dir => fs.symlinkSync('crm', path.join(dir, 'c/crn')),
      '"c/crn" is not a file',
    ],
    [
      dir => fs.appendFileSync(path.join(dir, page), 'x'),
      "crm's files aren't the ones the index has",
    ],
    [
      dir => fs.writeFileSync(path.join(dir, 'live.json'), '{}'),
      'live.json is not a demo index',
    ],
  ]) {
    assert.deepEqual(runDeploy({ spoil }), {
      status: 1,
      stderr: `::error::deploy-demos: ${problem}`,
      workers: [],
    });
  }
});
