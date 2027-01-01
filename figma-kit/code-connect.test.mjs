/**
 * Tests for the Code Connect templates: what code they give, that a change in
 * the library, a spec or the registry is reported by name, and that the type
 * check sees a wrong prop.
 *
 *   pnpm exec vitest run --root figma-kit code-connect.test.mjs
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, it, vi } from 'vitest';
import { outOfDate } from './lib/code-connect/check.mjs';
import { generate, readRegistry } from './lib/code-connect/generate.mjs';
import { readDocs } from './lib/code-connect/library.mjs';
import { compile, instanceOf, print } from './lib/code-connect/run.mjs';
import { KIT } from './lib/code-connect/specs.mjs';
import { typeCheck } from './lib/code-connect/types.mjs';

// Each test bundles the packages' sources, and some compile against them.
vi.setConfig({ testTimeout: 120_000 });

/** The code of a set for an instance, with every slot written as its name. */
async function codeOf(set, props = {}, input = {}) {
  const component = set.split('/')[1];
  const all = await generate({ names: [component], ...input });
  const s = all.sets.find(x => x.name === set);
  assert.ok(s?.file, `${set} has no template: ${all.problems.join('; ')}`);
  const run = await compile(all.files);
  const first = Object.fromEntries(
    Object.entries(s.set.axes ?? {}).map(([k, v]) => [k, String(v[0])])
  );
  const off = Object.fromEntries(
    Object.keys(s.set.show ?? {}).map(k => [k, false])
  );
  const template = run(
    s.file,
    instanceOf({
      variant: { ...first, ...props.variant },
      on: { ...off, ...props.on },
      text: { ...s.text, ...props.text },
      icons: {
        ...Object.fromEntries(Object.keys(s.set.swap ?? {}).map(k => [k, {}])),
        ...props.icons,
      },
      slots: Object.keys(s.set.slots ?? {}),
      inside: props.inside,
    })
  );
  return {
    code: print(template.example, name => `[${name}]`),
    imports: template.imports,
  };
}

/** Everything as it is, made once. */
let current;
const before = () => (current ??= generate());

/** What --check says when `input` has changed since the files were written. */
async function complaints(component, input) {
  const was = await before();
  const now = await generate({ names: [component], ...input });
  const committed = Object.fromEntries(
    was.sets
      .filter(
        s => s.component === component && s.file && !now.broken.has(s.file)
      )
      .map(s => [s.file, was.files[s.file]])
  );
  return [
    ...now.problems,
    ...outOfDate(
      committed,
      now.files,
      new Map(now.sets.map(s => [s.file, `${s.component} (${s.name})`]))
    ),
  ];
}

/** The MCP index with one prop of a part changed. */
function docsWith(path, prop, change) {
  const docs = structuredClone(readDocs());
  for (const part of docs.flatMap(d => d.parts ?? []))
    if (part.path === path)
      part.props = part.props.flatMap(p =>
        p.name === prop ? [change(p)].filter(Boolean) : [p]
      );
  return docs;
}

describe('the code of a set', () => {
  it('has only the props that are not at their default', async () => {
    const { code, imports } = await codeOf('Elements/Button/Solid', {
      text: { children: 'Save' },
    });
    assert.equal(code, '<Button>Save</Button>');
    assert.deepEqual(imports, [
      `import { Button } from '@allxsmith/bestax-bulma';`,
    ]);
  });

  it('writes icons and imports them only where they show', async () => {
    const { code, imports } = await codeOf('Elements/Button/Solid', {
      variant: { color: 'primary', size: 'large' },
      on: { iconLeft: true },
      text: { children: 'Save' },
      icons: { 'icon left': { name: 'check' } },
    });
    assert.equal(
      code,
      [
        '<Button color="primary" size="large">',
        '  <Icon name="check" />',
        '  <span>Save</span>',
        '</Button>',
      ].join('\n')
    );
    assert.deepEqual(imports, [
      `import { Button, Icon } from '@allxsmith/bestax-bulma';`,
    ]);
  });

  it('gives a state the prop it has, and leaves out one it has none for', async () => {
    const button = await codeOf('Elements/Button/Solid', {
      variant: { state: 'disabled' },
      text: { children: 'Save' },
    });
    assert.equal(button.code, '<Button isDisabled>Save</Button>');
    const link = await codeOf('Components/Menu/Item', {
      variant: { state: 'hovered' },
      text: { children: 'Team' },
    });
    assert.equal(link.code, '<Menu.Item href="#">Team</Menu.Item>');
  });

  it('puts a slot where the code has it, with the parts in it when they have code', async () => {
    const empty = await codeOf('Layout/Media', {
      on: { hasLeft: true },
    });
    assert.equal(
      empty.code,
      [
        '<Media>',
        '  <Media.Left>[left]</Media.Left>',
        '  <Media.Content>[content]</Media.Content>',
        '</Media>',
      ].join('\n')
    );
  });

  it('reads numbers and dates out of a text', async () => {
    const stat = await codeOf('Elements/Stat', {
      on: { hasChange: true },
      text: { value: '$8,456', 'change up': '+12%' },
    });
    assert.equal(stat.code, '<Stat value="$8,456" change={0.12} />');
    const date = await codeOf('Form/DateInput', {
      variant: { state: 'filled' },
      text: { value: '2026-12-18', placeholder: '2026-12-18' },
    });
    assert.match(date.code, /defaultValue=\{new Date\(2026, 11, 18\)\}/);
  });

  it('imports from the package the component is in', async () => {
    const chart = await codeOf('Charts/PieChart');
    assert.deepEqual(chart.imports, [
      `import { PieChart } from '@allxsmith/bestax-charts';`,
    ]);
  });

  it('writes a text that JSX would read as code as a string', async () => {
    const { code } = await codeOf('Elements/Tag', {
      text: { children: 'a < {b}' },
    });
    assert.equal(code, `<Tag>{'a < {b}'}</Tag>`);
  });
});

