import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Button, Icon } from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { Marks, Of } from '../composites/Marks';
import { say } from '../composites/Notice';
import { NumbersDialog, type Figure } from '../composites/NumbersDialog';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { whatIfAddress } from '../composites/useDraft';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import {
  choose,
  give,
  goalPage,
  goalsOf,
  isGoal,
  RANGES,
  usePlan,
  type Bar,
  type Choices,
  type Givens,
  type Goal,
} from '../plan';
import { NotFound } from './NotFound';

function AxisName({
  x = 0,
  y = 0,
  index = 0,
  width = 0,
  bars,
}: {
  x?: number;
  y?: number;
  index?: number;
  /** The whole axis, which the chart hands its names. */
  width?: number;
  bars: readonly Bar[];
}) {
  const isWide = useWide();
  const bar = bars[index];
  if (!bar) return null;
  // Where the names would touch, every second one is enough.
  const isCrowded = width / bars.length < 27;
  const isNamed = !isCrowded || index % 2 === 0;
  return (
    <text
      x={x}
      y={y + 12}
      textAnchor="middle"
      fill="var(--bulma-text-weak)"
      fontSize={isWide ? 14 : 13}
    >
      {isNamed && (isWide ? bar.short : bar.tiny)}
      {bar.under && (
        <tspan
          x={Math.max(x, 16)}
          dy={isNamed ? 19 : 31}
          fontWeight="700"
          fill="var(--bulma-text-strong)"
        >
          {bar.under}
        </tspan>
      )}
    </text>
  );
}

const figuresOf = (id: Goal['id'], plan: Choices, givens: Givens): Figure[] =>
  (
    ({
      house: [
        {
          name: 'deposit',
          label: 'What the deposit comes to',
          value: givens.deposit,
          unit: 'money',
          ...RANGES.deposit,
        },
        {
          name: 'house',
          label: 'Put in each month',
          value: plan.house,
          unit: 'money',
          ...RANGES.house,
        },
      ],
      college: [
        {
          name: 'tuition',
          label: 'A year of college',
          value: givens.tuition,
          unit: 'money',
          ...RANGES.tuition,
        },
        {
          name: 'college',
          label: 'Put in each month',
          value: plan.college,
          unit: 'money',
          ...RANGES.college,
        },
      ],
      'stop-work': [
        {
          name: 'stopAt',
          label: 'Stop work at',
          value: plan.stopAt,
          unit: 'count',
          ...RANGES.stopAt,
        },
        {
          name: 'spend',
          label: 'Spend each month after that',
          value: plan.spend,
          unit: 'money',
          ...RANGES.spend,
        },
        {
          name: 'save',
          label: 'Put away each month until then',
          value: plan.save,
          unit: 'money',
          ...RANGES.save,
        },
      ],
    }) satisfies Record<Goal['id'], Figure[]>
  )[id];

export function GoalPage() {
  const { id } = useParams();
  return isGoal(id) ? <OneGoal key={id} id={id} /> : <NotFound />;
}

function OneGoal({ id }: { id: Goal['id'] }) {
  const isWide = useWide();
  const { plan, givens } = usePlan();
  const [isEditing, setIsEditing] = useState(false);
  const goal = goalsOf(plan, givens).find(each => each.id === id)!;
  const page = goalPage(id, plan, givens);
  useTitle(goal.name);
  const { bars } = page.chart;
  const hasYears = bars.some(({ under }) => under);
  const save = ({ deposit, tuition, ...choices }: Record<string, number>) => {
    choose(choices);
    if (deposit !== undefined) give({ deposit });
    if (tuition !== undefined) give({ tuition });
    setIsEditing(false);
    say('The goal is saved, and the plan follows.');
  };
  return (
    <div className="page">
      <Link to="/" className="back">
        <Icon name="chevron-left" />
        The plan
      </Link>
      <PageHead
        title={page.title}
        text={page.lead}
        action={
          <Button onClick={() => setIsEditing(true)}>
            <Icon name="pen" />
            <span>Edit the goal</span>
          </Button>
        }
      />
      <div className="halves">
        <Sheet title={page.chart.title} text={page.chart.text}>
          {bars.length === 0 ? (
            <p className="none">{page.chart.none}</p>
          ) : (
            <BarChart
              className="bars"
              label={page.chart.title}
              description={page.chart.text}
              data={bars.map(({ name, count }) => ({ name, count }))}
              dataKey="name"
              series={[
                { name: 'count', label: 'Runs of 100', color: 'var(--bar-1)' },
              ]}
              height={300}
              hasYAxis={false}
              hasLegend={false}
              showLabels
              valueFormatter={count =>
                count || id === 'college' ? String(count) : 'Under 1'
              }
              gridProps={{ strokeDasharray: undefined }}
              barProps={{
                // A count of none still has its figure written.
                minPointSize: 1,
                maxBarSize: isWide ? 36 : 24,
                radius: [4, 4, 0, 0],
                isAnimationActive: false,
              }}
              xAxisProps={{
                interval: 0,
                height: hasYears ? 48 : 30,
                tick: <AxisName bars={bars} />,
              }}
              chartProps={{ margin: { top: 26, right: 0, bottom: 0, left: 0 } }}
            />
          )}
        </Sheet>
        <Sheet title={page.changes.title} text={page.changes.text}>
          <ul className="changes">
            {page.changes.list.map(({ name, note, value }) => (
              <li key={name}>
                <span>
                  {name}
                  <span className="is-quiet">{note}</span>
                </span>
                <strong>{value}</strong>
              </li>
            ))}
          </ul>
          {page.toTry ? (
            <Button
              as={Link}
              to={whatIfAddress(plan, page.toTry.tries)}
              isFullwidth
              aria-label={`Try it on the whole plan: ${page.toTry.name.toLowerCase()}`}
            >
              <span>Try it on the whole plan</span>
              <Icon name="arrow-right" />
            </Button>
          ) : (
            <p className="is-quiet">
              The plan is already as far as its sliders go.
            </p>
          )}
        </Sheet>
      </div>
      <Sheet className="after">
        <div>
          <h2 className="sheet-title">{page.after.title}</h2>
          <p>{page.after.text}</p>
        </div>
        <div className="after-count">
          <Marks count={goal.count} />
          <p>
            <Of count={goal.count} />{' '}
            <span className="is-quiet">{goal.made}</span>
          </p>
        </div>
      </Sheet>
      <NumbersDialog
        title={goal.name}
        figures={figuresOf(id, plan, givens)}
        isOpen={isEditing}
        onSave={save}
        onClose={() => setIsEditing(false)}
      />
    </div>
  );
}
