/**
 * Holds the `provenance` rule to what it promises: license text, a copyright
 * notice that isn't bestax's, and an origin comment naming an outside source
 * are hits; the same words about bestax's own code, inside a string, or in
 * code a fence shows are not. Fixtures are one-line strings joined with "\n",
 * so this file never holds a comment line the check would read as its own.
 */
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';

import { ALLOW_TOKEN, describeHit, scanProvenance } from './lib/provenance.mjs';
import { checkProvenance } from './check-conformance.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const code = text => scanProvenance(text, { kind: 'script' });
const style = text => scanProvenance(text, { kind: 'style' });
const html = text => scanProvenance(text, { kind: 'html' });
const md = text => scanProvenance(text, { kind: 'markdown' });
const yaml = text => scanProvenance(text, { kind: 'yaml' });
const whys = hits => hits.map(h => h.why);
const lines = (...l) => l.join('\n');

// --- license text --------------------------------------------------------------

test('a license identifier, tag or body in a comment is license text', () => {
  for (const text of [
    '// SPDX-License-Identifier: MIT',
    lines('/**', ' * @license MIT', ' */'),
    lines(
      '/*',
      ' * Permission is hereby granted, free of charge, to any',
      ' */'
    ),
    '// Licensed under the Apache License, Version 2.0',
    '/* Redistribution and use in source and binary forms, with or without */',
  ]) {
    assert.deepEqual(whys(code(text)), ['license text'], text);
  }
});

test('license text a license body wraps across comment lines is still found', () => {
  assert.deepEqual(
    whys(code(lines('// Permission is hereby granted,', '// free of charge'))),
    ['license text']
  );
});

test('license text inside a string literal is not a hit', () => {
  assert.deepEqual(
    code("const fixture = '/* SPDX-License-Identifier: MIT */';"),
    []
  );
  assert.deepEqual(
    code('const header = "Permission is hereby granted, free of charge";'),
    []
  );
});

// --- copyright notices ---------------------------------------------------------

test("a dated copyright notice in a comment is a hit unless it is bestax's", () => {
  for (const text of [
    '/* Copyright (c) 2023 Vercel, Inc. */',
    '// © 2021 Example Corp',
    '// Copyright 2018-2024 Acme Labs',
  ]) {
    assert.deepEqual(whys(code(text)), ['copyright notice'], text);
  }
  assert.deepEqual(code('// Copyright (c) 2025 Alex Smith'), []);
  assert.deepEqual(code('// © 2026 bestax contributors'), []);
});

test('the word with (c) or the sign marks a notice without a year', () => {
  for (const text of [
    ['/* Copyright (c) Meta', ' Platforms, Inc. and affiliates. */'].join(''),
    ['// Copyright \u00a9', ' Example Corp'].join(''),
  ]) {
    assert.deepEqual(whys(code(text)), ['copyright notice'], text);
  }
  assert.deepEqual(code(['// Copyright (c)', ' Alex Smith'].join('')), []);
  assert.deepEqual(
    code('// keeps the upstream copyright notice, as MIT asks'),
    []
  );
});

test('a credit without a year, or a footer a story renders, is not a notice', () => {
  assert.deepEqual(
    md('Bulma, © [Jeremy Thomas](https://github.com/jgthms).'),
    []
  );
  assert.deepEqual(code('<p>© 2024 Company Name</p>'), []);
  assert.deepEqual(
    md(lines('```tsx', '<Footer>© 2024 Company Name</Footer>', '```')),
    []
  );
});

// --- origin comments -----------------------------------------------------------

test('an origin phrase naming an outside source is a hit, for each kind of name', () => {
  for (const text of [
    "// Adapted from Radix UI's FocusScope",
    '// borrowed from https://example.com/snippet',
    '// Ported from @scope/pkg, trimmed',
    "// Copied from someone/repo's src/thing.ts",
    '// A fork of react-select with the menu removed',
    '// a port of the Mantine hook',
  ]) {
    assert.deepEqual(whys(code(text)), ['origin comment'], text);
  }
});

