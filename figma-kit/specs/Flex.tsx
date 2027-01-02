import { Box, Button, Flex, Input, Tag, Title } from '@allxsmith/bestax-bulma';
import { kit, val, type KitSet, type V } from 'kit';
const GAPS = ['default', '0', '1', '2', '3', '4', '5', '6', '7', '8'] as const;
const ALIGN: Record<string, string> = {
  start: 'flex-start',
  'self-start': 'flex-start',
  baseline: 'flex-start',
  end: 'flex-end',
  'self-end': 'flex-end',
};
const JUSTIFY: Record<string, string> = {
  'flex-start': 'default',
  start: 'default',
  left: 'default',
  end: 'flex-end',
  right: 'flex-end',
  'space-around': 'center',
  'space-evenly': 'center',
};
const Ph = ({
  children = 'Item',
  w,
  h,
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
      minHeight: h ? undefined : 32,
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
const slots = {
  children: (el: Element) => el.querySelector(':scope > [data-slot]') ?? el,
};
const plain = (p: any, el: Element) =>
  !p.bgColor &&
  !el.hasAttribute('data-slot') &&
  !/inline/.test(getComputedStyle(el).display) &&
  !/(^| )p[trblxy]?-/.test(el.className);
const gap = (p: any) =>
  (GAPS as readonly string[]).includes(String(p.gap))
    ? String(p.gap)
    : 'default';
const align = (p: any) =>
    p.alignItems ? (ALIGN[p.alignItems] ?? p.alignItems) : 'stretch',
  justify = (p: any) =>
    p.justifyContent
      ? (JUSTIFY[p.justifyContent] ?? p.justifyContent)
      : 'default';
const isCol = (p: any) => /^column/.test(p.flexDirection ?? '');
const wraps = (p: any, el: Element) => {
  let n = 1,
    x = -Infinity;
  for (const c of el.children) {
    const l = c.getBoundingClientRect().left;
    if (l <= x) n++;
    x = l;
  }
  return !isCol(p) && /^wrap/.test(p.flexWrap ?? '') && n > 1;
};
const J = ['default', 'center', 'flex-end', 'space-between'],
  A = ['stretch', 'flex-start', 'center', 'flex-end'];
const set = (
  name: string,
  s: Partial<KitSet>,
  render: KitSet['render']
): KitSet => ({
  name: 'Layout/Flex/' + name,
  of: Flex,
  cols: 'gap',
  slots,
  render: v => <div data-kit-name="flex">{render(v)}</div>,
  ...s,
});
const P = (v: V) =>
  ({ 'data-slot': '', 'data-kit-name': 'children', gap: val(v.gap) }) as any;
export default kit({
  name: 'Flex',
  group: 'Layout',
  sets: [
    set(
      'Row',
      {
        axes: { justifyContent: J, alignItems: A, gap: GAPS },
        width: 360,
        description:
          'A row with no gap and no wrapping until you ask for it. Use Group first: Flex is for what Group does not cover.',
        when: (p, el) => plain(p, el) && !isCol(p) && !wraps(p, el),
        toVariant: p => ({
          gap: gap(p),
          alignItems: align(p),
          justifyContent: justify(p),
        }),
      },
      v => {
        const s = v.alignItems === 'stretch';
        return (
          <Flex
            {...P(v)}
            alignItems={s ? undefined : (v.alignItems as 'center')}
            justifyContent={val(v.justifyContent)}
          >
            <Ph w={64} h={s ? undefined : 40} />
            <Ph w={64} h={s ? undefined : 24} />
            <Ph w={64} h={56} />
          </Flex>
        );
      }
    ),
    set(
      'Column',
      {
        axes: { alignItems: A, gap: GAPS },
        width: 240,
        description:
          'The children one under the other, with no gap until you ask for it. Use Stack first.',
        when: (p, el) => plain(p, el) && isCol(p),
        toVariant: p => ({ gap: gap(p), alignItems: align(p) }),
      },
      v => {
        const w = v.alignItems === 'stretch' ? [] : [140, 100, 180];
        return (
          <Flex
            {...P(v)}
            flexDirection="column"
            alignItems={
              v.alignItems === 'stretch'
                ? undefined
                : (v.alignItems as 'center')
            }
          >
            <Ph w={w[0]} h={32} />
            <Ph w={w[1]} h={32} />
            <Ph w={w[2]} h={32} />
          </Flex>
        );
      }
    ),
    set(
      'Wrap',
      {
        axes: { justifyContent: J.slice(0, 3), gap: GAPS },
        width: 280,
        description:
          'The row with `flexWrap`: what does not fit moves to the next line.',
        when: (p, el) => plain(p, el) && wraps(p, el),
        toVariant: p => ({
          gap: gap(p),
          justifyContent:
            justify(p) === 'space-between' ? 'default' : justify(p),
        }),
      },
      v => (
        <Flex {...P(v)} flexWrap="wrap" justifyContent={val(v.justifyContent)}>
          {[0, 1, 2, 3, 4].map(i => (
            <Ph key={i} w={72} h={32} />
          ))}
        </Flex>
      )
    ),
  ],
  examples: [
    {
      title: 'Two ends of a row',
      width: 700,
      note: '`flexDirection=row` with `justifyContent=space-between`.',
      render: () => (
        <Box>
          <Flex justifyContent="space-between" alignItems="center">
            <Title as="h3" size="5" style={{ width: 88 }}>
              Backups
            </Title>
            <Tag color="success">On</Tag>
          </Flex>
        </Box>
      ),
    },
    {
      title: 'A field that fills',
      width: 700,
      note: 'The field is set to fill, and the button keeps its own width.',
      render: () => (
        <Flex gap="2">
          <div style={{ flexGrow: 1 }}>
            <Input aria-label="Email" placeholder="you@example.com" />
          </div>
          <Button color="primary">Send invite</Button>
        </Flex>
      ),
    },
  ],
  docs: {
    summary:
      'A plain flex container, with the same settings as in CSS. For most layouts, use Group for rows and Stack for columns.',
    anatomy: [
      ['flex', 'The box. Set its width, or let it fill what it sits in.'],
      [
        'children',
        'The slot. The children follow `justifyContent` and `alignItems`.',
      ],
    ],
    usage: [
      'Use Row, Column or Wrap. In code they are `flexDirection` and `flexWrap` on one component.',
      'There is no gap until you set one. Steps 0 to 8 run from 0 to 64 pixels.',
      'With `stretch` the children are as tall as the row. Set each one to fill when you drop it in.',
      'Figma has no `space-around` or `space-evenly`. For those use `center`, and write the value in the handoff note.',
      'The reversed directions are not here. Change the order of the layers, and do the same in code.',
    ],
    dos: [
      'Use it when you need stretched children, or a row that must not wrap.',
    ],
    donts: [
      "Don't use it where Stack, Group or Center fits. Those come with the right gap.",
      "Don't put a long row in Row on a phone. It runs off the screen.",
    ],
    states: ['A flex has no states of its own.'],
    a11y: [
      'It adds nothing for a screen reader.',
      'In code, `row-reverse` and `column-reverse` change what is seen but not the reading or Tab order. Put the children in the order they should be read.',
    ],
    props: [
      'flexDirection',
      'flexWrap',
      'alignItems',
      'justifyContent',
      'gap',
      'rowGap',
      'columnGap',
    ],
  },
});
