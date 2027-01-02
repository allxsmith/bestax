import { Loading, Box } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
/** The ring is a round gradient with a mask, which the kit cannot draw. This gives it the same arc as a shape. */
let done = false;
function ringRules() {
  if (done || typeof document === 'undefined') return;
  done = true;
  const arc = (size: number, w: number) => {
    const c = size / 2,
      r = c - w / 2,
      a = (297 * Math.PI) / 180;
    const d = `M${c} ${w / 2}A${r} ${r} 0 1 1 ${(c + r * Math.sin(a)).toFixed(3)} ${(c - r * Math.cos(a)).toFixed(3)}`;
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><path d="${d}" fill="none" stroke="#000" stroke-width="${w}"/></svg>`)}")`;
  };
  const s = document.createElement('style');
  s.textContent = (
    [
      ['', 4.5, 0.25],
      ['.is-small', 3, 0.2],
      ['.is-medium', 6, 0.3],
      ['.is-large', 7.5, 0.375],
    ] as const
  )
    .map(
      ([c, size, w]) =>
        `.loading-icon.loading-icon${c}{background:var(--bulma-loading-icon-spin-color);-webkit-mask:${arc(size, w)} center/100% no-repeat;mask:${arc(size, w)} center/100% no-repeat}`
    )
    .join('\n');
  document.head.append(s);
}
const L = (p: any) => {
  ringRules();
  return <Loading active {...p} />;
};
const Under = ({ children, h = 200 }: any) => (
  <div style={{ position: 'relative', minHeight: h }}>{children}</div>
);
export default kit({
  name: 'Loading',
  group: 'Components',
  sets: [
    {
      name: 'Components/Loading/Cancel',
      code: 'Loading draws it with `canCancel`. `cancelText` changes its word.',
      of: Loading,
      at: '.loading-cancel',
      root: h => h.querySelector('.loading-cancel'),
      description: 'The button that stops the wait.',
      axes: { state: ['default', 'hovered', 'focused'] },
      render: () => (
        <Under>
          <L canCancel cancelText="Cancel" />
        </Under>
      ),
      force: v => ({
        '.loading-cancel':
          v.state === 'hovered'
            ? ['hover']
            : v.state === 'focused'
              ? ['focus', 'focus-visible']
              : [],
      }),
      text: { cancelText: ':root' },
      toVariant: () => ({ state: 'default' }),
    },
    {
      name: 'Components/Loading',
      code: (_v, p) => ({
        active: () => {},
        cancelText: undefined,
        children: p.on('hasText') && p.text('children'),
      }),
      of: Loading,
      width: 280,
      gap: 24,
      board: 'surface/background',
      root: h => h.querySelector('.loading'),
      description:
        'A see-through layer with a spinner. Place it over what is loading and resize it to cover that.',
      cols: 'overlay',
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
        overlay: ['default', 'light', 'dark', 'opaque'],
      },
      render: v => (
        <Under h={220}>
          <L
            style={{ height: 220 }}
            color={val(v.color)}
            size={v.size === 'normal' ? undefined : v.size}
            overlay={val(v.overlay)}
            canCancel
            cancelText="Cancel"
          >
            Loading your orders
          </L>
        </Under>
      ),
      text: { children: '.loading-text' },
      show: {
        hasText: { sel: '.loading-text', def: false },
        canCancel: { sel: '.loading-cancel', def: false },
      },
    },
  ],
  examples: [
    {
      title: 'Over a card',
      note: 'What is under it stays faintly visible.',
      render: () => (
        <div style={{ position: 'relative' }}>
          <Box mb="0">
            <strong>Orders this week</strong>
            <p>128 orders, 12 more than last week.</p>
            <p>Average order of 42 euros.</p>
            <p>Most orders come in on Friday.</p>
            <p>Nine orders are still open.</p>
          </Box>
          <L color="primary" size="small" />
        </div>
      ),
    },
    {
      title: 'A wait people can stop',
      render: () => (
        <Under h={240}>
          <L color="link" overlay="opaque" canCancel cancelText="Cancel">
            Making your report
          </L>
        </Under>
      ),
    },
  ],
  docs: {
    summary: 'A layer with a spinner that covers something while it loads.',
    anatomy: [
      [
        'loading-overlay',
        'The layer, in the page color and partly see-through.',
      ],
      ['loading-icon', 'The spinner. `color` and `size` change it.'],
      ['loading-text', 'What is going on. It is optional.'],
      ['cancel', 'A button to stop, `canCancel`.'],
    ],
    usage: [
      'Place it over a card, a table or a form and resize it to the same size. The spinner stays in the center.',
      '`overlay` is how much it covers: light 40%, default 70%, dark 85%, opaque all of it. A full page one covers 80%.',
      'For a small wait inside a line or a button, use Loader or the loading state of Button. When you know the shape of what is coming, use Skeleton.',
    ],
    dos: [
      'Cover only the part that is loading.',
      'Say what is going on when the wait is long.',
    ],
    donts: [
      "Don't show two at once over the same thing.",
      "Don't cover a field people are typing in.",
    ],
    states: ['`active` shows it. The cancel button is hovered or focused.'],
    a11y: [
      'Screen readers say it is loading, and skip what it covers until it is done.',
      'With reduced motion the spinner stands still.',
      'Escape stops it when `canCancel` is on.',
    ],
    props: [
      'active',
      'color',
      'size',
      'overlay',
      'isFullPage',
      'canCancel',
      'cancelText',
      'indicator',
    ],
  },
});
