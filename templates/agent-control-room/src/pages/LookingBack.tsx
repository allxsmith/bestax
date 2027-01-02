import { useRef, useState } from 'react';
import { BarChart } from '@allxsmith/bestax-charts';
import { Button, Icon, Loader, Select, Title } from '@allxsmith/bestax-bulma';
import type { Day, History } from '../agents';
import { saveFile } from '../blocks/file-save';
import { focusIfLost } from '../blocks/lost-focus';
import { ClearDisc } from '../composites/art';
import { useFocusAfter } from '../composites/NeedCard';
import { PageHead, Panel } from '../composites/Panel';
import { SplitBar } from '../composites/SplitBar';
import { useDay, useHistory } from '../day';
import { useIsDesktop, usePicked, useTitle } from '../hooks';
import {
  askRows,
  askTotals,
  costByDay,
  costNote,
  endings,
  lastDays,
  leastSure,
  neverRefused,
  waitsByHour,
} from '../reading';
import { NotFound } from './NotFound';
import { csv, hourAm, longDay, many, money, shortDay } from '../write';

const DATA = 'var(--clackbox-data)';
const PALE = 'var(--clackbox-data-pale)';
const STOP = 'var(--clackbox-stop)';

const nameIn = (day: Day, id: string) =>
  day.agents.find(agent => agent.id === id)?.setup.name ?? id;

/** The question you could stop being asked, and a way to. */
function Habit({ history }: { history: History }) {
  const { day, send } = useDay();
  const [isLeft, setIsLeft] = useState(false);
  const [changed, setChanged] = useState<{
    agentId: string;
    leverId: string;
    one: string;
  }>();
  const found = neverRefused(day, history);
  const ref = useRef<HTMLDivElement>(null);
  useFocusAfter(changed ? 'changed' : 'asking', false, ref);

  const pull = async (
    { agentId, leverId }: { agentId: string; leverId: string },
    reach: 'alone' | 'ask'
  ) => {
    const agent = day.agents.find(({ id }) => id === agentId)!;
    return send(
      to =>
        to.save(agentId, {
          ...agent.setup,
          levers: agent.setup.levers.map(lever =>
            lever.id === leverId ? { ...lever, reach } : lever
          ),
        }),
      reach === 'alone'
        ? `${agent.setup.name} does those alone now.`
        : `${agent.setup.name} asks about those again.`
    );
  };

  if (changed)
    return (
      <div ref={ref} className="habit is-done">
        <ClearDisc />
        <div className="habit-words">
          <Title as="h2" className="head-4">
            {nameIn(day, changed.agentId)} does those alone now
          </Title>
          <p>It won’t stop to ask you about {changed.one}.</p>
        </div>
        <div className="habit-actions">
          <Button
            size="large"
            onClick={async () => {
              if (await pull(changed, 'ask')) setChanged(undefined);
            }}
          >
            Undo
          </Button>
        </div>
      </div>
    );
  if (!found || isLeft) return null;
  const hours = Math.round(found.held / 60);
  return (
    <div ref={ref} className="habit">
      <ClearDisc />
      <div className="habit-words">
        <Title as="h2" className="head-4">
          You’ve never said no to {found.one}
        </Title>
        <p>
          {found.yes} asked and {found.yes} allowed since{' '}
          {longDay(history.days[0]!)}. Waiting for those answers held{' '}
          {nameIn(day, found.agentId)} up for {many(hours, 'hour')}.
        </p>
      </div>
      <div className="habit-actions">
        <Button
          size="large"
          onClick={async () => {
            if (await pull(found, 'alone')) setChanged(found);
          }}
        >
          Let it do those alone
        </Button>
        <Button
          size="large"
          className="is-plain"
          onClick={() => {
            setIsLeft(true);
            // It goes with its buttons, so the page takes the focus.
            requestAnimationFrame(() =>
              focusIfLost(document.querySelector('main'))
            );
          }}
        >
          Not now
        </Button>
      </div>
    </div>
  );
}

const RANGES = [
  { days: 20, value: 'all' },
  { days: 5, value: 'week' },
];

/** Round steps up to just past the highest figure. */
function ticksTo(most: number, steps: number[]) {
  const step = steps.find(by => most / by <= 4) ?? steps.at(-1)!;
  return Array.from(
    { length: Math.ceil(most / step) + 1 },
    (_, index) => index * step
  );
}

