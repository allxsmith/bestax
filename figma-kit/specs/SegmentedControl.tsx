import { SegmentedControl, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, type V } from 'kit';
const Seg = SegmentedControl.Segment as any;
const fills = [
  'link',
  'primary',
  'info',
  'success',
  'warning',
  'danger',
] as const;
const gone = { visibility: 'hidden' } as const;
// The icon's margins are written as they are without a label, with the rest of the space as a gap, so hiding the label leaves a square segment.
// A segment's corners depend on its place in the row, so it is drawn inside a whole row whose other segments are hidden.
const one = (v: V) => {
  const on = v.color !== 'unchecked';
  const at = v.position === 'first' ? 0 : v.position === 'last' ? 2 : 1;
  return (
    <SegmentedControl
      aria-label="View"
      color={on ? val(v.color) : 'link'}
      size={v.size === 'normal' ? undefined : val(v.size)}
      defaultValue={on ? 's' : 'none'}
    >
      {[0, 1, 2].map(i =>
        i === at ? (
          <Seg
            key={i}
            value="s"
            data-seg=""
            isHovered={v.state === 'hovered' || undefined}
            isFocused={v.state === 'focused' || undefined}
            isDisabled={v.state === 'disabled' || undefined}
            style={{
              gap: 'calc(.75 * var(--bulma-button-padding-horizontal))',
            }}
          >
            <Icon
              name="list"
              style={{
                marginInline:
                  'calc(-.5 * var(--bulma-button-padding-horizontal))',
              }}
            />
            <span>Week</span>
          </Seg>
        ) : (
          <Seg key={i} value={String(i)} style={gone}>
            A
          </Seg>
        )
      )}
    </SegmentedControl>
  );
};
const row = (el: Element) =>
  el.matches('.buttons') ? el : el.querySelector('.buttons');
const label = (el: Element) =>
  [...el.querySelectorAll('span')].find(s => !s.matches('.icon')) ??
  (el.querySelector('.icon') ? null : el);
