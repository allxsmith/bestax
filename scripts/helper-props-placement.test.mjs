/**
 * Hold what the MCP index says about where a component's helper props go to
 * what the component renders.
 *
 * A props table ends with a catch-all row, "All standard <input> attributes
 * and Bulma helper props", which reads as if both go to the one element. For
 * most components they do. For some, the helper props and `className` go on a
 * wrapper and the other attributes on the control inside it: `Checkbox` puts
 * them on its outer `<label>`, `Select` on its `.select` `<div>` (#1273).
 * Those say so with `@helperProps` on their props type, which the API pages
 * render beside the catch-all row and the index carries as a part's
 * `helperPropsNote`.
 *
 * Some go further and put the background and text helpers on the field
 * itself, since Bulma's `.input` sets its own background and font: the date
 * pickers keep the rest on their container (#1469).
 *
 * This renders every part whose catch-all takes helper props, from the built
 * package its record imports from (the library, or the charts or the AI kit
 * beside it),
 * with a margin, a background color and a data attribute, and finds
 * the element each lands on. Where they land apart, the part must have a note
 * that names the element the margin is on, the element the background is on,
 * the element the attributes are on, and only classes those elements have.
 * Where all three land together, it must have none, so a note cannot outlive
 * the markup it describes.
 *
 * It renders on the server, which runs no effects, so a part that renders
 * nothing until it opens is given what opens it in RENDER_WITH, and one that
 * cannot be opened that way is in UNRENDERED, with why. A part this cannot
 * measure and that neither names fails, so a new component is measured rather
 * than skipped. It needs the builds, and asserts them rather than skipping,
 * since Vitest exits 0 on a skip.
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'vitest';

import { API_PACKAGES } from './lib/api-packages.mjs';

const REPO = dirname(dirname(fileURLToPath(import.meta.url)));
const RECORDS = join(REPO, 'bestax-mcp', 'data', 'components');

/** The attribute that marks where the other attributes land. */
const PROBE = 'data-bestax-probe';
/** A helper prop, and the class it renders. */
const HELPER = { prop: 'mt', value: '3', className: 'mt-3' };
/** A background helper, which a field can take apart from the rest. */
const BACKGROUND = {
  prop: 'backgroundColor',
  value: 'danger',
  className: 'has-background-danger',
};

/** Parts whose props type leaves out `backgroundColor`, with why. */
const TAKES_NO_BACKGROUND = new Map([
  ['Control', 'it takes bgColor instead, and the type omits backgroundColor'],
  // The layout parts set `backgroundColor` to `never` and take bgColor.
  ...['Stack', 'Group', 'Center', 'Flex'].map(part => [
    part,
    'it takes bgColor instead, and the type forbids backgroundColor',
  ]),
  ['QRCode', 'its colors are fixed, so the type omits backgroundColor'],
  ['Composer', 'it takes bgColor instead, and the type omits backgroundColor'],
  ['FileCard', 'it takes bgColor instead, and the type omits backgroundColor'],
  ['Markdown', 'it takes bgColor instead, and the type omits backgroundColor'],
  ['ChatEntry', 'it takes bgColor instead, and the type omits backgroundColor'],
  [
    'ThinkingMark',
    'it takes bgColor instead, and the type omits backgroundColor',
  ],
]);

/** A chart's label and data, which every chart needs before it renders. */
const CHART = () => ({ label: 'A', data: [] });
/** And the keys and series of a chart that plots rows against categories. */
const ROWS_CHART = () => ({ ...CHART(), dataKey: 'x', series: [] });

/**
 * What a part needs before it renders the element its helper props go on,
 * including a required prop it can't render without.
 */
