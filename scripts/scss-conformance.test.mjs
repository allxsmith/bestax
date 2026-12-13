/**
 * Holds the orphan-partial rule in scripts/check-conformance.mjs to its
 * branches (#464, #543, #544).
 *
 * Once the exemptions are settled no real partial trips any of these, so
 * without fixtures an inverted rule stays green — the same seam rationale as
 * manifestViolations and rosterViolations.
 *
 * Since #544 the rule is key-level: a claimed partial is compared against the
 * set of variable keys the committed MCP data documents, so attribution gaps
 * (a selector the walk cannot place) surface per-key instead of hiding behind
 * "the file is claimed".
 *
 * The walk holds the AI kit's partials, in `bestax-ai/src/scss/ai`, to the
 * same rules as bestax-bulma's (#2614), and the theming skill's inventory
 * names their variables in a section of their own. A fixture kit partial
 * holds the rules to the kit's paths here, whichever partials the kit has.
 */
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import assert from 'node:assert/strict';

import {
  bulmaKeys,
  onceAsync,
  orphanPartialViolations,
  partialViolations,
  themingPropViolations,
  themingVarViolations,
  unregisteredVarViolations,
} from './check-conformance.mjs';
import { componentPartials } from './lib/scss-partials.mjs';
import { registerVarsEntries } from './lib/scss-vars.mjs';

const REL = 'bulma-ui/src/scss/elements/_zzz.scss';
const KEYS = ['zzz-gap', 'zzz-color'];

test('a registering partial nobody claims is a violation naming the fix', () => {
  const v = orphanPartialViolations(REL, KEYS, new Set(), new Set());
  assert.equal(v.length, 1);
  assert.match(v[0], /_zzz\.scss/);
  assert.match(v[0], /gen:api-sources/);
  assert.match(v[0], /ORPHAN_EXEMPT/);
});

test('a claimed partial with every key documented is nobody’s business', () => {
  assert.deepEqual(
    orphanPartialViolations(REL, KEYS, new Set([REL]), new Set(KEYS)),
    []
  );
});

test('a claimed partial with an undocumented key names it and the fix', () => {
  // The #464 gap in key-level form: the file is claimed, but one variable is
  // registered somewhere the attribution walk cannot place (or the committed
  // data is stale), so it silently reaches no page. The violation names the
  // key, tries regen first, and offers the attributable homes.
  const v = orphanPartialViolations(
    REL,
    KEYS,
    new Set([REL]),
    new Set(['zzz-gap'])
  );
  assert.equal(v.length, 1);
  assert.match(v[0], /--bulma-zzz-color/);
  assert.doesNotMatch(v[0], /--bulma-zzz-gap/);
  assert.match(v[0], /pnpm gen/);
  assert.match(v[0], /ORPHAN_EXEMPT/);
});

test('a partial registering nothing is nobody’s business', () => {
  assert.deepEqual(orphanPartialViolations(REL, [], new Set(), new Set()), []);
});

test('an exemption that outlives its orphan is itself a violation', () => {
  // The exemption list must not survive the fix: claim a partial that is
  // still exempted, document all its keys, and the check demands the entry be
  // removed. Driven against a REAL exempted path, so this also pins that the
  // exemptions still parse.
  const popover = 'bulma-ui/src/scss/form/_picker-popover.scss';
  const v = orphanPartialViolations(
    popover,
    ['picker-popover-x'],
    new Set([popover]),
    new Set(['picker-popover-x'])
  );
  assert.equal(v.length, 1);
  assert.match(v[0], /stale exemption/i);
});

test('an exemption that outlives the registrations is itself a violation', () => {
  // The other stale shape: the partial stopped registering variables
  // entirely, so there is nothing left to exempt.
  const popover = 'bulma-ui/src/scss/form/_picker-popover.scss';
  const v = orphanPartialViolations(popover, [], new Set(), new Set());
  assert.equal(v.length, 1);
  assert.match(v[0], /outlived the problem/);
});

