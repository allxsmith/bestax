import {
  Box,
  Button,
  Buttons,
  ColorModeToggle,
  IconButton,
  Paragraph,
  Title,
  Tooltip,
} from '@allxsmith/bestax-bulma';
import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { kit, state, val, type V } from 'kit';
const p = {
  xmlns: 'http://www.w3.org/2000/svg',
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.5',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  width: '1em',
  height: '1em',
} as const;
// The glyphs the component draws when it is not given any (bulma-ui/src/helpers/colorModeIcons.tsx, which the library keeps to itself).
const glyphs: Record<string, ReactNode> = {
  dark: (
    <svg {...p}>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3.05 3.05l1.06 1.06M11.89 11.89l1.06 1.06M3.05 12.95l1.06-1.06M11.89 4.11l1.06-1.06" />
    </svg>
  ),
  light: (
    <svg {...p}>
      <path d="M14 9.5A6.2 6.2 0 1 1 6.5 2a5 5 0 0 0 7.5 7.5z" />
    </svg>
  ),
};
const both = (scheme: string) => ({
  light: glyphs[scheme],
  dark: glyphs[scheme],
});
/** Shows the glyph of the panel it stands in, since a docs page holds a light and a dark panel. */
const Toggle = (props: ComponentProps<typeof ColorModeToggle>) => {
  const at = useRef<HTMLButtonElement>(null);
  const [s, set] = useState('light');
  useLayoutEffect(
    () =>
      set(
        (
          at.current
            ?.closest('[data-kit-mode]')
            ?.getAttribute('data-kit-mode') ??
          document.documentElement.dataset.theme ??
          'light'
        ).toLowerCase()
      ),
    []
  );
  return <ColorModeToggle {...props} ref={at} icons={both(s)} />;
};
export default kit({
  name: 'ColorModeToggle',
  group: 'Components',
  sets: [
    {
      name: 'Components/ColorModeToggle',
      code: () => ({ icons: undefined }),
      of: ColorModeToggle,
      ownSvg: true,
      description:
        'One icon button that turns the page light or dark. `scheme` is the page it stands on: a light page shows the moon, a dark page the sun.',
      axes: {
        scheme: ['light', 'dark'],
        color: [
          'default',
          'primary',
          'link',
          'white',
          'light',
          'dark',
          'text',
          'ghost',
        ],
        size: ['normal', 'small', 'medium', 'large'],
        state: [
          'default',
          'hovered',
          'focused',
          'active',
          'disabled',
          'loading',
        ],
      },
      cols: 'state',
      render: (v: V) => (
        <ColorModeToggle
          icons={both(v.scheme)}
          color={val(v.color)}
          size={v.size as 'small'}
          {...state(v.state)}
        />
      ),
      toVariant: (_q, el) => ({
        scheme: el.querySelector('svg circle') ? 'dark' : 'light',
      }),
    },
  ],
  examples: [
    {
      title: 'In a page header',
      note: 'At the end of the bar, quiet beside the main action.',
      width: 820,
      render: () => (
        <Box p="4">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
            }}
          >
            <Title
              size="5"
              mb="0"
              style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
            >
              Tidewater
            </Title>
            <Buttons mb="0">
              <Button color="text">Docs</Button>
              <Button color="text">Pricing</Button>
              <Toggle color="ghost" />
              <Button color="primary">Sign in</Button>
            </Buttons>
          </div>
        </Box>
      ),
    },
    {
      title: 'In an editor toolbar',
      note: 'The same size and color as the icon buttons beside it.',
      render: () => (
        <Buttons>
          <IconButton icon="magnifying-glass" aria-label="Search" />
          <IconButton icon="download" aria-label="Download" />
          <Toggle />
        </Buttons>
      ),
    },
    {
      title: 'With a tooltip',
      note: 'The glyph has no words, so a Tooltip can spell out what a press does.',
      render: () => (
        <div style={{ paddingTop: 48, paddingInline: 48 }}>
          <Tooltip label="Light or dark page" active>
            <Toggle color="primary" />
          </Tooltip>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'One icon button that turns the page light or dark, and remembers the choice.',
    anatomy: [
      ['button', 'An icon button, square at every size.'],
      [
        'glyph',
        'What a press gives: a moon on a light page, a sun on a dark one. In code, `icons` takes glyphs of your own.',
      ],
    ],
    usage: [
      'Set `scheme` to match the page. On a frame in dark mode, use dark.',
      'It takes the colors and sizes of IconButton. In a header, text or ghost keeps it quiet.',
      'For a circle, `isRounded` in code, bind the corner radius to radius/rounded.',
      'A press picks light or dark and never the setting of the device. ColorModeSwitch offers all three.',
    ],
    dos: [
      'Put it at the end of the header or the toolbar.',
      'Match the size of the buttons beside it.',
    ],
    donts: [
      "Don't put a label in it. Use ColorModeSwitch when you want words.",
      "Don't use it for anything but the color scheme.",
    ],
    states: [
      'hovered, focused, active and disabled are the same as on IconButton.',
      'loading shows a spinner in place of the glyph and holds the button still, the `isLoading` prop.',
    ],
    a11y: [
      'Its name says what a press does: Switch to dark mode, then Switch to light mode.',
      'Focus stays on the button, so a second press undoes the first.',
      'The glyph is hidden from screen readers. The name carries the meaning.',
      'Enter and Space press it.',
    ],
    props: [
      'storageKey',
      'labels',
      'icons',
      'color',
      'size',
      'isRounded',
      'isDisabled',
      'isLoading',
    ],
  },
});
