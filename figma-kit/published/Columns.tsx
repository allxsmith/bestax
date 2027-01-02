import {
  Box,
  Button,
  Card,
  Column,
  Columns,
  Content,
  Menu,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, val, type V } from 'kit';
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
const GAPS = ['default', '0', '1', '2', '3', '4', '5', '6', '7', '8'];
const ROW = 1344;
const gapPx = (v: V) => (v.gap === 'default' ? 24 : +v.gap * 8);
const Ph = ({
  children = 'Column',
  h = 96,
}: {
  children?: string;
  h?: number;
}) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: h,
      border: '1px dashed var(--bulma-border)',
      borderRadius: 6,
      fontSize: 12,
      color: 'var(--bulma-text-weak)',
    }}
  >
    {children}
  </div>
);
/** A number is the share of a column with a size, null is a column that fills what is left. */
const SPLIT: Record<string, (number | null)[]> = {
  halves: [null, null],
  thirds: [null, null, null],
  quarters: [null, null, null, null],
  'quarter-auto': [1 / 4, null],
  'auto-quarter': [null, 1 / 4],
  'third-auto': [1 / 3, null],
  'auto-third': [null, 1 / 3],
  'quarter-auto-quarter': [1 / 4, null, 1 / 4],
};
const colPx = (f: number, v: V) =>
  Math.round((f * (ROW + gapPx(v)) - gapPx(v)) * 100) / 100;
const cols = (el: Element) =>
  [...el.children].filter(c => getComputedStyle(c).display !== 'none');
const pad = (el: Element) => {
  const c = el.querySelector(':scope > .column');
  return c ? parseFloat(getComputedStyle(c).paddingTop) : 0;
};
const lines = (el: Element) => {
  let n = 1,
    x = -Infinity;
  for (const c of cols(el)) {
    const l = c.getBoundingClientRect().left;
    if (l <= x) n++;
    x = l;
  }
  return n;
};
const base = (p: any, el: Element) =>
  !p.bgColor &&
  !el.hasAttribute('data-slot') &&
  cols(el).length > 0 &&
  cols(el).every(c => c.classList.contains('column'));
