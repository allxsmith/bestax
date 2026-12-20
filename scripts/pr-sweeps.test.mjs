/**
 * Holds on-slop and auto-label-claude-prs to the sweep they run as.
 *
 * Both act on fork PRs, which a `pull_request` token cannot write to, and both
 * ran on `pull_request_target` until GitHub began blocking that trigger in
 * public repositories by default. Rule 7 in `.github/CLAUDE.md` forbids it
 * anyway, so each now sweeps the open PRs on a schedule from the default
 * branch. This reads the two workflows and checks:
 *
 * - they run on a schedule and by dispatch, and on no PR event;
 * - they grant nothing at workflow level and the same writes as before to
 *   their one job, run no action, and read nothing from an event payload;
 * - one sweep runs at a time;
 * - each step, run under bash with a stub `gh` that applies its `--jq`
 *   filters with jq, acts on the PRs the old event did and leaves the rest
 *   alone, once per flag or PR as the event did, and keeps to its
 *   `MAX_PRS`: on-slop's role lookups, auto-label's PRs read.
 *
 * `role-lookup.test.mjs` holds on-slop's `lookup_role` and its timeout. It
 * reads the workflows with the conformance check's YAML reader, as the other
 * workflow tests do, since the root declares no YAML dependency.
 */
import { test } from 'vitest';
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
const WORKFLOWS = path.join(repoRoot, '.github', 'workflows');

const SLOP = { file: 'on-slop.yml', job: 'close' };
const LABEL = { file: 'auto-label-claude-prs.yml', job: 'label' };

const lines = file =>
  fs.readFileSync(path.join(WORKFLOWS, file), 'utf8').split(/\r?\n/);

/** The workflow's one job's one step, as a YAML map. */
function onlyStep({ file, job }) {
  const jobs = yamlMap(yamlGet(lines(file), 'jobs')?.lines ?? []);
  assert.deepEqual([...jobs.keys()], [job], `${file} has one job, ${job}`);
  const steps = yamlItems(yamlGet(jobs.get(job).lines, 'steps')?.lines ?? []);
  assert.equal(steps.length, 1, `${file} has one step`);
  return yamlMap(steps[0]);
}

