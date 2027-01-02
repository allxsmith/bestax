import { Box, Stat, Stats } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const row = (el: Element) =>
  el.matches('.stats') ? el : el.querySelector('.stats');
export default kit({
  name: 'Stats',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Stats',
      code: v => ({
        minCol: v.minCol === 'default' ? undefined : Number(v.minCol),
      }),
      of: Stats,
      description:
        'A row of Stats that share the width and wrap when there is no room.',
      width: 836,
      axes: { minCol: ['default', '12', '16'] },
      render: v => (
        <div data-kit-name="Stats">
          <Stats minCol={val(v.minCol)}>
            <Stat
              label="Revenue"
              value="$8,456"
              change={0.12}
              description="since last month"
              locale="en-US"
            />
            <Stat
              label="New customers"
              value="1,234"
              change={-0.019}
              description="since last month"
              locale="en-US"
            />
            <Stat
              label="Churn"
              value="2.1%"
              change={0}
              description="since last month"
              locale="en-US"
            />
            <Stat
              label="Average order"
              value="$68"
              change={0.034}
              description="since last month"
              locale="en-US"
            />
          </Stats>
        </div>
      ),
      slots: { children: row },
      toVariant: p => ({ minCol: String(p.minCol ?? 'default') }),
    },
  ],
  examples: [
    {
      title: 'Top of a dashboard',
      width: 1000,
      render: () => (
        <div>
          <p
            style={{
              fontSize: 20,
              fontWeight: 600,
              color: 'var(--bulma-text-strong)',
              marginBottom: 16,
            }}
          >
            This month
          </p>
          <Stats>
            <Stat
              label="Bookings"
              value={412}
              change={0.064}
              description="since November"
              locale="en-US"
            />
            <Stat
              label="Nights sold"
              value={1038}
              change={0.021}
              description="since November"
              locale="en-US"
            />
            <Stat
              label="Cancellations"
              value={19}
              change={-0.24}
              changeColor="success"
              description="since November"
              locale="en-US"
            />
            <Stat
              label="Average rate"
              value="$142"
              change={0}
              description="since November"
              locale="en-US"
            />
          </Stats>
        </div>
      ),
    },
    {
      title: 'On a surface',
      width: 1000,
      note: 'A Box goes around the whole row, and not around one Stat.',
      render: () => (
        <Box>
          <Stats>
            <Stat
              label="Open projects"
              value={12}
              description="2 due this week"
            />
            <Stat
              label="Hours logged"
              value="164"
              description="of 200 planned"
            />
            <Stat label="Budget left" value="$9,300" description="of $24,000" />
          </Stats>
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      'A row of key figures, such as the ones at the top of a dashboard.',
    anatomy: [
      [
        'row',
        'A grid of equal columns. It wraps on its own when there is no room.',
      ],
      ['children', 'The slot for Stat, one for each figure.'],
    ],
    usage: [
      '`minCol` is the narrowest a tile gets before the row wraps, in steps of 24 pixels. The default is 9. The kit shows the row at 12 and 16 too.',
      'Set each Stat in the slot to fill, so they share the width.',
      'Put a heading above the row.',
    ],
    dos: [
      'Keep to the three to six figures people check most.',
      'Give every Stat the same parts, so the rows line up.',
    ],
    donts: [
      "Don't put anything but Stat in the row.",
      "Don't repeat a figure that a chart next to it already shows.",
    ],
    a11y: [
      'The row is one list, and each label is followed by its figure, its change and its note.',
      'Name the row after the heading above it with `aria-labelledby`.',
    ],
    props: ['minCol', 'children'],
  },
});
