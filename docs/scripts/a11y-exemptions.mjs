/**
 * The docs site's axe exemptions (#2183), read by `a11y-scan.mjs`.
 *
 * Each entry covers one axe rule on the pages it names, in both color modes
 * unless `themes` limits it, and says why: the open `issue` that will remove
 * it, or the `reason`: axe is wrong there, the markup isn't ours, or the site
 * keeps the gap by design. A page
 * pattern is a path, or a path prefix ending in `*`. With `targets`, an
 * entry covers only those elements, written exactly as the scan prints
 * them. With `colors`, a `color-contrast` entry covers only an element whose
 * text color (`fg`), background (`bg`) or both, as axe measured them, match
 * one of its pairs, each written as a lowercase `#rrggbb`: the way to keep
 * colors by design wherever they show, when no one selector names every
 * element that shows them. A run reports a page pattern that covered nothing,
 * and the fix for a page removes that page from its entry. It reports a
 * `colors` pair that matched nothing too, and the fix removes that pair.
 *
 * @type {{ rule: string, pages: string[], targets?: string[], colors?: { fg?: string, bg?: string }[], themes?: ('light' | 'dark')[], issue?: number, reason?: string }[]}
 */
export default [
  // Contrast is unchecked on every page until #2215 settles the rest of the
  // site's colors, the homepage's hero and banner among them.
  { rule: 'color-contrast', pages: ['/*'], issue: 2215 },
  // The colors the site keeps by design, which stay exempt once #2215 lifts
  // the entry above: the footer's links and the dark scheme's blue (#2207),
  // and the code highlighting (#2208). Each pair is a color as axe measures
  // it, on a surface where it falls short.
  {
    rule: 'color-contrast',
    pages: ['/*'],
    themes: ['light'],
    colors: [{ fg: '#1e6b99', bg: '#303846' }],
    reason:
      "the footer's links, in the light scheme's primary on Infima's dark footer; the site keeps the bestax blue there, by design",
  },
  {
    rule: 'color-contrast',
    pages: ['/*'],
    themes: ['dark'],
    colors: [
      { fg: '#3590c3', bg: '#303846' }, // the footer
      { fg: '#3590c3', bg: '#242526' }, // the navbar
      { fg: '#3590c3', bg: '#262628' }, // the active sidebar item and breadcrumb
      { fg: '#3590c3', bg: '#323234' }, // linked code on its chip
      { fg: '#3590c3', bg: '#2b2b2d' }, // a table's striped row
      { fg: '#3590c3', bg: '#404042' }, // linked code on a striped row
      { fg: '#3590c3', bg: '#3a3b3c' }, // linked code in a skill example's info box
      { fg: '#3590c3', bg: '#1e2936' }, // the homepage's sections
    ],
    reason:
      "the dark scheme's primary, as text on the surfaces where it falls short; the site keeps the bestax blue there, by design",
  },
  ...[
    { theme: 'light', blocks: '#f6f8fa' },
    { theme: 'dark', blocks: '#282a36' },
  ].map(({ theme, blocks }) => ({
    rule: 'color-contrast',
    pages: ['/*'],
    themes: [theme],
    colors: [{ bg: blocks }, { bg: '#011627' }],
    reason:
      "the code highlighting: any text on the background of a code block (Prism's github theme in light, dracula in dark) or of the live editor (react-live's Night Owl); the site keeps those themes' colors as they ship, by design",
  })),
  // DocSearch's button, in the navbar of every page.
  {
    rule: 'label-content-name-mismatch',
    pages: ['/*'],
    targets: ['.DocSearch'],
    reason:
      "DocSearch's own button, whose name leaves out the shortcut it shows; the site keeps it as DocSearch ships it, by design",
  },
  // Unchecked on every page: links in the site's prose are told apart by
  // color alone until hovered, by design.
  {
    rule: 'link-in-text-block',
    pages: ['/*'],
    reason:
      "links in the site's prose, which Infima, Docusaurus's own CSS, underlines only on hover; the site keeps its link color and look, by design",
  },
  // Unchecked on the blog's pages, where every post and list shows the
  // author's social links.
  {
    rule: 'target-size',
    pages: ['/blog*'],
    reason:
      "the author's social links are the Docusaurus blog theme's own markup, which the site keeps as it ships, by design",
  },

  // The library's own open issues, showing in the live examples. Most have
  // stories exempt for them in bulma-ui's stories-a11y.test.ts too.
  // Label in name, in the examples.
  {
    rule: 'label-content-name-mismatch',
    pages: [
      '/docs/api/form/datetime/calendar',
      '/docs/api/form/datetime/dateinput',
    ],
    issue: 2209,
  },
  {
    rule: 'label-content-name-mismatch',
    pages: ['/docs/api/components/treeview', '/docs/guides/library/components'],
    reason:
      "An expanded tree item contains its group of child items, as the ARIA tree pattern has it, so axe counts the children's text as text the item shows. bulma-ui's stories-a11y.test.ts exempts the TreeView stories for the same reason.",
  },
  {
    rule: 'label-content-name-mismatch',
    pages: ['/docs/api/components/command'],
    reason:
      "A Command option's name is its label, and its description and shortcut hint describe it, so axe counts text the option shows that its name leaves out on purpose. bulma-ui's stories-a11y.test.ts exempts the Command stories for the same reason.",
  },
  // Tabs.List calls Tabs.Item's links a tab list.
  ...['aria-required-children', 'listitem'].map(rule => ({
    rule,
    pages: [
      '/docs/guides/getting-started/migration/bulma-ui-2-to-3',
      '/blog/2026/07/28/bulma-3-css-framework-ai-will-never-tell-you-about-it',
    ],
    issue: 1917,
  })),
];