for (const workflow of [SLOP, LABEL]) {
  const { file, job } = workflow;

  test(`${file}: runs on a schedule and by dispatch, never on a PR event`, () => {
    const on = yamlMap(yamlGet(lines(file), 'on')?.lines ?? []);
    assert.deepEqual([...on.keys()].sort(), ['schedule', 'workflow_dispatch']);
    const crons = yamlItems(on.get('schedule').lines).map(item =>
      yamlScalar(yamlMap(item).get('cron') ?? null)
    );
    assert.ok(
      crons.length > 0 && crons.every(Boolean),
      'a schedule has no cron'
    );
  });

  test(`${file}: runs one sweep at a time`, () => {
    const group = yamlScalar(yamlGet(lines(file), 'concurrency', 'group'));
    assert.ok(group && !group.includes('${{'), `fixed group, got ${group}`);
    assert.equal(
      yamlScalar(yamlGet(lines(file), 'concurrency', 'cancel-in-progress')),
      'false'
    );
  });

  test(`${file}: keeps its grants, runs no action and reads no event payload`, () => {
    // The same writes as under the PR event, and nothing at workflow level.
    assert.equal(yamlGet(lines(file), 'permissions')?.value, '{}');
    const grants = yamlMap(
      yamlGet(lines(file), 'jobs', job, 'permissions')?.lines ?? []
    );
    assert.deepEqual(
      Object.fromEntries([...grants].map(([k, v]) => [k, yamlScalar(v)])),
      { 'pull-requests': 'write', issues: 'write' }
    );
    const code = lines(file).filter(line => !/^\s*#/.test(line));
    assert.ok(onlyStep(workflow).get('run'), 'the step is a run step');
    assert.deepEqual(
      code.filter(line => /^\s*(-\s+)?uses:/.test(line)),
      [],
      'no step uses an action, so nothing checks out PR code'
    );
    assert.deepEqual(
      code.filter(line => line.includes('github.event')),
      [],
      'a schedule has no PR in its payload'
    );
  });
}

/** A directory holding stub `gh`, `timeout` and `sleep` commands. */
function stubs() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-sweeps-'));
  const write = (name, body) =>
    fs.writeFileSync(path.join(dir, name), `#!/bin/sh\n${body}`, {
      mode: 0o755,
    });
  // Each read prints a fixture from $STUB_FIX through the call's --jq filter,
  // as gh does, after cutting it to the page size or --limit the call asks
  // for. A role lookup prints the role in role-<login>, or fails as an HTTP
  // status or a dropped connection. A comment's body is saved for the test.
  write(
    'gh',
    String.raw`echo "gh $*" >> "$STUB_LOG"
jqf=''; limit=''; prev=''
for a in "$@"; do
  case "$prev" in
    --jq) jqf=$a ;;
    --limit) limit=$a ;;
  esac
  prev=$a
done
out() {
  if [ ! -f "$1" ]; then echo "stub: no fixture $1" >&2; exit 1; fi
  if [ -n "$2" ]; then jq -c ".[:$2]" "$1"; else cat "$1"; fi \
    | if [ -n "$jqf" ]; then jq -rc "$jqf"; else cat; fi
}
field() { printf '%s\n' "$*" | sed -E "s|$1|\1|"; }
case "$*" in
  *"/collaborators/"*"/permission"*)
    role=$(cat "$STUB_FIX/role-$(field '.*/collaborators/([^/]+)/permission.*' "$*")")
    case "$role" in
      drop) echo 'dial tcp 192.0.2.1:443: connect: connection refused' >&2; exit 1 ;;
      [0-9][0-9][0-9]) echo '{"message":"stub"}'; echo "gh: stub (HTTP $role)" >&2; exit 1 ;;
    esac
    echo "$role" ;;
  *"/issues?labels=slop"*)
    out "$STUB_FIX/slop.json" "$(field '.*per_page=([0-9]+).*' "$*")" ;;
  *"/timeline"*)
    out "$STUB_FIX/timeline-$(field '.*/issues/([0-9]+)/timeline.*' "$*").json" ;;
  *"/events"*)
    out "$STUB_FIX/events-$(field '.*/issues/([0-9]+)/events.*' "$*").json" ;;
  "pr list"*)
    out "$STUB_FIX/prs.json" "$limit" ;;
  "pr comment"*)
    cat > "$STUB_FIX/comment-$3" ;;
esac
exit 0
`
  );
  write('timeout', 'echo "timeout $1" >> "$STUB_LOG"\nshift\nexec "$@"\n');
  write('sleep', 'echo "sleep $1" >> "$STUB_LOG"\n');
  return dir;
}

// What the step's env expressions stand for in a run. Anything else, such as
// a field of an event payload a schedule does not have, fails the test.
const EXPRESSIONS = {
  '${{ secrets.GITHUB_TOKEN }}': 'stub',
  '${{ github.repository }}': 'owner/repo',
};

/** The step's env, with its expressions stubbed. */
function stepEnv(step) {
  const env = {};
  for (const [key, entry] of yamlMap(step.get('env')?.lines ?? [])) {
    const value = yamlScalar(entry);
    if (value.includes('${{')) {
      assert.ok(value in EXPRESSIONS, `${key}: unexpected ${value}`);
      env[key] = EXPRESSIONS[value];
    } else {
      env[key] = value;
    }
  }
  return env;
}

const maxPrs = workflow => Number(stepEnv(onlyStep(workflow)).MAX_PRS);

/**
 * Runs the workflow's step with `fixtures` (file name -> JSON value or text)
 * behind the stub `gh`.
 */
function runSweep(workflow, fixtures) {
  const step = onlyStep(workflow);
  const dir = stubs();
  const fix = path.join(dir, 'fixtures');
  fs.mkdirSync(fix);
  for (const [name, value] of Object.entries(fixtures)) {
    fs.writeFileSync(
      path.join(fix, name),
      typeof value === 'string' ? `${value}\n` : JSON.stringify(value)
    );
  }
  const log = path.join(dir, 'log');
  fs.writeFileSync(log, '');
  const run = spawnSync('bash', ['-c', yamlScalar(step.get('run'))], {
    encoding: 'utf8',
    env: {
      ...stepEnv(step),
      PATH: `${dir}:${process.env.PATH}`,
      STUB_LOG: log,
      STUB_FIX: fix,
    },
  });
  const calls = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean);
  const comments = Object.fromEntries(
    fs
      .readdirSync(fix)
      .filter(name => name.startsWith('comment-'))
      .map(name => [
        Number(name.slice('comment-'.length)),
        fs.readFileSync(path.join(fix, name), 'utf8'),
      ])
  );
  return {
    status: run.status,
    stdout: run.stdout,
    stderr: run.stderr,
    calls,
    comments,
    /** PR numbers of the calls matching `pattern`, in order. */
    prs: pattern =>
      calls
        .map(c => pattern.exec(c))
        .filter(Boolean)
        .map(m => Number(m[1])),
  };
}

