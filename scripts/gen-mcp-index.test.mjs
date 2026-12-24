/**
 * Guards on the MCP index generator.
 *
 * This index is what an agent reads INSTEAD of the source, so its failure modes
 * are quiet and downstream: a leaked backtick becomes literal backticks in
 * generated JSX, a missing component becomes a component the agent reinvents by
 * hand, and non-determinism turns the CI staleness gate into noise everyone
 * learns to re-run. None of those show up in a diff review of the generator —
 * the code reads fine either way — so the assertions here are written around
 * the consequence.
 *
 * Runs the real extraction (no fixtures): the contract worth testing is the one
 * against the actual library, and the TypeScript Program it needs is built once
 * and cached.
 */
import { test, beforeAll } from 'vitest';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  absoluteLinks,
  assertImportsExported,
  build,
  bulmaClassTable,
  helperImport,
  importedNames,
  importSection,
  noteSiteImagesInSlices,
  orderDeclarers,
  ownClassesOf,
  proseComponentInfo,
  readSkills,
  relatedComponents,
  reportFailure,
  sectionPurpose,
  standaloneTables,
} from './gen-mcp-index.mjs';
import { frontmatterTitle, sectionSpans } from './lib/api-page.mjs';
import { CATALOG_EXCLUDED_PAGES, mdFiles } from './lib/api-catalog.mjs';
import {
  SITE_IMAGES_NOTE,
  hasSiteImages,
} from '../docs/src/theme/CodeBlock/sandbox/site-images.mjs';
import { sections } from '../bestax-mcp/src/fences.ts';
import { RENDERS_ELEMENT_OF } from './lib/api-sources.mjs';
import { API_PACKAGES } from './lib/api-packages.mjs';
import { barrelExports } from './lib/props-extract.mjs';
import { failureText, skillRefusal, skillSlug } from './lib/skills.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

let catalog;
let components;
let missing;
let skills;
let bulmaClasses;

beforeAll(async () => {
  ({ catalog, components, missing, skills, bulmaClasses } = await build());
});

test('the catalog pins the library version it was generated from', async () => {
  const pkg = JSON.parse(
    await readFile(join(REPO, 'bulma-ui', 'package.json'), 'utf8')
  );
  assert.equal(catalog.generatedFrom.package, '@allxsmith/bestax-bulma');
  assert.equal(catalog.generatedFrom.version, pkg.version);
  assert.equal(typeof catalog.schemaVersion, 'number');
});

test('every exported component reaches the index', () => {
  // The completeness guard in main() fails the build on this; assert it here
  // too so the reason is visible without reading a process exit code.
  assert.deepEqual(missing, []);
  assert.ok(components.size >= 80, `only ${components.size} components`);
  for (const name of ['Button', 'Navbar', 'Field', 'Columns', 'Hero']) {
    assert.ok(components.has(name), `${name} missing from the index`);
  }
  assert.equal(catalog.components.length, components.size);
});

test('each record imports from its own package, a chart from the charts (#2454)', () => {
  assert.ok(catalog.categories.some(c => c.id === 'charts'));
  assert.equal(
    components.get('BarChart').import,
    "import { BarChart } from '@allxsmith/bestax-charts';"
  );
  const packageOf = {
    charts: '@allxsmith/bestax-charts',
    ai: '@allxsmith/bestax-ai',
    forms: '@allxsmith/bestax-forms',
  };
  for (const [name, record] of components) {
    const pkg = packageOf[record.category] ?? '@allxsmith/bestax-bulma';
    assert.equal(record.package, pkg, name);
    assert.ok(
      record.import.includes(`from '${pkg}'`),
      `${name} imports from elsewhere: ${record.import}`
    );
  }
  for (const entry of catalog.components) {
    assert.equal(entry.package, components.get(entry.name).package, entry.name);
  }
});