const RENDER_WITH = {
  Badge: ({ createElement }) => ({ children: createElement('span') }),
  'Command.Dialog': () => ({ defaultOpen: true, actions: [] }),
  Dialog: () => ({ isOpen: true }),
  HoverCard: ({ createElement }) => ({ trigger: createElement('button') }),
  Lightbox: () => ({ defaultOpen: true, items: [{ src: 'a.jpg', alt: 'A' }] }),
  Loading: () => ({ active: true }),
  Popover: ({ createElement }) => ({ trigger: createElement('button') }),
  Sidebar: () => ({ inline: true }),
  TableOfContents: () => ({ items: [] }),
  Toast: () => ({ inline: true }),
  TreeSelect: () => ({ data: [] }),
  Cascader: () => ({ data: [] }),
  CodeBlock: () => ({ code: 'a' }),
  QRCode: () => ({ value: 'a' }),
  FileCard: () => ({ file: { name: 'a.pdf' } }),
  Markdown: () => ({ content: 'a' }),
  ChatEntry: () => ({ sender: 'user' }),
  AreaChart: ROWS_CHART,
  BarChart: ROWS_CHART,
  ComposedChart: ROWS_CHART,
  LineChart: ROWS_CHART,
  RadarChart: ROWS_CHART,
  FunnelChart: CHART,
  PieChart: CHART,
  RadialBarChart: CHART,
  SunburstChart: CHART,
  Treemap: CHART,
  Sankey: () => ({ label: 'A', data: { nodes: [], links: [] } }),
  ScatterChart: () => ({ label: 'A', dataKey: { x: 'x', y: 'y' }, series: [] }),
  Heatmap: () => ({ ...CHART(), dataKey: { x: 'x', y: 'y', value: 'v' } }),
  CandlestickChart: () => ({
    ...CHART(),
    dataKey: { x: 'x', open: 'o', high: 'h', low: 'l', close: 'c' },
  }),
  ChoroplethChart: () => ({
    ...CHART(),
    shapes: { features: [] },
    dataKey: { region: 'r', value: 'v' },
  }),
};

/** Parts a server render cannot open, with why. */
const UNRENDERED = new Map([
  [
    'ContextMenu',
    'its menu, which takes the helper props, opens on a right-click',
  ],
  // The picker's parts read its color from the ColorPicker around them and
  // render nothing alone. Each puts both on its root <div>, as the
  // ColorPicker tests show.
  ...['Area', 'HueSlider', 'AlphaSlider', 'Swatches', 'Input'].map(part => [
    `ColorPicker.${part}`,
    'it renders only inside a ColorPicker, which holds its color',
  ]),
  // The forms package's two take a form that only a hook makes. Form puts
  // both on its <form>, and FormSubmit on the <button> its Button renders,
  // as their tests show.
  ['Form', 'it renders only with a form, which the useForm hook returns'],
  [
    'FormSubmit',
    "it renders only inside a Form, or with a form's control, both from a hook",
  ],
  // The forms package's bound controls, each of which hands its props to
  // the bestax-bulma control it binds, measured above under its own name.
  ...[
    'FormAutocomplete',
    'FormCascader',
    'FormCheckbox',
    'FormCheckboxCard',
    'FormCheckboxes',
    'FormColorInput',
    'FormColorPicker',
    'FormCombobox',
    'FormDateInput',
    'FormDateRangeInput',
    'FormDateTimeInput',
    'FormDropzone',
    'FormFile',
    'FormInput',
    'FormMultiDateInput',
    'FormNumberinput',
    'FormPasswordInput',
    'FormPinInput',
    'FormRadios',
    'FormRate',
    'FormSelect',
    'FormSlider',
    'FormSwitch',
    'FormTaginput',
    'FormTextArea',
    'FormTimeGrid',
    'FormTimeInput',
    'FormTimeRangeInput',
    'FormTreeSelect',
  ].map(bound => [
    bound,
    "it renders only inside a Form, or with a form's control, both from a hook",
  ]),
  // Whether it shows hangs on a scroll position only the browser has. It
  // puts both on its <button>, as the FloatButton tests show.
  [
    'FloatButton.BackToTop',
    'it renders nothing on the server, only once hydrated',
  ],
  // Each puts both on one element, the root <div> and the step's dialog, as
  // the Tour tests show.
  [
    'Tour',
    'it shows only after hydration, once its steps can be measured, so a ' +
      'server render has nothing',
  ],
  ['Tour.Step', 'it renders only as the current step of an open Tour'],
  // A footer's parts put both on the one element they render, a Button or
  // the progress line's <span>, as the Tour tests show.
  ...['Skip', 'Back', 'Next', 'Progress'].map(part => [
    `Tour.${part}`,
    'it renders only inside a step of an open Tour',
  ]),
]);

/** Every opening tag in some markup, with its attributes and classes. */
function openingTags(html) {
  return [...html.matchAll(/<([a-z][a-z0-9-]*)((?:\s[^>]*)?)>/g)].map(m => ({
    tag: m[1],
    attrs: m[2],
    classes: (m[2].match(/\sclass="([^"]*)"/)?.[1] ?? '').split(/\s+/),
  }));
}

/**
 * Every part of every record whose catch-all row takes the helper props, with
 * the package its record imports from.
 */
function helperParts() {
  return readdirSync(RECORDS)
    .filter(f => f.endsWith('.json'))
    .sort()
    .flatMap(f => {
      const record = JSON.parse(readFileSync(join(RECORDS, f), 'utf8'));
      return record.parts.map(part => ({ ...part, package: record.package }));
    })
    .filter(part => part.catchAll?.includes('Bulma helper props'));
}