test('an exempted orphan is quiet while the gap it names persists', () => {
  const popover = 'bulma-ui/src/scss/form/_picker-popover.scss';
  // Unclaimed but registering: the documented #543 state.
  assert.deepEqual(
    orphanPartialViolations(
      popover,
      ['picker-popover-x'],
      new Set(),
      new Set()
    ),
    []
  );
  // Claimed with keys still undocumented: the exemption is doing its job.
  assert.deepEqual(
    orphanPartialViolations(
      popover,
      ['picker-popover-x'],
      new Set([popover]),
      new Set()
    ),
    []
  );
});

// ---- Rule 4: a partial's own variables are registered somewhere (#978) -----

const FILE = 'bulma-ui/src/scss/form/_zzz.scss';
const consuming = key => [
  '.#{iv.$class-prefix}zzz {',
  `  gap: cv.getVar("${key}");`,
  '}',
];

test('an own variable nobody registers is a violation naming its line', () => {
  const v = unregisteredVarViolations(
    FILE,
    'zzz',
    consuming('zzz-gap'),
    new Set(),
    new Set()
  );
  assert.equal(v.length, 1);
  assert.match(v[0], /_zzz\.scss:2 /);
  assert.match(v[0], /zzz-gap/);
  assert.match(v[0], /register-vars/);
});

test('an own variable the partial registers is nobody’s business', () => {
  assert.deepEqual(
    unregisteredVarViolations(
      FILE,
      'zzz',
      consuming('zzz-gap'),
      new Set(['zzz-gap']),
      new Set()
    ),
    []
  );
});

test('a variable Bulma registers is nobody’s business in a partial sharing its namespace', () => {
  // A partial extending a stock component, as _file.scss reads Bulma's
  // file-radius: the variable is themable, through Bulma's registration.
  assert.deepEqual(
    unregisteredVarViolations(
      FILE,
      'zzz',
      consuming('zzz-radius'),
      new Set(),
      new Set(['zzz-radius'])
    ),
    []
  );
});

test('a variable outside the namespace, or in a comment, is nobody’s business', () => {
  assert.deepEqual(
    unregisteredVarViolations(
      FILE,
      'zzz',
      [...consuming('focus-width'), '// gap: cv.getVar("zzz-gap");'],
      new Set(),
      new Set()
    ),
    []
  );
});

// A component named in two words drops the hyphen from its file name and keeps
// it in its variables (#2624).
const TWO_WORDS = 'bulma-ui/src/scss/components/_treeview.scss';

test("a two-word partial's own variable nobody registers is a violation", () => {
  const v = unregisteredVarViolations(
    TWO_WORDS,
    'treeview',
    consuming('tree-view-indent'),
    new Set(),
    new Set()
  );
  assert.equal(v.length, 1);
  assert.match(v[0], /_treeview\.scss:2 /);
  assert.match(v[0], /tree-view-indent/);
  assert.deepEqual(
    unregisteredVarViolations(
      TWO_WORDS,
      'treeview',
      consuming('tree-view-indent'),
      new Set(['tree-view-indent']),
      new Set()
    ),
    []
  );
});

test("another two-word component's variable is not the partial's own", () => {
  // TreeSelect shares TreeView's first word, and its variables are its own
  // partial's to register. A longer last word names another component too,
  // as `avatars-*` is _avatars.scss's beside _avatar.scss.
  for (const key of ['tree-select-gap', 'tree-gap', 'tree-views-gap']) {
    assert.deepEqual(
      unregisteredVarViolations(
        TWO_WORDS,
        'treeview',
        consuming(key),
        new Set(),
        new Set()
      ),
      [],
      key
    );
  }
});