const gapOf = (_: any, el: Element) => {
  const g = String(Math.round(pad(el) / 4));
  return g === '3' ? 'default' : g;
};
/** Which split an element on the page has, by the widths it ended up with. Columns with a size must have the width the kit draws. */
const splitOf = (el: Element) => {
  const c = cols(el),
    p = pad(el),
    w = c.map(x => x.getBoundingClientRect().width - 2 * p),
    max = Math.max(...w);
  if (
    c.some(x => parseFloat(getComputedStyle(x).marginInlineStart)) ||
    lines(el) > 1
  )
    return;
  const even = w.every(x => Math.abs(x - w[0]) < 1);
  if (even) return { 2: 'halves', 3: 'thirds', 4: 'quarters' }[c.length as 2];
  return Object.entries(SPLIT).find(
    ([, s]) =>
      s.length === w.length &&
      s.some(Boolean) &&
      s.every((f, i) =>
        f ? Math.abs(w[i] - (f * (ROW + 2 * p) - 2 * p)) < 1 : w[i] === max
      )
  )?.[0];
};
const row = (p: any, el: Element) => !isPhone(el) || p.isMobile;
const inset = (el: Element) => {
  const p = pad(el);
  return [p, p, p, p] as [number, number, number, number];
};
const axisOf = (p: any, el: Element) => ({
  gap: gapOf(p, el),
  isVCentered: String(!!p.isVCentered),
});
export default kit({
  name: 'Columns',
  group: 'Columns',
  sets: [
    {
      name: 'Columns/Columns/Split',
      code: (v, p) => (
        <Columns isVCentered={v.isVCentered === 'true'} gap={val(v.gap) as '3'}>
          {SPLIT[v.split].map((f, i) => (
            <Column
              key={i}
              size={f ? (f < 0.3 ? 'one-quarter' : 'one-third') : undefined}
            >
              {p.slot('column' + (i + 1))}
            </Column>
          ))}
        </Columns>
      ),
      of: Columns,
      axes: {
        split: Object.keys(SPLIT),
        isVCentered: ['false', 'true'],
        gap: GAPS,
      },
      cols: 'split',
      width: ROW,
      inset,
      description:
        'A row of columns in one of the common splits. Drop content in the columns; the ones without a size share what is left.',
      render: v => (
        <Columns
          isVCentered={v.isVCentered === 'true'}
          style={{ margin: 0, gap: gapPx(v) }}
        >
          {SPLIT[v.split].map((f, i) => (
            <Column
              key={i}
              data-kit-raw=""
              style={{
                padding: 0,
                ...(f ? { flex: 'none', width: colPx(f, v) } : {}),
              }}
            >
              <Ph h={v.isVCentered === 'true' && i % 2 ? 48 : 96} />
            </Column>
          ))}
        </Columns>
      ),
      slots: Object.fromEntries(
        [1, 2, 3, 4].map(i => [
          'column' + i,
          `:scope > .column:nth-child(${i})`,
        ])
      ),
      when: (p, el) =>
        base(p, el) && row(p, el) && !p.isCentered && !!splitOf(el),
      toVariant: (p, el) => ({ split: splitOf(el) ?? '', ...axisOf(p, el) }),
    },
    {
      name: 'Columns/Columns/Custom',
      code: v => ({ gap: val(v.gap) }),
      of: Columns,
      axes: {
        isMultiline: ['false', 'true'],
        isCentered: ['false', 'true'],
        isVCentered: ['false', 'true'],
        gap: GAPS,
      },
      cols: 'gap',
      width: ROW,
      inset,
      description:
        'A row with one slot for Column instances, for any other split. With `isMultiline`, columns that do not fit move to the next line.',
      render: v => {
        const many = v.isMultiline === 'true',
          fixed = many || v.isCentered === 'true',
          w = colPx(v.isCentered === 'true' && !many ? 1 / 4 : 1 / 3, v),
          n = many
            ? v.isCentered === 'true'
              ? 5
              : 6
            : v.isCentered === 'true'
              ? 2
              : 3;
        return (
          <div data-kit-name="columns">
            <Columns
              data-slot=""
              data-kit-name="children"
              isMultiline={many}
              isCentered={v.isCentered === 'true'}
              isVCentered={v.isVCentered === 'true'}
              style={{ margin: 0, gap: gapPx(v) }}
            >
              {Array.from({ length: n }, (_, i) => (
                <Column
                  key={i}
                  size={
                    !fixed
                      ? undefined
                      : v.isCentered === 'true' && !many
                        ? 'one-quarter'
                        : 'one-third'
                  }
                  style={{
                    padding: 0,
                    ...(fixed ? { flex: 'none', width: Math.floor(w) } : {}),
                  }}
                >
                  <Ph
                    h={v.isVCentered === 'true' && i % 2 && !many ? 48 : 96}
                  />
                </Column>
              ))}
            </Columns>
          </div>
        );
      },
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) =>
        base(p, el) && row(p, el) && (!!p.isCentered || !splitOf(el)),
      toVariant: (p, el) => ({
        ...axisOf(p, el),
        isCentered: String(!!p.isCentered),
        isMultiline: String(lines(el) > 1),
      }),
    },
    {
      name: 'Columns/Columns/Mobile',
      code: (v, p) => (
        <Columns gap={val(v.gap) as '3'}>{p.slot('children')}</Columns>
      ),
      of: Columns,
      axes: { gap: GAPS },
      cols: 'gap',
      width: 342,
      inset,
      description: 'The same row on a phone, where the columns stack.',
      render: v => {
        phone();
        return (
          <div className="kit-phone">
            <div data-kit-name="columns">
              <Columns
                data-slot=""
                data-kit-name="children"
                style={{
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: gapPx(v),
                }}
              >
                {[0, 1].map(i => (
                  <Column key={i} style={{ padding: 0 }}>
                    <Ph />
                  </Column>
                ))}
              </Columns>
            </div>
          </div>
        );
      },
      root: h => h.querySelector('[data-kit-name="columns"]'),
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) => base(p, el) && !row(p, el),
      toVariant: (p, el) => ({ gap: gapOf(p, el) }),
    },
  ],
  examples: [
    {
      title: 'Three features',
      width: 1000,
      note: 'split=thirds. The columns have no size, so they share the row.',
      render: () => (
        <Columns>
          {[
            [
              'Shared calendars',
              'Everyone sees the same dates, in their own time zone.',
            ],
            ['Weekly digest', 'One message on Monday with what changed.'],
            [
              'Guest access',
              'Invite a client to one project and nothing else.',
            ],
          ].map(([t, d]) => (
            <Column key={t}>
              <Title as="h3" size="5">
                {t}
              </Title>
              <p>{d}</p>
            </Column>
          ))}
        </Columns>
      ),
    },
    {
      title: 'A sidebar and a page',
      width: 1000,
      note: 'A column of one-quarter, and one that fills. In a row of 1344 pixels this is split=quarter-auto.',
      render: () => (
        <Columns>
          <Column size="one-quarter">
            <Menu>
              <Menu.Label>Settings</Menu.Label>
              <Menu.List>
                <Menu.Item active>Profile</Menu.Item>
                <Menu.Item>Billing</Menu.Item>
                <Menu.Item>Members</Menu.Item>
              </Menu.List>
            </Menu>
          </Column>
          <Column>
            <Title as="h2" size="4">
              Profile
            </Title>
            <Content>
              <p>Your name and photo are shown to everyone in the workspace.</p>
            </Content>
            <Button color="primary">Edit profile</Button>
          </Column>
        </Columns>
      ),
    },
    {
      title: 'Text beside a picture',
      width: 1000,
      note: 'split=halves with isVCentered lines the two up on their middles.',
      render: () => (
        <Columns isVCentered>
          <Column>
            <Title size="3">See the whole quarter</Title>
            <SubTitle size="5">
              Every project on one timeline, with the dates that moved marked.
            </SubTitle>
          </Column>
          <Column>
            <div
              data-kit-name="image"
              style={{
                height: 220,
                borderRadius: 6,
                background: 'var(--bulma-background-active)',
              }}
            />
          </Column>
        </Columns>
      ),
    },
    {
      title: 'More than one line',
      width: 1000,
      note: 'Columns/Custom with isMultiline holds six Column instances of one-third.',
      render: () => (
        <Columns isMultiline>
          {['Research', 'Design', 'Build', 'Test', 'Release', 'Review'].map(
            t => (
              <Column key={t} size="one-third">
                <Box>{t}</Box>
              </Column>
            )
          )}
        </Columns>
      ),
    },
  ],
  docs: {
    summary:
      'Lays content out in columns that sit side by side on a wide page and stack on a phone.',
    anatomy: [
      ['columns', 'The row. Set it to fill the width of the section.'],
      ['column1 to column4', 'In Split, one slot per column.'],
      ['children', 'In Custom and Mobile, the one slot for Column instances.'],
    ],
    usage: [
      'Start with Split: halves, thirds, quarters, or a column of a quarter or a third next to one that fills.',
      'For any other split use Custom, and drop Column instances in it with the sizes you need.',
      'Sized columns have the width they get in a row of 1344 pixels, the inside of a Section or Container on a 1440 page. Change the width by hand in a narrower row.',
      'The gap is 24 pixels by default. Steps 0 to 8 run from 0 to 64 pixels, 8 pixels at a time. `isGapless` in code is step 0.',
      'Use Mobile in phone frames. With `isMobile` in code the columns stay side by side there.',
      'The row here is the content box. The code gets the same place on the page with a negative margin and padding.',
    ],
    dos: [
      'Put columns in reading order, left to right.',
      'Use the same gap for every row on a page.',
    ],
    donts: [
      "Don't use columns for a row of buttons or tags. Use Group.",
      "Don't keep four columns side by side on a phone.",
    ],
    states: ['Columns have no states of their own.'],
    a11y: [
      'They render as plain divs, which add nothing for a screen reader.',
      'Columns are read, and tabbed through, in the order they are written.',
      'Below tablet the columns stack, so nothing runs off a narrow screen. With `isMobile` they do not: keep that for a row that fits in 320 pixels.',
    ],
    props: [
      'gap',
      'isVCentered',
      'isCentered',
      'isMultiline',
      'isGapless',
      'isMobile',
      'isDesktop',
    ],
  },
});
