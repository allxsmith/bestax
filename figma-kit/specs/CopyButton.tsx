import { Box, Code, CopyButton } from '@allxsmith/bestax-bulma';
import { kit, state, val, COLORS, type KitSet } from 'kit';
const copied = (el: Element) => !el.querySelector('svg rect');
const word = (el: Element) => el.querySelector(':scope > span:not(.icon)');
/** Presses the button, with a clipboard that always works. */
const act: KitSet['act'] = async (host, v) => {
  if (v.state !== 'copied') return;
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => {} },
    configurable: true,
  });
  host.querySelector('button')!.click();
  await new Promise(r => setTimeout(r, 30));
};
const set = (
  name: string,
  showLabel: boolean,
  description: string,
  rest: Partial<KitSet>
): KitSet => ({
  name: 'Elements/CopyButton/' + name,
  of: CopyButton,
  at: 'button',
  when: p =>
    (p.showLabel ?? true) === showLabel &&
    !p.isLight &&
    !p.isOutlined &&
    !p.isInverted &&
    !p.isRounded,
  description,
  axes: {
    color: ['default', ...COLORS, 'text', 'ghost'],
    size: ['normal', 'small', 'medium', 'large'],
    state: [
      'default',
      'hovered',
      'focused',
      'active',
      'disabled',
      'loading',
      'copied',
    ],
  },
  cols: 'state',
  render: v => (
    <CopyButton
      value="https://example.com"
      duration={0}
      showLabel={showLabel}
      color={val(v.color)}
      size={v.size as 'small'}
      {...state(v.state)}
    />
  ),
  act,
  code: (_v, p) => ({
    duration: undefined,
    ...(showLabel && {
      labels: {
        copy: p.text('labels.copy', 'Copy'),
        copied: p.text('labels.copied', 'Copied'),
      },
    }),
  }),
  toVariant: (p, el) => (copied(el) ? { state: 'copied' } : {}),
  ...rest,
});
export default kit({
  name: 'CopyButton',
  group: 'Elements',
  sets: [
    set(
      'Label',
      true,
      'A copy button with its label. It says Copied for a moment after a press.',
      {
        text: {
          'labels.copy': el => (copied(el) ? null : word(el)),
          'labels.copied': el => (copied(el) ? word(el) : null),
        },
      }
    ),
    set(
      'Icon',
      false,
      'A copy button with only its icon, `showLabel={false}`.',
      {}
    ),
  ],
  examples: [
    {
      title: 'Beside a key',
      render: () => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Code>demo_key_4f9a2c71</Code>
          <CopyButton value="demo_key_4f9a2c71" size="small" />
        </div>
      ),
    },
    {
      title: 'In a list of keys',
      note: 'Only the icon, where the same button repeats.',
      render: () => (
        <Box>
          {[
            ['Test key', 'demo_test_81b2'],
            ['Live key', 'demo_live_37ce'],
          ].map(([n, k]) => (
            <div
              key={k}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '4px 0',
              }}
            >
              <span style={{ width: 90 }}>{n}</span>
              <Code>{k}</Code>
              <CopyButton
                value={k}
                size="small"
                color="text"
                showLabel={false}
                labels={{ copy: 'Copy the ' + n.toLowerCase() }}
              />
            </div>
          ))}
        </Box>
      ),
    },
    {
      title: 'Share a link',
      render: () => (
        <CopyButton
          value="https://example.com/report"
          color="link"
          labels={{ copy: 'Copy link' }}
        />
      ),
    },
  ],
  docs: {
    summary:
      'Copies a piece of text and says so. The label changes from Copy to Copied, then back.',
    anatomy: [
      ['button', 'A Button, or an IconButton when `showLabel` is off.'],
      [
        'icon',
        'Two sheets, and a check mark once the text is copied. The icon is part of the component.',
      ],
      ['label', '`labels.copy` before and `labels.copied` after.'],
    ],
    usage: [
      'Choose the set by `showLabel`: Label or Icon.',
      'It takes every look that Button takes. The kit draws the plain colors, text and ghost. For `isLight`, `isOutlined`, `isInverted` and the other colors, use a Button with the copy icon.',
      '`copied` lasts two seconds. Change it with `duration`.',
    ],
    dos: [
      'Put it right beside the text it copies.',
      'Say what it copies when there are several: Copy link, Copy setup key.',
    ],
    donts: [
      "Don't show a second message for the copy. The button already says it.",
    ],
    states: [
      'copied is what shows after a press that worked. A copy that failed never shows it.',
      'hovered, focused, active, disabled and loading are those of Button.',
    ],
    a11y: [
      'The result is announced, so people who cannot see the label change still hear it.',
      'With the icon alone, `labels.copy` is its name. Say what it copies when there are several on a page.',
      'Focus stays on the button after a copy.',
    ],
    props: ['value', 'showLabel', 'labels', 'duration'],
  },
});