test("rule 4 reads every real partial's own variables as its own", async () => {
  // The fixtures above hold the rule's logic; this holds it to the partials
  // there are. Each one that reads a variable it registers must have rule 4
  // take at least one of them for its own. One that has none checked is a
  // partial whose own variables the rule can't see, as every two-word
  // partial's were before #2624.
  const bulma = await bulmaKeys();
  let met = 0;
  for (const { file, rel, full } of componentPartials()) {
    const src = readFileSync(full, 'utf8');
    const lines = src.split(/\r?\n/);
    const registered = new Set(registerVarsEntries(src).map(e => e.key));
    // Read as rule 4 reads it, with `//` comments left out.
    const code = lines.map(line => line.replace(/\/\/.*$/, '')).join('\n');
    const read = [...code.matchAll(/cv\.getVar\(\s*['"]([a-z0-9-]+)['"]/g)]
      .map(m => m[1])
      .filter(key => registered.has(key) && !bulma.has(key));
    if (!read.length) continue;
    met++;
    // With its registrations taken away, rule 4 reports what it sees as own.
    const own = unregisteredVarViolations(
      rel,
      file.replace(/^_/, '').replace(/\.scss$/, ''),
      lines,
      new Set(),
      bulma
    ).map(v => v.match(/cv\.getVar\('([a-z0-9-]+)'\)/)[1]);
    assert.ok(
      own.some(key => registered.has(key)),
      `${rel} registers and reads ${[...new Set(read)].join(', ')}, but rule 4 ` +
        "takes none of them for the partial's own, so it would miss one left " +
        'unregistered. Name them after the file, or teach inNamespace in ' +
        'scripts/check-conformance.mjs how this partial names them.'
    );
  }
  assert.ok(met > 0, 'no partial reads a variable it registers');
});

test('the Bulma keys rule 4 exempts are the ones Bulma registers, and no wider', async () => {
  // The cases above pass the set by hand, so they say nothing about the one
  // the rule reads, and a wider read fails open: rule 4 just gets quieter.
  const keys = await bulmaKeys();
  // The key the exemption exists for: _file.scss reads Bulma's file-radius.
  assert.ok(keys.has('file-radius'));
  // bestax's own _tabs.scss registers this one, in the tabs namespace it
  // shares with Bulma, where only this set stands between rule 4 and an
  // unregistered variable.
  assert.ok(!keys.has('tabs-vertical-min-width'));
  // Read once: a later caller gets the same set, not a second walk.
  assert.equal(await bulmaKeys(), keys);
});

test('a caller that arrives mid-read waits for the whole set', async () => {
  // bulmaKeys awaits between files, so a cache published before the walk
  // ends hands a second caller whatever had been read so far.
  let release;
  const gate = new Promise(resolve => (release = resolve));
  let builds = 0;
  const keys = onceAsync(async () => {
    builds++;
    const set = new Set(['a']);
    await gate;
    set.add('b');
    return set;
  });
  const first = keys();
  let secondSettled = false;
  const second = keys().then(set => {
    secondSettled = true;
    return set;
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(secondSettled, false);
  release();
  const [a, b] = await Promise.all([first, second]);
  assert.equal(builds, 1);
  assert.equal(a, b);
  assert.deepEqual([...b], ['a', 'b']);
});

test('a read that throws part way caches nothing, so the next call reads it all', async () => {
  let builds = 0;
  const keys = onceAsync(async () => {
    builds++;
    const set = new Set();
    for (const key of ['a', 'b', 'c']) {
      await null;
      if (key === 'b' && builds === 1) throw new Error('unreadable partial');
      set.add(key);
    }
    return set;
  });
  await assert.rejects(keys(), /unreadable partial/);
  assert.deepEqual([...(await keys())], ['a', 'b', 'c']);
  assert.equal(builds, 2);
});

// ---- The AI kit's partials, held to every rule (#2614) ----------------------

const KIT = 'bestax-ai/src/scss/ai';
const KIT_REL = `${KIT}/_fixture.scss`;

/** A kit partial as the kit's CLAUDE.md asks for one, with `lines` added. */
const kitPartial = (...lines) =>
  [
    "@use 'bulma/sass/utilities/initial-variables' as iv;",
    "@use 'bulma/sass/utilities/css-variables' as cv;",
    "@use '@allxsmith/bestax-bulma/scss/mixins' as *;",
    '',
    '.#{iv.$class-prefix}fixture {',
    "  @include cv.register-vars(('fixture-gap': 0.5rem));",
    "  gap: cv.getVar('fixture-gap');",
    '}',
    ...lines,
    '',
  ].join('\n');

/** The walk's verdict on a kit partial registered, claimed and documented. */
const kitViolations = (src, { indexSrc = "@use 'fixture';\n" } = {}) =>
  partialViolations(
    { folder: KIT, file: '_fixture.scss', rel: KIT_REL, src },
    {
      indexSrc,
      claimed: new Set([KIT_REL]),
      documentedKeys: new Set(['fixture-gap']),
      bulmaKeySet: new Set(),
    }
  );

test('a kit partial written to the pattern passes every rule', () => {
  assert.deepEqual(kitViolations(kitPartial()), []);
});

test("a kit partial left off the kit's _index.scss names that file", () => {
  const v = kitViolations(kitPartial(), { indexSrc: '' });
  assert.equal(v.length, 1);
  assert.match(
    v[0],
    /^bestax-ai\/src\/scss\/ai\/_fixture\.scss is not @use'd from bestax-ai\/src\/scss\/ai\/_index\.scss/
  );
  assert.match(v[0], /`@use 'fixture';`/);
});

test('a kit partial is held to the prefix, the colors and its own variables', () => {
  const v = kitViolations(
    kitPartial(
      '.fixture-bare {',
      '  color: #ff0000;',
      "  gap: cv.getVar('fixture-other');",
      '}'
    )
  );
  assert.equal(v.length, 3);
  assert.match(v[0], /_fixture\.scss:9 has an unprefixed top-level class/);
  assert.match(v[1], /_fixture\.scss:10 uses a hardcoded color literal/);
  assert.match(
    v[2],
    /_fixture\.scss:11 consumes cv\.getVar\('fixture-other'\)/
  );
});

test('a kit partial nobody claims, or whose variables no page carries, is an orphan', () => {
  const src = kitPartial();
  const unclaimed = partialViolations(
    { folder: KIT, file: '_fixture.scss', rel: KIT_REL, src },
    {
      indexSrc: "@use 'fixture';",
      claimed: new Set(),
      documentedKeys: new Set(),
      bulmaKeySet: new Set(),
    }
  );
  assert.equal(unclaimed.length, 1);
  assert.match(
    unclaimed[0],
    /_fixture\.scss registers CSS variables but no component claims it/
  );
});

// ---- The theming skill's inventory, the kit's section included (#2614) -----

test("a kit partial's variables go in the AI kit's section of css-variables.md", () => {
  const src = kitPartial();
  const v = themingVarViolations([{ rel: KIT_REL, src }], '');
  assert.equal(v.length, 1);
  assert.match(v[0], new RegExp(`^${KIT_REL} registers 1 CSS variable`));
  assert.match(v[0], /--bulma-fixture-gap/);
  assert.match(v[0], /under "AI kit component variables"/);
  assert.deepEqual(
    themingVarViolations([{ rel: KIT_REL, src }], '`--bulma-fixture-gap`'),
    []
  );
});

test("a library partial's variables still go in the extras' section", () => {
  const v = themingVarViolations(
    [
      {
        rel: REL,
        src: ".#{iv.$class-prefix}zzz { @include cv.register-vars(('zzz-gap': 1rem)); }",
      },
    ],
    // A longer name in the doc doesn't stand in for this one.
    '`--bulma-zzz-gap-x`'
  );
  assert.equal(v.length, 1);
  assert.match(v[0], /under "Extras component variables"/);
});

test('a partial of a package the theming skill has no section for throws', () => {
  assert.throws(
    () =>
      themingVarViolations(
        [{ rel: 'bestax-charts/src/scss/_x.scss', src: '' }],
        ''
      ),
    /THEMING_SECTIONS/
  );
});

test("a kit component's color prop shares the library's table, naming its package", () => {
  const v = themingPropViolations(
    [
      { name: 'ChatFixture', rel: 'bestax-ai/src/ai/ChatFixture.tsx' },
      { name: 'Zzz', rel: 'bulma-ui/src/elements/Zzz.tsx' },
    ],
    ''
  );
  assert.equal(v.length, 2);
  assert.match(
    v[0],
    /`ChatFixture` row to the "Component `color` \/ `size` props" table with the verbatim color union, naming `@allxsmith\/bestax-ai` in its notes\.$/
  );
  assert.match(
    v[1],
    /`Zzz` row to the "Component `color` \/ `size` props" table with the verbatim color union\.$/
  );
  assert.deepEqual(
    themingPropViolations(
      [{ name: 'ChatFixture', rel: 'bestax-ai/src/ai/ChatFixture.tsx' }],
      '| `ChatFixture` |'
    ),
    []
  );
});
