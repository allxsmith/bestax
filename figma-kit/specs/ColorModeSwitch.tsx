import {
  Box,
  ColorModeSwitch,
  Icon,
  Paragraph,
  SegmentedControl,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import type { CSSProperties } from 'react';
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
const sizes = ['normal', 'small', 'medium', 'large'] as const;
const MODES = ['light', 'dark', 'system'] as const;
const words: Record<string, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};
// The glyphs the component draws when it is not given any (bulma-ui/src/helpers/colorModeIcons.tsx, which the library keeps to itself).
const art: Record<string, JSX.Element> = {
  light: (
    <>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06" />
    </>
  ),
  dark: <path d="M14 9.5A6.2 6.2 0 1 1 6.5 2a5 5 0 0 0 7.5 7.5z" />,
  system: (
    <>
      <rect x="1.5" y="2.5" width="13" height="9" rx="1" />
      <path d="M8 11.5v3M5 14.5h6" />
    </>
  ),
};
const Glyph = ({ mode, style }: { mode: string; style?: CSSProperties }) => (
  <Icon style={style}>
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="1em"
      height="1em"
    >
      {art[mode]}
    </svg>
  </Icon>
);
const gone = { visibility: 'hidden' } as const;
// The icon's margins are written as they are without a label, with the rest of the space as a gap, so hiding the label leaves a square segment.
const one = (v: V) => {
  const on = v.color !== 'unchecked';
  return (
    <SegmentedControl
      aria-label="Color scheme"
      color={on ? val(v.color) : 'link'}
      size={v.size === 'normal' ? undefined : val(v.size)}
      defaultValue={on ? v.mode : 'none'}
    >
      {MODES.map(m =>
        m === v.mode ? (
          <Seg
            key={m}
            value={m}
            data-seg=""
            isHovered={v.state === 'hovered' || undefined}
            isFocused={v.state === 'focused' || undefined}
            style={{
              gap: 'calc(.75 * var(--bulma-button-padding-horizontal))',
            }}
          >
            <Glyph
              mode={m}
              style={{
                marginInline:
                  'calc(-.5 * var(--bulma-button-padding-horizontal))',
              }}
            />
            <span>{words[m]}</span>
          </Seg>
        ) : (
          <Seg key={m} value={m} style={gone}>
            A
          </Seg>
        )
      )}
    </SegmentedControl>
  );
};
// The same row as the component draws. The real one reads the theme of the page and would not show System here.
const Row = ({
  mode = 'system',
  showLabel = true,
  color = 'link',
  size = 'normal',
}: {
  mode?: string;
  showLabel?: boolean;
  color?: string;
  size?: string;
}) => (
  <SegmentedControl
    aria-label="Color scheme"
    color={val(color)}
    size={size === 'normal' ? undefined : val(size)}
    defaultValue={mode}
  >
    {MODES.map(m => (
      <Seg key={m} value={m} aria-label={showLabel ? undefined : words[m]}>
        <Glyph mode={m} />
        {showLabel && <span>{words[m]}</span>}
      </Seg>
    ))}
  </SegmentedControl>
);
const modeOf = (el: Element) =>
  MODES[[...el.parentElement!.children].indexOf(el)] ?? 'system';
const sizeOf = (row: Element) =>
  row.className.match(/are-(small|medium|large)/)?.[1] ?? 'normal';
const label = (el: Element) =>
  [...el.querySelectorAll('span')].find(s => !s.matches('.icon')) ?? null;