export default kit({
  name: 'SegmentedControl',
  group: 'Components',
  sets: [
    {
      name: 'Components/SegmentedControl/Segment',
      code: (_v, p) => ({
        value: () => {},
        children: (
          <>
            {p.on('hasIcon') && <Icon name={p.icon('icon')} />}
            {p.on('hasLabel') &&
              (p.on('hasIcon') ? (
                <span>{p.text('children')}</span>
              ) : (
                p.text('children')
              ))}
          </>
        ),
      }),
      of: Seg,
      when: (_p, el) => !!el.parentElement?.matches('.has-addons'),
      description:
        'One option in the row. `color` is the fill of the checked segment, and unchecked is every other one.',
      axes: {
        color: ['unchecked', ...fills],
        position: ['first', 'middle', 'last'],
        size: ['normal', 'small', 'medium', 'large'],
        state: ['default', 'hovered', 'focused', 'disabled'],
      },
      cols: 'state',
      render: one,
      root: h => h.querySelector('[data-seg]'),
      toVariant: (p, el) => {
        const r = el.parentElement!;
        const s = r.className.match(/are-(small|medium|large)/)?.[1];
        const on = el.getAttribute('aria-checked') === 'true';
        return {
          color: on
            ? (fills.find(c => el.classList.contains('is-' + c)) ?? 'link')
            : 'unchecked',
          size: s ?? 'normal',
          position: !el.previousElementSibling
            ? 'first'
            : !el.nextElementSibling
              ? 'last'
              : 'middle',
          state:
            p.isDisabled || p.disabled
              ? 'disabled'
              : p.isFocused
                ? 'focused'
                : p.isHovered
                  ? 'hovered'
                  : 'default',
        };
      },
      text: { children: label },
      show: { hasLabel: label, hasIcon: { sel: '.icon', def: false } },
      swap: { icon: '.icon' },
    },
    {
      name: 'Components/SegmentedControl',
      code: (_v, p) => ({
        defaultValue: undefined,
        value: () => {},
        onChange: () => {},
        children: p.parts('children'),
      }),
      of: SegmentedControl,
      when: p => p.hasAddons !== false,
      description:
        'A row of segments where one is always on. Add, remove or swap segments inside the slot.',
      axes: { color: fills, size: ['normal', 'small', 'medium', 'large'] },
      render: v => (
        <div data-kit-name="SegmentedControl">
          <SegmentedControl
            aria-label="Text alignment"
            color={val(v.color)}
            size={v.size === 'normal' ? undefined : val(v.size)}
            defaultValue="left"
          >
            <Seg value="left">Left</Seg>
            <Seg value="center">Center</Seg>
            <Seg value="right">Right</Seg>
          </SegmentedControl>
        </div>
      ),
      names: { '.buttons': 'segments' },
      slots: { children: row },
    },
  ],
  examples: [
    {
      title: 'Switch the view',
      note: 'Two to five short options that change what the page shows at once.',
      render: () => (
        <SegmentedControl aria-label="View" defaultValue="board">
          <Seg value="list">
            <Icon name="list" />
            <span>List</span>
          </Seg>
          <Seg value="board">
            <Icon name="table-columns" />
            <span>Board</span>
          </Seg>
          <Seg value="calendar">
            <Icon name="calendar-days" />
            <span>Calendar</span>
          </Seg>
        </SegmentedControl>
      ),
    },
    {
      title: 'Text alignment',
      note: 'Icon-only segments need a name for screen readers.',
      render: () => (
        <SegmentedControl aria-label="Text alignment" defaultValue="left">
          {['align-left', 'align-center', 'align-right', 'align-justify'].map(
            n => (
              <Seg key={n} value={n.slice(6)} aria-label={n.slice(6)}>
                <Icon name={n} />
              </Seg>
            )
          )}
        </SegmentedControl>
      ),
    },
    {
      title: 'Delivery speed',
      note: 'A segment that is not on offer stays in place, disabled.',
      render: () => (
        <SegmentedControl
          aria-label="Delivery speed"
          color="primary"
          defaultValue="standard"
        >
          <Seg value="standard">Standard</Seg>
          <Seg value="express" isDisabled>
            Express
          </Seg>
          <Seg value="overnight">Overnight</Seg>
        </SegmentedControl>
      ),
    },
    {
      title: 'Separate segments',
      note: 'With `hasAddons` off the segments are Button instances with the usual gap.',
      render: () => (
        <SegmentedControl
          aria-label="Billing"
          hasAddons={false}
          defaultValue="yearly"
        >
          <Seg value="monthly">Monthly</Seg>
          <Seg value="yearly">Yearly</Seg>
        </SegmentedControl>
      ),
    },
  ],
  docs: {
    summary:
      'A row of buttons where only one can be on, such as a list or board view. Picking one changes the page right away.',
    anatomy: [
      [
        'row',
        'The `children` slot. Segments touch, and neighbors share a border.',
      ],
      [
        'segment',
        'One option. Set its `position` so the outer corners are rounded and the inner ones are square.',
      ],
      [
        'label',
        'The `children` text of a segment. Turn it off with `hasLabel` for an icon on its own.',
      ],
      [
        'icon',
        'Optional. Turn it on with `hasIcon` and choose it with `icon`.',
      ],
    ],
    usage: [
      'To check another segment, set its `color` to the fill and set the old one to unchecked. Keep one checked.',
      'For more or fewer segments, edit the slot. The first takes `position` first, the last takes last, and the rest take middle.',
      'For `hasAddons` off, place Button instances side by side with a 12 px gap: Solid with the color for the checked one, default for the rest.',
      '`isCentered` and `isRight` set where the row sits in its container. Align the instance in its parent instead.',
      'Use Tabs when each choice opens its own panel, and Radios when the choice is sent with a form.',
    ],
    dos: [
      'Use two to five options with labels of one or two words.',
      'Show the result of a choice at once, without a Save button.',
    ],
    donts: [
      "Don't leave the row with nothing checked once someone has picked.",
      "Don't use it to go to another page.",
    ],
    states: [
      'Checked is the filled segment. `color` sets the fill, and link is the default.',
      'hovered, focused and disabled are the `isHovered`, `isFocused` and `isDisabled` props of a segment.',
    ],
    a11y: [
      'To a screen reader the row is a radio group, and each segment is a radio button that is checked or not.',
      'The group needs a name, from a visible heading or an `aria-label`. An icon-only segment needs one too.',
      'The row is one tab stop. The arrow keys, Home and End move to a segment and check it, and skip disabled ones.',
      'Once a segment is checked, one always is. Pressing it again keeps it checked.',
    ],
    props: [
      'color',
      'size',
      'hasAddons',
      'isCentered',
      'isRight',
      'children',
      'SegmentedControl.Segment.isDisabled',
      'SegmentedControl.Segment.children',
      'SegmentedControl.Segment.value',
    ],
  },
});
