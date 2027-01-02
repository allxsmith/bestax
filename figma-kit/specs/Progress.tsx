import { Progress } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const steps = [50, 0, 25, 75, 100] as const;
/** Draws the value as a gradient on the track, so the filled part keeps its share when the bar is resized. */
const draw = (host: Element) => {
  const p = host.querySelector('progress');
  if (!p) return;
  const at = p.hasAttribute('value') ? p.value : 45;
  p.removeAttribute('value'); // 45 is where an indeterminate bar ends while it holds still
  p.style.backgroundImage = at
    ? getComputedStyle(p).backgroundImage.replace(/30%/g, at + '%')
    : 'none';
  p.style.backgroundSize = '100% 100%';
};
const label = {
  display: 'flex',
  justifyContent: 'space-between',
  marginBottom: 8,
} as const;
export default kit({
  name: 'Progress',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Progress',
      of: Progress,
      description: 'A bar that fills as a task moves along.',
      width: 320,
      axes: {
        color: ['default', ...COLORS, 'white', 'light', 'dark', 'black'],
        size: ['default', 'small', 'medium', 'large'],
        value: [...steps, 'indeterminate'],
      },
      cols: 'value',
      render: v => (
        <Progress
          aria-label="Progress"
          color={val(v.color)}
          size={val(v.size)}
          max={100}
          value={v.value === 'indeterminate' ? undefined : +v.value}
        />
      ),
      act: draw,
      toVariant: p => ({
        value:
          p.value === undefined
            ? 'indeterminate'
            : String((p.value / (p.max || 1)) * 100),
      }),
    },
  ],
  examples: [
    {
      title: 'Upload',
      render: () => (
        <div>
          <div style={label}>
            <span>Uploading photos</span>
            <span>75%</span>
          </div>
          <Progress
            aria-label="Uploading photos"
            color="primary"
            value={75}
            max={100}
            mb="0"
          />
        </div>
      ),
    },
    {
      title: 'Storage',
      note: 'A color can say that a limit is close.',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div style={label}>
              <span>Documents</span>
              <span>5 of 20 GB</span>
            </div>
            <Progress
              aria-label="Documents"
              color="info"
              size="small"
              value={25}
              max={100}
              mb="0"
            />
          </div>
          <div>
            <div style={label}>
              <span>Photos</span>
              <span>15 of 20 GB</span>
            </div>
            <Progress
              aria-label="Photos"
              color="warning"
              size="small"
              value={75}
              max={100}
              mb="0"
            />
          </div>
        </div>
      ),
    },
    {
      title: 'No known end',
      note: 'Leave `value` out while the length is unknown.',
      render: () => (
        <div>
          <p style={{ marginBottom: 8 }}>Connecting to your bank</p>
          <Progress
            aria-label="Connecting to your bank"
            color="link"
            size="small"
            mb="0"
          />
        </div>
      ),
    },
  ],
  docs: {
    summary: 'A bar that shows how far along a task is.',
    anatomy: [
      ['track', 'The full length of the bar.'],
      ['value', 'The filled part, in the color you choose.'],
    ],
    usage: [
      'The bar fills its container. Set the width of the instance to fill.',
      '`value` is any number in code. The kit draws 0, 25, 50, 75 and 100. Pick the nearest one. For another value, move the two middle stops of the gradient on the bar.',
      'Use `indeterminate` when you do not know how long it takes. In code, leave `value` out and the bar moves from side to side.',
    ],
    dos: [
      'Say beside the bar what is moving along, and how far it is.',
      'Use Loader for short waits with no steps.',
    ],
    donts: [
      "Don't use it for a score or a level that is not a task. RingProgress has `isMeter` for that.",
      "Don't let it run backwards.",
    ],
    states: [
      'indeterminate is a bar with no `value`. It is drawn as it looks when it holds still, which is also how it looks with reduced motion.',
    ],
    a11y: [
      'Give every bar a name with `aria-label` or visible text.',
      'With reduced motion, an indeterminate bar stops moving.',
      'In forced colors every bar looks the same, so its color cannot carry meaning there.',
    ],
    props: ['color', 'size', 'value', 'max'],
  },
});