test('an origin phrase about bestax itself is not a hit', () => {
  for (const text of [
    '// copied from create-bestax; check:conformance holds the two equal',
    '// Copied from the other block jobs, as rule 10 asks',
    '// the export of @scope/pkg stays where it is',
    '// adapted from the bundle size report the build writes',
    '// derived from @types/react rather than written by hand',
  ]) {
    assert.deepEqual(code(text), [], text);
  }
});

test('the source may sit on the next line of the same comment', () => {
  const hits = code(
    lines('const a = 1;', '/*', ' * Ported from', ' * @scope/pkg.', ' */')
  );
  assert.deepEqual(
    hits.map(h => [h.why, h.line]),
    [['origin comment', 3]]
  );
});

test('a source after the comment ends is not joined to it', () => {
  assert.deepEqual(
    code(lines('// ported from', 'const x = "@scope/pkg";')),
    []
  );
});

test('a URL in code is not a comment', () => {
  assert.deepEqual(
    code("fetch('https://github.com/x/y'); // adapted from the old loader"),
    []
  );
});

test('markdown prose is read as paragraphs, and a fence only for its comments', () => {
  assert.deepEqual(
    whys(md(lines('This hook is ported from', '@scope/pkg, with changes.'))),
    ['origin comment']
  );
  assert.deepEqual(
    md(lines('This hook is ported from', '', '@scope/pkg.')),
    []
  );
  const fenced = md(
    lines('Intro.', '', '```tsx', '// lifted from react-aria', '<Box />', '```')
  );
  assert.deepEqual(
    fenced.map(h => [h.why, h.line]),
    [['origin comment', 4]]
  );
  assert.deepEqual(
    md(lines('```tsx', "const s = 'ported from @scope/pkg';", '```')),
    []
  );
});

test('a YAML comment is read, wrapped lines included', () => {
  assert.deepEqual(
    whys(yaml(lines('# Ported from', "# someone/repo's script", 'name: x'))),
    ['origin comment']
  );
  assert.deepEqual(yaml("run: echo 'ported from @scope/pkg'"), []);
});

test('a fence closes only on its own marker, as long or longer, with nothing after it', () => {
  assert.deepEqual(
    md(lines('````md', '```', 'SPDX-License-Identifier: MIT', '```', '````')),
    []
  );
  assert.deepEqual(
    md(lines('```', '``` still inside', 'Adapted from @scope/pkg.', '```')),
    []
  );
  assert.deepEqual(
    md(lines('```', '~~~', 'Adapted from @scope/pkg.', '```')),
    []
  );
  assert.deepEqual(whys(md(lines('~~~', '~~~', 'Adapted from @scope/pkg.'))), [
    'origin comment',
  ]);
});

test('a # inside a quoted YAML value is not a comment', () => {
  assert.deepEqual(yaml('name: "Example # Ported from @scope/pkg"'), []);
  assert.deepEqual(yaml("name: 'Example # Ported from @scope/pkg'"), []);
  assert.deepEqual(yaml('name: "say \\"hi\\" # Ported from @scope/pkg"'), []);
  assert.deepEqual(whys(yaml('name: x # Ported from @scope/pkg')), [
    'origin comment',
  ]);
  assert.deepEqual(whys(yaml("name: Alex's job # Ported from @scope/pkg")), [
    'origin comment',
  ]);
});

test('a comment delimiter inside a string is not a comment', () => {
  assert.deepEqual(
    code("const fixture = 'example /* SPDX-License-Identifier: MIT */';"),
    []
  );
  assert.deepEqual(code('const s = "a // ported from @scope/pkg";'), []);
  assert.deepEqual(
    code(lines('const t = `a', '// Ported from @scope/pkg', '`;')),
    []
  );
  assert.deepEqual(
    whys(code("const a = 'it\\'s'; // Ported from @scope/pkg")),
    ['origin comment']
  );
  assert.deepEqual(
    whys(code(lines("const a = 'x", '// Ported from @scope/pkg'))),
    ['origin comment']
  );
});