// ---------------------------------------------------------------------------
// on-slop
// ---------------------------------------------------------------------------

const pr = number => ({ number, pull_request: { url: `pulls/${number}` } });
const labeled = (login, type, at, name = 'slop') => ({
  event: 'labeled',
  created_at: at,
  actor: login && { login, type },
  label: { name },
});
const closedAt = (at, login = 'github-actions[bot]', type = 'Bot') => ({
  event: 'closed',
  created_at: at,
  actor: { login, type },
});
const comment = (
  type,
  at,
  body = '<!-- on-slop -->\n**Flagged as AI slop**'
) => ({
  event: 'commented',
  created_at: at,
  actor: { login: 'someone', type },
  user: { login: 'someone', type },
  body,
});
// Timeline entries the decision must step over: a commit has no time or
// actor, and the PR's other labels and comments say nothing about the flag.
const NOISE = [
  { event: 'committed', sha: 'abc' },
  labeled('bestaxbot', 'User', '2026-12-01T00:00:00Z', 'ai-loop'),
  comment('Bot', '2026-12-01T00:00:01Z', 'Preview deployed'),
];
const T1 = '2026-12-03T10:00:00Z';
const T2 = '2026-12-03T11:00:00Z';
const T3 = '2026-12-03T12:00:00Z';

/** A sweep over `prs`, each flagged as its timeline says. */
const slopSweep = (timelines, { roles = { alice: 'maintain' }, list } = {}) =>
  runSweep(SLOP, {
    'slop.json': list ?? Object.keys(timelines).map(Number).map(pr),
    ...Object.fromEntries(
      Object.entries(timelines).map(([n, events]) => [
        `timeline-${n}.json`,
        [...NOISE, ...events],
      ])
    ),
    ...Object.fromEntries(
      Object.entries(roles).map(([login, role]) => [`role-${login}`, role])
    ),
  });

const lookups = run => run.calls.filter(c => c.includes('/permission'));
const closes = run => run.prs(/^gh pr close (\d+) --repo owner\/repo$/);
const edits = run =>
  run.prs(
    /^gh pr edit (\d+) --repo owner\/repo --remove-label ai-loop --remove-label ai-loop-paused --remove-label needs-human-review$/
  );

// The comment the label event posted, under the marker the sweep finds it by.
const SLOP_COMMENT = `<!-- on-slop -->
**Flagged as AI slop** by @alice and closed.

This PR was flagged as a low-quality AI-generated change. Common reasons:
- Fails to verify the reported problem actually exists.
- Fails to test that the fix works (no failing→passing regression test).
- Makes incorrect assumptions about the codebase or the fix's scope.

If the underlying issue is real, please open (or re-open) an issue with a
reproduction and it will get a proper fix. The AI loop never merges — a
human always rules.
`;

/** The run closed exactly `numbers`, each after its comment and label strip. */
function assertClosed(run, numbers) {
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(closes(run), numbers);
  assert.deepEqual(edits(run), numbers);
  for (const n of numbers) {
    // A PR whose comment an earlier sweep posted has no comment call.
    const order = [
      run.calls.findIndex(c => c.startsWith(`gh pr comment ${n} `)),
      run.calls.findIndex(c => c.startsWith(`gh pr edit ${n} `)),
      run.calls.findIndex(c => c.startsWith(`gh pr close ${n} `)),
    ].filter(i => i >= 0);
    assert.deepEqual(
      order,
      [...order].sort((a, b) => a - b),
      `PR #${n}: comment, then strip labels, then close`
    );
  }
}

/** The run left every PR alone. */
function assertLeftAlone(run) {
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(closes(run), []);
  assert.deepEqual(edits(run), []);
  assert.deepEqual(run.comments, {});
}