export default kit({
  name: 'ColorModeSwitch',
  group: 'Components',
  sets: [
    {
      name: 'Components/ColorModeSwitch/Segment',
      code: 'ColorModeSwitch draws its segments. `labels` changes their words.',
      of: Seg,
      ownSvg: true,
      when: (_p, el) =>
        !!el.querySelector('svg') &&
        el.parentElement?.children.length === 3 &&
        !!el.parentElement?.matches('.has-addons'),
      description:
        'One choice in the switch. `color` is the fill of the picked one, and unchecked is the other two.',
      axes: {
        mode: MODES,
        color: ['unchecked', ...fills],
        size: sizes,
        state: ['default', 'hovered', 'focused'],
      },
      cols: 'state',
      render: one,
      root: h => h.querySelector('[data-seg]'),
      toVariant: (p, el) => ({
        mode: modeOf(el),
        color:
          el.getAttribute('aria-checked') === 'true'
            ? (fills.find(c => el.classList.contains('is-' + c)) ?? 'link')
            : 'unchecked',
        size: sizeOf(el.parentElement!),
        state: p.isFocused ? 'focused' : p.isHovered ? 'hovered' : 'default',
      }),
      text: Object.fromEntries(
        MODES.map(m => [
          'labels.' + m,
          (el: Element) => (modeOf(el) === m ? label(el) : null),
        ])
      ),
      show: { showLabel: label },
    },
    {
      name: 'Components/ColorModeSwitch',
      code: v => (
        <ColorModeSwitch
          showLabel={v.showLabel === 'true'}
          color={v.color as 'info'}
          size={v.size === 'normal' ? undefined : (v.size as 'small')}
        />
      ),
      of: SegmentedControl,
      at: '.buttons[aria-label="Color scheme"]',
      ownSvg: true,
      description:
        'The light, dark and system choices for a page. `colorMode` is the picked one.',
      axes: {
        colorMode: ['system', 'light', 'dark'],
        showLabel: [true, false],
        color: fills,
        size: sizes,
      },
      cols: 'size',
      render: v => (
        <Row
          mode={v.colorMode}
          showLabel={v.showLabel === 'true'}
          color={v.color}
          size={v.size}
        />
      ),
      toVariant: (_p, el) => {
        const on = Math.max(
          0,
          [...el.children].findIndex(
            c => c.getAttribute('aria-checked') === 'true'
          )
        );
        return {
          colorMode: MODES[on],
          showLabel: String(!!label(el.children[0])),
          color:
            fills.find(c => el.children[on].classList.contains('is-' + c)) ??
            'link',
          size: sizeOf(el),
        };
      },
    },
  ],
  examples: [
    {
      title: 'In the settings',
      note: 'Words and glyphs, where there is room for them.',
      width: 640,
      render: () => (
        <Box>
          <Title size="5">Appearance</Title>
          <SubTitle size="6">
            System follows the setting of the device.
          </SubTitle>
          <Row />
        </Box>
      ),
    },
    {
      title: 'In a footer',
      note: 'Small, with `showLabel` off. Each segment keeps its word as its name.',
      width: 760,
      render: () => (
        <div
          data-kit-name="page"
          style={{
            background: 'var(--bulma-scheme-main-bis)',
            padding: '32px 32px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
            }}
          >
            <Paragraph textSize="6">
              Harbor Notes. Made for quick field reports.
            </Paragraph>
            <Row size="small" showLabel={false} color="primary" />
          </div>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'Three segments that let someone choose the light page, the dark page or the setting of their device. The choice is remembered.',
    anatomy: [
      ['row', 'Three segments in a fixed order: light, dark, system.'],
      [
        'glyph',
        'A sun, a moon and a screen. In code, `icons` takes glyphs of your own.',
      ],
      [
        'label',
        'The word for each choice. `showLabel` turns the words off, and `labels` translates them.',
      ],
    ],
    usage: [
      'Put it in the settings or the footer, where people look for it once.',
      'Set `colorMode` to the choice the design should show as picked. System is where everyone starts.',
      'The switch is built on SegmentedControl and takes the same colors and sizes.',
      'When light and dark are enough, use ColorModeToggle. It is one icon button.',
      'To show both looks in a design, set the Semantic variables of a frame to Light or Dark.',
    ],
    dos: [
      'Keep the words on when there is room.',
      'Show both looks of a screen when you hand it over.',
    ],
    donts: [
      "Don't put it next to a ColorModeToggle. One control per page is enough.",
      "Don't leave out System. It is the choice most people never have to touch.",
    ],
    states: [
      'The picked segment is filled with `color`. Link is the default.',
      'hovered and focused are on the Segment set.',
    ],
    a11y: [
      'To a screen reader it is a radio group named Color scheme, and each choice is a radio button that is picked or not.',
      'It is one tab stop. The arrow keys, Home and End move and pick, so the page changes as they go.',
      'The picked segment is lighter or darker than the others, so it does not rely on hue alone.',
      'With the words off, each segment still has its word as its name.',
    ],
    props: ['storageKey', 'showLabel', 'labels', 'icons', 'color', 'size'],
  },
});