test('two comments on one line are read together', () => {
  assert.deepEqual(
    whys(code('/* Ported from */ const a = 1; // @scope/pkg, trimmed')),
    ['origin comment']
  );
});

test('a copyright holder is judged on its own line', () => {
  assert.deepEqual(
    whys(
      code(
        lines(
          '// Copyright 2024 Example Corp',
          '// Integration notes for bestax.'
        )
      )
    ),
    ['copyright notice']
  );
});

test('scripts are parsed, so regex literals, templates and JSX text are not comments', () => {
  assert.deepEqual(
    whys(code(lines("const re = /`{3,}|'/;", '// Ported from @scope/pkg'))),
    ['origin comment']
  );
  assert.deepEqual(
    code('const re = /\\/\\* SPDX-License-Identifier: MIT \\*\\//;'),
    []
  );
  assert.deepEqual(
    code('const s = `${`a /* SPDX-License-Identifier: MIT */`}`;'),
    []
  );
  assert.deepEqual(
    whys(
      code(lines('const s = `${', '  // Ported from @scope/pkg', '  x', '}`;'))
    ),
    ['origin comment']
  );
  assert.deepEqual(
    code('const a = <p>// ported from @scope/pkg, says the page</p>;'),
    []
  );
  assert.deepEqual(
    whys(code('const a = <p>{/* Ported from @scope/pkg */}</p>;')),
    ['origin comment']
  );
});

test('JSDoc, a shebang and an unclosed block comment are read too', () => {
  assert.deepEqual(
    code(
      lines('/**', ' * Ported from @scope/pkg', ' */', 'export const a = 1;')
    ).map(h => [h.why, h.line]),
    [['origin comment', 2]]
  );
  assert.deepEqual(
    code(lines('#!/usr/bin/env node', '// Ported from @scope/pkg')).map(
      h => h.line
    ),
    [2]
  );
  assert.deepEqual(whys(code('const a = 1; /* Ported from @scope/pkg')), [
    'origin comment',
  ]);
});

test('a style sheet is read for its comments, outside quotes', () => {
  assert.deepEqual(
    whys(style('a { b: url(//x.io/y); } // ported from mantine')),
    ['origin comment']
  );
  assert.deepEqual(
    style("a::after { content: '/* ported from mantine */'; }"),
    []
  );
  assert.deepEqual(
    whys(style("a { content: 'it\\'s'; } // ported from mantine")),
    ['origin comment']
  );
  assert.deepEqual(
    whys(style(lines('/*', ' * Ported from', ' * mantine', ' */'))),
    ['origin comment']
  );
});

test('two comments on one style sheet line are read together', () => {
  assert.deepEqual(whys(style('/* Ported from */ a { b: c; } // mantine')), [
    'origin comment',
  ]);
});

test('YAML quoted values may span lines, and block scalars are data unless code', () => {
  assert.deepEqual(
    yaml(lines('name: "Example', '  # Ported from @scope/pkg"')),
    []
  );
  assert.deepEqual(yaml("name: 'it''s # not a comment'"), []);
  assert.deepEqual(
    yaml(
      lines('message: |', '  # Ported from @scope/pkg', '', '  more', 'next: x')
    ),
    []
  );
  assert.deepEqual(
    whys(
      yaml(
        lines('    run: |', '      # Ported from @scope/pkg', '      echo hi')
      )
    ),
    ['origin comment']
  );
  assert.deepEqual(
    whys(
      yaml(
        lines('  - script: | # inline note', '      // Ported from @scope/pkg')
      )
    ),
    ['origin comment']
  );
  assert.deepEqual(
    yaml(lines('  - script: |', "      const s = '# Ported from @scope/pkg';")),
    []
  );
  assert.deepEqual(
    whys(yaml(lines('message: >-', '  data', '# Ported from @scope/pkg'))),
    ['origin comment']
  );
});

test('a # after a double quote inside plain YAML text is still a comment', () => {
  assert.deepEqual(
    whys(yaml(lines('name: a 5" screen', '# Ported from @scope/pkg'))),
    ['origin comment']
  );
  assert.deepEqual(whys(yaml('name: say "hi # Ported from @scope/pkg')), [
    'origin comment',
  ]);
});

