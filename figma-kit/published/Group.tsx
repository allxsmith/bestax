import {
  Avatar,
  Box,
  Button,
  Group,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, val, type V } from 'kit';
const GAPS = ['default', '0', '1', '2', '3', '4', '5', '6', '7', '8'] as const;
const ALIGN: Record<string, string> = {
  start: 'flex-start',
  'self-start': 'flex-start',
  baseline: 'center',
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
      height: h || undefined,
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
const slot = {
  children: (el: Element) => el.querySelector(':scope > [data-slot]') ?? el,
};
const plain = (p: any, el: Element) =>
  !p.bgColor && !/(^| )p[trblxy]?-/.test(el.className);
const rows = (el: Element) =>
  new Set(
    [...el.children].map(c => {
      const r = c.getBoundingClientRect();
      return Math.round((r.top + r.height / 2) / 8);
    })
  ).size;
const gap = (p: any) =>
  (GAPS as readonly string[]).includes(String(p.gap))
    ? String(p.gap)
    : 'default';
const justify = (p: any) =>
  p.justifyContent
    ? (JUSTIFY[p.justifyContent] ?? p.justifyContent)
    : 'default';
export default kit({
  name: 'Group',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Group/Row',
      of: Group,
      axes: {
        justifyContent: ['default', 'center', 'flex-end', 'space-between'],
        alignItems: ['center', 'flex-start', 'flex-end', 'stretch'],
        gap: GAPS,
      },
      cols: 'gap',
      width: 400,
      description:
        'A row with the same space between everything in it, centered on each other. Drop buttons, tags or text in the slot.',
      render: (v: V) => {
        const s = v.alignItems === 'stretch';
        return (
          <div data-kit-name="group">
            <Group
              data-slot=""
              data-kit-name="children"
              gap={val(v.gap)}
              alignItems={v.alignItems as 'center'}
              justifyContent={val(v.justifyContent)}
            >
              <Ph w={72} h={s ? 0 : 40} />
              <Ph w={72} h={s ? 0 : 24} />
              <Ph w={72} h={56} />
            </Group>
          </div>
        );
      },
      slots: slot,
      when: (p, el) => plain(p, el) && !p.isFullwidth && rows(el) < 2,
      toVariant: p => ({
        gap: gap(p),
        justifyContent: justify(p),
        alignItems: p.alignItems
          ? (ALIGN[p.alignItems] ?? p.alignItems)
          : 'center',
      }),
    },
    {
      name: 'Layout/Group/Wrapped',
      of: Group,
      axes: { justifyContent: ['default', 'center', 'flex-end'], gap: GAPS },
      cols: 'gap',
      width: 280,
      description:
        'The row once it has run out of room: what does not fit moves to the next line. Use it for tags, filters and chips.',
      render: (v: V) => (
        <div data-kit-name="group">
          <Group
            data-slot=""
            data-kit-name="children"
            gap={val(v.gap)}
            justifyContent={val(v.justifyContent)}
          >
            {[72, 72, 72, 72, 72].map((w, i) => (
              <Ph key={i} w={w} h={32} />
            ))}
          </Group>
        </div>
      ),
      slots: slot,
      when: (p, el) => plain(p, el) && !p.isFullwidth && rows(el) > 1,
      toVariant: p => ({
        gap: gap(p),
        justifyContent: justify(p) === 'space-between' ? 'default' : justify(p),
      }),
    },
    {
      name: 'Layout/Group/Fullwidth',
      of: Group,
      axes: { gap: GAPS },
      cols: 'gap',
      width: 400,
      description:
        'The row with `isFullwidth`: every child takes an equal share of the width.',
      render: (v: V) => (
        <div data-kit-name="group">
          <Group
            data-slot=""
            data-kit-name="children"
            isFullwidth
            gap={val(v.gap)}
          >
            <Ph />
            <Ph />
          </Group>
        </div>
      ),
      slots: slot,
      when: (p, el) => plain(p, el) && p.isFullwidth,
      toVariant: p => ({ gap: gap(p) }),
    },
  ],
  examples: [
    {
      title: 'A page toolbar',
      width: 800,
      note: '`justifyContent` set to space-between pushes the title and the actions apart. The actions are a Group of their own.',
      render: () => (
        <Group justifyContent="space-between">
          <Title as="h2" size="4">
            Invoices
          </Title>
          <Group gap="1">
            <Button>Export</Button>
            <Button color="primary">New invoice</Button>
          </Group>
        </Group>
      ),
    },
    {
      title: 'People on a document',
      render: () => (
        <Group gap="2">
          <Avatar name="Mara Lind" />
          <Avatar name="Theo Park" />
          <span>Mara and Theo are editing</span>
        </Group>
      ),
    },
    {
      title: 'Tags that wrap',
      render: () => (
        <Box>
          <Group gap="1">
            {[
              'Research',
              'Design',
              'Prototype',
              'Testing',
              'Handoff',
              'Launch',
              'Review',
              'Archive',
            ].map(t => (
              <Tag key={t} color="link">
                {t}
              </Tag>
            ))}
          </Group>
        </Box>
      ),
    },
    {
      title: 'Full width',
      note: 'Two buttons that share the width of a dialog or a phone screen.',
      render: () => (
        <Group isFullwidth>
          <Button>Cancel</Button>
          <Button color="primary">Save</Button>
        </Group>
      ),
    },
  ],
  docs: {
    summary:
      'Puts its children in a row with equal space between them, lined up on their middles. The row wraps when it runs out of room.',
    anatomy: [
      ['group', 'The row. Set its width, or let it fill what it sits in.'],
      ['children', 'The slot. Everything in it is spaced by `gap`.'],
    ],
    usage: [
      'Use Row for one line, Wrapped for more than one and Fullwidth for children that share the width. In code they are one component: it wraps by itself, and Fullwidth is the `isFullwidth` prop.',
      'The default gap is 12 pixels. Steps 0 to 6 run from 0 to 48 pixels, 8 pixels at a time.',
      'With `breakpoint`, the row becomes a column on narrow screens. Use a Stack for it in the phone frame.',
    ],
    dos: [
      'Use a Group for buttons, tags, avatars and toolbars.',
      'Use `space-between` for a title on one side and actions on the other.',
    ],
    donts: [
      "Don't add margins to the children. The gap is the only space.",
      "Don't use a Group for page columns. Use Columns.",
    ],
    states: ['A group has no states of its own.'],
    a11y: [
      'It adds no role. Children are read and tabbed through in the order they are seen.',
      'A group of buttons is not announced as a group. When they belong together, give it a role and a name in code.',
      'It wraps, so a row of controls does not make a narrow page scroll sideways.',
    ],
    props: [
      'gap',
      'alignItems',
      'justifyContent',
      'flexWrap',
      'isFullwidth',
      'breakpoint',
    ],
  },
});
