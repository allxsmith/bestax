import { useMemo, useState } from 'react';
import {
  Button,
  Column,
  Columns,
  NumberFormatter,
  SegmentedControl,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { Page, Sheet } from '../composites/Page';
import { GRID } from '../composites/chart';
import { Row, Rows } from '../composites/Row';
import { useIsPhone } from '../composites/useIsPhone';
import {
  AIM,
  allOf,
  daysBefore,
  GROUPS,
  HOURS,
  loudest,
  runningNow,
  sumOf,
  USUAL,
  wattsOf,
} from '../data/energy';
import { useSettings } from '../data/settings';
import { byCasey, clock, deviceOf, isOn, useHome } from '../home';
import { since } from '../data/alerts';

const kwh = (value: number) => value.toFixed(1);
const dollars = (value: number) =>
  value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const shortDay = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** What's on longer than it usually is, and how long that is. */
const LONG = [
  { id: 'towel-rail', icon: 'fire', hours: 2 },
  { id: 'study-screen', icon: 'desktop', hours: 0 },
  { id: 'bath-fan', icon: 'fan', hours: 0 },
];

const PERIODS = {
  day: { name: 'Today', title: 'Hour by hour', what: 'since midnight' },
  week: { name: 'Week', title: 'Day by day', what: 'in the last 7 days' },
  month: { name: 'Month', title: 'Day by day', what: 'in the last 30 days' },
} as const;
type Period = keyof typeof PERIODS;

function LeftOn() {
  const { home, today, run } = useHome();
  const left = LONG.filter(({ id }) => isOn(home, id));
  return (
    <Sheet title="Left on, maybe">
      {left.length ? (
        <>
          <Rows>
            {left.map(({ id, icon, hours }) => {
              const device = deviceOf(home, id);
              const started = since(today, id, set => set.on === true);
              const long = started
                ? Math.round(
                    (home.at.getTime() - started.getTime()) / 3_600_000
                  )
                : 0;
              const empty = since(
                today,
                'study-lamp-1',
                set => set.on === false
              );
              return (
                <Row
                  key={id}
                  icon={icon}
                  name={device?.name}
                  note={
                    id === 'study-screen' && empty
                      ? `No one in there since ${clock(empty)}`
                      : hours
                        ? `On for ${long} hours, usually ${hours}`
                        : `On since ${started ? clock(started) : 'yesterday'}`
                  }
                >
                  <Button
                    onClick={() =>
                      void run(
                        [{ deviceId: id, set: { on: false } }],
                        byCasey('machine', `${device?.name} off`)
                      )
                    }
                  >
                    Turn off
                  </Button>
                </Row>
              );
            })}
          </Rows>
          <p className="note-box">
            Turned off at the usual time,{' '}
            {left.length === 1
              ? 'it'
              : left.length === 2
                ? 'these two'
                : 'these three'}{' '}
            would save about{' '}
            <strong>{`$${[3, 6, 9][left.length - 1]} a month`}</strong>.
          </p>
        </>
      ) : (
        <p className="quiet">Nothing’s on that usually isn’t.</p>
      )}
    </Sheet>
  );
}

export function Energy() {
  const { home } = useHome();
  const {
    settings: { price },
  } = useSettings();
  const [period, setPeriod] = useState<Period>('day');
  const isPhone = useIsPhone();
  const rows = runningNow(home);
  const days = useMemo(() => daysBefore(home.at), [home.at]);
  const shown = useMemo(
    () =>
      period === 'day'
        ? HOURS
        : days
            .slice(period === 'week' ? -7 : -30)
            .map(day => ({ ...day, label: shortDay(day.date) })),
    [period, days]
  );
  const all = allOf(shown);
  const most = Math.max(...rows.map(row => row.watts));
  const { title, what } = PERIODS[period];
  return (
    <Page
      title="Energy"
      heading={`${loudest(rows)} of what’s running`}
      lead={`${kwh(all)} kWh ${what}, ${dollars(all * price)}.${period === 'day' ? ` By this time on a Thursday it’s usually ${USUAL}.` : ` That’s ${kwh(all / shown.length)} a day.`}`}
      action={
        <SegmentedControl
          aria-label="Show"
          value={period}
          onChange={value => setPeriod(value as Period)}
          mb="0"
        >
          {Object.entries(PERIODS).map(([value, { name }]) => (
            <SegmentedControl.Segment key={value} value={value}>
              {name}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <Columns isDesktop className="sheets">
        <Column>
          <Sheet title={title} aside={<span className="quiet">kWh</span>}>
            <BarChart
              label={`Power used ${what}, by what used it`}
              type="stacked"
              hasLegend
              legendPosition="top"
              data={shown}
              dataKey="label"
              series={GROUPS.map(({ id, label, color }) => ({
                name: id,
                label: `${label} ${kwh(sumOf(shown, id))}`,
                color,
              })).reverse()}
              valueFormatter={value => value.toFixed(2)}
              unit=" kWh"
              gridProps={GRID}
              height={isPhone ? 340 : 400}
              xAxisProps={{
                interval:
                  period === 'week'
                    ? 0
                    : period === 'day'
                      ? 2
                      : isPhone
                        ? 9
                        : 4,
                tickMargin: 8,
              }}
              yAxisProps={{ width: 36, tickFormatter: String }}
              barProps={{
                stroke: 'var(--bulma-scheme-main)',
                strokeWidth: 1.5,
                maxBarSize: 24,
              }}
              chartProps={{ margin: { top: 8, right: 4, bottom: 0, left: 0 } }}
            />
          </Sheet>
        </Column>
        <Column sizeDesktop="4">
          <Sheet
            title="Running now"
            aside={
              <span className="quiet">
                <NumberFormatter
                  value={wattsOf(rows) / 1000}
                  format={{ maximumFractionDigits: 1 }}
                />{' '}
                kW
              </span>
            }
          >
            <ul className="running" role="list">
              {rows.map(({ name, where, watts, group }) => (
                <li key={name}>
                  <div>
                    <span>
                      <strong>{name}</strong>{' '}
                      <span className="quiet">{where}</span>
                    </span>
                    <span>
                      <NumberFormatter value={watts} /> W
                    </span>
                  </div>
                  <span
                    className="running-bar"
                    style={{
                      width: `${Math.max(1, (watts / most) * 100)}%`,
                      background: GROUPS.find(one => one.id === group)?.color,
                    }}
                  />
                </li>
              ))}
            </ul>
          </Sheet>
        </Column>
      </Columns>
      <Columns isDesktop className="sheets">
        <Column sizeDesktop="4">
          <LeftOn />
        </Column>
        <Column>
          <Sheet
            title="The month"
            aside={<span className="quiet">kWh a day, last 30 days</span>}
          >
            <BarChart
              label="Power used in each of the last 30 days"
              type="stacked"
              data={days.map((day, at) => ({
                day: shortDay(day.date),
                [at === days.length - 1 ? 'soFar' : 'kwh']: day.kwh,
              }))}
              dataKey="day"
              series={[
                { name: 'kwh', label: 'Used', color: 'var(--chart-1)' },
                {
                  name: 'soFar',
                  label: 'Today so far',
                  color:
                    'color-mix(in oklab, var(--chart-1) 45%, var(--bulma-scheme-main))',
                },
              ]}
              referenceLines={[{ y: AIM, color: 'var(--bulma-text-strong)' }]}
              valueFormatter={kwh}
              unit=" kWh"
              gridProps={GRID}
              height={250}
              xAxisProps={{ interval: isPhone ? 9 : 4, tickMargin: 8 }}
              yAxisProps={{ width: 36, tickFormatter: String }}
              barProps={{ radius: [4, 4, 0, 0], maxBarSize: 20 }}
              chartProps={{ margin: { top: 8, right: 4, bottom: 0, left: 0 } }}
            />
            <p className="quiet chart-note">
              The dashed line is the {AIM} kWh a day you aimed for. Today is
              paler because it isn’t finished.
            </p>
          </Sheet>
        </Column>
      </Columns>
    </Page>
  );
}