test('on-slop: closes a PR a triage+ user flagged, with the same comment crediting them', () => {
  const run = slopSweep({ 7: [labeled('alice', 'User', T1)] });
  assertClosed(run, [7]);
  assert.match(run.stdout, /alice has maintain access — closing PR #7 as slop/);
  assert.deepEqual(run.comments, { 7: SLOP_COMMENT });
  assert.equal(lookups(run).length, 1);
});

for (const [role, how] of [
  ['read', 'read'],
  ['none', '404'],
]) {
  test(`on-slop: a labeler with role ${role} is turned away and the PR left open`, () => {
    const run = slopSweep(
      { 7: [labeled('alice', 'User', T1)] },
      { roles: { alice: how } }
    );
    assertLeftAlone(run);
    assert.match(
      run.stdout,
      new RegExp(`alice lacks triage access \\(${role}\\)`)
    );
  });
}

test('on-slop: a label a bot or a lost account applied is ignored without a lookup', () => {
  const run = slopSweep({
    7: [labeled('some-app[bot]', 'Bot', T1)],
    9: [labeled(null, null, T1)],
  });
  assertLeftAlone(run);
  assert.deepEqual(lookups(run), []);
  assert.match(
    run.stdout,
    /PR #7: slop was applied by some-app\[bot\] \(Bot\), not a user/
  );
  assert.match(
    run.stdout,
    /PR #9: slop was applied by an unknown actor \(no type\), not a user/
  );
});

test('on-slop: the newest slop label decides who flagged the PR', () => {
  const run = slopSweep(
    {
      7: [labeled('some-app[bot]', 'Bot', T1), labeled('alice', 'User', T2)],
      9: [labeled('alice', 'User', T1), labeled('bob', 'User', T2)],
    },
    { roles: { alice: 'admin', bob: 'read' } }
  );
  assertClosed(run, [7]);
  assert.match(run.comments[7], /by @alice and closed/);
  assert.match(run.stdout, /bob lacks triage access \(read\) — ignoring PR #9/);
});

test('on-slop: a PR reopened after its slop close is left alone, without a lookup', () => {
  const run = slopSweep({
    7: [labeled('alice', 'User', T1), comment('Bot', T2), closedAt(T2)],
  });
  assertLeftAlone(run);
  assert.deepEqual(lookups(run), []);
  assert.match(run.stdout, /PR #7 was reopened after it was closed for slop/);
});

test("on-slop: a close by anyone but the workflow's own identity does not stand for its close", () => {
  // The author closing and reopening their PR must not dodge the flag, and
  // nor may another app's close.
  const run = slopSweep({
    7: [labeled('alice', 'User', T1), closedAt(T2, 'mallory', 'User')],
    9: [labeled('alice', 'User', T1), closedAt(T2, 'some-app[bot]', 'Bot')],
  });
  assertClosed(run, [7, 9]);
  assert.deepEqual(run.comments, { 7: SLOP_COMMENT, 9: SLOP_COMMENT });
});

test('on-slop: a flag applied after an earlier close acts again', () => {
  const run = slopSweep({
    7: [closedAt(T1), comment('Bot', T1), labeled('alice', 'User', T2)],
  });
  assertClosed(run, [7]);
  assert.deepEqual(run.comments, { 7: SLOP_COMMENT });
});

test('on-slop: a sweep that commented but did not close closes without a second comment', () => {
  const run = slopSweep({
    7: [labeled('alice', 'User', T1), comment('Bot', T2)],
  });
  assertClosed(run, [7]);
  assert.deepEqual(run.comments, {});
  assert.match(run.stdout, /PR #7 already has the slop comment for this flag/);
});

test("on-slop: a person's copy of the marker does not stand for the comment", () => {
  const run = slopSweep({
    7: [labeled('alice', 'User', T1), comment('User', T2)],
  });
  assertClosed(run, [7]);
  assert.deepEqual(run.comments, { 7: SLOP_COMMENT });
});

test('on-slop: issues carrying slop are not read', () => {
  const run = slopSweep(
    { 9: [labeled('alice', 'User', T3)] },
    { list: [{ number: 8 }, pr(9)] }
  );
  assertClosed(run, [9]);
  assert.deepEqual(run.prs(/\/issues\/(\d+)\/timeline/), [9]);
});

test('on-slop: keeps sweeping after a PR it leaves alone', () => {
  const run = slopSweep({
    7: [labeled('some-app[bot]', 'Bot', T1)],
    9: [labeled('alice', 'User', T1)],
  });
  assertClosed(run, [9]);
});

test('on-slop: makes at most MAX_PRS role lookups a sweep and says what waits', () => {
  const cap = maxPrs(SLOP);
  assert.ok(cap > 0, 'on-slop sets no MAX_PRS');
  const numbers = Array.from({ length: cap + 2 }, (_, i) => 100 + i);
  const run = slopSweep(
    Object.fromEntries(numbers.map(n => [n, [labeled('alice', 'User', T1)]]))
  );
  assertClosed(run, numbers.slice(0, cap));
  assert.equal(lookups(run).length, cap);
  assert.match(
    run.stdout,
    new RegExp(`PR #${numbers[cap]} and any after it wait for the next sweep`)
  );
  assert.deepEqual(
    run.prs(/\/issues\/(\d+)\/timeline/),
    numbers.slice(0, cap + 1)
  );
});

test('on-slop: a PR that needs no lookup takes none of the MAX_PRS', () => {
  const cap = maxPrs(SLOP);
  const left = Array.from({ length: cap }, (_, i) => 100 + i);
  const run = slopSweep({
    ...Object.fromEntries(
      left.map(n => [n, [labeled('some-app[bot]', 'Bot', T1)]])
    ),
    [100 + cap]: [labeled('alice', 'User', T1)],
  });
  assertClosed(run, [100 + cap]);
});

test('on-slop: a role lookup that never answers fails the sweep and closes nothing', () => {
  const run = slopSweep(
    { 7: [labeled('alice', 'User', T1)] },
    { roles: { alice: 'drop' } }
  );
  assert.notEqual(run.status, 0);
  assert.match(run.stdout, /^::error::Could not look up alice's role/m);
  assert.deepEqual(closes(run), []);
  assert.deepEqual(run.comments, {});
});

test('on-slop: no flagged PR means no further calls', () => {
  const run = slopSweep({});
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /No open PR carries slop/);
  assert.equal(run.calls.length, 1);
});

// ---------------------------------------------------------------------------
// auto-label-claude-prs
// ---------------------------------------------------------------------------

const openPr = (number, login, body = '', labels = []) => ({
  number,
  author: { login, is_bot: false },
  body,
  labels: labels.map(name => ({ name })),
});
const unlabeled = name => ({
  event: 'unlabeled',
  created_at: T1,
  actor: { login: 'alice', type: 'User' },
  label: { name },
});
const labelCalls = run =>
  run.prs(
    /^gh api repos\/owner\/repo\/issues\/(\d+)\/labels -f labels\[\]=claude-assisted$/
  );

/** A sweep over the open PRs `prs`, with the issue events in `events`. */
const labelSweep = (prs, events = {}) =>
  runSweep(LABEL, {
    'prs.json': prs,
    ...Object.fromEntries(
      prs.map(({ number }) => [`events-${number}.json`, events[number] ?? []])
    ),
  });

test('auto-label: labels the PRs the opened event did, and only those', () => {
  const run = labelSweep([
    openPr(1, 'bestaxbot'),
    openPr(
      2,
      'carol',
      'Fix\n\n🤖 Generated with [Claude Code](https://claude.com)'
    ),
    // contains() in the old `if:` ignored case.
    openPr(3, 'dave', '🤖 GENERATED WITH some tool'),
    openPr(4, 'erin', 'A hand-written fix'),
    openPr(5, 'frank', 'Generated with care'),
    openPr(6, 'gina', null),
  ]);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(labelCalls(run), [1, 2, 3]);
  assert.match(run.stdout, /Labeled PR #2 as claude-assisted/);
});

test('auto-label: a PR that has the label costs no further call', () => {
  const run = labelSweep([
    openPr(1, 'bestaxbot', '', ['claude-assisted']),
    openPr(2, 'carol', '🤖 Generated with', ['bug', 'claude-assisted']),
  ]);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /No open PR needs the claude-assisted label/);
  assert.equal(run.calls.length, 1);
});

test('auto-label: a PR the label was taken off keeps it off', () => {
  const run = labelSweep(
    [openPr(1, 'bestaxbot'), openPr(2, 'carol', '🤖 Generated with')],
    { 1: [unlabeled('claude-assisted')], 2: [unlabeled('bug')] }
  );
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(labelCalls(run), [2]);
  assert.match(run.stdout, /claude-assisted was removed from PR #1 before/);
});

test('auto-label: reads only the newest MAX_PRS open PRs', () => {
  const cap = maxPrs(LABEL);
  assert.ok(cap > 0, 'auto-label sets no MAX_PRS');
  const numbers = Array.from({ length: cap + 1 }, (_, i) => 1000 - i);
  const run = labelSweep(numbers.map(n => openPr(n, 'bestaxbot')));
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(labelCalls(run), numbers.slice(0, cap));
  assert.match(run.calls[0], new RegExp(`--limit ${cap} `));
});