test("the AI kit's pages reach the index, its hooks as the library's are (#2605)", async () => {
  const ai = catalog.categories.find(c => c.id === 'ai');
  assert.equal(ai?.label, 'AI kit');
  // Every page in docs/docs/api/ai the index takes, by its title, so a new
  // kit component's page is expected here with no edit to this test.
  const pages = [];
  for (const file of await mdFiles(join(REPO, 'docs', 'docs', 'api', 'ai'))) {
    if (CATALOG_EXCLUDED_PAGES.has(`ai/${basename(file)}`)) continue;
    pages.push(frontmatterTitle(await readFile(file, 'utf8')));
  }
  for (const name of ['Markdown', 'useChat', 'useConvos']) {
    assert.ok(pages.includes(name), name);
  }
  assert.deepEqual([...ai.components].sort(), pages.sort());
  // Markdown is a component with a props table, read from bestax-ai's source.
  const markdown = components.get('Markdown');
  assert.equal(markdown.kind, 'component');
  assert.equal(markdown.sourceFile, 'bestax-ai/src/ai/Markdown.tsx');
  assert.equal(
    markdown.import,
    "import { Markdown } from '@allxsmith/bestax-ai';"
  );
  // Its root is a Content, whose variables style it.
  assert.equal(markdown.cssVarsFrom, 'Content');
  // The hooks' pages are written by hand, so each is a helper: its import is
  // the page's own, from the AI kit, and its API block is its answer to a
  // props table.
  for (const name of ['useChat', 'useConvos']) {
    const record = components.get(name);
    assert.equal(record.kind, 'helper', name);
    assert.deepEqual(record.parts, [], name);
    assert.match(record.api ?? '', /### Options/, name);
    assert.match(record.api ?? '', /### Returns/, name);
    assert.ok(record.doc?.startsWith(`# ${name}`), name);
  }
  assert.match(
    components.get('useChat').import,
    /^import \{\n {2}useChat,\n {2}anthropicAdapter,\n[\s\S]*\} from '@allxsmith\/bestax-ai';$/
  );
  // What the import gives beside the hook is documented with it, an adapter
  // in the section that lists the adapters where an example there builds it.
  for (const name of ['openAIAdapter', 'sseAdapter']) {
    assert.equal(catalog.documentedWith[name]?.section, 'Adapters', name);
  }
  assert.deepEqual(catalog.documentedWith.anthropicAdapter, {
    component: 'useChat',
    purpose:
      'Each adapter is a request builder and a parser for one wire format, ' +
      'over one shared reader of server-sent events.',
    section: 'Adapters',
  });
  // The overview documents no export, so it is no record (CATALOG_EXCLUDED_PAGES),
  // and the hooks' links to it name nothing. Their links to each other, and to
  // the kit's components, do.
  assert.ok(!components.has('AI kit'));
  for (const [hook, other] of [
    ['useChat', 'useConvos'],
    ['useConvos', 'useChat'],
  ]) {
    const related = components.get(hook).related;
    assert.ok(!related.includes('AI kit'), hook);
    assert.ok(related.includes(other), hook);
    for (const name of related) assert.ok(components.has(name), name);
  }
});

test('a related link to a page the index leaves out names nothing', () => {
  const { lines, sections } = sectionSpans(
    [
      '## Related Components',
      '',
      '- [`useConvos`](./useconvos.md): The list.',
      '- [AI kit](./overview.md): What the kit holds.',
      '- [Card](../components/card.md): A card.',
    ].join('\n')
  );
  const pageByPath = new Map([
    ['ai/useconvos.md', 'useConvos'],
    ['ai/overview.md', 'AI kit'],
    ['components/card.md', 'Card'],
  ]);
  assert.deepEqual(
    relatedComponents(lines, sections[0], pageByPath, 'ai/usechat.md'),
    ['Card', 'useConvos']
  );
});

test('the catalog says what an app adds for each package, and stamps only the library', async () => {
  const manifest = JSON.parse(
    await readFile(join(REPO, 'bestax-charts', 'package.json'), 'utf8')
  );
  assert.deepEqual(
    catalog.packages.map(p => p.name),
    [
      '@allxsmith/bestax-bulma',
      '@allxsmith/bestax-charts',
      '@allxsmith/bestax-ai',
      '@allxsmith/bestax-forms',
    ]
  );
  const [library, charts, ai, forms] = catalog.packages;
  assert.deepEqual(library.install, [{ name: '@allxsmith/bestax-bulma' }]);
  assert.deepEqual(charts.install, [
    { name: '@allxsmith/bestax-charts' },
    { name: 'recharts', range: manifest.peerDependencies.recharts },
    {
      name: 'react-is',
      peerOf: 'recharts',
      follows: 'react',
      // The majors the charts take React at, so a command can pin react-is.
      majors: manifest.peerDependencies.react
        .split('||')
        .map(arm => Number(arm.trim().match(/^\^(\d+)/)[1])),
    },
  ]);
  assert.deepEqual(
    charts.needs.find(n => n.name === '@allxsmith/bestax-bulma'),
    {
      name: '@allxsmith/bestax-bulma',
      range: manifest.peerDependencies['@allxsmith/bestax-bulma'],
    }
  );
  assert.equal(charts.homepage, manifest.homepage);
  // The AI kit's peers are all ones an app using the library has, so it adds
  // the package alone, and needs the library at the release it names.
  const aiManifest = JSON.parse(
    await readFile(join(REPO, 'bestax-ai', 'package.json'), 'utf8')
  );
  assert.deepEqual(ai.install, [{ name: '@allxsmith/bestax-ai' }]);
  assert.deepEqual(
    ai.needs.map(need => need.name),
    Object.keys(aiManifest.peerDependencies)
  );
  assert.equal(ai.homepage, aiManifest.homepage);
  // The forms package adds React Hook Form, the one peer of its own, at the
  // range its manifest gives, and no validator: that's the app's choice.
  const formsManifest = JSON.parse(
    await readFile(join(REPO, 'bestax-forms', 'package.json'), 'utf8')
  );
  assert.deepEqual(forms.install, [
    { name: '@allxsmith/bestax-forms' },
    {
      name: 'react-hook-form',
      range: formsManifest.peerDependencies['react-hook-form'],
    },
  ]);
  assert.deepEqual(
    forms.needs.map(need => need.name),
    ['@allxsmith/bestax-bulma', 'react', 'react-dom']
  );
  assert.equal(forms.homepage, formsManifest.homepage);
  // Only the library's version is stamped: a chart record carries its
  // package's name and peers, which a charts release does not change.
  assert.equal(catalog.generatedFrom.package, '@allxsmith/bestax-bulma');
  for (const pkg of catalog.packages) assert.ok(!('version' in pkg), pkg.name);
});

test("ownClasses counts the library's root classes alone", () => {
  // Every chart draws a `.chart` figure, Treemap's the one the extractor names,
  // and no stylesheet has a rule for it.
  assert.equal(components.get('Treemap').rootClass, 'chart');
  assert.equal(Object.hasOwn(bulmaClasses.ownClasses, 'chart'), false);
  const records = new Map([
    [
      'Own',
      { name: 'Own', package: '@allxsmith/bestax-bulma', rootClass: 'own' },
    ],
    ['Beside', { name: 'Beside', package: 'elsewhere', rootClass: 'beside' }],
  ]);
  assert.deepEqual(ownClassesOf(records, new Set()), { own: 'Own' });
});

test("a chart carries its page's Theming section, since no SCSS registers its variables", () => {
  for (const [name, record] of components) {
    if (record.category !== 'charts') continue;
    assert.deepEqual(record.cssVars, [], name);
    // Some name the variables, others send the reader to BarChart's list.
    assert.match(record.theming ?? '', /--bulma-chart-/, name);
  }
});

test('no markdown escaping leaks into props', () => {
  // The whole reason props-extract grew a structured mode.
  for (const [name, record] of components) {
    for (const part of record.parts) {
      for (const p of [...part.props, ...part.extraProps]) {
        assert.ok(
          !p.type.includes('`') && !p.type.includes(']('),
          `${name}.${part.path}.${p.name} type is escaped: ${p.type}`
        );
      }
      if (part.catchAll) {
        assert.ok(
          !part.catchAll.includes('`'),
          `${name} catch-all is escaped: ${part.catchAll}`
        );
      }
    }
  }
});

test('a record lists the fields of a package type its props name alone (#2573)', () => {
  // The API pages footnote these under **Types:**, and the index used to keep
  // only their names, so an agent reading `bands: ChartBand[]` met a type it
  // could not look up.
  const typeDef = (component, name) =>
    components.get(component).parts[0].typeDefs.find(d => d.name === name);
  const band = typeDef('LineChart', 'ChartBand');
  assert.equal(band?.kind, 'interface');
  assert.deepEqual(
    band.fields.map(f => f.name),
    ['series', 'lower', 'upper', 'label', 'lowerLabel', 'upperLabel']
  );
  assert.equal(band.fields[0].required, true);
  assert.equal(band.fields[3].required, false);
  assert.match(band.fields[0].description, /series it surrounds/);
  assert.match(band.summary, /^A shaded range around a series/);
  assert.ok(typeDef('AreaChart', 'ChartBand'), 'AreaChart takes bands too');
  // An alias keeps its definition, with no markdown in it.
  assert.equal(
    typeDef('LineChart', 'ChartSize')?.definition,
    'number | `${number}%`'
  );
  // Beyond the charts: the table library's columns and a Sankey's nodes.
  assert.ok(typeDef('DataTable', 'DataTableColumn')?.fields.length > 5);
  assert.ok(
    typeDef('Sankey', 'SankeyChartNode')?.fields.some(f => f.name === 'name')
  );
  // What a page writes into a field's description comes as keys of its own,
  // as a props row's does: a deprecation, and the page that lists a label's
  // values.
  const increaseHours = typeDef('Calendar', 'PickerLabels').fields.find(
    f => f.name === 'increaseHours'
  );
  assert.equal(increaseHours.deprecated, true);
  assert.match(increaseHours.deprecationNote, /^Rendered nowhere/);
  assert.equal(
    typeDef('LineChart', 'ChartColor').valuesRef,
    'helpers/valid-values'
  );
  // A member read off another interface (`SliceChartProps['data']`), and the
  // branch of a union props type a row's first branch doesn't name
  // (Calendar's range mode), name their types too.
  assert.ok(
    typeDef('FunnelChart', 'ChartSlice')?.fields.some(f => f.name === 'value')
  );
  assert.equal(typeDef('Calendar', 'DateRangeValue')?.kind, 'alias');
  // A data interface's optional boolean has no implied default: a column is
  // filterable when `filterable` is left out.
  const filterable = typeDef('DataTable', 'DataTableColumn').fields.find(
    f => f.name === 'filterable'
  );
  assert.equal(filterable.default, null);
  // A definition written across lines keeps no space inside its brackets.
  assert.doesNotMatch(typeDef('Theme', 'BulmaVars').definition, /[<(] | [>)]/);
});

test('wherever a prop names a package type alone, its part lists the type (#2573)', () => {
  // So a type a later change names alone, such as `ChartReferenceLine` once
  // `referenceLines` is too long to write out in its cell, comes with its
  // fields wherever a prop names it.
  const named = new Set(
    [...components.values()].flatMap(r =>
      r.parts.flatMap(p => p.typeDefs.map(d => d.name))
    )
  );
  let checked = 0;
  const unlisted = [];
  for (const [name, record] of components) {
    for (const part of record.parts) {
      const listed = new Set([
        ...part.typeDefs.map(d => d.name),
        ...part.types.map(t => t.name),
      ]);
      for (const prop of part.props) {
        for (const id of prop.type.match(/\b[A-Z]\w*\b/g) ?? []) {
          if (!named.has(id)) continue;
          checked++;
          if (!listed.has(id))
            unlisted.push(`${name} ${part.path} ${prop.name}: ${id}`);
        }
      }
    }
  }
  assert.ok(checked > 100, `only ${checked} named types checked`);
  assert.deepEqual(unlisted, []);
});

test('no markdown escaping leaks into the named types (#2573)', () => {
  for (const [name, record] of components) {
    for (const part of record.parts) {
      for (const def of part.typeDefs) {
        const texts = [
          def.definition ?? '',
          ...(def.fields ?? []).map(f => f.type),
          ...(def.extends ?? []),
        ];
        for (const text of texts) {
          assert.ok(
            !text.includes('](') && !text.includes('\\'),
            `${name} ${part.path} ${def.name} is escaped: ${text}`
          );
        }
      }
    }
  }
});

test('a prop says whether a caller must pass it (#1754)', () => {
  const props = (name, path) =>
    Object.fromEntries(
      components
        .get(name)
        .parts.find(p => p.path === path)
        .props.map(p => [p.name, p.required])
    );
  const dropdown = props('Dropdown', 'Dropdown');
  assert.equal(dropdown.label, true);
  assert.equal(dropdown.className, false);
  // Required in every branch of a union props type, and only then: Combobox
  // takes `data` in its data branches and not when built from parts.
  assert.equal(props('TreeSelect', 'TreeSelect').data, true);
  assert.equal(props('Combobox', 'Combobox').data, false);
  // Structured descriptions carry no table markup for it.
  const label = components
    .get('Dropdown')
    .parts[0].props.find(p => p.name === 'label');
  assert.ok(!label.description.startsWith('**Required.**'), label.description);
});

test('no prop writes its own required mark into its TSDoc (#1754)', () => {
  // The tables and the `required` field mark a required prop already, so a
  // mark written by hand as well prints twice in its row. A required prop's
  // description may not open with the word either, bold or not.
  const marked = [];
  for (const { parts } of components.values()) {
    for (const part of parts) {
      for (const p of [...part.props, ...part.extraProps]) {
        const text = p.description ?? '';
        if (
          /\*\*Required\.?\*\*|\(required\)/i.test(text) ||
          (p.required && /^\W*required\b/i.test(text))
        ) {
          marked.push(`${part.path} ${p.name}`);
        }
      }
    }
  }
  assert.deepEqual(marked, []);
});

test('compound families keep every dot-path, including table-less subs', () => {
  const navbar = components.get('Navbar');
  const paths = navbar.parts.map(p => p.path);
  assert.ok(paths.includes('Navbar'), 'root part missing');
  assert.ok(paths.includes('Navbar.Brand'));
  // `Navbar.Divider` types its props inline rather than via a `*Props`
  // interface. It has no table, but dropping it would hide the sub-component.
  const divider = navbar.parts.find(p => p.path === 'Navbar.Divider');
  assert.ok(divider, 'Navbar.Divider missing');
  assert.deepEqual(divider.props, []);
  assert.ok(divider.summary.length > 0, 'sub-components keep their summary');

  // A sub re-exported standalone names its own export, so the server can point
  // at that component instead of restating 25 rows.
  const thead = components
    .get('Table')
    .parts.find(p => p.path === 'Table.Thead');
  assert.equal(thead.component, 'Thead');
});

test('helper pages ship as prose, not as an empty props table', () => {
  // Four of the six helpers/ pages use `## API` with a signature block and have
  // no props interface at all — an empty table would read as "no props".
  const hook = components.get('useBulmaClasses');
  assert.equal(hook.kind, 'helper');
  assert.deepEqual(hook.parts, []);
  assert.ok(hook.doc.length > 1000, 'helper doc body is missing');
  assert.ok(!hook.doc.startsWith('---'), 'frontmatter must be stripped');
  // A hook's signature block ships on its own, a small answer where the
  // whole page is not.
  const trap = components.get('useFocusTrap');
  assert.match(trap.api, /function useFocusTrap\(/);
  assert.ok(trap.api.length < trap.doc.length / 4, 'api is the whole page');
});

test('the helper props page carries the helper props as rows, and only it (#1273)', () => {
  const rows = components.get('useBulmaClasses').helperProps;
  const visibility = rows.find(r => r.name === 'visibility');
  assert.equal(visibility.type, "'hidden' | 'sr-only' | 'invisible'");
  assert.match(visibility.description, /screen readers/);
  for (const [name, record] of components) {
    if (name !== 'useBulmaClasses') assert.equal(record.helperProps, undefined);
  }
});

test('a part says where its helper props go when not with the rest (#1273)', () => {
  const note = (name, path = name) =>
    components.get(name).parts.find(p => p.path === path).helperPropsNote;
  assert.match(note('Checkbox'), /outer `<label>`/);
  assert.match(note('Select'), /`\.select` wrapper `<div>`/);
  assert.match(note('Select', 'SelectBase'), /`\.select` wrapper `<div>`/);
  assert.equal(note('Button'), undefined);
});

test('components documented on helpers pages get a props table (#933)', () => {
  // Theme, ConfigProvider, Portal and ClientOnly have props interfaces, and
  // shipping them as prose left get_props with no table to give.
  for (const [name, prop] of [
    ['Theme', 'colorMode'],
    ['ConfigProvider', 'iconLibrary'],
    ['Portal', 'container'],
    ['ClientOnly', 'fallback'],
  ]) {
    const record = components.get(name);
    assert.equal(record.kind, 'component', `${name} is not a component`);
    assert.equal(record.category, 'helpers');
    assert.ok(
      record.parts[0]?.props.some(p => p.name === prop),
      `${name} has no ${prop} row`
    );
    // The page still ships, for include: ["reference"].
    assert.ok(record.doc.length > 1000, `${name} lost its page`);
    assert.ok(record.summary, `${name} has no summary`);
    const entry = catalog.components.find(c => c.name === name);
    assert.equal(entry.kind, 'component');
    assert.ok(entry.propCount > 0, `${name} counts no props`);
    // A row with no description is a blank Notes cell, and search scores it on
    // its name alone, so Theme.darkL outranked Theme.colorMode for "dark".
    const blank = record.parts[0].props.filter(p => !p.description);
    assert.deepEqual(
      blank.map(p => p.name),
      [],
      `${name} props with no description`
    );
  }
  // Nothing outside helpers/ carries a page it does not need.
  assert.equal(components.get('Button').doc, undefined);
});

test('a capitalised prose-page title that names no export says what to change', () => {
  const notExported = Object.assign(new Error('not exported'), {
    code: 'BESTAX_NOT_EXPORTED',
  });
  assert.throws(
    () =>
      proseComponentInfo('Theming', 'helpers/theming.md', () => {
        throw notExported;
      }),
    err =>
      /^\[gen-mcp-index\] helpers\/theming\.md: the title "Theming" is capitalised like a component/.test(
        err.message
      ) &&
      /Title the page after the export it documents/.test(err.message) &&
      err.cause === notExported
  );
  // Any other failure is the extractor's own, and passes through as it is.
  const other = new Error('cannot determine a props type');
  assert.throws(
    () =>
      proseComponentInfo('Theme', 'helpers/theme.md', () => {
        throw other;
      }),
    err => err === other
  );
  // And the real extractor tags the case it is about.
  assert.throws(
    () => proseComponentInfo('NotAnExport', 'helpers/x.md'),
    /helpers\/x\.md: the title "NotAnExport"/
  );
  assert.ok(
    proseComponentInfo('Portal', 'helpers/portal.md').tables[0].rows.length
  );
});

test('a capitalised prose-page title with no props to read stops the build', () => {
  // A title naming an export that is not a component, such as a props type,
  // resolves and reads as empty. Falling back to prose then would have get_props
  // call it "not a component", the #933 sentence.
  const empty = { tables: [], sourceFile: join(REPO, 'bulma-ui/src/x/Y.tsx') };
  assert.throws(
    () => proseComponentInfo('YProps', 'helpers/y.md', () => empty),
    /\[gen-mcp-index\] helpers\/y\.md: the title "YProps" names bulma-ui\/src\/x\/Y\.tsx but finds no props there/
  );
  assert.throws(
    () => proseComponentInfo('ConfigProviderProps', 'helpers/x.md'),
    /the title "ConfigProviderProps" names bulma-ui\/src\/helpers\/Config\.tsx/
  );
  // Props that are all inherited still make a component: the catch-all row.
  const inherited = {
    tables: [
      { rows: [], extraProps: [], catchAll: { text: 'div attributes' } },
    ],
    sourceFile: empty.sourceFile,
  };
  assert.equal(
    proseComponentInfo('Y', 'helpers/y.md', () => inherited),
    inherited
  );
});

test('nothing the index ships carries a link that only resolves on its page', () => {
  // Every string the server can serve is read away from its page: a hook's API
  // block, a prose page, an Accessibility section, and the summaries and
  // purposes that come from TSDoc and frontmatter. There `./valid-values.md`
  // names a file in the reader's workspace and `#scheme-backgrounds` a section
  // the answer does not carry. Examples are code, and are left as written.
  const outsideCode = md =>
    md
      .split(/^[ \t]{0,3}(?:```|~~~)[^\n]*$/m)
      .filter((_, i) => i % 2 === 0)
      .join('\n');
  const dangling = [];
  const walk = (value, at) => {
    if (typeof value === 'string') {
      for (const [, target] of outsideCode(value).matchAll(LINK_TARGET)) {
        if (!/^<?https?:\/\//.test(target)) dangling.push(`${at}: ${target}`);
      }
    } else if (Array.isArray(value)) {
      value.forEach((v, i) => walk(v, `${at}[${i}]`));
    } else if (value && typeof value === 'object') {
      for (const [key, v] of Object.entries(value)) {
        if (key !== 'examples') walk(v, `${at}.${key}`);
      }
    }
  };
  for (const [name, record] of components) walk(record, name);
  walk(catalog, 'catalog');
  assert.deepEqual(dangling, []);
  // The block the finding was about, followed to where its links now go.
  const api = components.get('useBulmaClasses').api;
  assert.match(
    api,
    /\]\(https:\/\/bestax\.io\/docs\/api\/helpers\/valid-values[#)]/
  );
  assert.ok(!/table below/.test(api), 'the API block still says "below"');
});

/** A markdown link's target, bare, in angle brackets, or before a title. */
const LINK_TARGET = /\]\(\s*(<[^>]*>|[^)\s]+)/g;

test("the index says a site image in its code stands for the reader's own (#1737)", () => {
  // `/img/logo.svg` names a picture bestax.io serves, and once an agent copies
  // the example into an app, a file that app does not have. The path stays,
  // and the example carries a note, kept out of the code search reads.
  const unnoted = [];
  const once = text => text.split(SITE_IMAGES_NOTE).length === 2;
  // The prose a record ships, a hook's API block or a whole page, is markdown
  // whose examples are its `jsx` and `tsx` fences, and the server may serve it
  // a `##` or `###` section at a time (`sections` in bestax-mcp's fences.ts).
  // Each section the rule would note carries the note already.
  const walk = (value, at) => {
    if (typeof value === 'string') {
      for (const part of sections(value)) {
        if (
          !part.includes(SITE_IMAGES_NOTE) &&
          noteSiteImagesInSlices(part) !== part
        ) {
          unnoted.push(at);
        }
      }
    } else if (Array.isArray(value)) {
      value.forEach((v, i) => walk(v, `${at}[${i}]`));
    } else if (value && typeof value === 'object') {
      for (const [key, v] of Object.entries(value)) {
        if (key !== 'examples') walk(v, `${at}.${key}`);
      }
    }
  };
  for (const [name, record] of components) {
    record.examples.forEach((ex, i) => {
      const noted = ex.note === SITE_IMAGES_NOTE;
      if (
        hasSiteImages(ex.code) !== noted ||
        ex.code.includes(SITE_IMAGES_NOTE)
      ) {
        unnoted.push(`${name}.examples[${i}]`);
      }
    });
    walk(record, name);
  }
  assert.deepEqual(unnoted, []);
  assert.ok(
    components
      .get('Navbar')
      .examples.some(ex => ex.note && ex.code.includes('src="/img/logo.svg"')),
    'the path is kept as the page writes it'
  );
  const doc = components.get('useBulmaClasses').doc;
  assert.ok(once(doc), 'a prose page carries the note once');
  assert.match(doc, /src="\/img\/react-logo\.png"/);
});

test('each section the server may serve alone says what a site image stands for (#1737)', () => {
  const image = ['```tsx', '<img src="/img/a.svg" alt="" />', '```'];
  const md = [
    '## Spacing',
    '',
    ...image,
    '',
    ...image,
    '',
    '### Visibility',
    '',
    ...image,
  ].join('\n');
  const parts = sections(noteSiteImagesInSlices(md));
  assert.deepEqual(
    parts.map(part => part.split(SITE_IMAGES_NOTE).length - 1),
    [1, 1]
  );
});

test('a heading line inside an example does not split its section (#2243)', () => {
  // The template literal's `## Title` is code. Split there, the example's
  // picture would sit in a part with no fence around it, and go unnoted.
  const md = [
    '## Spacing',
    '',
    '```jsx live',
    'const notes = `',
    '## Title',
    '`;',
    '<img src="/img/a.svg" alt="" />',
    '```',
  ].join('\n');
  assert.equal(
    noteSiteImagesInSlices(md),
    md.replace('```jsx', `> ${SITE_IMAGES_NOTE}\n\n\`\`\`jsx`)
  );
});

test('relative links resolve to the URL the docs site serves', () => {
  const md = [
    'See [values](./valid-values.md), [card](../components/card.md#usage),',
    '[grid](../grid/grid.md), [guide](../../guides/helpers/color.md),',
    '[here](#scheme-backgrounds), [site](/docs/skills/intro) and',
    '[out](https://bulma.io/documentation/).',
    '[titled](./portal.md "Portal") and [bracketed](<./theme.md>).',
    '```tsx',
    "<a href='#keep'>[not a link](./code.md)</a>",
    '```',
    '',
    '1. In a list item, a fence sits indented:',
    '',
    '   ```tsx',
    '   // see [docs](./indented.md)',
    '   ```',
  ].join('\n');
  const out = absoluteLinks(md, 'helpers/usebulmaclasses.md');
  // Every link target, in order. The last is inside the fence: code is code,
  // links and all.
  assert.deepEqual(
    [...out.matchAll(LINK_TARGET)].map(m => m[1]),
    [
      'https://bestax.io/docs/api/helpers/valid-values',
      'https://bestax.io/docs/api/components/card#usage',
      'https://bestax.io/docs/api/grid',
      'https://bestax.io/docs/guides/helpers/color',
      'https://bestax.io/docs/api/helpers/usebulmaclasses#scheme-backgrounds',
      'https://bestax.io/docs/skills/intro',
      'https://bulma.io/documentation/',
      'https://bestax.io/docs/api/helpers/portal',
      '<https://bestax.io/docs/api/helpers/theme>',
      './code.md',
      './indented.md',
    ]
  );
  // A title survives the rewrite.
  assert.match(
    out,
    /\]\(https:\/\/bestax\.io\/docs\/api\/helpers\/portal "Portal"\)/
  );
  assert.match(out, /<a href='#keep'>/);
});

test('every import the index shows is an import statement', () => {
  // The constants page used to ship `import { Valid value constants } from …`,
  // built from its title (#935).
  const statement = /^import \{\s*([\s\S]+?)\s*\} from '([^']+)';$/;
  for (const [name, record] of components) {
    const m = record.import.match(statement);
    assert.equal(m?.[2], record.package, `${name} imports from elsewhere`);
    assert.ok(m, `${name} imports with ${JSON.stringify(record.import)}`);
    for (const binding of m[1]
      .split(',')
      .map(b => b.trim())
      .filter(Boolean)) {
      assert.match(binding, /^[A-Za-z_$][\w$]*$/, `${name}: ${binding}`);
    }
  }
  assert.match(
    components.get('Valid value constants').import,
    /\bvalidColors\b/
  );
});

test("a prose page's import comes from its Import section", () => {
  const importOf = (name, body) => {
    const { lines, sections } = sectionSpans(
      `---\ntitle: X\n---\n\n## Import\n\n${body}\n`
    );
    const section = sections.find(s => s.heading === 'Import');
    return helperImport(name, lines, section, 'helpers/x.md');
  };
  assert.equal(
    importOf(
      'Some constants',
      "```tsx\nimport { a, b } from '@allxsmith/bestax-bulma';\n```"
    ),
    "import { a, b } from '@allxsmith/bestax-bulma';"
  );
  // A block importing from somewhere else is not the library's import.
  assert.equal(
    importOf('useThing', "```ts\nimport { x } from 'elsewhere';\n```"),
    "import { useThing } from '@allxsmith/bestax-bulma';"
  );
  assert.throws(
    () => importOf('Some constants', 'No code here.'),
    /helpers\/x\.md: "Some constants" is not an identifier/
  );
  assert.equal(
    helperImport('useThing', [], undefined, 'helpers/x.md'),
    "import { useThing } from '@allxsmith/bestax-bulma';"
  );
  // A page of another package imports from that one: the AI kit's hooks.
  const { lines, sections } = sectionSpans(
    "---\ntitle: useThing\n---\n\n## Import\n\n```tsx\nimport { useThing, helper } from '@allxsmith/bestax-ai';\n```\n"
  );
  const section = sections.find(s => s.heading === 'Import');
  assert.equal(
    helperImport('useThing', lines, section, 'ai/x.md', '@allxsmith/bestax-ai'),
    "import { useThing, helper } from '@allxsmith/bestax-ai';"
  );
  // Read for the library, the same block names another documented package,
  // so the page and its category disagree, and the build stops rather than
  // make up an import from the library.
  assert.throws(
    () => helperImport('useThing', lines, section, 'ai/x.md'),
    /ai\/x\.md: its ## Import block imports from @allxsmith\/bestax-ai, and the index takes the page's category as @allxsmith\/bestax-bulma's/
  );
  assert.equal(
    helperImport('useThing', [], undefined, 'ai/x.md', '@allxsmith/bestax-ai'),
    "import { useThing } from '@allxsmith/bestax-ai';"
  );
  assert.throws(
    () =>
      helperImport(
        'Some page',
        [],
        undefined,
        'ai/x.md',
        '@allxsmith/bestax-ai'
      ),
    /importing from @allxsmith\/bestax-ai to show instead/
  );
});

test('a name an import line gives that its package does not export stops the build', () => {
  const record = {
    package: '@allxsmith/bestax-ai',
    import:
      "import {\n  useChat,\n  sseAdaptor,\n} from '@allxsmith/bestax-ai';",
  };
  assert.throws(
    () =>
      assertImportsExported(
        record,
        new Set(['useChat', 'sseAdapter']),
        'ai/usechat.md'
      ),
    /ai\/usechat\.md: its import line gives sseAdaptor, which @allxsmith\/bestax-ai does not export/
  );
  assert.doesNotThrow(() =>
    assertImportsExported(
      { ...record, import: "import { useChat } from '@allxsmith/bestax-ai';" },
      new Set(['useChat']),
      'ai/usechat.md'
    )
  );
  // Every record's import line in the real index holds only exports.
  for (const [name, record] of components) {
    const pkg = API_PACKAGES.find(p => p.name === record.package);
    assert.doesNotThrow(
      () => assertImportsExported(record, barrelExports(pkg), name),
      name
    );
  }
});

test('usage examples are harvested with their headings', () => {
  const button = components.get('Button');
  assert.ok(button.examples.length > 10, 'Button examples missing');
  for (const ex of button.examples) {
    assert.ok(ex.title, 'example has no heading');
    assert.ok(ex.code.trim(), 'example has no code');
    assert.ok(!ex.code.includes('```'), 'fence markers leaked into the code');
  }
  const total = [...components.values()].reduce(
    (n, c) => n + c.examples.length,
    0
  );
  assert.ok(total > 500, `only ${total} examples across the library`);
});

test('an example under a `####` is titled by it after its `###` (#1236)', () => {
  const titles = components.get('Carousel').examples.map(e => e.title);
  assert.ok(titles.includes('Several Items in View'));
  assert.ok(titles.includes('Several Items in View › Stepping and indicators'));
  assert.ok(titles.includes('Several Items in View › Spacing between items'));
});

test('CSS variables are indexed back to their component', () => {
  const button = components.get('Button');
  assert.ok(button.cssVars.length > 0);
  const row = button.cssVars.find(v => v.css === '--bulma-button-h');
  assert.ok(row, '--bulma-button-h missing');
  // ToggleButton renders a `.button` too, but the class is Button's, so it
  // doesn't declare them again (SCSS_SOURCES in api-sources.mjs says why).
  assert.deepEqual(catalog.cssVarIndex['--bulma-button-h'], ['Button']);
  for (const v of button.cssVars) {
    assert.match(v.css, /^--/);
    assert.ok(
      ['root', 'root-and-element', 'compound', 'element', 'global'].includes(
        v.scope
      )
    );
  }
});

test('RENDERS_ELEMENT_OF names real components, and points at one with variables', () => {
  // A rename would otherwise leave an entry naming nothing: a key the index no
  // longer has drops the pointer without a word, and a value it no longer has
  // sends get_css_variables to a component that doesn't exist.
  const entries = Object.entries(RENDERS_ELEMENT_OF);
  assert.ok(entries.length > 0, 'the map is empty');
  for (const [name, from] of entries) {
    assert.equal(components.get(name)?.kind, 'component', `${name} is unknown`);
    assert.equal(components.get(from)?.kind, 'component', `${from} is unknown`);
    assert.notEqual(name, from, `${name} points at itself`);
    // The pointer is only worth giving if the table it names has rows.
    assert.ok(components.get(from).cssVars.length, `${from} has no variables`);
  }
});

test('the index carries the component whose element a component renders', () => {
  for (const [name, record] of components) {
    assert.equal(record.cssVarsFrom, RENDERS_ELEMENT_OF[name], name);
  }
  assert.equal(components.get('LinkButton').cssVarsFrom, 'Button');
  assert.equal(components.get('ToggleButton').cssVarsFrom, 'Button');
  // Absent, not null, where there is nothing to point at.
  assert.ok(!Object.hasOwn(components.get('Button'), 'cssVarsFrom'));
});

test('every CSS variable scope is one the server has advice for', () => {
  for (const [name, record] of components) {
    for (const v of record.cssVars) {
      assert.ok(
        ['root', 'root-and-element', 'compound', 'element', 'global'].includes(
          v.scope
        ),
        `${name}: ${v.css} has scope ${v.scope}`
      );
    }
  }
});

test("Delete's variables are scoped to its element, not :root (#1021)", () => {
  // Bulma declares them in `@mixin delete`, which lands on `.delete` itself,
  // so the server's `global` advice (set it on :root or with Theme) was the
  // one thing that never works for them.
  const vars = components.get('Delete').cssVars;
  assert.ok(vars.length > 0);
  assert.ok(!vars.some(v => v.scope === 'global'));
  // Most are declared on `.delete` alone, so `root` and its className
  // advice are right for them.
  const scopeOf = css => vars.find(v => v.css === css)?.scope;
  assert.equal(scopeOf('--bulma-delete-color'), 'root');
  // The size modifiers declare `delete-dimensions` again, and
  // `.delete.is-small` out-ranks a lone className class, so that one gets
  // `compound`, whose advice (inline style) works on a sized Delete too.
  assert.equal(scopeOf('--bulma-delete-dimensions'), 'compound');
});

test('every CSS variable lists every declarer, the one it is named after first (#964)', () => {
  // The index kept one name per variable, whichever declarer the generator read
  // last, so DateInput's calendar variables were "declared by DateTimeInput".
  const declarers = new Map();
  for (const [name, record] of components) {
    for (const v of record.cssVars) {
      if (!declarers.has(v.css)) declarers.set(v.css, new Set());
      declarers.get(v.css).add(name);
    }
  }
  const byCode = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const OWNERLESS = ['--bulma-picker-popover-'];
  // How much of the variable a component's name accounts for: its lower-cased
  // name, with or without hyphens between words, followed by `-` or the end.
  const namedLength = (css, name) => {
    const rest = css.replace(/^--bulma-/, '');
    const keys = [
      name.toLowerCase(),
      name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase(),
    ].filter(k => rest === k || rest.startsWith(`${k}-`));
    return Math.max(0, ...keys.map(k => k.length));
  };

  assert.deepEqual(
    Object.keys(catalog.cssVarIndex).sort(byCode),
    [...declarers.keys()].sort(byCode),
    'the index covers exactly the variables the components declare'
  );
  let shared = 0;
  for (const [css, listed] of Object.entries(catalog.cssVarIndex)) {
    assert.ok(Array.isArray(listed), `${css} is not a list`);
    assert.deepEqual(
      [...listed].sort(byCode),
      [...declarers.get(css)].sort(byCode),
      `${css} lists ${listed}`
    );
    if (listed.length > 1) shared++;
    const best = Math.max(...listed.map(n => namedLength(css, n)));
    const [first, ...others] = listed;
    // A variable several components declare is named after one of them, except
    // the popover the pickers share. Without this an owner the rule failed to
    // find would fall to code-point order, #964's own failure, and pass. A new
    // exception is one to add here on purpose.
    if (listed.length > 1 && !OWNERLESS.some(p => css.startsWith(p))) {
      assert.ok(best > 0, `${css} has no owner among ${listed}`);
    }
    if (best > 0) {
      assert.equal(namedLength(css, first), best, `${css} lists ${listed}`);
    }
    // Code-point order after the owner, or throughout when there is none.
    const tail = best > 0 ? others : listed;
    assert.deepEqual([...tail].sort(byCode), tail, `${css} lists ${listed}`);
  }
  assert.ok(shared > 0, 'no variable is declared by more than one component');

  // The cases the rule exists for: a variable several components declare goes
  // first to the one it is named after. Who else declares it moves as
  // components are added (DateRangeInput reads the calendar's), so only the
  // owner is pinned here; the loop above holds the rest of each list.
  for (const [css, owner] of [
    ['--bulma-dateinput-cell-color', 'DateInput'],
    ['--bulma-timeinput-separator-color', 'TimeInput'],
    ['--bulma-subtitle-color', 'SubTitle'],
    ['--bulma-title-color', 'Title'],
    ['--bulma-input-border-color', 'Input'],
    // Decided by the hyphenated form of the name, `icon-text`, over `icon`.
    ['--bulma-icon-text-spacing', 'IconText'],
  ]) {
    const listed = catalog.cssVarIndex[css];
    assert.equal(listed?.[0], owner, `${css} lists ${listed}`);
    assert.ok(listed.length > 1, `${css} has no other declarer to rank`);
  }
  assert.ok(
    catalog.cssVarIndex['--bulma-dateinput-cell-color'].includes(
      'DateTimeInput'
    ),
    'the declarer #964 named stays listed'
  );
});

test('a variable goes to the declarer whose name accounts for most of it', () => {
  assert.deepEqual(
    orderDeclarers('--bulma-icon-text-spacing', ['Icon', 'IconText']),
    ['IconText', 'Icon']
  );
  // Each case below puts a co-declarer that sorts first, so crediting the owner
  // and leaving code-point order give different answers, and the case can fail.
  // A shorter name wins where the longer one does not match.
  assert.deepEqual(
    orderDeclarers('--bulma-icon-dimensions', ['IconText', 'Field', 'Icon']),
    ['Icon', 'Field', 'IconText']
  );
  // Named after none of them: code-point order, and each name once.
  assert.deepEqual(
    orderDeclarers('--bulma-picker-popover-shadow', [
      'TimeInput',
      'DateInput',
      'DateTimeInput',
      'TimeInput',
    ]),
    ['DateInput', 'DateTimeInput', 'TimeInput']
  );
  // A name the variable merely starts with, mid-word, is not its name.
  assert.deepEqual(
    orderDeclarers('--bulma-dateinputs-x', ['Control', 'DateInput']),
    ['Control', 'DateInput']
  );
  // The whole of the variable is a name, so Box leads the earlier Block.
  assert.deepEqual(orderDeclarers('--bulma-box', ['Block', 'Box']), [
    'Box',
    'Block',
  ]);
});

test('related components resolve to real component names', () => {
  // Resolved through the target page's frontmatter, not the link text, so a
  // pluralised or lower-cased link still yields something the server can look up.
  const button = components.get('Button');
  assert.ok(button.related.includes('Buttons'));
  for (const [name, record] of components) {
    for (const rel of record.related) {
      assert.ok(
        components.has(rel),
        `${name} links to "${rel}", which is not in the index`
      );
    }
  }
});

/**
 * Every id the built Storybook answers to, derived the way its indexer derives
 * them: Storybook's own CSF parser, from bulma-ui's `storybook`, run over the
 * story files in each API package's source, the charts' (`Charts/BarChart`)
 * beside the library's. Borrowing the parser rather than
 * re-implementing its id rules is the point, since a hand-written link that
 * squashed `MutuallyExclusive` to `mutuallyexclusive` is the bug this guards,
 * and resolving it from bulma-ui adds no dependency to the root.
 *
 * Besides each story, a component id on its own (`form-dateinput`) is a link
 * Storybook resolves to that component's first entry, and a component tagged
 * `autodocs` also answers to `<component>--docs`.
 */
async function storybookIds() {
  const { readdir } = await import('node:fs/promises');
  const { createRequire } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const ui = join(REPO, 'bulma-ui');
  const uiRequire = createRequire(join(ui, 'package.json'));
  const { loadCsf } = await import(
    pathToFileURL(uiRequire.resolve('storybook/internal/csf-tools')).href
  );
  const { sanitize } = await import(
    pathToFileURL(uiRequire.resolve('storybook/internal/csf')).href
  );
  const ids = new Set();
  const entries = [];
  for (const { dir } of API_PACKAGES) {
    entries.push(
      ...(await readdir(join(REPO, dir, 'src'), {
        recursive: true,
        withFileTypes: true,
      }))
    );
  }
  for (const entry of entries) {
    if (!entry.isFile() || !/\.stories\.[cm]?[jt]sx?$/.test(entry.name)) {
      continue;
    }
    const file = join(entry.parentPath, entry.name);
    const csf = loadCsf(await readFile(file, 'utf8'), {
      fileName: file,
      makeTitle: title => {
        // Storybook would auto-title it from the path, which this does not model.
        assert.ok(title, `${file} has no title`);
        return title;
      },
    }).parse();
    const component = sanitize(csf.meta.title);
    ids.add(component);
    if (csf.meta.tags?.includes('autodocs')) ids.add(`${component}--docs`);
    for (const story of csf.stories) ids.add(story.id);
  }
  return ids;
}

/** The Storybook links in `text` whose id Storybook does not build. */
function brokenStorybookLinks(text, ids) {
  const urls = [
    ...text.matchAll(/https:\/\/bestax\.io\/storybook\/\?path=[^\s)"\\]+/g),
  ].map(m => m[0]);
  return {
    urls,
    broken: urls.filter(url => {
      const id = url.match(/[?&]path=\/(?:story|docs)\/([^&#]+)/)?.[1];
      return !id || !ids.has(id);
    }),
  };
}

test('every Storybook link in the index and the docs opens a story that exists', async () => {
  // The links are hand-written on the API pages, and three of them opened
  // "Couldn't find story" (#936). Every link anywhere in a record counts, the
  // helper pages' prose included, and so does every link on a docs page: the
  // index copies only the one under Additional Resources, and bestax.io
  // publishes the rest, such as the See Also links on the Columns and Grid
  // pages.
  const { readdir } = await import('node:fs/promises');
  const ids = await storybookIds();
  assert.ok(ids.has('elements-button--default'), 'story ids were not derived');
  const broken = [];

  const inIndex = new Set();
  for (const [name, record] of components) {
    const found = brokenStorybookLinks(JSON.stringify(record), ids);
    found.urls.forEach(url => inIndex.add(url));
    broken.push(...found.broken.map(url => `index ${name}: ${url}`));
  }
  // An extraction that broke would empty the field on every record at once, and
  // the few links in helper-page prose would still pass a smaller floor.
  const linked = [...components.values()].filter(r => r.storybook).length;
  assert.ok(
    linked > components.size / 2,
    `only ${linked} of ${components.size} records have a Storybook link`
  );

  const docs = join(REPO, 'docs', 'docs');
  const onPages = new Set();
  for (const entry of await readdir(docs, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile() || !/\.mdx?$/.test(entry.name)) continue;
    const file = join(entry.parentPath, entry.name);
    const found = brokenStorybookLinks(await readFile(file, 'utf8'), ids);
    found.urls.forEach(url => onPages.add(url));
    const page = file.slice(REPO.length + 1);
    broken.push(...found.broken.map(url => `${page}: ${url}`));
  }
  // Each link in the index was copied from a page, so a page holds each one.
  // Compared as sets: a helper's record carries its page's link twice, once as
  // the record's `storybook` and once in the prose it keeps, so a count of
  // links in the index outgrows the pages' count by one for each helper.
  assert.deepEqual(
    [...inIndex].filter(url => !onPages.has(url)),
    [],
    'the docs pages were not read'
  );

  assert.deepEqual(broken, []);
});

test('the skills roster is read from the directory, not a hardcoded list', () => {
  assert.ok(skills.skills.length >= 7, 'skills missing');
  const names = skills.skills.map(s => s.name);
  assert.ok(names.includes('bestax-theming'));
  assert.deepEqual([...names].sort(), names, 'skills are not sorted');
  for (const s of skills.skills) {
    assert.ok(
      s.description.length > 40,
      `${s.name} has no trigger description`
    );
    // Keyed off the directory, with the shared slug rule.
    assert.equal(s.name, s.dir);
    assert.equal(s.promptName, skillSlug(s.name));
    assert.ok(Array.isArray(s.references));
  }
  const theming = skills.skills.find(s => s.name === 'bestax-theming');
  assert.ok(theming.references.some(r => r.id === 'css-variables'));
});

test('references nested one level per subject still reach the index', () => {
  // A skill that serves more than one subject groups its references into
  // subdirectories. A flat readdir dropped every one of those silently — the
  // file stopped being served while the staleness gate stayed green, because
  // the output it compared was consistently wrong. Keyed by path so two
  // subjects can each have a `component-map`.
  const migrate = skills.skills.find(s => s.name === 'bestax-migrate');
  assert.ok(migrate, 'bestax-migrate skill missing');
  for (const id of [
    'rbx-component-map',
    'rbx-prop-map',
    'rbx-unmappables',
    'react-bulma-components-component-map',
    'react-bulma-components-prop-map',
    'react-bulma-components-unmappables',
    'bloomer-component-map',
    'bloomer-prop-map',
    'bloomer-unmappables',
    'bulma-classes-component-map',
    'bulma-classes-prop-map',
    'bulma-classes-unmappables',
  ]) {
    const ref = migrate.references.find(r => r.id === id);
    assert.ok(ref, `${id} is not indexed`);
    assert.match(ref.file, /^references\/[^/]+\/[^/]+\.md$/);
    const source = join(REPO, 'skills', 'bestax-migrate', ref.file);
    assert.ok(statSync(source).size > 0, `${id} is an empty file`);
  }
  // `id` is the lookup key behind bestax://skills/{name}/references/{ref},
  // so a slash in it would not resolve.
  for (const s of skills.skills) {
    for (const r of [...s.references, ...s.examples]) {
      assert.ok(!r.id.includes('/'), `${s.name}/${r.id} has a slash in its id`);
    }
  }
});

test('the skills manifest lists exactly what the sync scripts ship', async t => {
  // The sync scripts refuse untracked files and leave `.DS_Store` out of the
  // copy. The index used to list every regular file on disk, so a local run
  // could commit a manifest naming a file the server never ships.
  const { mkdtempSync, mkdirSync, rmSync, writeFileSync } =
    await import('node:fs');
  const { execFileSync } = await import('node:child_process');
  const { tmpdir } = await import('node:os');

  const root = mkdtempSync(join(tmpdir(), 'bestax-mcp-skills-'));
  t.onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  const skillsDir = join(root, 'skills');
  const skill = join(skillsDir, 'bestax-form');
  mkdirSync(join(skill, 'references', 'sub'), { recursive: true });
  writeFileSync(
    join(skill, 'SKILL.md'),
    '---\nname: bestax-form\ndescription: Build forms.\n---\n'
  );
  writeFileSync(join(skill, 'references', 'api.md'), '# api\n');
  writeFileSync(join(skill, 'references', 'sub', 'map.md'), '# map\n');
  writeFileSync(join(skill, 'references', '.DS_Store'), 'finder');
  writeFileSync(join(skill, 'references', 'sub', '.DS_Store'), 'finder');
  writeFileSync(join(root, '.gitignore'), '*.log\n');

  // No repository yet, like an exported tarball: the disk minus .DS_Store.
  const listed = async () =>
    (await readSkills(skillsDir))[0].references.map(r => r.file);
  const shipped = ['references/api.md', 'references/sub/map.md'];
  assert.deepEqual(await listed(), shipped);

  const git = (...args) =>
    execFileSync('git', ['-C', root, ...args], { stdio: 'ignore' });
  git('init', '-q');
  git('add', 'skills', '.gitignore');
  assert.deepEqual(await listed(), shipped, '.DS_Store stays exempt');

  writeFileSync(join(skill, 'references', 'scratch.md'), 'draft\n');
  await assert.rejects(
    readSkills(skillsDir),
    /refusing to index untracked file\(s\) under skills\/: bestax-form\/references\/scratch\.md/
  );
  rmSync(join(skill, 'references', 'scratch.md'));

  // Gitignored is still unvetted: the sync scripts would refuse it too.
  writeFileSync(join(skill, 'references', 'debug.log'), 'noise\n');
  await assert.rejects(readSkills(skillsDir), /debug\.log/);
});

test('the index refuses a symbolic link wherever the sync scripts do', async t => {
  // The sync scripts refuse a link anywhere in a skill. The index used to
  // walk only references/ and examples/, so it listed a linked skill
  // directory, or a skill whose SKILL.md was a link, that no build can copy.
  const {
    mkdtempSync,
    mkdirSync,
    renameSync,
    rmSync,
    symlinkSync,
    unlinkSync,
    writeFileSync,
  } = await import('node:fs');
  const { tmpdir } = await import('node:os');

  const root = mkdtempSync(join(tmpdir(), 'bestax-mcp-links-'));
  t.onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  const skillsDir = join(root, 'skills');
  const skill = join(skillsDir, 'bestax-form');
  mkdirSync(join(skill, 'references'), { recursive: true });
  writeFileSync(
    join(skill, 'SKILL.md'),
    '---\nname: bestax-form\ndescription: Build forms.\n---\n'
  );
  writeFileSync(join(skill, 'references', 'api.md'), '# api\n');
  const [form] = await readSkills(skillsDir);
  assert.deepEqual(form.references, [{ id: 'api', file: 'references/api.md' }]);
  assert.deepEqual(form.examples, []);

  const outside = join(root, 'outside');
  mkdirSync(outside);
  writeFileSync(
    join(outside, 'SKILL.md'),
    '---\nname: bestax-linked\ndescription: Linked.\n---\n'
  );
  symlinkSync(outside, join(skillsDir, 'bestax-linked'));
  const linked = await readSkills(skillsDir).then(
    () => assert.fail('a linked skill directory was indexed'),
    err => err
  );
  assert.match(
    linked.message,
    /skills\/bestax-linked is a symbolic link\. Commit the real directory\.$/
  );
  assert.equal(failureText(linked), linked.message);
  unlinkSync(join(skillsDir, 'bestax-linked'));

  renameSync(join(skill, 'SKILL.md'), join(root, 'SKILL.md'));
  symlinkSync(join(root, 'SKILL.md'), join(skill, 'SKILL.md'));
  await assert.rejects(
    readSkills(skillsDir),
    /bestax-form\/SKILL\.md is a symbolic link\. Commit the real file or directory\./
  );
});

test('the command line prints a refusal as its message, anything else as its stack', () => {
  const report = err => {
    const out = [];
    reportFailure(err, {
      error: text => out.push(text),
      exit: code => out.push(code),
    });
    return out;
  };
  const refusal = skillRefusal('refusing to index untracked file(s)');
  assert.deepEqual(report(refusal), [refusal.message, 1]);
  const crash = new TypeError('boom');
  assert.deepEqual(report(crash), [crash.stack, 1]);
  assert.match(crash.stack, /^TypeError: boom\n\s+at /);
});

test('every skill reference id is unique within its skill', () => {
  for (const s of skills.skills) {
    const ids = [...s.references, ...s.examples].map(r => r.id);
    assert.equal(new Set(ids).size, ids.length, `${s.name} has duplicate ids`);
  }
});

test('output is deterministic and code-point sorted', () => {
  const names = catalog.components.map(c => c.name);
  assert.deepEqual(
    [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
    names
  );
  const cssKeys = Object.keys(catalog.cssVarIndex);
  assert.deepEqual(
    [...cssKeys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
    cssKeys
  );
  for (const cat of catalog.categories) {
    assert.deepEqual(
      [...cat.components].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
      cat.components,
      `${cat.id} members are not sorted`
    );
  }
});

test('exports documented with a component reach the index as its parts (#1150, #1174)', () => {
  const part = (component, path) =>
    components.get(component).parts.find(p => p.path === path);
  // The base a convenience component renders, which the class lookup names.
  for (const name of ['Input', 'Select', 'TextArea', 'DateInput']) {
    const base = part(name, `${name}Base`);
    assert.equal(base?.standalone, 'base', `${name}Base is not in ${name}`);
    assert.ok(base.props.length > 3, `${name}Base has no table`);
  }
  // What a page imports beside its component, which its import line names.
  assert.equal(part('Carousel', 'CarouselItem')?.standalone, 'companion');
  assert.deepEqual(
    part('Toast', 'ToastContainer').props.map(p => [p.name, p.default]),
    [
      ['position', "'top-right'"],
      ['hotkey', "['F8']"],
      ['ariaLabel', "'Notifications'"],
    ]
  );
  assert.equal(part('Dialog', 'DialogContainer').noProps, true);
  // A name with a page of its own, or a part already, is no extra.
  for (const name of ['Dropdown', 'Table', 'Columns', 'Card', 'Modal']) {
    assert.ok(
      components.get(name).parts.every(p => !p.standalone),
      `${name} grew a standalone part`
    );
  }
  // Neither makes a component compound.
  const entry = name => catalog.components.find(c => c.name === name);
  assert.equal(entry('Input').compound, false);
  assert.equal(entry('Table').compound, true);
});

test('every export documented with a component is found by its name', () => {
  const { documentedWith } = catalog;
  assert.deepEqual(documentedWith.InputBase, {
    component: 'Input',
    path: 'InputBase',
    purpose: documentedWith.InputBase.purpose,
    standalone: 'base',
  });
  assert.equal(documentedWith.CarouselItem.component, 'Carousel');
  // A sub exported standalone is its part, and a borrowed one goes to the
  // component that declares it.
  assert.deepEqual(
    [documentedWith.Thead.component, documentedWith.Thead.path],
    ['Table', 'Table.Thead']
  );
  assert.deepEqual(
    [documentedWith.DropdownItem.component, documentedWith.DropdownItem.path],
    ['Dropdown', 'Dropdown.Item']
  );
  // So is one declared beside its parent, which no part names, and one that
  // is a compound itself, by the constant composing it.
  for (const [name, component, path] of [
    ['TreeViewItem', 'TreeView', 'TreeView.Item'],
    ['NavbarItem', 'Navbar', 'Navbar.Item'],
    ['MenuItem', 'Menu', 'Menu.Item'],
    ['TabsContent', 'Tabs', 'Tabs.Content'],
    // Also when the page imports it beside its parent.
    ['CardHeader', 'Card', 'Card.Header'],
    ['ModalCard', 'Modal', 'Modal.Card'],
  ]) {
    assert.deepEqual(
      [documentedWith[name]?.component, documentedWith[name]?.path],
      [component, path],
      name
    );
  }
  const titles = new Set(catalog.components.map(c => c.name));
  for (const [name, { component, path }] of Object.entries(documentedWith)) {
    assert.ok(!titles.has(name), `${name} has a catalog entry of its own`);
    // One that is no part is a name the record's import line gives.
    assert.ok(
      path
        ? components.get(component).parts.some(p => p.path === path)
        : importedNames(components.get(component).import).includes(name),
      `${name}: ${component} has no part ${path}`
    );
  }
  const keys = Object.keys(documentedWith);
  assert.deepEqual(
    [...keys].sort((a, b) => (a < b ? -1 : 1)),
    keys
  );
});

// What an import line gives beside its component that is no part: a hook, a
// function or a constant, with the section of the page that documents it (#1465).
test('every name an import line gives is a catalog entry or documented with one', () => {
  const { documentedWith } = catalog;
  for (const [name, component, section] of [
    ['useAppFrame', 'AppFrame', 'A Toggle of Your Own'],
    ['useIsHydrated', 'ClientOnly', 'useIsHydrated'],
    ['useConfig', 'ConfigProvider', 'useConfig'],
    ['useDataTable', 'DataTable', 'The useDataTable Hook'],
    ['useLocale', 'LocaleProvider', 'useLocale'],
    ['useNumberFormat', 'NumberFormatter', 'The useNumberFormat Hook'],
    ['useScrollSpy', 'TableOfContents', 'The useScrollSpy Hook'],
    ['toast', 'Toast', 'Programmatic API'],
    ['dialog', 'Dialog', 'Programmatic API'],
    ['notification', 'Notification', 'Programmatic API'],
    ['validColors', 'Valid value constants', undefined],
  ]) {
    const { purpose, ...where } = documentedWith[name];
    assert.deepEqual(
      where,
      { component, ...(section ? { section } : {}) },
      name
    );
    // What its section says first, and nothing for one with no section (#1579).
    assert.equal(purpose === '', section === undefined, name);
  }
  assert.equal(
    documentedWith.useDataTable.purpose,
    '`useDataTable` takes the same columns, data and state options as ' +
      '`DataTable` and returns the table.'
  );
  assert.equal(
    documentedWith.toast.purpose,
    'For showing toasts from anywhere in your app, use the programmatic API.'
  );
  // A hook its page documents but its import line leaves out is not one.
  assert.equal(documentedWith.useClassPrefix, undefined);
  const titles = new Set(catalog.components.map(c => c.name));
  for (const [name, record] of components) {
    for (const id of importedNames(record.import)) {
      assert.ok(
        titles.has(id) || Object.hasOwn(documentedWith, id),
        `${name}'s import line gives ${id}, which nothing answers for`
      );
    }
  }
});

test('importedNames reads the identifiers an import line gives', () => {
  assert.deepEqual(
    importedNames(
      "import {\n  DataTable,\n  useDataTable,\n  type Row,\n} from '@allxsmith/bestax-bulma';"
    ),
    ['DataTable', 'useDataTable']
  );
  assert.deepEqual(importedNames("import Bestax from 'x';"), []);
});

test('importSection names a heading, else an example, else a section whose code calls it', () => {
  const lines = [
    '# Page',
    '## Usage',
    '```tsx',
    '## useThing in a fence',
    '```',
    '### Using the toast',
    '#### useThing, too deep',
    '### The useThing Hook',
  ];
  assert.equal(importSection(lines, [], 'useThing'), 'The useThing Hook');
  // A mention in an example's text is no call; a call and a method call are.
  const examples = [
    { title: 'Words', code: '<p>Raise a toast here</p>' },
    { title: 'Calls', code: "toast.show({ message: 'Hi' })" },
    { title: 'Hook', code: 'const frame = useFrame();' },
  ];
  assert.equal(importSection(['# Page'], examples, 'toast'), 'Calls');
  assert.equal(importSection(['# Page'], examples, 'useFrame'), 'Hook');
  assert.equal(importSection(lines, examples, 'dialog'), null);
  // Else the first `##` section whose code calls it, not a `##` in a fence or
  // code before the first heading.
  const page = [
    '```ts',
    '## Not a heading',
    'dialog.alert()',
    '```',
    '## Import',
    '```tsx',
    "import { Dialog, dialog } from '@allxsmith/bestax-bulma';",
    '```',
    '## Programmatic API',
    '### Setup',
    '```tsx',
    "await dialog.confirm({ message: 'Sure?' });",
    '```',
  ];
  assert.equal(importSection(page, examples, 'dialog'), 'Programmatic API');
  // A `$` in a name is matched as itself.
  assert.equal(importSection(['## The $store'], [], '$store'), 'The $store');
});

test('sectionPurpose reads the first sentence under the section', () => {
  const lines = [
    '## Usage',
    '### The useThing Hook',
    '',
    '```tsx',
    'useThing();',
    '```',
    '',
    '`useThing` returns the thing the nearest provider holds, and',
    'nothing outside one. It reads the context once.',
    '',
    'More prose.',
    '### Empty',
    '',
    '```tsx',
    'useOther();',
    '```',
    '### Passing It',
    '',
    'Pass it as the first argument:',
    '#### Nested',
    '',
    'A deeper heading names its own sentence for an example title.',
  ];
  assert.equal(
    sectionPurpose(lines, 'The useThing Hook'),
    '`useThing` returns the thing the nearest provider holds, and nothing ' +
      'outside one.'
  );
  // A section that opens with code alone, or names no heading, has none.
  assert.equal(sectionPurpose(lines, 'Empty'), '');
  assert.equal(sectionPurpose(lines, 'Not here'), '');
  // A lead-in to code ends as a sentence, and an example title's last part
  // names its heading.
  assert.equal(
    sectionPurpose(lines, 'Passing It'),
    'Pass it as the first argument.'
  );
  assert.equal(
    sectionPurpose(lines, 'Passing It › Nested'),
    'A deeper heading names its own sentence for an example title.'
  );
  // A `####` title that repeats is read under the `###` the example names.
  const repeated = [
    '### First',
    '#### Basic',
    'The first basic section says this about the first heading.',
    '### Second',
    '#### Basic',
    'The second basic section says this about the second heading.',
  ];
  assert.equal(
    sectionPurpose(repeated, 'Second › Basic'),
    'The second basic section says this about the second heading.'
  );
  assert.equal(sectionPurpose(repeated, 'Third › Basic'), '');
});

test('every component the barrel exports is a catalog entry or documented with one', () => {
  // In any letter case, as the server resolves names.
  const known = new Set(
    [
      ...catalog.components.map(c => c.name),
      ...Object.keys(catalog.documentedWith),
    ].map(name => name.toLowerCase())
  );
  const unanswered = [...barrelExports()].filter(
    name => /^[A-Z]/.test(name) && !known.has(name.toLowerCase())
  );
  assert.deepEqual(unanswered, []);
  // Every export of a package beside the library, its functions and
  // constants too, since each is one an agent builds with: the AI kit's
  // adapters and ChatError are documented with useChat (#2605).
  for (const pkg of API_PACKAGES.filter(p => p !== API_PACKAGES[0])) {
    const exports = [...barrelExports(pkg)];
    assert.ok(exports.length, `${pkg.dir} exports nothing`);
    assert.deepEqual(
      exports.filter(name => !known.has(name.toLowerCase())),
      [],
      pkg.dir
    );
  }
  assert.equal(catalog.documentedWith.ChatError?.component, 'useChat');
});

test('a base its component does not render stops the build', () => {
  const exported = new Map([
    ['WidgetBase', { cat: 'form', mod: 'WidgetBase' }],
  ]);
  assert.throws(
    () =>
      standaloneTables(
        'Widget',
        { sourceFile: 'Widget.tsx', tables: [] },
        new Set(),
        {
          exported,
          source: () => 'export const Widget = () => <input />;',
          extract: () => assert.fail('extracted a base it cannot document'),
        }
      ),
    /Widget does not render <WidgetBase>/
  );
  const table = { path: 'WidgetBase', rows: [] };
  assert.deepEqual(
    standaloneTables(
      'Widget',
      { sourceFile: 'Widget.tsx', tables: [] },
      new Set(),
      {
        exported,
        source: () => 'export const Widget = () => <WidgetBase />;',
        extract: () => ({ tables: [table] }),
      }
    ),
    [{ table, role: 'base' }]
  );
});

test('a part that takes no props at all says so, apart from one with an inline DOM type', () => {
  const part = (component, path) =>
    components.get(component).parts.find(p => p.path === path);
  assert.equal(part('Dropdown', 'Dropdown.Divider').noProps, true);
  assert.equal(part('ContextMenu', 'ContextMenu.Divider').noProps, true);
  assert.equal(part('Navbar', 'Navbar.Divider').noProps, undefined);
});

test("the class table carries Bulma v1's classes and the 0.9 ones v1 removed (#1174)", () => {
  const { vocabulary, removed } = bulmaClasses;
  const v1 = new Set(vocabulary);
  for (const token of [
    'button',
    'has-text-centered',
    'is-128x128',
    'is-gap-0.5',
    'marginless',
  ]) {
    assert.ok(v1.has(token), `${token} is missing`);
  }
  for (const token of ['is-marginless', 'is-256x256', 'has-text-green']) {
    assert.ok(!v1.has(token), `${token} reads as a v1 class`);
  }
  assert.ok(removed.includes('is-paddingless') && removed.includes('tile'));
  assert.deepEqual(
    removed.filter(token => v1.has(token)),
    []
  );
  for (const list of [vocabulary, removed]) {
    assert.deepEqual(
      [...list].sort((a, b) => (a < b ? -1 : 1)),
      list
    );
  }
});

test('the stylesheet walk the index shares reads the classes in selectors, and only there', async () => {
  // bestax-migrate's vocabulary test reads Bulma with this walk too.
  const { stylesheetClasses } = await import(
    pathToFileURL(
      join(REPO, 'bestax-migrate', 'e2e', 'support', 'bulma-stylesheet.ts')
    ).href
  );
  const css = [
    '@charset "UTF-8";',
    '/* .commented { } */',
    '.a, .b > .c:not(.d) { background: url("x.svg"); }',
    '[data-x=".e"] .f { }',
    '.is-gap-0\\.5 { gap: 0.5rem; }',
    '@media screen and (min-width: 769px) { .g.h { color: red; } }',
    '@font-face { font-family: "x"; }',
  ].join('\n');
  assert.deepEqual([...stylesheetClasses(css)].sort(), [
    'a',
    'b',
    'c',
    'd',
    'f',
    'g',
    'h',
    'is-gap-0.5',
  ]);
});

test('the class table names what styles a class Bulma 1 lacks, and who renders a plain table tag (#1236)', async () => {
  const { byHand, ownClasses, elsewhere, vocabulary } = bulmaClasses;
  // The table parts, with the props their records list, read off those records.
  assert.deepEqual(byHand.th, {
    target: 'Table.Th',
    props: ['isAligned', 'isNarrow', 'isVcentered', 'width', 'color'],
  });
  assert.equal(byHand.td.target, 'Table.Td');
  assert.ok(!Object.hasOwn(byHand, 'div'));
  // A root class of bestax's own, and none of Bulma's.
  assert.equal(ownClasses.carousel, 'Carousel');
  // Group renders `stack` too and sorts first, but Stack is its namesake.
  assert.equal(ownClasses.stack, 'Stack');
  const v1 = new Set(vocabulary);
  assert.deepEqual(
    Object.keys(ownClasses).filter(token => v1.has(token)),
    []
  );
  for (const group of elsewhere) {
    assert.doesNotThrow(() => new RegExp(group.match), group.why);
    assert.equal(typeof group.glyph, 'boolean');
  }
  // A table part with no record stops the build, naming it.
  await assert.rejects(bulmaClassTable(new Map()), /BY_HAND names Table\.\w+/);
});

test("the bulma-classes table is bestax-migrate's own, whole", () => {
  const { roots, helpers, passthrough, precedence, wrappers } = bulmaClasses;
  assert.equal(roots.button.target, 'Button');
  assert.deepEqual(roots.button.modifiers['is-primary'].writes, [
    { prop: 'color', value: 'primary' },
  ]);
  // A family the codemod leaves as markup still says why, for the lookup.
  assert.equal(roots.dropdown.status, 'todo');
  assert.match(roots.dropdown.why, /Dropdown/);
  // And the parts that take no helpers say so.
  assert.equal(roots['navbar-dropdown'].noHelpers, true);
  assert.equal(roots.button.noHelpers, false);
  // And the ones that leave some helpers out say which, and why.
  assert.match(roots.columns.helpersLeftOut.gap, /gutter/);
  assert.deepEqual(roots.button.helpersLeftOut, {});
  // And a part that renders its class only at the top level says so.
  assert.equal(roots['menu-list'].topLevelOnly, true);
  assert.equal(roots.menu.topLevelOnly, false);
  // And a list whose items convert by where they sit says what they become.
  assert.equal(roots['menu-list'].items.target, 'Menu.Item');
  assert.equal(roots['menu-list'].items.after.target, 'Menu.List');
  assert.equal(roots.menu.items, null);
  // And a component that converts only beside one of its parts says which.
  assert.ok(roots.card.wrapsChildren.unless.includes('Card.Content'));
  assert.equal(roots.button.wrapsChildren, null);
  // And a class with its own advice for an element another root converts.
  assert.match(roots.container.onAnother, /mx="auto"/);
  assert.equal(roots.box.onAnother, null);
  assert.deepEqual(helpers['mt-4'], {
    group: 'spacing',
    write: { prop: 'mt', value: '4' },
  });
  assert.equal(wrappers.p, 'Paragraph');
  assert.ok(precedence.includes('columns'));
  // The RegExps travel as sources, and each must come back as one.
  for (const group of passthrough) {
    assert.doesNotThrow(() => new RegExp(group.match), group.why);
  }
});
