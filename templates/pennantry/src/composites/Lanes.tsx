import { Link } from 'react-router';
import { Numberinput, Paragraph, Span, Title } from '@allxsmith/bestax-bulma';
import {
  PLAN_BEFORE,
  bringsBy,
  isRunning,
  lastWeekOf,
  type Plan,
  type Point,
  type Total,
} from '../data/figures';
import { LEFT, dateOf, type Campaign } from '../data/season';
import { count, money } from '../data/write';
import { useIsDesktop, useKeepSplit } from './hooks';
import { Net } from './money';
import { NetChart } from './NetChart';
import { campaignPath } from './paths';

export interface Lane {
  campaign: Campaign;
  points: Point[];
  total: Total;
}

/** The dates a lane's points run between, under the lanes. */
function Ruler({ points }: { points: Point[] }) {
  const every = points.length > 13 ? 7 : 4;
  return (
    <div className="ruler is-quiet" aria-hidden="true">
      {points.map((point, index) =>
        index % every ? null : (
          <span
            key={point.when}
            className={index === points.length - 1 ? 'is-last' : undefined}
            // Where the chart above puts this point, which no class can hold.
            style={{ left: `${(index / (points.length - 1)) * 100}%` }}
          >
            {point.when.split(' to ')[0]}
          </span>
        )
      )}
    </div>
  );
}

/**
 * The campaigns, one under another on one scale, each with what it made or
 * lost and its share of the money that's left.
 */
export function Lanes({
  lanes,
  domain,
  isWeekly,
  dates,
  plan,
  free,
  onPlan,
  onOpen,
}: {
  lanes: Lane[];
  /** The scale they share, which picking fewer of them doesn't change. */
  domain: [number, number];
  isWeekly: boolean;
  dates: string;
  plan: Plan;
  /** What isn't placed yet, in dollars. */
  free: number;
  onPlan: (plan: Plan) => void;
  onOpen: (id: string, week: number) => void;
}) {
  const isDesktop = useIsDesktop();
  const keep = useKeepSplit();
  return (
    <div className="lanes">
      <Paragraph
        className="lanes-head is-quiet"
        textSize="7"
        aria-hidden="true"
      >
        <Span>Campaign</Span>
        <Span>{dates}</Span>
        <Span className="is-figure">Spent</Span>
        <Span className="is-figure">Made or lost</Span>
        <Span>For Oct 19 to 31, $</Span>
        <Span className="is-figure">Would bring</Span>
      </Paragraph>
      <ul>
        {lanes.map(({ campaign, points, total }) => {
          const { id, name } = campaign;
          const sum = plan[id] ?? 0;
          return (
            <li key={id} className="lane">
              <div className="lane-name">
                <Title as="h3" textSize="5" mb="0">
                  <Link to={keep(campaignPath(id))}>{name}</Link>
                </Title>
                <Paragraph className="is-quiet" textSize="7">
                  {campaign.how}
                </Paragraph>
              </div>
              <div className="lane-chart">
                <NetChart
                  label={`${name}: made or lost ${isWeekly ? 'each week' : 'each day'}`}
                  points={points}
                  domain={domain}
                  height={isDesktop ? 84 : 76}
                  onPick={week => onOpen(id, week)}
                />
                {isDesktop ? null : <Ruler points={points} />}
              </div>
              <Paragraph className="lane-spent is-figure">
                <Span className="lane-label">Spent </Span>
                {money(total.spend)}
              </Paragraph>
              <Paragraph className="lane-net is-figure">
                <Net value={total.net} />
              </Paragraph>
              {isRunning(id) ? (
                <>
                  <div className="lane-plan">
                    <Span className="lane-label" aria-hidden="true">
                      For Oct 19 to 31, $
                    </Span>
                    <Numberinput
                      aria-label={`Dollars for ${name}, October 19 to 31`}
                      labels={{
                        increase: `Give $100 to ${name}`,
                        decrease: `Take $100 from ${name}`,
                      }}
                      value={sum}
                      min={0}
                      max={Math.min(LEFT, sum + free)}
                      step={100}
                      controlsPosition="both"
                      onChange={value =>
                        onPlan({
                          ...PLAN_BEFORE,
                          ...plan,
                          [id]: Math.round(value),
                        })
                      }
                    />
                  </div>
                  <Paragraph className="lane-brings is-figure">
                    <Span className="lane-label">Would bring </Span>
                    {count(bringsBy(campaign, sum))}
                    <Span className="lane-label"> bookings</Span>
                  </Paragraph>
                </>
              ) : (
                <Paragraph className="lane-ended is-quiet">
                  Ended {dateOf(lastWeekOf(id) * 7 + 6)}
                </Paragraph>
              )}
            </li>
          );
        })}
      </ul>
      {isDesktop && lanes[0] ? (
        <div className="lane is-ruler">
          <Ruler points={lanes[0].points} />
        </div>
      ) : null}
    </div>
  );
}
