import {
  FloatButton,
  IconButton,
  Button,
  Icon,
  Box,
  Title,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { kit, state, val, COLORS } from 'kit';
const colors = ['default', ...COLORS, 'dark'] as const,
  sizes = ['normal', 'small', 'medium', 'large'] as const,
  states = [
    'default',
    'hovered',
    'focused',
    'active',
    'disabled',
    'loading',
  ] as const;
const Dial = FloatButton.SpeedDial,
  Top = FloatButton.BackToTop;
// an icon drawn as an inline svg stays a drawing
const raw = (h: HTMLElement) => {
  for (const i of h.querySelectorAll('.icon'))
    if (i.querySelector('svg')) i.setAttribute('data-kit-raw', '');
};
const btn = (h: HTMLElement) => h.querySelector('.float-button');
const top = (el: Element) => el.matches('.float-button-back-to-top');
// a float button is fixed to its frame's corner, so each one gets a frame
const Room = ({ children, w = 220, h = 90 }: any) => (
  <div style={{ width: w, height: h }}>{children}</div>
);
const Page = ({ children, title, text, h = 260 }: any) => (
  <div
    data-kit-name="page"
    style={{
      position: 'relative',
      transform: 'translate(0)',
      height: h,
      overflow: 'hidden',
      borderRadius: 8,
      background: 'var(--bulma-scheme-main-bis)',
      padding: 24,
    }}
  >
    <Title as="h3" size="5">
      {title}
    </Title>
    <Paragraph>{text}</Paragraph>
    {children}
  </div>
);
export default kit({
  name: 'FloatButton',
  group: 'Components',
  sets: [
    {
      name: 'Components/FloatButton',
      code: (v, p) => (
        <FloatButton
          aria-label="New message"
          icon={p.icon('icon')}
          color={val(v.color)}
          size={v.size as 'small'}
          {...state(v.state)}
        />
      ),
      of: IconButton,
      at: '.button.float-button',
      when: (_, el) => !top(el) && !!el.querySelector('i'),
      description:
        'A round icon button that floats in a corner of the screen, for the one action a page is about.',
      axes: { color: colors, size: sizes, state: states },
      cols: 'state',
      // at the right edge a loading button grows to the left while its spinner is measured, so these two hang from the left
      render: v => (
        <Room>
          <FloatButton
            position="bottom-left"
            aria-label="New message"
            icon="pen"
            color={val(v.color)}
            size={v.size as 'small'}
            {...state(v.state)}
          />
        </Room>
      ),
      root: btn,
      swap: { icon: '.icon' },
    },
    {
      name: 'Components/FloatButton/Label',
      code: (v, p) => (
        <FloatButton
          showLabel
          aria-label={p.text('aria-label')}
          icon={p.icon('icon')}
          color={val(v.color)}
          size={v.size as 'small'}
          {...state(v.state)}
        />
      ),
      of: Button,
      at: '.button.float-button',
      when: (_, el) => !!el.querySelector(':scope > span:not(.icon)'),
      description:
        'The float button with its name printed beside the icon, `showLabel`, for touch screens where a tooltip never shows.',
      axes: { color: colors, size: sizes, state: states },
      cols: 'state',
      render: v => (
        <Room w={320}>
          <FloatButton
            showLabel
            aria-label="New message"
            icon="pen"
            color={val(v.color)}
            size={v.size as 'small'}
            {...state(v.state)}
          />
        </Room>
      ),
      root: btn,
      text: { 'aria-label': ':scope > span:not(.icon)' },
      swap: { icon: '.icon' },
    },
    {
      name: 'Components/FloatButton/BackToTop',
      code: v => <Top size={v.size as 'small'} {...state(v.state)} />,
      of: IconButton,
      at: '.button.float-button-back-to-top',
      description:
        'Takes the page back to the top. It shows once the page has scrolled down.',
      axes: { size: sizes, state: states },
      cols: 'state',
      render: v => (
        <Room>
          <Top
            position="bottom-left"
            visibilityHeight={-1}
            size={v.size as 'small'}
            {...state(v.state)}
          />
        </Room>
      ),
      root: btn,
      act: raw,
    },
    {
      name: 'Components/FloatButton/SpeedDial',
      code: v => ({ open: undefined, defaultOpen: v.open === 'true' }),
      of: Dial,
      at: '.float-button-speed-dial',
      description: 'A float button that opens a menu of a few related actions.',
      axes: {
        direction: ['up', 'down', 'left', 'right'],
        position: ['bottom-right', 'bottom-left'],
        showLabels: ['false', 'true'],
        open: ['true', 'false'],
      },
      cols: 'open',
      gap: 48,
      render: v => (
        <Room w={520} h={280}>
          <Dial
            aria-label="Create"
            icon="plus"
            color="primary"
            position={v.position as 'bottom-right'}
            direction={v.direction as 'up'}
            showLabels={v.showLabels === 'true'}
            open={v.open === 'true'}
          >
            <FloatButton aria-label="Note" icon="note-sticky" />
            <FloatButton aria-label="Task" icon="check" />
            <FloatButton aria-label="Event" icon="calendar" />
          </Dial>
        </Room>
      ),
      root: h => h.querySelector('.float-button-speed-dial'),
      slots: { children: '.float-button-actions' },
      toVariant: (p, el) => ({
        position:
          p.position?.endsWith('left') ||
          el.closest('.is-bottom-left, .is-top-left')
            ? 'bottom-left'
            : 'bottom-right',
        direction:
          ['up', 'down', 'left', 'right'].find(d =>
            el.classList.contains('is-' + d)
          ) ?? 'up',
        open: String(el.classList.contains('is-active')),
        showLabels: String(!!p.showLabels),
      }),
    },
  ],
  examples: [
    {
      title: 'The main action of a page',
      note: 'It stays in the corner while the page scrolls under it.',
      render: () => (
        <Page
          title="Inbox"
          text="Three new messages since yesterday. The oldest one waits for an answer."
        >
          <FloatButton
            aria-label="New message"
            icon="pen"
            color="primary"
            size="medium"
          />
        </Page>
      ),
    },
    {
      title: 'A speed dial, open',
      note: 'Use `showLabels` on touch screens, so every action says what it does.',
      render: () => (
        <Page
          h={360}
          title="Notes"
          text="Everything you wrote this week, newest first."
        >
          <Dial aria-label="Create" icon="plus" color="primary" showLabels open>
            <FloatButton aria-label="Note" icon="note-sticky" />
            <FloatButton aria-label="Task" icon="check" />
            <FloatButton aria-label="Event" icon="calendar" />
          </Dial>
        </Page>
      ),
    },
    {
      title: 'With its name, and back to top',
      render: () => (
        <Page
          title="Release notes"
          text="Search now matches tags as well as titles, and remembers the last filter you used."
        >
          <FloatButton
            aria-label="Give feedback"
            icon="comment"
            color="link"
            showLabel
            position="bottom-left"
          />
          <Top visibilityHeight={-1} />
        </Page>
      ),
    },
  ],
  docs: {
    summary:
      'A round button that floats in a corner of the screen, above the page, for its main action.',
    anatomy: [
      [
        'button',
        'A circle at every size. It casts a shadow, since it sits above the page.',
      ],
      ['icon', 'Swap it with `icon`.'],
      [
        'label',
        "The button's name. It shows as a tooltip on hover, or beside the icon in the Label set.",
      ],
      [
        'actions',
        'In a speed dial, a few more float buttons. Put them in the `children` slot.',
      ],
    ],
    usage: [
      'Put it in a corner, 24px from both edges. `position` sets which corner, `bottom-right` by default.',
      'Use the Label set, `showLabel`, on touch screens, where a tooltip never shows.',
      'The trigger and the actions of a speed dial are float buttons of their own. Select one inside the instance to change its color, size or icon.',
      'In a speed dial, `direction` is the way the actions run from the trigger.',
      'Put several in one corner with FloatButtons, so none covers another.',
      '`white`, `light`, `black`, `text` and `ghost` are also valid for `color`. They are not drawn here.',
    ],
    dos: [
      'Use one for the single most important action on the page.',
      'Pick an icon people know: a pen, a plus, a chat bubble.',
      'Keep a speed dial to three to five related actions.',
    ],
    donts: [
      "Don't use it for delete or other actions that can't be undone.",
      "Don't let it cover something people need, such as the last row's buttons.",
      "Don't hide the page's main navigation in a speed dial.",
    ],
    states: [
      'hovered, focused, active, disabled and loading, as on Button. A focused button swaps its shadow for the focus ring.',
      'A speed dial is open or closed, `open`.',
      'Back to top is hidden until the page has scrolled 400px, `visibilityHeight`.',
    ],
    a11y: [
      'Every button needs a name, `aria-label`, and the tooltip shows it.',
      'The tooltip is hidden from screen readers, so they hear the name once.',
      'A speed dial is a menu button. Enter and Space open it, the arrow keys move between actions and Escape closes it.',
      'Only activation opens the dial, never focus, so tabbing past it shows no menu.',
      'After back to top scrolls, focus moves to the top of the content.',
    ],
    props: [
      'aria-label',
      'icon',
      'color',
      'size',
      'showLabel',
      'position',
      'FloatButton.SpeedDial.direction',
      'FloatButton.SpeedDial.open',
      'FloatButton.SpeedDial.showLabels',
      'FloatButton.SpeedDial.children',
      'FloatButton.BackToTop.visibilityHeight',
    ],
  },
});
