import {
  Collapses,
  Collapse,
  Icon,
  Strong,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const C = Collapse as any,
  G = Collapses as any;
const Trigger = ({ children }: { children: string }) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <Icon
      name="chevron-right"
      className="collapse-trigger-icon"
      aria-hidden="true"
    />
    <Strong data-kit-raw="">{children}</Strong>
  </div>
);
const item = (title: string, body: string, more: object = {}) => (
  <C
    key={title}
    animation={false}
    bordered
    triggerClassName="p-4"
    contentClassName="p-4"
    trigger={<Trigger>{title}</Trigger>}
    {...more}
  >
    <Paragraph>{body}</Paragraph>
  </C>
);
const gone = { visibility: 'hidden' } as const;
const shop = [
  ['Shipping', 'Orders leave the warehouse within two business days.'],
  ['Returns', 'Send anything back within 30 days for a full refund.'],
  ['Warranty', 'Every product carries a one-year warranty against defects.'],
] as const;
const seam = (el: Element) =>
  !!el.parentElement?.matches('.collapses.is-seamless');
const one = (v: V) => {
  const at = v.place === 'first' ? 0 : v.place === 'last' ? 2 : 1;
  return (
    <G seamless defaultValue={null}>
      {[0, 1, 2].map(i =>
        i === at
          ? item('Shipping', shop[0][1], {
              open: v.open === 'true',
              'data-it': '',
            })
          : item('x' + i, '', { style: gone })
      )}
    </G>
  );
};
export default kit({
  name: 'Collapses',
  group: 'Components',
  sets: [
    {
      name: 'Components/Collapses/Seamless item',
      code: (v, p) => (
        <Collapses.Collapse
          defaultOpen={v.open === 'true'}
          trigger={
            p.on('hasIcon') ? (
              <>
                <Icon name={p.icon('icon')} />
                {p.text('trigger')}
              </>
            ) : (
              p.text('trigger')
            )
          }
        >
          {p.slot('children')}
        </Collapses.Collapse>
      ),
      of: Collapse,
      when: (_p, el) => seam(el),
      description:
        'One item in a seamless group. `place` rounds the outer corners and keeps the borders single. Items in a group that is not seamless are Collapse instances.',
      axes: {
        place: ['first', 'middle', 'last'],
        open: ['false', 'true'],
        state: ['default', 'focused'],
      },
      width: 480,
      render: one,
      root: h => h.querySelector('[data-it]'),
      toVariant: (_p, el) => ({
        open: String(el.classList.contains('is-active')),
        place: !el.previousElementSibling
          ? 'first'
          : !el.nextElementSibling
            ? 'last'
            : 'middle',
        state: 'default',
      }),
      force: v =>
        v.state === 'focused'
          ? { '[data-it] .collapse-trigger': ['focus', 'focus-visible'] }
          : undefined,
      text: { trigger: '.collapse-trigger strong' },
      show: { hasIcon: '.collapse-trigger-icon' },
      swap: { icon: '.collapse-trigger-icon' },
      slots: {
        children: el =>
          el.matches('.is-active')
            ? el.querySelector('.collapse-content')
            : null,
      },
      names: {
        '[data-it]': 'Seamless item',
        '.collapse-trigger': 'trigger',
        '.collapse-content': 'content',
      },
    },
    {
      name: 'Components/Collapses',
      of: Collapses,
      description:
        'An accordion: one item open at a time, or any number with `multiple`. Edit the items in the slot.',
      axes: { seamless: ['false', 'true'] },
      width: 480,
      render: v => (
        <div data-kit-name="Collapses">
          <G seamless={v.seamless === 'true'} defaultValue={0}>
            {shop.map(s => item(s[0], s[1]))}
          </G>
        </div>
      ),
      slots: {
        children: el =>
          el.matches('.collapses') ? el : el.querySelector('.collapses'),
      },
      names: { '.collapses': 'items' },
    },
  ],
  examples: [
    {
      title: 'Questions and answers',
      note: 'One answer is open at a time. Opening another closes it.',
      render: () => (
        <>
          <Title size="4">Questions</Title>
          <G defaultValue={1}>
            {[
              item(
                'Can I change my plan later?',
                'Yes, at any time. The new price starts on your next bill.'
              ),
              item(
                'Do you offer refunds?',
                'Yes, within 30 days of the first payment.'
              ),
              item(
                'Is there a free trial?',
                'Every plan starts with 14 days free.'
              ),
            ]}
          </G>
        </>
      ),
    },
    {
      title: 'Order details',
      note: '`seamless` joins the items into one block, and `multiple` lets several stay open.',
      render: () => (
        <G seamless multiple defaultValue={[0, 2]}>
          {shop.map(s => item(s[0], s[1]))}
        </G>
      ),
    },
  ],
  docs: {
    summary:
      'A group of headings that each open their own content, also known as an accordion.',
    anatomy: [
      [
        'group',
        'The `children` slot. It spaces the items 8 px apart, or joins them with `seamless`.',
      ],
      ['item', 'A Collapse: a trigger with a chevron, and its content.'],
    ],
    usage: [
      'Edit the slot to add items. Bordered Collapse instances fit a group that is not seamless, and Seamless item fits the other.',
      'In a seamless group set `place` to first, middle or last.',
      'Draw one item open, or several when the group is `multiple`.',
      'Use Tabs when people compare sections or move between them often.',
    ],
    dos: [
      'Open the item most people need first.',
      'Keep the headings short and alike in form.',
    ],
    donts: [
      "Don't put an accordion inside an accordion.",
      "Don't use one for content that everyone has to read.",
    ],
    states: [
      'Each item is open or closed. `value` and `defaultValue` name the open ones.',
      'focused draws a ring around the trigger of an item.',
      'An item that sets its own `open` stays out of the group.',
    ],
    a11y: [
      'Each trigger is a button, and a screen reader hears whether it is open.',
      'Tab moves from trigger to trigger, and Enter and Space open and close them.',
      'The triggers are not headings, so give the group a heading of its own.',
      'Closed content leaves the tab order.',
    ],
    props: [
      'multiple',
      'value',
      'defaultValue',
      'seamless',
      'children',
      'Collapses.Collapse.trigger',
      'Collapses.Collapse.bordered',
      'Collapses.Collapse.open',
    ],
  },
});
