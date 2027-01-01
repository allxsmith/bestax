import { Dot, type DotItemDotProps } from 'recharts';
import { LineChart } from '@allxsmith/bestax-charts';
import {
  Button,
  EmptyState,
  Icon,
  Paragraph,
  ScrollArea,
  Table,
} from '@allxsmith/bestax-bulma';
import { NOW, clock, hourClock, longDay } from '../data/building';
import type { HourRow } from '../data/figures';
import { dollars, tenths } from '../data/write';
import { useIsPhone } from './hooks';
import { COLORS, SourceMix } from './sources';

/** A dot on the hours above usual, and none on the rest. */
const aboveDot = ({ cx, cy, payload, key }: DotItemDotProps) =>
  payload?.isAbove ? (
    <Dot
      key={key}
      cx={cx}
      cy={cy}
      r={4.5}
      fill="var(--daylarder-above)"
      stroke="var(--bulma-scheme-main)"
      strokeWidth={2}
    />
  ) : (
    <g key={key} />
  );

/** A day of a circuit: its line against the usual range, and its hours in figures. */
export function DayHours({
  name,
  day,
  rows,
  onlyAbove,
  onShowAll,
}: {
  name: string;
  day: number;
  rows: HourRow[];
  onlyAbove: boolean;
  onShowAll: () => void;
}) {
  const isPhone = useIsPhone();
  const shown = onlyAbove ? rows.filter(row => row.isAbove) : rows;
  return (
    <div className="sheet-split is-even">
      <div>
        <LineChart
          label={`Power in each hour of ${longDay(day)}`}
          description="The band is the usual range. A dot marks an hour well above it."
          data={rows
            .filter(row => row.isWhole)
            .map(row => ({ ...row, time: hourClock(row.hour) }))}
          dataKey="time"
          series={[
            { name: 'use', label: 'Used', color: 'var(--bulma-text-strong)' },
          ]}
          bands={[
            {
              series: 'use',
              lower: 'low',
              upper: 'high',
              label: 'Usual range',
              lowerLabel: 'Usual, from',
              upperLabel: 'Usual, to',
            },
          ]}
          bandProps={{
            fill: COLORS.battery,
            fillOpacity: 0.3,
            stroke: 'none',
          }}
          lineProps={{ dot: aboveDot }}
          curveType="linear"
          valueFormatter={tenths}
          unit=" kWh"
          height={isPhone ? 260 : 368}
          xAxisProps={{ interval: isPhone ? 5 : 2, tickMargin: 8 }}
          yAxisProps={{ tickFormatter: String, width: 32, domain: [0, 'auto'] }}
          chartProps={{ margin: { top: 10, right: 20, bottom: 0, left: 0 } }}
        />
        {rows.some(row => !row.isWhole) ? (
          <Paragraph className="is-quiet" textSize="7" mt="2">
            {onlyAbove
              ? 'The hour still going joins the charts once it’s over.'
              : 'The hour still going is in the table so far, and joins the charts once it’s over.'}
          </Paragraph>
        ) : null}
      </div>
      {shown.length ? (
        <ScrollArea
          maxHeight="24.25rem"
          orientation="both"
          aria-label={`The hours of ${longDay(day)}`}
        >
          <Table
            isFullwidth
            className="figures hours-table"
            aria-label={`Power by hour on ${longDay(day)}`}
            mb="0"
          >
            <Table.Thead>
              <Table.Tr>
                <Table.Th scope="col">Hour</Table.Th>
                <Table.Th scope="col" className="is-figure">
                  kWh
                </Table.Th>
                <Table.Th scope="col" className="is-figure">
                  Usual
                </Table.Th>
                <Table.Th scope="col" className="is-mix">
                  Source
                </Table.Th>
                <Table.Th scope="col" className="is-figure">
                  Paid
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {shown.map(row => (
                <Table.Tr key={row.hour}>
                  <Table.Th scope="row">
                    {row.isWhole
                      ? hourClock(row.hour)
                      : `${hourClock(row.hour)} to ${clock(NOW)}`}
                    {row.isAbove ? (
                      <Icon
                        name="triangle-exclamation"
                        size="small"
                        className="above-usual"
                        ariaLabel="above usual"
                        ml="2"
                      />
                    ) : null}
                  </Table.Th>
                  <Table.Td className="is-figure">{tenths(row.use)}</Table.Td>
                  <Table.Td className="is-quiet is-figure">
                    {row.isWhole
                      ? `${tenths(row.low)}–${tenths(row.high)}`
                      : '–'}
                  </Table.Td>
                  <Table.Td className="is-mix">
                    <SourceMix power={row} />
                  </Table.Td>
                  <Table.Td className="is-figure">{dollars(row.paid)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      ) : (
        <EmptyState
          titleAs="h3"
          icon={<Icon name="circle-check" size="large" />}
          title="No hour was above usual"
          description={`${name} kept to its usual range on ${longDay(day)}.`}
        >
          <Button onClick={onShowAll}>Show all hours</Button>
        </EmptyState>
      )}
    </div>
  );
}
