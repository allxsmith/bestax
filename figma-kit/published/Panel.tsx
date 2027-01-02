import { Panel } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type V } from 'kit';
const P = Panel as any;
const colors = [
  'default',
  ...COLORS,
  'black',
  'dark',
  'light',
  'white',
] as const;
const colorOf = (el: Element): string =>
  colors.find(c => el.closest('.panel')?.classList.contains('is-' + c)) ??
  'default';
const force = (s: string) =>
  s === 'hovered'
    ? ['hover']
    : s === 'focused'
      ? ['focus', 'focus-visible']
      : [];
/** One part alone, in the panel that gives it its colors but not its box. */
const In = ({ color, children }: any) => (
  <Panel color={val(color)} style={{ boxShadow: 'none', borderRadius: 0 }}>
    {children}
    <i hidden />
  </Panel>
);
const noop = () => {};
const Tab = ({ active, children }: any) => (
  <a href="#" className={active ? 'is-active' : undefined}>
    {children}
  </a>
);
export default kit({
  name: 'Panel',
  group: 'Components',
  sets: [
    {
      name: 'Components/Panel/Heading',
      of: P.Heading,
      root: h => h.querySelector('.panel-heading'),
      width: 360,
      description: 'The title bar of a panel.',
      axes: { color: colors },
      cols: 'color',
      render: v => (
        <In color={v.color}>
          <P.Heading>Repositories</P.Heading>
        </In>
      ),
      text: { children: ':root' },
      toVariant: (p, el) => ({ color: colorOf(el) }),
    },
    {
      name: 'Components/Panel/Tab',
      code: (v, p) => (
        <a href="#" className={v.state === 'active' ? 'is-active' : undefined}>
          {p.text('children')}
        </a>
      ),
      of: Tab,
      root: h => h.querySelector('.panel-tabs a'),
      description: 'One tab. In code it is a plain link in Panel.Tabs.',
      axes: { color: colors, state: ['default', 'focused', 'active'] },
      force: v => ({ a: force(v.state) }),
      render: v => (
        <In color={v.color}>
          <P.Tabs>
            <Tab active={v.state === 'active'}>Public</Tab>
          </P.Tabs>
        </In>
      ),
      text: { children: ':root' },
      toVariant: (p, el) => ({
        color: colorOf(el),
        state: p.active ? 'active' : 'default',
      }),
    },
    {
      name: 'Components/Panel/Block',
      code: (_v, p) => ({
        children: (
          <>
            {p.on('hasIcon') && <Panel.Icon name={p.icon('icon')} />}
            {p.text('children')}
          </>
        ),
      }),
      of: P.Block,
      root: h => h.querySelector('.panel-block'),
      width: 360,
      description: 'One row: a link, or any content with `as` set to div.',
      axes: {
        color: colors,
        state: ['default', 'hovered', 'focused', 'active'],
      },
      render: v => (
        <In color={v.color}>
          <P.Block href="#" active={v.state === 'active'}>
            <P.Icon name="book" variant="solid" />
            <span data-kit-name="text">bulma</span>
          </P.Block>
        </In>
      ),
      force: v => ({ '.panel-block': force(v.state) }),
      text: {
        children: el =>
          el.querySelector('[data-kit-name="text"]') ??
          (el.querySelector('.panel-icon') ? null : el),
      },
      show: { hasIcon: { sel: '.panel-icon', def: true } },
      swap: { icon: '.panel-icon' },
      toVariant: (p, el) => ({
        color: colorOf(el),
        state: p.active ? 'active' : 'default',
      }),
    },
    {
      name: 'Components/Panel/InputBlock',
      of: P.InputBlock,
      root: h => h.querySelector('.panel-block'),
      width: 360,
      description: 'A search field as wide as the panel.',
      axes: { state: ['default', 'hovered', 'focused'] },
      render: v => (
        <In>
          <P.InputBlock placeholder="Search repositories" />
        </In>
      ),
      force: v => ({ input: force(v.state) }),
      text: { placeholder: 'input' },
    },
    {
      name: 'Components/Panel/CheckboxBlock',
      of: P.CheckboxBlock,
      root: h => h.querySelector('.panel-block'),
      width: 360,
      description: 'A row with a checkbox.',
      axes: { checked: ['false', 'true'], state: ['default', 'hovered'] },
      render: v => (
        <In>
          <P.CheckboxBlock checked={v.checked === 'true'} onChange={noop}>
            Show archived
          </P.CheckboxBlock>
        </In>
      ),
      force: v => ({ '.panel-block': force(v.state) }),
      text: { children: ':root' },
    },
    {
      name: 'Components/Panel/ButtonBlock',
      of: P.ButtonBlock,
      root: h => h.querySelector('.panel-block'),
      width: 360,
      description: 'A row with one wide button.',
      axes: { state: ['default', 'hovered', 'focused'] },
      render: v => (
        <In>
          <P.ButtonBlock>Reset all filters</P.ButtonBlock>
        </In>
      ),
      force: v => ({ button: force(v.state) }),
      text: { children: 'button' },
    },
    {
      name: 'Components/Panel',
      of: Panel,
      width: 360,
      description:
        'A box of rows with a title. Fill the slot with the other Panel parts.',
      axes: { color: colors },
      cols: 'color',
      render: v => (
        <div>
          <Panel color={val(v.color)}>
            <P.Heading>Repositories</P.Heading>
            <P.InputBlock placeholder="Search repositories" />
            <P.Tabs>
              <Tab active>All</Tab>
              <Tab>Public</Tab>
              <Tab>Private</Tab>
            </P.Tabs>
            <P.Block href="#" active>
              <P.Icon name="book" variant="solid" />
              <span data-kit-name="text">bulma</span>
            </P.Block>
            <P.Block href="#">
              <P.Icon name="book" variant="solid" />
              <span data-kit-name="text">marksheet</span>
            </P.Block>
            <P.Block href="#">
              <P.Icon name="code-branch" variant="solid" />
              <span data-kit-name="text">jgthms.github.io</span>
            </P.Block>
            <P.ButtonBlock>Reset all filters</P.ButtonBlock>
          </Panel>
        </div>
      ),
      slots: {
        children: el => {
          const box = (
            el.matches('.panel') ? el : el.querySelector('.panel')
          ) as HTMLElement | null;
          if (box) box.style.background = 'var(--bulma-scheme-main)';
          /* a shadow needs a filled box in Figma */ return box;
        },
      },
    },
  ],
  examples: [
    {
      title: 'Filters beside a list',
      render: () => (
        <Panel color="primary">
          <P.Heading>Filters</P.Heading>
          <P.CheckboxBlock checked onChange={noop}>
            In stock
          </P.CheckboxBlock>
          <P.CheckboxBlock onChange={noop}>On sale</P.CheckboxBlock>
          <P.CheckboxBlock onChange={noop}>Free shipping</P.CheckboxBlock>
          <P.ButtonBlock>Reset all filters</P.ButtonBlock>
        </Panel>
      ),
    },
    {
      title: 'Pick a project',
      render: () => (
        <Panel>
          <P.Heading>Projects</P.Heading>
          <P.InputBlock placeholder="Search projects" />
          <P.Block href="#" active>
            <P.Icon name="folder" variant="solid" />
            <span data-kit-name="text">Website refresh</span>
          </P.Block>
          <P.Block href="#">
            <P.Icon name="folder" variant="solid" />
            <span data-kit-name="text">Mobile app</span>
          </P.Block>
          <P.Block href="#">
            <P.Icon name="folder" variant="solid" />
            <span data-kit-name="text">Spring campaign</span>
          </P.Block>
        </Panel>
      ),
    },
  ],
  docs: {
    summary:
      'A compact box that groups a title, a search field, tabs and rows to pick from.',
    anatomy: [
      [
        'heading',
        'The title bar: Panel / Heading. It takes the color of the panel.',
      ],
      ['tabs', 'A row of Panel / Tab.'],
      ['block', 'One row: Panel / Block, with an optional icon.'],
      [
        'input, checkbox and button blocks',
        'Rows with a control: Panel / InputBlock, Panel / CheckboxBlock and Panel / ButtonBlock.',
      ],
    ],
    usage: [
      'Edit the `children` slot and add, remove or duplicate the Panel parts.',
      'Keep the `color` of the heading, the tabs and the blocks the same as the color of the panel.',
      'Color shows on the heading and on the active row and tab.',
      'The panel fills the column it sits in. About 300 to 400 pixels reads well.',
    ],
    dos: [
      'Use it for filters, or to pick one thing from a list.',
      'Mark the row people are on with `active`.',
    ],
    donts: [
      "Don't put long text in a row. Use Card.",
      "Don't use more than one color of panel on a page.",
    ],
    states: [
      'A block is hovered, focused or active, the current one. focused is the ring people see when they move with the keyboard. A tab is focused or active.',
    ],
    a11y: [
      'A panel is a navigation landmark. Change `as` when it holds filters or other content.',
      'The heading is read as plain text until you give it a heading role and a level, and it does not name the panel on its own.',
      'The search field takes its name from its placeholder, so say what it searches.',
    ],
    props: [
      'color',
      'as',
      'Panel.Block.active',
      'Panel.Block.as',
      'Panel.InputBlock.placeholder',
      'Panel.CheckboxBlock.checked',
    ],
  },
});
