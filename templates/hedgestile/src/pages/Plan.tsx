import { useState } from 'react';
import { Link } from 'react-router';
import { Box, Icon, SegmentedControl, Title } from '@allxsmith/bestax-bulma';
import { Hills, HillsKey } from '../composites/Hills';
import { Marks, Of } from '../composites/Marks';
import { Sheet, Sums } from '../composites/Sheet';
import { Tip } from '../composites/Tip';
import { useTitle } from '../composites/useTitle';
import { useWide } from '../composites/useWide';
import {
  goalsOf,
  headline,
  money,
  movesOf,
  resultOf,
  summary,
  TOTALS,
  usePlan,
  walkEnd,
  type Goal,
  type Walk,
} from '../plan';

const WALKS: { kind: Walk; label: string; name: string }[] = [
  { kind: 'rough', label: 'A rough one', name: 'A rough run' },
  { kind: 'middling', label: 'A middling one', name: 'A middling run' },
  { kind: 'good', label: 'A good one', name: 'A good run' },
];

function GoalCard({ goal }: { goal: Goal }) {
  return (
    <Box className="sheet goal">
      <div className="goal-head">
        <span className="glyph">
          <Icon name={goal.icon} />
        </span>
        <div>
          <Title as="h3">
            <Link to={`/goals/${goal.id}`}>{goal.name}</Link>
          </Title>
          <p className="is-quiet">{goal.when}</p>
        </div>
      </div>
      <div className="goal-count">
        <Marks count={goal.count} />
        <p>
          <Of count={goal.count} />
          <span className="is-quiet">{goal.made}</span>
        </p>
      </div>
      <p className="goal-text">{goal.text}</p>
      <Tip isWarning={goal.isShort}>{goal.tip}</Tip>
    </Box>
  );
}

function Movers() {
  const { plan, givens } = usePlan();
  const { moves, from } = movesOf(plan, givens);
  const { lasts } = resultOf(plan, givens);
  const place = (count: number) => ((count - from) / (100 - from)) * 100;
  const here = place(lasts);
  return (
    <Sheet
      title="What moves it most"
      text={`One change at a time, and how many runs of 100 then last to ${givens.lastTo}.`}
      className="is-filling"
    >
      <ul className="moves">
        {moves.map(({ name, worse, better }) => {
          const side =
            better.lasts < lasts
              ? 'is-under'
              : worse.lasts > lasts
                ? 'is-over'
                : undefined;
          // The bar that goes farther is drawn first, so the other shows on it.
          const bars = side === 'is-over' ? [better, worse] : [worse, better];
          return (
            <li key={name} className={side}>
              <p className="move-name">{name}</p>
              <div className="move-bar" aria-hidden="true">
                {/* Each runs from the plan to where it ends, and both can be on
                  the same side of it. */}
                {bars.map(end => (
                  <span
                    key={end.text}
                    className={end.lasts < lasts ? 'is-worse' : 'is-better'}
                    style={{
                      left: `${Math.min(here, place(end.lasts))}%`,
                      width: `${Math.abs(here - place(end.lasts))}%`,
                    }}
                  />
                ))}
              </div>
              <p className="move-ends">
                {/* Each stays on its own side of the plan, or comes in from the
                  edge when there's no room for it there. */}
                <span
                  style={{
                    width: side ? undefined : `max(5.5rem, ${here}%)`,
                    marginInlineStart:
                      side === 'is-over'
                        ? `min(${here}%, 100% - 11rem)`
                        : undefined,
                  }}
                >
                  <strong>{worse.lasts}</strong> {worse.text}
                </span>{' '}
                <span
                  style={{
                    marginInlineEnd:
                      side === 'is-under'
                        ? `min(${100 - here}%, 100% - 11rem)`
                        : undefined,
                  }}
                >
                  <strong>{better.lasts}</strong> {better.text}
                </span>
              </p>
            </li>
          );
        })}
      </ul>
      <p className="sheet-foot is-quiet">
        The line between the colors is the plan, at {lasts}. The scale runs from{' '}
        {from} to 100.
      </p>
    </Sheet>
  );
}

export function Plan() {
  useTitle('The plan');
  const isWide = useWide();
  const { plan, givens } = usePlan();
  const [walk, setWalk] = useState<Walk>('rough');
  const result = resultOf(plan, givens);
  const goals = goalsOf(plan, givens);
  const walked = result.walk(walk);
  const { name } = WALKS.find(({ kind }) => kind === walk)!;
  const end = `${name}, ${walkEnd(walked, givens)}`;
  return (
    <>
      <section className="sky" aria-labelledby="plan-title">
        <div className="page sky-head">
          <div>
            <Title as="h1" id="plan-title">
              {headline(result)}
            </Title>
            <p className="page-lead">{summary(plan, givens, result)}</p>
          </div>
          <div className="walk">
            <p>
              <Icon name="shoe-prints" />
              Walk one run
            </p>
            <SegmentedControl
              aria-label="Walk one run"
              value={walk}
              onChange={kind => setWalk(kind as Walk)}
              color="primary"
            >
              {WALKS.map(({ kind, label }) => (
                <SegmentedControl.Segment key={kind} value={kind}>
                  {label}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          </div>
        </div>
        <Hills
          result={result}
          goals={goals}
          walked={{ run: walked, label: name }}
          height={isWide ? 480 : 330}
          label="Retirement savings, year by year"
          description={`What one run in four, half, three in four and nine in ten of a thousand runs have at least, in today’s dollars, until ${givens.lastTo}. ${end}.`}
        />
        <div className="page sky-foot">
          <HillsKey walked={end} />
          <p className="is-quiet">Retirement savings, in today’s dollars.</p>
        </div>
      </section>
      <div className="page">
        <div className="part-head">
          <Title as="h2">Three stiles to get over</Title>
          <p className="is-quiet">
            Each mark is five runs in a hundred. Filled ones make it.
          </p>
        </div>
        <div className="goals">
          {goals.map(goal => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
        <div className="halves">
          <Movers />
          <Sheet title="Where you start from">
            <Sums
              hasTotal
              rows={[
                { name: 'What you own', value: money(TOTALS.owned) },
                { name: 'What you owe', value: money(-TOTALS.owed) },
                { name: 'Net worth', value: money(TOTALS.worth) },
              ]}
            />
            <Sums
              hasTotal
              rows={[
                { name: 'Comes in each month', value: money(TOTALS.income) },
                { name: 'Goes out on living', value: money(-TOTALS.living) },
                { name: 'Goes to debts', value: money(-TOTALS.debts) },
                { name: 'Left to put away', value: money(TOTALS.left) },
              ]}
            />
          </Sheet>
        </div>
      </div>
    </>
  );
}
