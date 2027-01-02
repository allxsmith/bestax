import {
  Collapse,
  Card,
  Icon,
  Strong,
  Paragraph,
  Span,
  Title,
  Checkbox,
  Input,
  Field,
} from '@allxsmith/bestax-bulma';
import { kit, type V } from 'kit';
const C = Collapse as any;
const Trigger = ({
  children,
  icon = 'chevron-right',
}: {
  children: string;
  icon?: string;
}) => (
  <div style={{ display: 'flex', alignItems: 'center' }}>
    <Icon name={icon} className="collapse-trigger-icon" aria-hidden="true" />
    <Strong data-kit-raw="">{children}</Strong>
  </div>
);
const pad = (v: V) =>
  v.bordered === 'true'
    ? { triggerClassName: 'p-4', contentClassName: 'p-4' }
    : { contentClassName: 'py-2' };
const name = (el: Element) => el.querySelector('.collapse-trigger strong');
export default kit({
  name: 'Collapse',
  group: 'Components',
  sets: [
    {
      name: 'Components/Collapse',
      code: (v, p) => ({
        open: undefined,
        defaultOpen: v.open === 'true',
        trigger: p.on('hasIcon') ? (
          <>
            <Icon name={p.icon('icon')} />
            {p.text('trigger')}
          </>
        ) : (
          p.text('trigger')
        ),
      }),
      of: Collapse,
      when: (_p, el) =>
        !el.matches('.card') &&
        !!name(el) &&
        !el.parentElement?.matches('.is-seamless'),
      description: 'A heading that opens and closes the content under it.',
      axes: {
        bordered: ['false', 'true'],
        position: ['top', 'bottom'],
        open: ['false', 'true'],
        state: ['default', 'focused'],
      },
      width: 400,
      render: v => (
        <C
          animation={false}
          open={v.open === 'true'}
          bordered={v.bordered === 'true'}
          position={v.position}
          {...pad(v)}
          trigger={<Trigger>Delivery notes</Trigger>}
        >
          <Paragraph>
            Leave the parcel with a neighbor if nobody answers the door.
          </Paragraph>
        </C>
      ),
      toVariant: (_p, el) => ({
        open: String(el.classList.contains('is-active')),
        bordered: String(el.classList.contains('is-bordered')),
        position: el.firstElementChild?.matches('.collapse-trigger')
          ? 'top'
          : 'bottom',
        state: 'default',
      }),
      force: v =>
        v.state === 'focused'
          ? { '.collapse-trigger': ['focus', 'focus-visible'] }
          : undefined,
      text: { trigger: name },
      show: { hasIcon: '.collapse-trigger-icon' },
      swap: { icon: '.collapse-trigger-icon' },
      slots: {
        children: el =>
          el.matches('.is-active')
            ? el.querySelector('.collapse-content')
            : null,
      },
      names: { '.collapse-trigger': 'trigger', '.collapse-content': 'content' },
    },
  ],
  examples: [
    {
      title: 'More options',
      note: 'Settings most people skip stay closed, and one press away.',
      render: () => (
        <>
          <Title size="5">Export report</Title>
          <Field label="File name">
            <Input defaultValue="sales-october" />
          </Field>
          <C
            animation={false}
            open
            contentClassName="py-2"
            trigger={<Trigger>More options</Trigger>}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Checkbox defaultChecked>Include totals</Checkbox>
              <Checkbox>Include hidden columns</Checkbox>
            </div>
          </C>
        </>
      ),
    },
    {
      title: 'Bordered',
      note: 'A border keeps the heading and its content together on a busy page.',
      render: () => (
        <>
          <C
            animation={false}
            open
            bordered
            triggerClassName="p-4"
            contentClassName="p-4"
            trigger={<Trigger>What is included</Trigger>}
          >
            <Paragraph>
              Setup, two training calls and a year of updates.
            </Paragraph>
          </C>
          <C
            animation={false}
            bordered
            triggerClassName="p-4"
            contentClassName="p-4"
            trigger={<Trigger>What costs extra</Trigger>}
          >
            <Paragraph>On-site visits.</Paragraph>
          </C>
        </>
      ),
    },
    {
      title: 'As a card',
      note: 'With the card class, a Card header is the trigger. The arrow is part of it.',
      render: () => (
        <C
          animation={false}
          className="card"
          open
          trigger={
            <Card.Header>
              <Card.Header.Title>Team</Card.Header.Title>
              <Span display="flex" alignItems="center" px="4" py="3">
                <Icon name="angle-up" />
              </Span>
            </Card.Header>
          }
        >
          <Card.Content>
            <Paragraph>Six people can edit this project.</Paragraph>
          </Card.Content>
        </C>
      ),
    },
  ],
  docs: {
    summary: 'A heading that opens and closes the content under it.',
    anatomy: [
      ['trigger', 'The whole heading row. All of it takes the click.'],
      [
        'icon',
        'A chevron that turns when the content opens. Turn it off with `hasIcon`.',
      ],
      ['content', 'The `children` slot, shown while open.'],
      [
        'border',
        'Optional, with `bordered`. A line then splits the trigger from the content.',
      ],
    ],
    usage: [
      'Use `open` to draw either state. In code the component keeps its own state.',
      '`position` bottom puts the trigger under the content, as in Show less.',
      'For several in a row use Collapses, which can keep one open at a time.',
      '`animation` only changes how it opens: fade, slide or none.',
      'The trigger can hold any text or layout, such as a Card header.',
    ],
    dos: [
      'Name what opens: Delivery notes, not Click here.',
      'Keep it closed when most people can do without the content.',
    ],
    donts: [
      "Don't put a button, a link or a field in the trigger. It is already a button.",
      "Don't hide an error or a required field inside a closed one.",
    ],
    states: [
      'open and closed are the `open` prop.',
      'focused shows when someone reaches the trigger with the keyboard.',
      'There is no hover color. The pointer changes to a hand.',
    ],
    a11y: [
      'The trigger is a button to a screen reader, which also hears whether it is open.',
      'Enter and Space open and close it.',
      'Closed content leaves the tab order, so its links and fields cannot take focus.',
      'With reduced motion on, it opens and closes at once.',
    ],
    props: [
      'open',
      'defaultOpen',
      'trigger',
      'position',
      'bordered',
      'animation',
      'children',
    ],
  },
});