test('an HTML file is read for its comments, not its text', () => {
  assert.deepEqual(
    html(lines('<!--', '  Adapted from @scope/pkg', '-->', '<p>x</p>')).map(
      h => [h.why, h.line]
    ),
    [['origin comment', 2]]
  );
  assert.deepEqual(
    whys(html('<!-- Ported from --><p>x</p><!-- @scope/pkg -->')),
    ['origin comment']
  );
  assert.deepEqual(html('<p>Ported from @scope/pkg</p>'), []);
  assert.deepEqual(
    whys(md(lines('```html', '<!-- lifted from react-aria -->', '```'))),
    ['origin comment']
  );
});

test('a fence is read in its own language', () => {
  assert.deepEqual(
    md(lines('```yaml', 'message: |', '  # Ported from @scope/pkg', '```')),
    []
  );
  assert.deepEqual(
    md(lines('```bash', 'echo "a # b" # Ported from @scope/pkg', '```')).map(
      h => h.line
    ),
    [2]
  );
  assert.deepEqual(
    md(
      lines(
        '```sh',
        'echo "say \\"hi\\" # still quoted"',
        "echo 'a # b'",
        '```'
      )
    ),
    []
  );
  assert.deepEqual(
    whys(
      md(lines('```tsx', 'const re = /`/; // Ported from @scope/pkg', '```'))
    ),
    ['origin comment']
  );
  assert.deepEqual(
    whys(md(lines('Intro.', '', '```', '// lifted from react-aria'))),
    ['origin comment']
  );
});

test('a holder is ours only when the notice names us first', () => {
  assert.deepEqual(
    whys(code('// Copyright (c) 2023 Example Corp, used in bestax')),
    ['copyright notice']
  );
  assert.deepEqual(code('// Copyright (c) 2025 the bestax authors'), []);
});

// --- the marker ----------------------------------------------------------------

test('the marker with a reason excuses its own comment and nothing else', () => {
  assert.deepEqual(
    code(`// Ported from @scope/pkg. ${ALLOW_TOKEN}: credited in NOTICE`),
    []
  );
  assert.deepEqual(whys(code(`// Ported from @scope/pkg. ${ALLOW_TOKEN}`)), [
    'origin comment',
  ]);
  assert.deepEqual(
    whys(code(`// Ported from @scope/pkg. ${ALLOW_TOKEN}ay: typo`)),
    ['origin comment']
  );
  assert.deepEqual(
    whys(
      code(
        lines(
          `// ${ALLOW_TOKEN}: credited`,
          'const a = 1;',
          '// Ported from @scope/pkg'
        )
      )
    ),
    ['origin comment']
  );
  assert.deepEqual(
    md(`Adapted from @scope/pkg. <!-- ${ALLOW_TOKEN}: credited in NOTICE -->`),
    []
  );
});

test('the reason follows the marker, so a bare marker before the hit excuses nothing', () => {
  assert.deepEqual(
    whys(code(lines(`// ${ALLOW_TOKEN}`, '// Ported from @scope/pkg'))),
    ['origin comment']
  );
  assert.deepEqual(
    whys(md(`<!-- ${ALLOW_TOKEN} --> Adapted from @scope/pkg.`)),
    ['origin comment']
  );
  assert.deepEqual(
    code(
      lines(
        `// ${ALLOW_TOKEN} - credited in NOTICE`,
        '// Ported from @scope/pkg'
      )
    ),
    []
  );
});

test('hits come back in line order, whatever rule found them first', () => {
  const hits = code(
    lines('// Ported from @scope/pkg', '// SPDX-License-Identifier: MIT')
  );
  assert.deepEqual(
    hits.map(h => [h.why, h.line]),
    [
      ['origin comment', 1],
      ['license text', 2],
    ]
  );
});

// --- messages ------------------------------------------------------------------

