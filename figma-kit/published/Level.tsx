import {
  Button,
  Box,
  Level,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
/** Lets one page show a phone layout: rules for narrow windows apply inside .kit-phone, rules for wide ones do not. */
function phone() {
  const w = window as any;
  if (w.__phone) return;
  w.__phone = 1;
  const fit = (list: string, px: number) =>
    list.split(',').some(q => {
      const min = q.match(/min-width:\s*([\d.]+)px/),
        max = q.match(/max-width:\s*([\d.]+)px/);
      return (
        /width/.test(q) && (!min || px >= +min[1]) && (!max || px <= +max[1])
      );
    });
  const split = (s: string) => {
    const o: string[] = [];
    let d = 0,
      c = '';
    for (const ch of s) {
      if (ch === '(') d++;
      if (ch === ')') d--;
      if (ch === ',' && !d) {
        o.push(c.trim());
        c = '';
      } else c += ch;
    }
    return [...o, c.trim()];
  };
  const go = (rules: CSSRuleList, f: (s: string) => string) => {
    for (const r of [...rules] as any[]) {
      if (r.selectorText)
        r.selectorText = split(r.selectorText).map(f).join(', ');
      else if (r.cssRules) go(r.cssRules, f);
    }
  };
  for (const sh of [...document.styleSheets]) {
    let n = 0;
    try {
      n = sh.cssRules.length;
    } catch {
      continue;
    }
    for (let i = n - 1; i >= 0; i--) {
      const r = sh.cssRules[i] as CSSMediaRule;
      const q = r.conditionText ?? '';
      if (!(r instanceof CSSMediaRule) || !/width/.test(q)) continue;
      const small = fit(q, 390),
        big = fit(q, 1440);
      if (small && !big) {
        const k = sh.insertRule(
          r.cssText.replace(/^@media[^{]+/, '@media all '),
          i + 1
        );
        go(
          (sh.cssRules[k] as CSSMediaRule).cssRules,
          s => `:where(.kit-phone) ${s}`
        );
      }
      if (big && !small)
        go(r.cssRules, s => {
          const m = s.match(/^(.*?)(::[\w-]+)?$/s)!;
          return `${m[1]}:where(:not(.kit-phone *))${m[2] ?? ''}`;
        });
    }
  }
}
const isPhone = (el: Element) => innerWidth < 769 || !!el.closest('.kit-phone');
const Ph = ({
  children = 'Item',
  w = 96,
  h = 40,
}: {
  children?: string;
  w?: number;
  h?: number;
}) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: h,
      width: w,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    {children}
  </div>
);
const sides = (el: Element) =>
  !!el.querySelector(':scope > .level-left, :scope > .level-right');
const plain = (p: any, el: Element) =>
  !p.bgColor && !/(^| )p[trblxy]?-/.test(el.className);
const axes = { viewport: ['desktop', 'mobile'], isMobile: ['false', 'true'] };
const width = (v: V) => (v.viewport === 'mobile' ? 342 : 760);
const toVariant = (_: any, el: Element) => ({
  viewport: isPhone(el) ? 'mobile' : 'desktop',
});
const cls = (v: V) => (v.viewport === 'mobile' ? 'kit-phone' : undefined);
const stat = (label: string, value: string) => (
  <Level.Item hasTextCentered>
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        minWidth: 90,
      }}
    >
      <p style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase' }}>
        {label}
      </p>
      <Title as="p" size="3">
        {value}
      </Title>
    </div>
  </Level.Item>
);
export default kit({
  name: 'Level',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Level/Sides',
      code: (v, p) => (
        <Level isMobile={v.isMobile === 'true'}>
          <Level.Left>{p.slot('left')}</Level.Left>
          <Level.Right>{p.slot('right')}</Level.Right>
        </Level>
      ),
      of: Level,
      axes,
      cols: 'isMobile',
      width,
      root: h => h.querySelector('.level'),
      description:
        'A row with one group of items at the left edge and one at the right, all lined up on their middles. On a phone it becomes a column, unless `isMobile` is on.',
      render: v => {
        phone();
        return (
          <div className={cls(v)}>
            <Level as="div" isMobile={v.isMobile === 'true'}>
              <Level.Left>
                <Level.Item>
                  <Ph w={88} h={40} />
                </Level.Item>
                <Level.Item>
                  <Ph w={64} h={24} />
                </Level.Item>
              </Level.Left>
              <Level.Right>
                <Level.Item>
                  <Ph w={56} h={24} />
                </Level.Item>
                <Level.Item>
                  <Ph w={72} h={32} />
                </Level.Item>
              </Level.Right>
            </Level>
          </div>
        );
      },
      slots: { left: '.level-left', right: '.level-right' },
      when: (p, el) =>
        plain(p, el) &&
        !!el.querySelector(':scope > .level-left') &&
        !!el.querySelector(':scope > .level-right') &&
        el.children.length === 2,
      toVariant,
    },
    {
      name: 'Layout/Level/Items',
      code: (v, p) => (
        <Level isMobile={v.isMobile === 'true'}>{p.slot('children')}</Level>
      ),
      of: Level,
      axes,
      cols: 'isMobile',
      width,
      root: h => h.querySelector('[data-kit-name="level"]'),
      description:
        'Items spread evenly over the row, each centered in its share. Made for a line of figures.',
      render: v => {
        phone();
        return (
          <div className={cls(v)}>
            <div data-kit-name="level">
              <Level
                data-slot=""
                data-kit-name="children"
                as="div"
                isMobile={v.isMobile === 'true'}
              >
                {[0, 1, 2].map(i => (
                  <Level.Item key={i}>
                    <Ph w={i % 2 ? 72 : 88} h={i % 2 ? 40 : 56} />
                  </Level.Item>
                ))}
              </Level>
            </div>
          </div>
        );
      },
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) => plain(p, el) && !sides(el),
      toVariant,
    },
  ],
  examples: [
    {
      title: 'A list header',
      width: 800,
      note: 'What the list is on the left, what you can do with it on the right.',
      render: () => (
        <Level as="div">
          <Level.Left>
            <Level.Item>
              <SubTitle as="p" size="5">
                <strong>Releases</strong>
              </SubTitle>
            </Level.Item>
            <Level.Item>
              <Tag>24</Tag>
            </Level.Item>
          </Level.Left>
          <Level.Right>
            <Level.Item>
              <Button>Filter</Button>
            </Level.Item>
            <Level.Item>
              <Button color="primary">New release</Button>
            </Level.Item>
          </Level.Right>
        </Level>
      ),
    },
    {
      title: 'A line of figures',
      width: 800,
      render: () => (
        <Box>
          <Level as="div">
            {stat('Visitors', '18,204')}
            {stat('Signups', '642')}
            {stat('Conversion', '3.5%')}
            {stat('Churn', '1.1%')}
          </Level>
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      'One row whose items are lined up on their middles: a left and a right side, or items spread evenly.',
    anatomy: [
      ['level', 'The row. Set it to fill the width.'],
      ['left', 'The slot at the left edge.'],
      ['right', 'The slot at the right edge.'],
      [
        'children',
        'In Items, the one slot for the whole row. Each child takes an equal share, so set what you drop in to fill.',
      ],
    ],
    usage: [
      'Use Sides for a title with actions, and Items for figures or a centered menu. In code they are one component: Level.Left and Level.Right make the sides, and Level.Item each item.',
      'Items are 12 pixels apart.',
      'Use `viewport=mobile` in phone frames. There the level stacks, and `isMobile` keeps it in a row. The items inside a side stack either way.',
    ],
    dos: [
      'Keep a level to one line of short items.',
      'Put the main action last on the right.',
    ],
    donts: ["Don't put paragraphs in a level. Use Media or Columns."],
    states: [
      'A level has no states of its own. The buttons and links in it have theirs.',
    ],
    a11y: [
      'In code it is a nav by default, which is a landmark. Keep that for a row of links, and use `as="div"` for anything else.',
      'Items that are links need an address, or the keyboard skips them.',
    ],
    props: ['isMobile', 'color', 'as'],
  },
});