/**
 * A package and the React it renders with, both resolved from the package's
 * own directory, so the render runs on the React the package itself imports.
 */
function loadPackage(name) {
  const pkg = API_PACKAGES.find(p => p.name === name);
  assert.ok(pkg, `${name} is in the MCP index but not in API_PACKAGES`);
  const dir = join(REPO, pkg.dir);
  assert.ok(
    existsSync(join(dir, 'dist')),
    `${pkg.dir}/dist is absent, so its components cannot be rendered. Run ` +
      `\`pnpm exec turbo run build --filter=${name}\` first, or the whole ` +
      'gate with `pnpm all`.'
  );
  const require = createRequire(join(dir, 'package.json'));
  return {
    React: require('react'),
    server: require('react-dom/server'),
    lib: require(name),
  };
}

/** Where a part's helper props and its other attributes land, as tags. */
function placement({ React, server, lib }, path, name) {
  const component = path.split('.').reduce((o, key) => o?.[key], lib);
  assert.ok(component, `${path} is in the MCP index but ${name} exports none`);
  const html = server.renderToStaticMarkup(
    React.createElement(component, {
      [HELPER.prop]: HELPER.value,
      ...(TAKES_NO_BACKGROUND.has(path)
        ? {}
        : { [BACKGROUND.prop]: BACKGROUND.value }),
      [PROBE]: '',
      ...RENDER_WITH[path]?.(React),
    })
  );
  const tags = openingTags(html);
  const helper = tags.find(t => t.classes.includes(HELPER.className));
  return {
    helper,
    // A part that renders no background class keeps it with the rest.
    background:
      tags.find(t => t.classes.includes(BACKGROUND.className)) ?? helper,
    attrs: tags.find(t => t.attrs.includes(PROBE)),
  };
}

describe('where helper props go', () => {
  const parts = helperParts();

  it('reads parts from the index', () => {
    assert.ok(parts.length > 0, `no part in ${RECORDS} takes helper props`);
  });

  it('names a part only when it says where its helper props go', () => {
    const paths = new Set(parts.map(p => p.path));
    for (const name of [
      ...Object.keys(RENDER_WITH),
      ...UNRENDERED.keys(),
      ...TAKES_NO_BACKGROUND.keys(),
    ]) {
      assert.ok(
        paths.has(name),
        `${name} is named here, but no part of that name takes helper props`
      );
    }
  });

  for (const part of parts) {
    if (UNRENDERED.has(part.path)) continue;
    it(`${part.path} says where its helper props go if not with the rest`, () => {
      const { helper, background, attrs } = placement(
        loadPackage(part.package),
        part.path,
        part.package
      );
      assert.ok(
        helper && attrs,
        `${part.path} rendered no element with ${HELPER.prop}'s class and ` +
          `the ${PROBE} attribute. Give it what it needs in RENDER_WITH, or ` +
          `name it in UNRENDERED with why.`
      );
      const note = part.helperPropsNote;
      if (helper === attrs && background === helper) {
        assert.equal(
          note,
          undefined,
          `${part.path} puts its helper props with its other attributes, ` +
            `on its <${helper.tag}>, so @helperProps on its props type says ` +
            `something it does not do: remove it.`
        );
        return;
      }
      assert.ok(
        note,
        `${part.path} puts its helper props on its <${helper.tag}>, its ` +
          `background helpers on its <${background.tag}> and its other ` +
          `attributes on its <${attrs.tag}>. Say so with @helperProps on its ` +
          `props type, then run pnpm gen.`
      );
      assert.equal(
        note.match(/`<(\w+)>`/)?.[1],
        helper.tag,
        `${part.path}'s note names another element first: ${note}`
      );
      for (const [, name] of note.matchAll(/`\.([\w-]+)`/g)) {
        assert.ok(
          helper.classes.includes(name) || background.classes.includes(name),
          `${part.path}'s note names .${name}, which neither its ` +
            `<${helper.tag}> nor its <${background.tag}> has: ${note}`
        );
      }
      assert.ok(
        note.includes(`\`<${attrs.tag}>\``),
        `${part.path}'s note does not name the <${attrs.tag}> its other ` +
          `attributes go on: ${note}`
      );
      assert.ok(
        note.includes(`\`<${background.tag}>\``),
        `${part.path}'s note does not name the <${background.tag}> its ` +
          `background helpers go on: ${note}`
      );
    });
  }
});
