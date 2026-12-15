/**
 * The Templates page's filter chips, built from the gallery's data (the
 * `bestax-templates` plugin's, plugins/templates.js): Featured, each kind of
 * site a template is, Multi-page and Dark mode, each shown only while a
 * template has it. Labels and descriptions come from templates/taxonomy.json,
 * so a new kind gets its chip with no edit here.
 *
 * Plain functions with no imports, so docs/scripts/templates-page.test.mjs
 * reads them as they are.
 */

/**
 * The swatch colors, given to the chips in order. A swatch is the only place
 * a chip's color shows, so each has the 3:1 contrast WCAG asks of a graphic
 * against every background it sits on (SWATCH_BACKGROUNDS), which the test
 * checks.
 */
export const PALETTE = [
  '#e64980',
  '#1c7ed6',
  '#0c8599',
  '#845ef7',
  '#5c7cfa',
  '#e8590c',
  '#c77700',
  '#be4bdb',
  '#f03e3e',
  '#2f9e44',
  '#868e96',
];

/** Infima's light background, and its dark background and surface. */
export const SWATCH_BACKGROUNDS = ['#ffffff', '#1b1b1d', '#242526'];

/** The kind a template is, without its subkind. */
const kindOf = template => template.kind.split('/')[0];

/** One value of a facet in the taxonomy, or undefined. */
const facetValue = (taxonomy, facet, value) =>
  taxonomy.facets
    .find(item => item.id === facet)
    ?.values.find(item => item.id === value);

/**
 * The chips, in the order the page shows them, each `{ id, label,
 * description, color, test }`, where `test(template)` says whether a
 * template has it. A chip no template has is left out.
 */
export function buildChips(taxonomy, templates) {
  const multiPage = facetValue(taxonomy, 'pages', 'multi-page');
  const chips = [
    {
      id: 'featured',
      label: 'Featured',
      description: 'Our picks to start from.',
      test: template => template.featured,
    },
    ...taxonomy.kinds.map(kind => ({
      id: kind.id,
      label: kind.label,
      description: kind.description,
      test: template => kindOf(template) === kind.id,
    })),
    {
      id: 'multi-page',
      label: multiPage?.label ?? 'Multi-page',
      description: multiPage?.description ?? 'More than one page.',
      test: template => template.facets.pages?.includes('multi-page'),
    },
    {
      id: 'dark-mode',
      label: 'Dark mode',
      description: 'Has a dark scheme, on its own or beside a light one.',
      test: template =>
        ['dark', 'both'].some(scheme =>
          template.facets.scheme?.includes(scheme)
        ),
    },
  ];
  return chips
    .filter(chip => templates.some(chip.test))
    .map((chip, i) => ({ ...chip, color: PALETTE[i % PALETTE.length] }));
}

/**
 * The templates matching a search over title, description, author and
 * tags, and the picked chips: any of them (OR) or all of them (AND).
 */
export function filterTemplates(templates, chips, { picked, operator, name }) {
  const query = name.trim().toLowerCase();
  const tests = chips.filter(chip => picked.includes(chip.id));
  return templates.filter(template => {
    if (
      query &&
      ![
        template.title,
        template.description,
        template.origin.author.name,
        ...template.tags,
      ].some(text => text.toLowerCase().includes(query))
    ) {
      return false;
    }
    if (tests.length === 0) return true;
    return operator === 'AND'
      ? tests.every(chip => chip.test(template))
      : tests.some(chip => chip.test(template));
  });
}
