import { Box, Stat } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const changes: Record<string, number> = { up: 0.12, down: -0.019, flat: 0 };
const way = (el: Element) => {
  const c = el.querySelector('.stat-change');
  if (!c) return null;
  const d = c.querySelector('svg path')?.getAttribute('d');
  return !d ? 'flat' : d.startsWith('M8 13') ? 'up' : 'down';
};
const change = (w: string) => (el: Element) =>
  way(el) === w ? el.querySelector('.stat-change > data') : null;
export default kit({
  name: 'Stat',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Stat',
      code: (v, p) => ({
        locale: undefined,
        change: p.on('hasChange') ? p.number('change ' + v.change) : undefined,
      }),
      of: Stat,
      when: p => !p.loading,
      description: 'A figure with its name, and often a change and a note.',
      width: 200,
      axes: {
        changeColor: ['default', ...COLORS],
        size: ['default', 'small', 'medium', 'large'],
        change: ['up', 'down', 'flat'],
      },
      render: v => (
        <Stat
          label="Revenue"
          value="$8,456"
          change={changes[v.change]}
          changeColor={val(v.changeColor)}
          size={val(v.size)}
          description="since last month"
          locale="en-US"
        />
      ),
      text: {
        label: '.stat-label',
        value: '.stat-value',
        'change up': change('up'),
        'change down': change('down'),
        'change flat': change('flat'),
        description: '.stat-description',
      },
      show: {
        hasLabel: '.stat-label',
        hasChange: '.stat-change',
        hasDescription: '.stat-description',
      },
      toVariant: (p, el) => ({
        change: way(el) ?? 'up',
        size: p.size ?? 'default',
      }),
    },
    {
      name: 'Elements/Stat/Loading',
      of: Stat,
      when: p => p.loading,
      description: 'A Stat while its figure loads, the `loading` prop.',
      width: 200,
      axes: { size: ['default', 'small', 'medium', 'large'] },
      render: v => (
        <Stat
          label="Revenue"
          loading
          size={val(v.size)}
          description="since last month"
        />
      ),
      text: { label: '.stat-label', description: '.stat-description' },
      show: { hasLabel: '.stat-label', hasDescription: '.stat-description' },
      toVariant: p => ({ size: p.size ?? 'default' }),
    },
  ],
  examples: [
    {
      title: 'On a card',
      render: () => (
        <Box>
          <Stat
            label="Orders this week"
            value={1284}
            change={0.082}
            description="compared with last week"
            locale="en-US"
          />
        </Box>
      ),
    },
    {
      title: 'When down is good',
      note: '`changeColor` says that a fall is good news.',
      render: () => (
        <Stat
          label="Support tickets"
          value={37}
          change={-0.15}
          changeColor="success"
          description="compared with Monday"
          locale="en-US"
        />
      ),
    },
    {
      title: 'While it loads',
      render: () => (
        <Stat label="Visitors today" loading description="updated every hour" />
      ),
    },
  ],
  docs: {
    summary: 'A figure with its name, and often how much it changed.',
    anatomy: [
      ['label', 'What the figure is.'],
      ['value', 'The figure, large, with digits of one width.'],
      [
        'change',
        'The change with its sign, after an arrow. Green when it is up and red when it is down.',
      ],
      ['description', 'A note, such as since last month.'],
    ],
    usage: [
      '`change` is a number in code. Here it is up, down or flat, and each has a text property of its own.',
      '`changeColor` sets the color of the change when up is bad news or down is good news.',
      'Turn off the parts you do not need with `hasChange` and `hasDescription`.',
      'For several figures in a row, use Stats.',
    ],
    dos: [
      'Say what the change is compared with.',
      'Round the figure to what people need.',
    ],
    donts: [
      "Don't leave out the sign. The color and the arrow only repeat it.",
      "Don't put a figure here that needs a chart to make sense.",
    ],
    states: [
      'Loading shows a Skeleton as tall as the figure, so nothing moves when it arrives.',
      'A flat change has no arrow and no color.',
    ],
    a11y: [
      'A screen reader reads the label, the figure, the change and the note, in that order.',
      'The direction is in the sign, so nobody needs the color or the arrow.',
      'A figure that changes is not announced on its own.',
    ],
    props: [
      'label',
      'value',
      'format',
      'change',
      'changeFormat',
      'changeColor',
      'description',
      'size',
      'loading',
    ],
  },
});