function Report({ all }: { all: History }) {
  const { day } = useDay();
  const isDesktop = useIsDesktop();
  const [params, pick] = usePicked();
  const range =
    RANGES.find(({ value }) => value === params.get('days')) ?? RANGES[0]!;
  const history = lastDays(all, range.days);
  const { days } = history;
  const totals = askTotals(history);
  const rows = askRows(history);
  const most = Math.max(...rows.map(({ yes, no }) => yes + no));
  const waits = waitsByHour(history);
  const longest = waits.reduce((a, b) => (b.hours > a.hours ? b : a));
  const costs = costByDay(history);
  const ends = endings(history.runs);
  const waitTicks = ticksTo(longest.hours, [1, 2, 4, 5, 10]);
  const costTicks = ticksTo(
    Math.max(...costs.map(({ cost }) => cost / 100)),
    [5, 10, 20, 50]
  );
  const isQuiet = totals.asked === 0;
  const share = Math.round((totals.yes / totals.asked) * 100);
  return (
    <>
      <PageHead
        title={
          isQuiet ? (
            'Nobody asked you anything'
          ) : (
            <>
              <span className="headline">You say yes {share} times </span>
              <span className="headline">in a hundred</span>
            </>
          )
        }
        lead={
          isQuiet
            ? `Your agents ran for ${many(days.length, 'working day')} without a question.`
            : `${totals.asked} questions in ${many(days.length, 'working day')}. Each one waited about ${totals.waited} minutes for you.`
        }
      >
        <Select
          aria-label="Dates"
          value={range.value}
          onChange={event =>
            pick({
              days: event.target.value === 'all' ? null : event.target.value,
            })
          }
        >
          <option value="all">
            {shortDay(all.days[0]!)} to {shortDay(all.days.at(-1)!)}
          </option>
          <option value="week">The last five days</option>
        </Select>
        <Button
          onClick={() =>
            saveFile(
              `questions-${days[0]}-to-${days.at(-1)}.csv`,
              csv([
                [
                  'Date',
                  'Agent',
                  'What it asked',
                  'You said',
                  'Minutes waited',
                ],
                ...history.asks.map(({ date, agentId, what, said, waited }) => [
                  date,
                  nameIn(day, agentId),
                  what,
                  said,
                  String(waited),
                ]),
              ]),
              'text/csv'
            )
          }
        >
          <Icon name="download" />
          <span>Save as CSV</span>
        </Button>
      </PageHead>
      <Habit history={all} />
      <div className="split is-back">
        {isQuiet ? null : (
          <>
            <Panel
              title="What they asked, and what you said"
              about="The average wait for your answer is on the right."
            >
              <ul className="asks">
                {rows.map(({ leverId, name, agentId, yes, no, waited }) => (
                  <li key={leverId}>
                    <p className="asks-name">
                      <strong>{name}</strong>
                      <span className="is-quiet is-small">
                        {nameIn(day, agentId)}
                      </span>
                    </p>
                    <p className="asks-bar">
                      <SplitBar
                        most={most}
                        parts={[
                          { color: DATA, value: yes },
                          { color: STOP, value: no },
                        ]}
                      />
                      <span className="figure is-small">
                        {yes} yes{no ? `, ${no} no` : ''}
                      </span>
                    </p>
                    <p className="figure asks-wait">
                      <span className="is-sr-only">Waited about </span>
                      {waited} min
                    </p>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel
              title={`They wait longest at ${longest.hour === 12 ? 'lunch' : hourAm(longest.hour)}`}
              about={`Hours spent waiting for you, by time of day, ${Math.round(rows.reduce((sum, { held }) => sum + held, 0) / 60)} in all.`}
            >
              <BarChart
                label="Hours spent waiting for you, by time of day"
                data={waits.map(({ hour, hours }) => ({
                  hour: hourAm(hour),
                  hours,
                }))}
                dataKey="hour"
                series={[{ name: 'hours', label: 'Hours waited', color: DATA }]}
                height={isDesktop ? 400 : 280}
                hasLegend={false}
                valueFormatter={value => `${value} h`}
                barProps={{ maxBarSize: 24, radius: [4, 4, 0, 0] }}
                xAxisProps={{ interval: isDesktop ? 0 : 1 }}
                yAxisProps={{
                  width: 32,
                  ticks: waitTicks,
                  domain: [0, waitTicks.at(-1)!],
                  tickFormatter: (value: number) => String(value),
                }}
              />
            </Panel>
          </>
        )}
        <Panel
          title={`${money(costs.reduce((sum, { cost }) => sum + cost, 0))} in ${many(days.length, 'day')}`}
          about={costNote(history)}
        >
          <BarChart
            label="What the agents cost each day"
            data={costs.map(({ date, cost }) => ({
              day: shortDay(date),
              cost: cost / 100,
            }))}
            dataKey="day"
            series={[{ name: 'cost', label: 'Cost', color: DATA }]}
            height={270}
            hasLegend={false}
            valueFormatter={value => money(Math.round(value * 100))}
            barProps={{ maxBarSize: 24, radius: [4, 4, 0, 0] }}
            xAxisProps={{ interval: days.length > 5 ? 4 : 0 }}
            yAxisProps={{
              width: 36,
              ticks: costTicks,
              domain: [0, costTicks.at(-1)!],
              tickFormatter: (value: number) => `$${value}`,
            }}
          />
        </Panel>
        <Panel
          title={`${ends.ok} of ${ends.all} runs got there`}
          about={`You finished ${ends.help} by hand, and ${ends.failed || 'none'} ${ends.failed === 1 ? 'was' : 'were'} given up.`}
        >
          <ul className="ends">
            {leastSure(history, 5).map(each => (
              <li key={each.agentId}>
                <strong>{nameIn(day, each.agentId)}</strong>
                <SplitBar
                  most={each.all}
                  parts={[
                    { color: DATA, value: each.ok },
                    { color: PALE, value: each.help },
                    { color: STOP, value: each.failed },
                  ]}
                />
                <span className="figure is-quiet">
                  {each.ok} of {each.all}
                  <span className="is-sr-only">
                    {' '}
                    got there, you finished {each.help}, {each.failed} given up
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="ends-key is-quiet is-small" aria-hidden="true">
            {[
              [DATA, 'Got there'],
              [PALE, 'You finished it'],
              [STOP, 'Given up'],
            ].map(([color, text]) => (
              <span key={text}>
                <i style={{ background: color }} />
                {text}
              </span>
            ))}
          </p>
        </Panel>
      </div>
    </>
  );
}

export function LookingBack() {
  useTitle('Looking back');
  const { value, failed, again } = useHistory();
  if (value && !value.runs.length)
    return (
      <NotFound
        title="Nothing to look back on yet"
        about="Once your agents have run for a day, it’s added up here."
      />
    );
  if (value) return <Report all={value} />;
  if (failed)
    return (
      <div className="nothing">
        <Title as="h1" className="head-3">
          The last days can’t be shown
        </Title>
        <Button color="primary" onClick={again}>
          Try again
        </Button>
      </div>
    );
  return <Loader aria-label="Adding up the last days" />;
}