test('a message names the file, the line, the rule and the way out', () => {
  const [hit] = code('// Ported from @scope/pkg');
  const message = describeHit('src/a.ts', hit);
  assert.match(message, /^src\/a\.ts line 1: "Ported from @scope\/pkg"/);
  assert.match(message, /"Other libraries" section of the root CLAUDE\.md/);
  assert.match(message, /a line in NOTICE when its license is permissive/);
  assert.match(message, /maintainer's approval first when it ships/);
  assert.match(message, new RegExp(ALLOW_TOKEN));
});

// --- the walk ------------------------------------------------------------------

test("the check reads the repo's own files and skips where third-party text belongs", async () => {
  const root = await mkdtemp(join(tmpdir(), 'provenance-'));
  const hit = '// Ported from @scope/pkg\n';
  const files = {
    'src/a.ts': hit,
    'docs/docs/page.md': 'Adapted from @scope/pkg.\n',
    '.github/workflows/w.yml': '# Ported from @scope/pkg\nname: w\n',
    'src/notes.txt': hit,
    'templates/shop/a.ts': hit,
    'docs/blog/post.md': 'Adapted from @scope/pkg.\n',
    'bestax-mcp/data/page.md': 'Adapted from @scope/pkg.\n',
    'node_modules/x/a.js': hit,
    'bulma-ui/dist/a.js': hit,
    '.claude/worktrees/w/a.ts': hit,
    '.claude/commands/c.md': 'Adapted from @scope/pkg.\n',
    'bulma-ui/.storybook/preview.ts': hit,
    '.git/info/a.md': 'Adapted from @scope/pkg.\n',
    '.turbo/cache/a.js': hit,
    'LICENSE.md': 'Adapted from @scope/pkg.\n',
    'NOTICE.md': 'Adapted from @scope/pkg.\n',
    'pkg/CHANGELOG.md': 'Adapted from @scope/pkg.\n',
    'CODE_OF_CONDUCT.md': 'Adapted from @scope/pkg.\n',
    'scripts/old-port.mjs': hit,
    '.github/scripts/s.sh': '# Ported from @scope/pkg\n',
    'create-bestax/templates/vite/index.html':
      '<!-- Ported from @scope/pkg -->\n',
  };
  for (const [rel, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, rel)), { recursive: true });
    await writeFile(join(root, rel), text);
  }
  const violations = await checkProvenance(
    root,
    new Map([
      ['scripts/old-port.mjs', '#1'],
      ['scripts/gone.mjs', '#2'],
    ])
  );
  const named = violations.map(v => v.split(' ')[0]).sort();
  assert.deepEqual(named, [
    '.claude/commands/c.md',
    '.github/scripts/s.sh',
    '.github/workflows/w.yml',
    'bulma-ui/.storybook/preview.ts',
    'create-bestax/templates/vite/index.html',
    'docs/docs/page.md',
    'scripts/gone.mjs',
    'src/a.ts',
  ]);
  assert.match(
    violations.find(v => v.startsWith('scripts/gone.mjs')),
    /outlived what it excused/
  );
});

test('in a git checkout the check reads what git lists, so ignored output is skipped', async () => {
  const root = await mkdtemp(join(tmpdir(), 'provenance-git-'));
  const git = (...args) =>
    execFileSync('git', args, { cwd: root, stdio: 'ignore' });
  git('init', '-q');
  const hit = '// Ported from @scope/pkg\n';
  const files = {
    '.gitignore': 'out/\n',
    'out/a.ts': hit,
    'src/new.ts': hit,
    'src/gone.ts': hit,
  };
  for (const [rel, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, rel)), { recursive: true });
    await writeFile(join(root, rel), text);
  }
  git('add', 'src/gone.ts');
  await rm(join(root, 'src/gone.ts'));
  const violations = await checkProvenance(root, new Map());
  assert.deepEqual(
    violations.map(v => v.split(' ')[0]),
    ['src/new.ts']
  );
});

test('the scanner and these tests carry no hit of their own', async () => {
  for (const file of ['lib/provenance.mjs', 'provenance.test.mjs']) {
    const src = await readFile(join(HERE, file), 'utf8');
    assert.deepEqual(code(src), [], file);
  }
});
