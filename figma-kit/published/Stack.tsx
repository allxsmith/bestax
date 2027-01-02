import {
  Box,
  Button,
  Divider,
  Field,
  Input,
  Notification,
  Stack,
  Tag,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const GAPS = ['default', '0', '1', '2', '3', '4', '5', '6', '7', '8'] as const;
const ALIGN: Record<string, string> = {
  start: 'flex-start',
  'self-start': 'flex-start',
  baseline: 'flex-start',
  end: 'flex-end',
  'self-end': 'flex-end',
};
const Ph = ({ children, w }: { children: string; w?: number }) => (
  <div
    data-kit-name="placeholder"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: 40,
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
export default kit({
  name: 'Stack',
  group: 'Layout',
  sets: [
    {
      name: 'Layout/Stack',
      of: Stack,
      axes: {
        alignItems: ['stretch', 'flex-start', 'center', 'flex-end'],
        gap: GAPS,
      },
      cols: 'gap',
      width: 280,
      description:
        'A column with the same space between everything in it. Drop blocks in the slot and pick the gap.',
      render: v => {
        const w = v.alignItems === 'stretch' ? [] : [160, 120, 200];
        return (
          <div data-kit-name="stack">
            <Stack
              data-slot=""
              data-kit-name="children"
              gap={val(v.gap)}
              alignItems={
                v.alignItems === 'stretch'
                  ? undefined
                  : (v.alignItems as 'center')
              }
            >
              <Ph w={w[0]}>Item</Ph>
              <Ph w={w[1]}>Item</Ph>
              <Ph w={w[2]}>Item</Ph>
            </Stack>
          </div>
        );
      },
      slots: { children: el => el.querySelector(':scope > [data-slot]') ?? el },
      when: (p, el) => !p.bgColor && !/(^| )p[trblxy]?-/.test(el.className),
      toVariant: p => ({
        gap: (GAPS as readonly string[]).includes(String(p.gap))
          ? String(p.gap)
          : 'default',
        alignItems: p.alignItems
          ? (ALIGN[p.alignItems] ?? p.alignItems)
          : 'stretch',
      }),
    },
  ],
  examples: [
    {
      title: 'A settings form',
      note: 'The default gap, which is the space Bulma puts between blocks.',
      render: () => (
        <Stack>
          <Notification color="info" isLight>
            Your trial ends on 31 January.
          </Notification>
          <Field label="Workspace name">
            <Input placeholder="Design team" />
          </Field>
          <Field label="Billing email">
            <Input placeholder="billing@example.com" />
          </Field>
          <Button color="primary">Save changes</Button>
        </Stack>
      ),
    },
    {
      title: 'A list with dividers',
      note: '`gap` is 3, which is 24 pixels.',
      render: () => (
        <Stack gap="3">
          <p>Profile</p>
          <Divider />
          <p>Billing</p>
          <Divider />
          <p>Notifications</p>
        </Stack>
      ),
    },
    {
      title: 'Aligned to the start',
      note: 'With `alignItems` set to flex-start, each item keeps its own width.',
      render: () => (
        <Stack gap="2" alignItems="flex-start">
          <Tag color="success">Live</Tag>
          <p>Deployed 12 minutes ago</p>
          <Button>View site</Button>
        </Stack>
      ),
    },
  ],
  docs: {
    summary:
      'Puts its children in a column with equal space between them, and removes the margins they would bring along.',
    anatomy: [
      ['stack', 'The column. Set its width, or let it fill what it sits in.'],
      ['children', 'The slot. Everything in it is spaced by `gap`.'],
    ],
    usage: [
      'The default gap is 24 pixels, the space between Bulma blocks. Steps 0 to 8 run from 0 to 64 pixels, 8 pixels at a time up to step 6.',
      'Code also takes half steps, such as 1.5. Use the nearest whole step here and write the half step in the handoff note.',
      'With `stretch` the children fill the width. Set each child to fill when you drop it in.',
      '`justifyContent` only shows when the stack is taller than what it holds. Use Flex for that.',
    ],
    dos: [
      'Use one Stack for a form, a card body or a list of blocks, so the spacing stays even.',
      'Nest a Stack with a smaller gap inside one with a larger gap to group things.',
    ],
    donts: [
      "Don't add margins to the children. The gap is the only space.",
      "Don't use a Stack for a row. Use Group.",
    ],
    states: ['A stack has no states of its own.'],
    a11y: [
      'It adds no role. Children are read and tabbed through from top to bottom, as they are seen.',
      'In code, `as="ul"` with list items is announced as a list with its count.',
    ],
    props: ['gap', 'alignItems', 'justifyContent', 'as'],
  },
});
