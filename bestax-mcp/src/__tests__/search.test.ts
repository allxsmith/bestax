/**
 * Ranking and near-miss suggestions.
 *
 * Both had a real bug caught by the server tests: exact-substring scoring never
 * matched "theme" against `bestax-theming` (whose description says colors, dark
 * mode and tokens but never "theme"), and a first-letter suggester answered
 * "Buton" with "Badge, Block, Box". The cases below pin the fixes.
 */
import { describe, expect, it, beforeAll } from 'vitest';

import {
  loadCatalog,
  loadComponent,
  loadSkills,
  type Catalog,
  type ComponentRecord,
  type Skill,
} from '../data.js';
import { EXTENSION_COMPONENTS } from '../../../bestax-migrate/src/sources/bulma-classes/html-assets.js';
import {
  ALIASES,
  escapeRegExp,
  searchAll,
  skillSections,
  suggest,
  usesExport,
  type HitKind,
} from '../search.js';

const ALL: HitKind[] = ['component', 'prop', 'example', 'css-var', 'skill'];

let catalog: Catalog;
let skills: Skill[];
let components: ComponentRecord[];

beforeAll(async () => {
  catalog = await loadCatalog();
  skills = await loadSkills();
  components = await Promise.all(
    ['Button', 'Navbar', 'Field', 'Columns'].map(loadComponent)
  );
});

const find = (query: string, kinds = ALL) =>
  searchAll(query, catalog, components, skills, kinds);

