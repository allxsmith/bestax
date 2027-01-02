import { ColorSwatch, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const name = (c?: string) =>
  c?.match(/^var\(--bulma-(primary|link|info|success|warning|danger)\)$/)?.[1];
export default kit({
  name: 'ColorSwatch',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/ColorSwatch',
      code: (v, p) => ({
        children: p.on('children') && (
          <Icon
            name={p.icon('icon')}
            size={v.size === 'large' ? undefined : 'small'}
          />
        ),
      }),
      of: ColorSwatch,
      when: p => !!name(p.color),
      description:
        'A chip that shows a color. For a color that is not in the list, change the fill of the instance.',
      axes: {
        color: COLORS,
        size: ['default', 'small', 'medium', 'large'],
        isRounded: [false, true],
      },
      cols: 'size',
      // the fill is plain here, and a gradient over a checkerboard in the browser, which looks the same for a solid color
      render: v => (
        <ColorSwatch
          color={`var(--bulma-${v.color})`}
          label={v.color}
          size={val(v.size)}
          isRounded={v.isRounded === 'true'}
          style={{
            background: `var(--bulma-${v.color})`,
            color: `var(--bulma-${v.color}-invert)`,
          }}
        >
          <Icon name="check" size={v.size === 'large' ? undefined : 'small'} />
        </ColorSwatch>
      ),
      show: {
        children: { sel: el => el.querySelector(':scope > span'), def: false },
      },
      swap: { icon: '.icon' },
      toVariant: p => ({
        color: name(p.color) ?? 'primary',
        size: p.size ?? 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Brand colors',
      note: 'The name sits beside each swatch, so nobody has to tell colors apart.',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            ['primary', 'Main actions'],
            ['success', 'Paid and done'],
            ['danger', 'Overdue'],
          ].map(([c, t]) => (
            <div
              key={c}
              style={{ display: 'flex', alignItems: 'center', gap: 12 }}
            >
              <ColorSwatch color={`var(--bulma-${c})`} label={t} />
              <span>{t}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'Label colors',
      render: () => (
        <div style={{ display: 'flex', gap: 8 }}>
          {COLORS.map(c => (
            <ColorSwatch
              key={c}
              color={`var(--bulma-${c})`}
              label={c}
              size="medium"
              isRounded
            />
          ))}
        </div>
      ),
    },
  ],
  docs: {
    summary: 'A small chip that shows a color and says its name.',
    anatomy: [
      ['swatch', 'A rounded square, or a circle with `isRounded`.'],
      [
        'edge',
        'A faint ring in the text color, so a white swatch shows on a white page.',
      ],
      [
        'children',
        'Optional. An icon on the swatch, such as a check mark for the chosen one.',
      ],
    ],
    usage: [
      '`color` takes any color in code. The kit has the six theme colors. For another one, change the fill of the instance.',
      'In the browser a see-through color shows a checkerboard behind it. The kit does not draw that.',
      'To let people pick a color, use ColorInput or ColorPicker.',
    ],
    dos: ['Write the name or the value beside the swatch.'],
    donts: ["Don't let the swatch be the only sign of a status."],
    a11y: [
      'It is an image with a name: its `label`, or the color as written.',
      'When the value is written beside it, hide the swatch with `aria-hidden`.',
      'It keeps its color in forced colors and gets an edge in the system text color.',
    ],
    props: ['color', 'label', 'size', 'isRounded', 'children'],
  },
});
