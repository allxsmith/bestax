import {
  DescriptionList,
  Box,
  Title,
  Tag,
  Link,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import type { ReactNode } from 'react';
const Item = DescriptionList.Item;
/** An item with a label column of 120 pixels, the width the kit draws. In code the longest label sets it. */
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <Item>
    <DescriptionList.Label style={{ width: 120 }}>
      {label}
    </DescriptionList.Label>
    <DescriptionList.Value>{children}</DescriptionList.Value>
  </Item>
);
const parts = (el: Element) => {
  const t = el.querySelector(':scope > dt'),
    d = el.querySelector(':scope > dd');
  if (!t || !d || el.children.length !== 2) return null;
  const r = el.getBoundingClientRect(),
    a = t.getBoundingClientRect(),
    b = d.getBoundingClientRect();
  return {
    across: b.left - a.left > 1,
    off: Math.round(b.left - r.left),
    top: parseFloat(getComputedStyle(el).borderTopWidth) > 0,
  };
};
const fits = (p: any, el: Element) => {
  const g = parts(el),
    t = el.querySelector(':scope > dt');
  return (
    !!g &&
    !t!.children.length &&
    (!g.across || g.off === 144) &&
    getComputedStyle(el).fontSize === '16px'
  );
};
const rowsOf = (el: Element) => {
  const s = getComputedStyle(el);
  return (
    s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
    s.fontSize === '16px' &&
    parseFloat(s.paddingTop) + parseFloat(s.paddingLeft) === 0
  );
};
export default kit({
  name: 'DescriptionList',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/DescriptionList/Item',
      code: (_v, p) => <Item label={p.text('label')} value={p.slot('value')} />,
      of: Item,
      when: fits,
      description: 'One label and its value.',
      width: 400,
      gap: 32,
      axes: {
        orientation: ['horizontal', 'vertical'],
        hasDividers: ['false', 'true'],
      },
      render: v => (
        <DescriptionList
          orientation={v.orientation as 'vertical'}
          hasDividers={val(v.hasDividers)}
        >
          <div hidden />
          <Item style={{ display: 'none' }} />
          <Item>
            <DescriptionList.Label
              style={
                v.orientation === 'horizontal' ? { width: 120 } : undefined
              }
            >
              <span>Order number</span>
            </DescriptionList.Label>
            <DescriptionList.Value data-kit-slot="" data-kit-name="value">
              48213
            </DescriptionList.Value>
          </Item>
        </DescriptionList>
      ),
      root: h => h.querySelector('dl')!.lastElementChild,
      text: {
        label: el => el.querySelector('dt span') ?? el.querySelector('dt'),
      },
      slots: { value: 'dd' },
      toVariant: (p, el) => {
        const g = parts(el)!;
        return {
          orientation: g.across ? 'horizontal' : 'vertical',
          hasDividers: String(g.top),
        };
      },
    },
    {
      name: 'Elements/DescriptionList',
      code: (_v, p) => ({ children: p.parts('children') }),
      of: DescriptionList,
      when: (p, el) => rowsOf(el),
      description: 'Labels and their values, one pair per row.',
      width: 400,
      gap: 40,
      expose: false,
      axes: {
        orientation: ['default', 'horizontal', 'vertical'],
        hasDividers: ['false', 'true'],
      },
      render: v => (
        <DescriptionList
          orientation={val(v.orientation)}
          hasDividers={val(v.hasDividers)}
        >
          <div
            data-kit-slot=""
            data-kit-name="children"
            className={[
              'description-list',
              v.orientation !== 'default' && 'is-' + v.orientation,
              v.hasDividers === 'true' && 'has-dividers',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{ gridColumn: '1 / -1' }}
          >
            <Row label="Plan">Team</Row>
            <Row label="Seats">12</Row>
            <Row label="Renews">March 1</Row>
          </div>
        </DescriptionList>
      ),
      slots: {
        children: el => el.querySelector(':scope > [data-kit-slot]') ?? el,
      },
      toVariant: p => ({
        orientation: p.orientation ?? 'default',
        hasDividers: String(!!p.hasDividers),
      }),
    },
  ],
  examples: [
    {
      title: 'Order details',
      width: 480,
      render: () => (
        <Box>
          <Title as="h3" size="5" mb="4">
            Order 2041
          </Title>
          <DescriptionList hasDividers>
            <Row label="Status">
              <Tag color="success" isLight>
                Shipped
              </Tag>
            </Row>
            <Row label="Placed">February 12</Row>
            <Row label="Tracking">
              <Link href="#">See where it is</Link>
            </Row>
            <Row label="Total">48.00 euros</Row>
          </DescriptionList>
        </Box>
      ),
    },
    {
      title: 'In a narrow column',
      note: 'On a phone, or with orientation at vertical, the label sits above its value.',
      render: () => (
        <DescriptionList orientation="vertical">
          <Item>
            <DescriptionList.Label>Address</DescriptionList.Label>
            <DescriptionList.Value>
              12 Quay Street, second floor
            </DescriptionList.Value>
          </Item>
          <Item>
            <DescriptionList.Label>Opening hours</DescriptionList.Label>
            <DescriptionList.Value>
              Monday to Friday, 9 to 5
            </DescriptionList.Value>
          </Item>
        </DescriptionList>
      ),
    },
    {
      title: 'Settings at a glance',
      width: 480,
      render: () => (
        <div>
          <Paragraph mb="4">Check these before you publish.</Paragraph>
          <DescriptionList>
            <Row label="Visibility">Anyone with the link</Row>
            <Row label="Comments">On</Row>
            <Row label="Language">Portuguese</Row>
          </DescriptionList>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A list of labels and values: the details of an order, a person or a setting.',
    anatomy: [
      ['DescriptionList', 'The slot that holds the items, 12 pixels apart.'],
      ['DescriptionList/Item', 'One pair.'],
      ['label', 'What the value is, in the weaker text color.'],
      ['value', 'A slot for text, a link, a tag or a date.'],
    ],
    usage: [
      'Add a row by copying an item inside the slot.',
      '`orientation` at default puts the label beside the value on a tablet or wider, and above it on a phone.',
      'Side by side, the kit gives labels 120 pixels. In code the longest label sets the column, up to 40% of the width. Resize the label layers together to match.',
      'With `hasDividers` on, the first item has no line. The others use the item with `hasDividers` on.',
      'To compare the same facts for many things, use Table.',
    ],
    dos: [
      'Keep labels to one or two words.',
      'Say so in words when a value is missing: "None used".',
    ],
    donts: [
      "Don't leave a value empty.",
      "Don't use it for a list of plain items. Use UnorderedList.",
    ],
    a11y: [
      'Each label is read before its value, in either layout.',
      'The heading above can give the list its name.',
      'It has no stop for the Tab key. Only links and buttons inside it do.',
    ],
  },
});