describe('searchAll', () => {
  it('ranks an exact component name first', () => {
    expect(find('button')[0]).toMatchObject({
      kind: 'component',
      name: 'Button',
    });
  });

  it('matches across inflection, not just substrings', () => {
    // "theme" is not a substring of "bestax-theming", and the skill's own
    // description never uses the word.
    const hits = find('theme', ['skill']);
    expect(hits.map(h => h.name)).toContain('bestax-theming');
  });

  it.each([
    ['migrate', 'bestax-migrate'],
    ['icons', 'bestax-icons'],
    ['forms', 'bestax-form'],
  ])('finds the %s skill', (query, skill) => {
    expect(find(query, ['skill']).map(h => h.name)).toContain(skill);
  });

  it('keeps a real match well clear of incidental prose matches', () => {
    // What matters is not that incidental matches score zero, but that the
    // component actually named Theme is unmistakably first.
    const hits = find('theme', ['component']);
    expect(hits[0].name).toBe('Theme');
    for (const also of hits.slice(1)) {
      expect(also.score).toBeLessThan(hits[0].score / 2);
    }
  });

  it('returns nothing for an empty query', () => {
    expect(find('   ')).toHaveLength(0);
  });

  it('honours the kind filter', () => {
    for (const hit of find('color', ['css-var'])) {
      expect(hit.kind).toBe('css-var');
    }
  });

  it('gives every hit a follow-up call', () => {
    for (const hit of find('color')) {
      expect(hit.next).toMatch(/^(get|list)_\w+\(/);
    }
  });

  it('scores a two-term query above a one-term match', () => {
    const both = find('navbar burger', ['component', 'prop']);
    expect(both.length).toBeGreaterThan(0);
    expect(both[0].score).toBeGreaterThan(0);
  });
});

// The queries a builder types when it does not know the component's name, which is
// the case search_bestax exists for. "date picker" used to put DateInput 33rd, behind
// a prop whose description mentions a date picker and every --bulma-dateinput-*
// variable (#934).
describe('ranking realistic queries', () => {
  let all: ComponentRecord[];
  beforeAll(async () => {
    all = await Promise.all(catalog.components.map(c => loadComponent(c.name)));
  });
  const top = (query: string, n = 1) =>
    searchAll(query, catalog, all, skills, ALL)
      .slice(0, n)
      .map(h => `${h.kind}:${h.name}`);

  it.each([
    ['date picker', 'DateInput'],
    ['datepicker', 'DateInput'],
    ['Date-Picker', 'DateInput'],
    ['calendar', 'Calendar'],
    ['DateCalendar', 'Calendar'],
    ['inline calendar with prices', 'Calendar'],
    ['time picker', 'TimeInput'],
    ['timepicker', 'TimeInput'],
    ['datetime picker', 'DateTimeInput'],
    ['date time picker', 'DateTimeInput'],
    ['popover', 'Popover'],
    ['dropdown menu', 'Dropdown'],
    ['select', 'Select'],
    ['toggle', 'Switch'],
    ['accordion', 'Collapses'],
    ['combobox', 'Combobox'],
    ['typeahead', 'Autocomplete'],
    ['star rating', 'Rate'],
    ['chips', 'Taginput'],
    ['drawer', 'Sidebar'],
    ['spinner', 'Loader'],
    ['snackbar', 'Toast'],
    ['file upload', 'File'],
    ['progress bar', 'Progress'],
    ['wizard', 'Steps'],
    ['button', 'Button'],
    ['loading', 'Loading'],
    ['theme', 'Theme'],
    // Described rather than named. A summary that has most of the words is
    // enough, and a prop or an example named after one of them, or after a word
    // like "that", is not (#934 review).
    ['vertical spacing between elements', 'Block'],
    ['element that animates into view', 'Reveal'],
    ['the button', 'Button'],
    ['a form with a date picker', 'DateInput'],
    // A component named outright outranks one an alias in the same query reaches.
    ['breadcrumbs with separators', 'Breadcrumb'],
    // A compound name's first part is what sets it apart, so "tree" makes
    // TreeView the subject, above its own examples, and "view" alone doesn't:
    // it put TreeView above Reveal for "element that animates into view".
    ['folder tree', 'TreeView'],
    ['segmented control for view mode', 'SegmentedControl'],
  ])('"%s" puts %s first', (query, component) => {
    expect(top(query)).toEqual([`component:${component}`]);
  });

  it.each([
    ['date picker', ['DateInput', 'DateTimeInput']],
    ['modal dialog', ['Dialog', 'Modal']],
    // The components a query names outright and the one its alias reaches, with
    // neither crowding the other out.
    ['navbar with a dropdown menu', ['Dropdown', 'Menu', 'Navbar']],
    ['modal with a calendar inside', ['Calendar', 'Modal']],
  ])(
    '"%s" puts every component it names ahead of anything else',
    (query, names) => {
      expect(top(query, names.length).sort()).toEqual(
        names.map(n => `component:${n}`)
      );
    }
  );

  it('ranks a matching component above a prop of the same name', () => {
    const hits = searchAll('popover', catalog, all, skills, ALL);
    const component = hits.findIndex(h => h.name === 'Popover');
    const prop = hits.findIndex(h => h.name === 'DateInput.popover');
    expect(prop).toBeGreaterThan(component);
  });

  it('still answers an exact prop name with that prop', () => {
    // No component is named closeOnEscape, so the bonus a component gets must not
    // lift one whose prose happens to mention it above the props themselves.
    const [first] = searchAll('closeOnEscape', catalog, all, skills, ALL);
    expect(first.kind).toBe('prop');
    expect(first.name).toMatch(/\.closeOnEscape$/);
  });

  it('lists examples that share a heading once', () => {
    // DateInput has several examples under one heading, and each was its own row,
    // with the same name and the same next call.
    const rows = searchAll(
      'month and year pickers',
      catalog,
      all,
      skills,
      ALL
    ).map(h => `${h.kind}:${h.name}`);
    expect(rows).toContain('example:DateInput: Month and Year Pickers');
    expect(new Set(rows).size).toBe(rows.length);
  });

  it('names only components that exist', () => {
    const names = new Set(catalog.components.map(c => c.name));
    for (const targets of Object.values(ALIASES)) {
      for (const name of targets) expect(names).toContain(name);
    }
  });

  // A page being ported names the extension it loads ("bulma-carousel"), and
  // found only that component's CSS variables (#1236).
  it('reaches the component for each Bulma extension bestax-migrate names one for', () => {
    for (const [extension, says] of Object.entries(EXTENSION_COMPONENTS)) {
      const named = says.match(/`([A-Z]\w*)`/)![1];
      expect({
        extension,
        reaches: ALIASES[extension.replace(/-/g, '')],
      }).toEqual({
        extension,
        reaches: expect.arrayContaining([named]),
      });
      expect(top(extension)).toEqual([`component:${named}`]);
    }
  });

  it('finds an export documented with another component, below that component', () => {
    expect(top('CarouselItem')).toEqual(['component:CarouselItem']);
    const hits = searchAll('carousel', catalog, all, skills, ALL);
    expect(hits[0].name).toBe('Carousel');
    expect(hits.find(h => h.name === 'CarouselItem')).toMatchObject({
      kind: 'component',
      detail: expect.stringContaining('documented with Carousel'),
      next: 'get_component({ name: "CarouselItem" })',
    });
    // A sub whose name repeats the query's words stays below its parent.
    const names = searchAll('navbar item', catalog, all, skills, ALL).map(
      h => h.name
    );
    expect(names.indexOf('Navbar')).toBeGreaterThanOrEqual(0);
    expect(names.indexOf('NavbarItem')).toBeGreaterThan(
      names.indexOf('Navbar')
    );
    expect(top('TreeViewItem')).toEqual(['component:TreeViewItem']);
  });

  it("leaves a base's props to the component that takes them too", () => {
    const props = searchAll('isStatic', catalog, all, skills, ['prop']).map(
      h => h.name
    );
    expect(props).toContain('Input.isStatic');
    expect(props).not.toContain('InputBase.isStatic');
  });
});

describe('searchAll over the helper props (#1273)', () => {
  let helpers: ComponentRecord[];
  beforeAll(async () => {
    helpers = [await loadComponent('useBulmaClasses')];
  });
  const find = (query: string, kinds = ALL) =>
    searchAll(query, catalog, helpers, skills, kinds);

  it('names a helper prop and the group call that lists it', () => {
    expect(find('margin top', ['prop'])[0]).toMatchObject({
      kind: 'prop',
      name: 'mt (helper prop)',
      next: 'get_helper_props({ group: "spacing" })',
    });
  });

  it('finds one by what its values do', () => {
    expect(find('screen reader only', ['prop'])[0]).toMatchObject({
      name: 'visibility (helper prop)',
      next: 'get_helper_props({ group: "layout" })',
    });
  });

  it('takes one word of three for a passing mention, and no hit', () => {
    expect(
      find('screen nothing nowhere', ['prop']).map(h => h.name)
    ).not.toContain('visibility (helper prop)');
  });

  it('takes a short name in a sentence for a word, not the prop', () => {
    // `my` is a helper prop, and "my" its whole name, worth a name's score.
    expect(find('style my button', ['prop'])).toEqual([]);
    expect(find('my', ['prop'])[0].name).toBe('my (helper prop)');
  });

  it("keeps a few of one group's props beside other kinds, and all alone", () => {
    const count = (kinds: HitKind[]) =>
      find('margin', kinds).filter(
        h => h.next === 'get_helper_props({ group: "spacing" })'
      ).length;
    expect(count(ALL)).toBe(3);
    expect(count(['prop'])).toBeGreaterThan(3);
  });
});

describe('skillSections', () => {
  const md = [
    'Intro before any heading.',
    '',
    '## First',
    'Body one.',
    '```md',
    '## not a heading, inside a fence',
    '```',
    '### Second',
    '',
    '#### Empty',
    '## Third ##',
    'Body three.',
  ].join('\n');

  it('splits at each heading outside a code fence, naming the text before the first by the document', () => {
    expect(
      skillSections('bestax-x', 'ref-id', md).map(s => [s.heading, s.text])
    ).toEqual([
      ['ref-id', 'Intro before any heading.'],
      ['First', 'Body one.\n```md\n## not a heading, inside a fence\n```'],
      ['Third', 'Body three.'],
    ]);
    expect(skillSections('bestax-x', undefined, md)[0].heading).toBe(
      'bestax-x'
    );
  });

  it('closes a fence only on a run of its own character, as long, with nothing after it', () => {
    const fenced = [
      '## Code',
      '```md',
      '```ts',
      '## inside, under an info string',
      '```',
      '````',
      '~~~~',
      '```',
      '## inside, past a tilde run and a shorter one',
      '````',
      '## After',
      'Body.',
    ].join('\n');
    expect(
      skillSections('bestax-x', undefined, fenced).map(s => s.heading)
    ).toEqual(['Code', 'After']);
  });

  it('reads backticks with a backtick after them as a code span, not a fence', () => {
    const span = '```a``` opens nothing\n## Heading\nBody.';
    expect(
      skillSections('bestax-x', undefined, span).map(s => s.heading)
    ).toEqual(['bestax-x', 'Heading']);
  });
});

describe('searchAll inside skill sections', () => {
  const sections = [
    ...skillSections(
      'bestax-x',
      'notes',
      [
        '## Extensions',
        'Keep loading **bulma-social** for brand buttons.',
        '## Unrelated',
        'Nothing about social media here, or bulma.',
      ].join('\n')
    ),
    ...skillSections('bestax-y', undefined, '## Buttons\nA button recipe.'),
  ];
  const find = (query: string, kinds = ALL) =>
    searchAll(query, catalog, components, skills, kinds, sections);

  it('finds the section holding every word, with the call that reads it', () => {
    expect(find('bulma-social', ['skill'])).toEqual([
      {
        kind: 'skill',
        name: 'bestax-x › notes › Extensions',
        detail: 'Keep loading **bulma-social** for brand buttons.',
        next: 'get_skill({ name: "bestax-x", reference: "notes" })',
        score: expect.any(Number),
      },
    ]);
    expect(find('button recipe', ['skill'])[0]).toMatchObject({
      name: 'bestax-y › Buttons',
      next: 'get_skill({ name: "bestax-y" })',
    });
  });

  it('ranks a section below the component a query names', () => {
    const hits = find('button');
    expect(hits[0]).toMatchObject({ kind: 'component', name: 'Button' });
    const section = hits.findIndex(h => h.name === 'bestax-y › Buttons');
    expect(section).toBeGreaterThan(0);
  });

  it("quotes a link's text alone, since a cut URL would be half a link", () => {
    const linked = skillSections(
      'bestax-x',
      'links',
      '## Links\nSee [the routing guide](https://bestax.io/docs/guides/routing) for bulma-social.'
    );
    expect(
      searchAll(
        'bulma-social',
        catalog,
        components,
        skills,
        ['skill'],
        linked
      )[0].detail
    ).toBe('See the routing guide for bulma-social.');
  });

  it('quotes the first line of prose when only the heading matches', () => {
    const headed = skillSections(
      'bestax-x',
      'headed',
      '## bulma-social icons\n```tsx\n<Icon />\n```\nLoad the stylesheet first.'
    );
    expect(
      searchAll(
        'bulma-social',
        catalog,
        components,
        skills,
        ['skill'],
        headed
      )[0].detail
    ).toBe('Load the stylesheet first.');
  });

  it('quotes the heading when a matching section has no prose line', () => {
    const bare = skillSections('bestax-x', 'bare', '## bulma-social\n```\n```');
    expect(
      searchAll('bulma-social', catalog, components, skills, ['skill'], bare)[0]
        .detail
    ).toBe('bulma-social');
  });

  it('returns no more than a few, however many match', () => {
    const many = Array.from({ length: 10 }, (_, i) =>
      skillSections('bestax-z', `r${i}`, `## S${i}\nbulma-social again`)
    ).flat();
    expect(
      searchAll('bulma-social', catalog, components, skills, ['skill'], many)
    ).toHaveLength(3);
  });

  it("keeps a few of one component's CSS variables beside other kinds, and all alone", () => {
    const count = (kinds: HitKind[]) =>
      searchAll('button', catalog, components, skills, kinds).filter(
        h =>
          h.kind === 'css-var' &&
          h.next === 'get_css_variables({ component: "Button" })'
      ).length;
    expect(count(ALL)).toBe(3);
    expect(count(['css-var'])).toBeGreaterThan(3);
  });
});

describe('escapeRegExp', () => {
  it('matches what it escapes literally, a backslash included', () => {
    for (const input of ['a\\b', 'a\\.b', 'Navbar.Brand', '[x](y)*+?^$|{1}']) {
      const re = new RegExp(`^${escapeRegExp(input)}$`);
      expect(re.test(input)).toBe(true);
    }
    // Unescaped, `\b` is a word boundary and `.` any character.
    expect(new RegExp(`^${escapeRegExp('a\\b')}$`).test('ab')).toBe(false);
    expect(new RegExp(`^${escapeRegExp('a.b')}$`).test('axb')).toBe(false);
  });
});

describe('usesExport', () => {
  it('finds an export by its name or its dot-path, and not inside another name', () => {
    expect(
      usesExport(
        '<CarouselItem>x</CarouselItem>',
        'CarouselItem',
        'CarouselItem'
      )
    ).toBe(true);
    expect(
      usesExport('<CarouselItems />', 'CarouselItem', 'CarouselItem')
    ).toBe(false);
    expect(
      usesExport('<Foo.CarouselItem />', 'CarouselItem', 'CarouselItem')
    ).toBe(false);
    expect(
      usesExport(
        '<Dropdown.Item>a</Dropdown.Item>',
        'DropdownItem',
        'Dropdown.Item'
      )
    ).toBe(true);
    expect(
      usesExport('<Dropdown.Items />', 'DropdownItem', 'Dropdown.Item')
    ).toBe(false);
    // The dot in a path is a dot, not any character.
    expect(usesExport('<DropdownxItem />', 'Other', 'Dropdown.Item')).toBe(
      false
    );
  });

  it('reads a backslash in a name as a backslash', () => {
    expect(usesExport('<A\\B />', 'A\\B', 'A\\B')).toBe(true);
    expect(usesExport('<AB />', 'A\\B', 'A\\B')).toBe(false);
    expect(usesExport('<A.B\\C />', 'X', 'A.B\\C')).toBe(true);
    expect(usesExport('<A.BC />', 'X', 'A.B\\C')).toBe(false);
  });
});

describe('suggest', () => {
  const names = catalogNames();
  function catalogNames() {
    // Resolved lazily inside the test body — `catalog` is set in beforeAll.
    return () => catalog.components.map(c => c.name);
  }

  it.each([
    ['Buton', 'Button'],
    ['Butonn', 'Button'],
    ['Navbr', 'Navbar'],
    ['Colums', 'Columns'],
  ])('suggests %s -> %s', (typo, expected) => {
    expect(suggest(typo, names())).toContain(expected);
  });

  it.each([
    ['DatePicker', 'DateInput'],
    ['date-picker', 'DateInput'],
    ['TimePicker', 'TimeInput'],
    ['Toggle', 'Switch'],
    ['Accordion', 'Collapses'],
  ])('suggests %s -> %s by what it is called elsewhere', (name, expected) => {
    expect(suggest(name, names())[0]).toBe(expected);
  });

  it('suggests nothing for input that resembles nothing', () => {
    expect(suggest('zzzzzzzzzzzz', names())).toHaveLength(0);
  });

  it('caps the number of suggestions', () => {
    expect(suggest('Buton', names(), 2).length).toBeLessThanOrEqual(2);
  });
});

describe('a prop a package beside the library restates', () => {
  it('answers once, from the library, and keeps a prop of its own', async () => {
    const pin = await loadComponent('PinInput');
    // A control of another package that hands its props on to PinInput.
    const copy: ComponentRecord = {
      ...pin,
      name: 'CodeInput',
      package: '@allxsmith/bestax-ai',
      parts: pin.parts.map(part => ({
        ...part,
        path: 'CodeInput',
        props: [
          ...part.props,
          {
            ...part.props[0],
            name: 'codeSource',
            description: 'Where the code was sent.',
          },
        ],
      })),
    };
    const names = (query: string) =>
      searchAll(query, catalog, [copy, pin], [], ['prop']).map(h => h.name);
    expect(names('screen reader announces one field')).toContain(
      'PinInput.label'
    );
    expect(names('screen reader announces one field')).not.toContain(
      'CodeInput.label'
    );
    expect(names('codeSource')).toContain('CodeInput.codeSource');
  });
});