describe('every set', () => {
  it('has a template or a reason it has none', async () => {
    const all = await before();
    assert.deepEqual(all.problems, []);
    assert.equal(
      all.sets.length,
      readRegistry().flatMap(r => Object.keys(r.sets)).length
    );
    for (const s of all.sets)
      assert.ok(s.file || s.reason?.length > 10, s.name);
    const again = await generate();
    assert.deepEqual(again.files, all.files, 'two runs differ');
  });
});

describe('--check', () => {
  it('has nothing to say when nothing changed', async () => {
    assert.deepEqual(await complaints('Button', {}), []);
  });

  it('names a prop the library no longer has', async () => {
    const lines = await complaints('Button', {
      docs: docsWith('Button', 'isOutlined', () => null),
    });
    assert.deepEqual(lines, [
      'Button: Elements/Button/Outlined: Button has no prop "isOutlined"',
    ]);
  });

  it('names a value the library no longer takes', async () => {
    const lines = await complaints('Tag', {
      docs: docsWith('Tag', 'size', p => ({
        ...p,
        type: p.type.replace(/ \| 'large'/, ''),
      })),
    });
    assert.ok(
      lines.includes(`Tag: Elements/Tag: "large" is no value of Tag's size`),
      lines.join('\n')
    );
  });

  it('names a prop whose default changed', async () => {
    const lines = await complaints('Popover', {
      docs: docsWith('Popover', 'position', p => ({
        ...p,
        default: `'top-left'`,
      })),
    });
    assert.equal(lines.length, 1);
    assert.match(
      lines[0],
      /^Popover \(Components\/Popover\): Popover\.figma\.ts: Popover's position was /
    );
  });

  it('names what a changed spec changes', async () => {
    const lines = await complaints('Kbd', {
      edit: (name, source) =>
        source.replace(
          "name: 'Elements/Kbd',",
          "name: 'Elements/Kbd', code: () => ({ label: 'Control' }),"
        ),
    });
    assert.deepEqual(lines, [
      `Kbd (Elements/Kbd): Kbd.figma.ts: Kbd's label is new: 'Control'`,
    ]);
  });

  it('asks for the code of a property it cannot place', async () => {
    const lines = await complaints('Box', {
      edit: (name, source) =>
        source.replace(
          "name: 'Elements/Box',",
          "name: 'Elements/Box', text: { note: 'p' },"
        ),
    });
    assert.ok(
      lines.includes('Box: Elements/Box: no code shows the text "note"'),
      lines.join('\n')
    );
  });

  it('names a set that moved, came or went in the registry', async () => {
    const change = edit =>
      readRegistry().map(r =>
        r.component === 'Box' ? edit(structuredClone(r)) : r
      );
    const moved = await complaints('Box', {
      registry: change(r => {
        r.sets['Elements/Box'] = '1:2';
        return r;
      }),
    });
    assert.equal(moved.length, 1);
    assert.match(
      moved[0],
      /^Box \(Elements\/Box\): Box\.figma\.ts: the "url" line was .* and is now .*node-id=1-2$/
    );

    const gone = await complaints('Box', {
      registry: change(r => ({ ...r, sets: { 'Elements/Crate': '1:2' } })),
    });
    assert.deepEqual(gone, [
      'Box: Elements/Box is not in the registry, so it is not in Figma yet',
      'Box: Elements/Crate is in the registry and not in the spec',
      'Box: Box.figma.ts is for a set that no longer has code',
    ]);
  });

  it('names a file that is missing', async () => {
    const { files } = await generate({ names: ['Box'] });
    assert.deepEqual(outOfDate({}, files, new Map([['Box.figma.ts', 'Box']])), [
      'Box: Box.figma.ts is missing',
    ]);
  });

  it('refuses an option it does not know', () => {
    const { status, stderr } = spawnSync(
      process.execPath,
      [join(KIT, 'code-connect.mjs'), '--chekc'],
      { encoding: 'utf8' }
    );
    assert.equal(status, 2);
    assert.match(stderr, /no such option: --chekc/);
  });
});

describe('the type check', () => {
  it('passes the code of a set', async () => {
    const snippets = await typeCheck(await generate({ names: ['Tooltip'] }));
    assert.ok(snippets.length > 5);
    assert.deepEqual(
      snippets.flatMap(s => s.errors),
      []
    );
  });

  it('sees a prop, a value and a name of the wrong type', async () => {
    const wrong = {
      // the docs are wrong here too, so that only the types can tell
      '{ shade: 1 }': /'shade' does not exist/,
      '{ shade: () => {} }': /'shade' does not exist/,
      '{ label: [1, 2] }': /'number\[\]' is not assignable to type 'string/,
    };
    const docs = readDocs().map(d =>
      d.name === 'Kbd'
        ? {
            ...d,
            parts: d.parts.map(p => ({
              ...p,
              props: [...p.props, { name: 'shade', type: 'number' }],
            })),
          }
        : d
    );
    for (const [code, message] of Object.entries(wrong)) {
      const all = await generate({
        names: ['Kbd'],
        docs,
        edit: (name, source) =>
          source.replace(
            "name: 'Elements/Kbd',",
            `name: 'Elements/Kbd', code: () => (${code}),`
          ),
      });
      assert.deepEqual(all.problems, []);
      const first = (await typeCheck(all)).find(x => x.set === 'Elements/Kbd');
      assert.match(first.errors.join('\n'), message, code);
    }
  });
});
