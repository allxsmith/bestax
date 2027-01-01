import { useMemo, useRef } from 'react';
import { useNavigate } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Paragraph,
  SegmentedControl,
  Select,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { Decision, freeWords } from '../composites/Decision';
import {
  sayIt,
  useKeepSplit,
  usePicked,
  useSaid,
  useTitle,
} from '../composites/hooks';
import { Lanes } from '../composites/Lanes';
import { Keys, MADE_OR_LOST, Totals } from '../composites/money';
import { MoneyOutIn } from '../composites/MoneyOutIn';
import { NextHundred } from '../composites/NextHundred';
import { Part } from '../composites/Part';
import { campaignPath } from '../composites/paths';
import {
  MONTH_FROM,
  PLAN_BEFORE,
  bookingsOf,
  entriesOf,
  inRange,
  isRunning,
  isSamePlan,
  placedIn,
  planFromAddress,
  planToAddress,
  pointsOf,
  totalOf,
  type Plan,
  type Range,
} from '../data/figures';
import { LEDGER } from '../data/ledger';
import {
  CAMPAIGNS,
  DAYS,
  KINDS,
  LEFT,
  PER_BOOKING,
  dateOf,
  type Kind,
} from '../data/season';
import { money } from '../data/write';

const KIND_NAMES = Object.entries(KINDS) as [Kind, string][];

/** Every campaign's points and total over a range, what made the most first. */
const lanesOver = (range: Range) =>
  CAMPAIGNS.map(campaign => {
    const entries = entriesOf(campaign.id);
    return {
      campaign,
      points: pointsOf(entries, range),
      total: totalOf(entries.filter(inRange(range))),
    };
  }).sort((a, b) => b.total.net - a.total.net);

export function Overview() {
  useTitle('Overview');
  const navigate = useNavigate();
  const keep = useKeepSplit();
  const [params, pick] = usePicked();
  const kindRef = useRef<HTMLSelectElement>(null);
  const range: Range = params.get('range') === 'month' ? 'month' : 'season';
  const isWeekly = range === 'season';
  const kind = KIND_NAMES.find(([id]) => id === params.get('kind'))?.[0];
  const state = ['running', 'ended'].find(id => id === params.get('state'));
  const split = params.get('split');
  const plan = useMemo(() => planFromAddress(split) ?? PLAN_BEFORE, [split]);
  const setPlan = (next: Plan) =>
    pick({
      split: isSamePlan(next, PLAN_BEFORE) ? null : planToAddress(next),
    });

  const all = useMemo(() => lanesOver(range), [range]);
  const domain = useMemo((): [number, number] => {
    const nets = all.flatMap(lane => lane.points.map(point => point.net ?? 0));
    return [Math.min(...nets) * 1.05, Math.max(...nets) * 1.05];
  }, [all]);
  const lanes = all.filter(
    ({ campaign }) =>
      (!kind || campaign.kind === kind) &&
      (!state || isRunning(campaign.id) === (state === 'running'))
  );
  const ids = new Set(lanes.map(({ campaign }) => campaign.id));
  const shown = LEDGER.filter(entry => ids.has(entry.campaign));
  const free = LEFT - placedIn(plan);
  const dates = `${dateOf(isWeekly ? 0 : MONTH_FROM)} to ${dateOf(DAYS - 1)}`;
  const which =
    lanes.length === CAMPAIGNS.length
      ? 'Every campaign'
      : lanes.length === 1
        ? 'The one shown above'
        : `The ${lanes.length} shown above`;

  const saidPlan = useSaid(
    `${bookingsOf(plan)} bookings by October 31, by our estimate. ${freeWords(free)}.`
  );
  const saidLanes = useSaid(
    `${lanes.length} of ${CAMPAIGNS.length} campaigns shown, ${dates}.`
  );

  return (
    <>
      <Decision plan={plan} onPlan={setPlan} />
      <Container className="page-width page-body">
        <Part
          title={`${isWeekly ? 'The season' : 'The last four weeks'}, campaign by campaign`}
          lead={`What each one made or lost ${isWeekly ? 'every week' : 'every day'}: its bookings, at ${money(PER_BOOKING)} each after cabin costs, less what we spent on it. All are drawn to one scale. Press a ${isWeekly ? 'week' : 'day'} to open the campaign there.`}
        >
          <div className="controls">
            <SegmentedControl
              aria-label="Range"
              color="primary"
              value={range}
              onChange={value =>
                pick({ range: value === 'month' ? 'month' : null })
              }
            >
              <SegmentedControl.Segment value="season">
                13 weeks
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="month">
                4 weeks
              </SegmentedControl.Segment>
            </SegmentedControl>
            <Select
              ref={kindRef}
              aria-label="Kind"
              value={kind ?? ''}
              onChange={event => pick({ kind: event.target.value || null })}
            >
              <option value="">Every kind</option>
              {KIND_NAMES.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="State"
              value={state ?? ''}
              onChange={event => pick({ state: event.target.value || null })}
            >
              <option value="">Running or ended</option>
              <option value="running">Running</option>
              <option value="ended">Ended</option>
            </Select>
            <Paragraph className="is-quiet controls-note" textSize="7">
              {free > 0
                ? `${money(free)} not placed yet.`
                : `All ${money(LEFT)} is placed. Take from one to give to another.`}
            </Paragraph>
          </div>
          {lanes.length ? (
            <>
              <Keys items={MADE_OR_LOST} />
              <Lanes
                lanes={lanes}
                domain={domain}
                isWeekly={isWeekly}
                dates={dates}
                plan={plan}
                free={free}
                onPlan={setPlan}
                onOpen={(id, week) => {
                  // A press outside a campaign's run opens its whole season.
                  const ran = entriesOf(id).some(entry => entry.week === week);
                  void navigate(keep(campaignPath(id, ran ? week : undefined)));
                }}
              />
              <Totals total={totalOf(shown.filter(inRange(range)))} />
            </>
          ) : (
            <EmptyState
              titleAs="h3"
              icon={<Icon name="flag" size="large" />}
              title={`No ${state} campaign of this kind`}
              description={
                state === 'ended'
                  ? 'Every one of them is still running.'
                  : 'Every one of them has ended.'
              }
            >
              <Button
                onClick={() => {
                  pick({ kind: null, state: null });
                  // The button goes with the empty state.
                  kindRef.current?.focus();
                }}
              >
                Show every campaign
              </Button>
            </EmptyState>
          )}
        </Part>

        <div className="part-pair">
          <Part
            title="What the next $100 brings back"
            lead="On top of the split above. It evens out as the money moves to where it works."
          >
            <NextHundred plan={plan} />
          </Part>
          {lanes.length ? (
            <Part
              title="Money out, money in"
              lead={`${which}, ${isWeekly ? 'week by week' : 'day by day'}, ${dates}.`}
            >
              <MoneyOutIn points={pointsOf(shown, range)} isWeekly={isWeekly} />
            </Part>
          ) : null}
        </div>
      </Container>
      <StatusRegion items={saidPlan} describe={sayIt} />
      <StatusRegion items={saidLanes} describe={sayIt} />
    </>
  );
}
