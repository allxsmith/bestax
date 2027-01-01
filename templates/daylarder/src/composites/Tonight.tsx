import { useId } from 'react';
import { ReferenceArea, ReferenceLine } from 'recharts';
import { AreaChart } from '@allxsmith/bestax-charts';
import {
  Container,
  Paragraph,
  SegmentedControl,
  Span,
  Stat,
  StatusRegion,
  Stats,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { CAPACITY, NOW, RESERVE, clock, minuteClock } from '../data/building';
import { BAKE, OVEN_STARTS, planFor } from '../data/meter';
import { dollars, tenths, whole } from '../data/write';
import { sayIt, useIsPhone, usePicked, useSaid } from './hooks';
import { COLORS } from './sources';

/** What the night looks like, and the one thing left to choose: when to bake. */
export function Tonight() {
  const isPhone = useIsPhone();
  const [params, pick] = usePicked();
  const headingId = useId();
  const ovensId = useId();
  const first = OVEN_STARTS[0]!;
  const start =
    OVEN_STARTS.find(half => clock(half) === params.get('ovens')) ?? first;
  const plan = planFor(start);
  const less = planFor(first).bought - plan.bought;

  const headline =
    plan.gone === null
      ? 'The battery is full, and carries the whole of tonight’s bake.'
      : `The battery is full, and carries tonight’s bake until ${minuteClock(plan.gone)}.`;
  const said = useSaid(
    `Ovens on at ${clock(start)}. ${headline} ${tenths(plan.bought)} kWh to buy, for ${dollars(plan.cost)}.`
  );

  // A point is what the battery holds as a half hour ends, so it's named by
  // the time it ends. The last one measured starts the plan's line.
  const rows = plan.slots.map(slot => {
    const isPast = slot.day === 0 && slot.half < NOW;
    const isLast = slot.day === 0 && slot.half === NOW - 1;
    return {
      time: clock(slot.half + 1),
      soFar: isPast ? slot.level : null,
      planned: !isPast || isLast ? slot.level : null,
    };
  });
  const hours = isPhone
    ? ['16:00', '22:00', '04:00', '10:00']
    : ['13:00', '16:00', '19:00', '22:00', '01:00', '04:00', '07:00', '10:00'];
  const on = clock(start);
  const off = clock(start + BAKE);

  return (
    <section className="tonight" data-theme="dark" aria-labelledby={headingId}>
      <Container className="page-width">
        <div className="tonight-grid">
          <div className="tonight-words">
            <Paragraph className="is-quiet" mb="2">
              Thursday, June 18, 16:30
            </Paragraph>
            <Title as="h1" textSize={isPhone ? '3' : '2'} id={headingId} mb="4">
              {headline}
            </Title>
            <Paragraph className="is-quiet" mb="5">
              {plan.gone === null ? (
                'By the time it runs low the roof makes enough. Nothing to buy before noon.'
              ) : (
                <>
                  After that we buy <Strong>{tenths(plan.bought)} kWh</Strong>{' '}
                  for <Strong>{dollars(plan.cost)}</Strong>, until the roof
                  catches up.
                </>
              )}
              {less > 0.05
                ? ` That is ${tenths(less)} kWh less than starting at ${clock(first)}.`
                : null}
            </Paragraph>
            <Stats className="tonight-figures" minCol={4}>
              <Stat
                label="In the battery"
                value={whole(plan.ready)}
                description="kWh to use"
              />
              <Stat
                label="The bake"
                value={whole(plan.bake)}
                description="kWh, 4½ hours"
              />
              <Stat
                label="All else tonight"
                value={whole(plan.other)}
                description="kWh, some from sun"
              />
            </Stats>
            <div className="tonight-ovens">
              <Paragraph id={ovensId} textWeight="medium" mb="2">
                Turn the ovens on at
              </Paragraph>
              <SegmentedControl
                aria-labelledby={ovensId}
                color="primary"
                size={isPhone ? 'small' : undefined}
                value={clock(start)}
                onChange={value =>
                  pick({ ovens: value === clock(first) ? null : value })
                }
              >
                {OVEN_STARTS.map(half => (
                  <SegmentedControl.Segment key={half} value={clock(half)}>
                    {clock(half)}
                  </SegmentedControl.Segment>
                ))}
              </SegmentedControl>
            </div>
          </div>
          <div className="tonight-chart">
            <div className="sheet-head">
              <Title as="h2" textSize="5" mb="0">
                What’s in the battery
              </Title>
              <Paragraph className="is-quiet" textSize="7" aria-hidden="true">
                <Span className="key-line" mr="4">
                  So far
                </Span>
                <Span className="key-line is-dashed">Planned</Span>
              </Paragraph>
            </div>
            <AreaChart
              label="What’s in the battery, in kWh"
              description={`From midday to 10:00 tomorrow, with the ovens on from ${on} to ${off}.`}
              data={rows}
              dataKey="time"
              series={[
                { name: 'soFar', label: 'So far', color: COLORS.battery },
                {
                  name: 'planned',
                  label: 'Planned',
                  color: `color-mix(in oklab, ${COLORS.battery} 70%, transparent)`,
                  strokeDasharray: '5 4',
                },
              ]}
              curveType="linear"
              hasGradient={false}
              fillOpacity={0.3}
              connectNulls={false}
              valueFormatter={tenths}
              unit=" kWh"
              height={isPhone ? 260 : 360}
              chartProps={{
                margin: { top: 28, right: 24, bottom: 0, left: 0 },
              }}
              xAxisProps={{ ticks: hours, interval: 0, tickMargin: 8 }}
              yAxisProps={{
                domain: [0, CAPACITY],
                ticks: [0, 40, 80, CAPACITY],
                tickFormatter: whole,
                width: 36,
              }}
              referenceLines={[
                {
                  y: RESERVE,
                  label: isPhone ? 'Reserve' : `Reserve, ${RESERVE} kWh`,
                  labelPosition: 'insideBottomLeft',
                  color: 'var(--bulma-text-weak)',
                },
              ]}
            >
              <ReferenceArea
                x1={on}
                x2={off}
                fill={COLORS.sun}
                fillOpacity={0.17}
                label={{
                  value: isPhone ? 'Ovens on' : `Ovens on, ${on} to ${off}`,
                  position: 'insideTop',
                  dy: -26,
                  fill: 'var(--bulma-text)',
                  fontSize: 13,
                }}
              />
              <ReferenceLine
                x={clock(NOW)}
                stroke="var(--bulma-text-strong)"
                label={{
                  value: 'Now',
                  position: 'top',
                  fill: 'var(--bulma-text-strong)',
                  fontSize: 13,
                }}
              />
            </AreaChart>
          </div>
        </div>
      </Container>
      <StatusRegion items={said} describe={sayIt} />
    </section>
  );
}
