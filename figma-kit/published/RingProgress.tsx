import { RingProgress, Tag, Tags } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type KitSet } from 'kit';
const parts = [
  { value: 40, color: 'info' as const, label: 'Documents' },
  { value: 15, color: 'warning' as const, label: 'Photos' },
  { value: 15, color: 'danger' as const, label: 'Video' },
];
const middle = (el: Element) => el.querySelector('.ring-progress-label');
const size: KitSet['toVariant'] = p => ({ size: p.size ?? 'default' });
export default kit({
  name: 'RingProgress',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/RingProgress',
      of: RingProgress,
      when: p => !p.sections,
      description:
        'A ring that fills as a value grows, with a label in the middle.',
      axes: {
        color: ['default', ...COLORS],
        size: ['default', 'small', 'medium', 'large'],
        isRounded: [false, true],
        value: [75, 0, 25, 50, 100],
      },
      cols: 'value',
      render: v => (
        <RingProgress
          label="Progress"
          value={+v.value}
          color={val(v.color)}
          size={val(v.size)}
          isRounded={v.isRounded === 'true'}
        >
          {v.value}%
        </RingProgress>
      ),
      slots: { children: middle },
      show: { hasChildren: middle },
      toVariant: (p, el) => ({
        ...size!(p, el),
        value: String(((p.value ?? 0) / (p.max || 100)) * 100),
      }),
    },
    {
      name: 'Elements/RingProgress/Sections',
      description:
        'Several values around one ring, the `sections` prop. Recolor an arc to change a section.',
      axes: {
        isRounded: [false, true],
        size: ['default', 'small', 'medium', 'large'],
      },
      render: v => (
        <RingProgress
          label="Storage"
          sections={parts}
          size={val(v.size)}
          isRounded={v.isRounded === 'true'}
        >
          70%
        </RingProgress>
      ),
      slots: { children: middle },
      show: { hasChildren: middle },
    },
  ],
  examples: [
    {
      title: 'Goals',
      render: () => (
        <div style={{ display: 'flex', gap: 24 }}>
          {(
            [
              ['Steps', 75, 'success'],
              ['Sleep', 50, 'link'],
              ['Water', 25, 'info'],
            ] as const
          ).map(([n, v, c]) => (
            <div
              key={n}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <RingProgress label={n} value={v} color={c} isRounded>
                {v}%
              </RingProgress>
              <span>{n}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'A level',
      note: 'With `isMeter` it says how full something is, and not how far along.',
      render: () => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <RingProgress
            isMeter
            label="Seats used"
            value={75}
            color="warning"
            size="small"
          >
            9/12
          </RingProgress>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 600, color: 'var(--bulma-text-strong)' }}>
              Seats
            </p>
            <p>9 of 12 in use</p>
          </div>
        </div>
      ),
    },
    {
      title: 'Parts of a whole',
      note: 'Tags in the same colors name each section.',
      render: () => (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <RingProgress label="Storage" sections={parts} size="large" mb="3">
            70%
          </RingProgress>
          <Tags>
            {parts.map(s => (
              <Tag key={s.label} color={s.color}>
                {s.label} {s.value}%
              </Tag>
            ))}
          </Tags>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A ring that fills as a value grows, with room for the value in the middle.',
    anatomy: [
      ['track', 'The full circle, in a weak border color.'],
      ['arc', 'The filled part. It starts at the top and goes clockwise.'],
      ['children', 'The slot in the middle: a value, a short word or an icon.'],
    ],
    usage: [
      '`value` is any number in code. The kit draws 0, 25, 50, 75 and 100. Pick the nearest one and write the real value in the middle.',
      'With `isMeter` it shows a level, such as storage used or a score. It looks the same.',
      'For several values around one ring, use the Sections set.',
      '`black`, `dark`, `light` and `white` are colors too. They only recolor the arc, so change its stroke for them.',
    ],
    dos: [
      'Write the value in the middle.',
      'Use it where a bar would be too long, such as in a tile or a table row.',
    ],
    donts: [
      "Don't put more than four sections on one ring.",
      "Don't use it for work with no value. Use Loader.",
    ],
    a11y: [
      'It needs a `label` that says what it shows.',
      'The arc colors do not all stand out from the track by 3 to 1, so show the value as text too.',
      'With `sections`, its name lists every part and its share.',
    ],
    props: [
      'value',
      'max',
      'sections',
      'label',
      'isMeter',
      'color',
      'size',
      'isRounded',
      'children',
    ],
  },
});
