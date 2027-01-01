import { useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Paragraph,
  SegmentedControl,
  Select,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  sayIt,
  useIsPhone,
  useKeepSplit,
  usePicked,
  useSaid,
  useTitle,
} from '../composites/hooks';
import { Keys, MADE_OR_LOST, Totals } from '../composites/money';
import { NetChart } from '../composites/NetChart';
import { Part } from '../composites/Part';
import { campaignPath } from '../composites/paths';
import { SameMoney } from '../composites/SameMoney';
import { ToBooking } from '../composites/ToBooking';
import { WeekPicker } from '../composites/WeekPicker';
import { WhatRan, isStillOn } from '../composites/WhatRan';
import {
  entriesOf,
  isRunning,
  pointsOf,
  totalOf,
  trendOf,
} from '../data/figures';
import {
  CAMPAIGNS,
  WEEKS,
  campaignOf,
  weekFromAddress,
  weekOf,
  weekToAddress,
  type Campaign,
} from '../data/season';
import { cents, count, money } from '../data/write';
import { NotFound } from './NotFound';

const STEP = 500;

function Season({ campaign }: { campaign: Campaign }) {
  const { id, name } = campaign;
  useTitle(name);
  const isPhone = useIsPhone();
  const navigate = useNavigate();
  const keep = useKeepSplit();
  const [params, pick] = usePicked();
  const allRef = useRef<HTMLButtonElement>(null);
  const entries = useMemo(() => entriesOf(id), [id]);
  const points = useMemo(() => pointsOf(entries, 'season'), [entries]);
  const trend = useMemo(() => trendOf(entries), [entries]);

  const week = weekFromAddress(params.get('week'));
  const pickWeek = (next: number | null) =>
    pick({ week: next === null ? null : weekToAddress(next) });
  const show = ['running', 'stopped'].find(way => way === params.get('show'));

  const nets = points.map(point => point.net ?? 0);
  const low = Math.floor(Math.min(0, ...nets) / STEP) * STEP;
  const high = Math.max(1, Math.ceil(Math.max(...nets) / STEP)) * STEP;
  const marks = Array.from(
    { length: (high - low) / STEP + 1 },
    (_, at) => low + at * STEP
  );

  const inWeek =
    week === null ? entries : entries.filter(entry => entry.week === week);
  const total = totalOf(inWeek);
  const ran = campaign.pieces
    .map((piece, index) => ({
      piece,
      entries: inWeek.filter(entry => entry.piece === index),
    }))
    .filter(row => row.entries.length > 0)
    .map(row => ({ piece: row.piece, total: totalOf(row.entries) }))
    .sort((a, b) => b.total.net - a.total.net);
  const rows = ran.filter(
    ({ piece }) => !show || isStillOn(piece) === (show === 'running')
  );
  const when = week === null ? 'all season' : `${weekOf(week)}`;
  const said = useSaid(
    `${week === null ? 'The whole season' : weekOf(week)}: ${ran.length ? `${money(Math.abs(total.net))} ${total.net < 0 ? 'lost' : 'made'}, ${count(total.booked)} bookings, ${rows.length} of the ${ran.length} that ran shown` : 'nothing ran'}.`
  );

  return (
    <Container className="page-width page-body">
      <div className="campaign-head">
        <div>
          <Paragraph className="is-quiet">
            {campaign.how}, {isRunning(id) ? 'running' : 'ended'}
          </Paragraph>
          <Title as="h1" textSize={isPhone ? '3' : '1'} mb="0">
            {name}
          </Title>
        </div>
        <Select
          aria-label="Campaign"
          value={id}
          onChange={event =>
            void navigate(keep(campaignPath(event.target.value)), {
              preventScrollReset: true,
            })
          }
        >
          {CAMPAIGNS.map(other => (
            <option key={other.id} value={other.id}>
              {other.name}
            </option>
          ))}
        </Select>
      </div>
      <Paragraph className="campaign-words" mb="5">
        {trend.words}{' '}
        {trend.first === null
          ? `Each dollar has brought in ${cents(trend.now)} so far.`
          : `Each dollar brought in ${cents(trend.first)} in its first four weeks and ${cents(trend.now)} in its last four.`}
      </Paragraph>
      <Totals total={totalOf(entries)} />

      <div className="part-pair is-wide-first">
        <Part
          title="Made or lost, week by week"
          lead="Press a week to see what ran in it."
        >
          <Keys items={MADE_OR_LOST} />
          <NetChart
            label={`${name}: made or lost each week`}
            points={points}
            domain={[low, high]}
            height={isPhone ? 260 : 340}
            ticks={{
              net: marks,
              when: [0, 4, 8, 12].map(weekOf),
            }}
            picked={week === null ? undefined : weekOf(week)}
            onPick={pickWeek}
          />
        </Part>
        <Part
          title="What the same money brings"
          lead="A dot for each week. Above the line it paid for itself."
        >
          <SameMoney
            recent={trend.recent}
            before={trend.before}
            onPick={pickWeek}
          />
        </Part>
      </div>

      <Part
        title={week === null ? 'The whole season' : weekOf(week)}
        beside={
          <div className="controls">
            <WeekPicker weeks={WEEKS} week={week} onChange={pickWeek} />
            <SegmentedControl
              aria-label="What ran"
              color="primary"
              value={show ?? 'all'}
              onChange={value => pick({ show: value === 'all' ? null : value })}
            >
              <SegmentedControl.Segment value="all" ref={allRef}>
                All
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="running">
                Running
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="stopped">
                Stopped
              </SegmentedControl.Segment>
            </SegmentedControl>
          </div>
        }
      >
        {ran.length ? (
          <div className="ran-grid">
            {rows.length ? (
              <WhatRan rows={rows} when={when} />
            ) : (
              <EmptyState
                titleAs="h3"
                icon={<Icon name="flag" size="large" />}
                title={
                  show === 'stopped'
                    ? 'Nothing that ran then has stopped'
                    : 'Nothing that ran then is still running'
                }
                description={
                  show === 'stopped'
                    ? `All ${ran.length} are still going.`
                    : `All ${ran.length} have stopped since.`
                }
              >
                <Button
                  onClick={() => {
                    pick({ show: null });
                    // The button goes with the empty state.
                    allRef.current?.focus();
                  }}
                >
                  Show all that ran
                </Button>
              </EmptyState>
            )}
            <ToBooking
              total={total}
              when={week === null ? 'all season' : 'that week'}
            />
          </div>
        ) : (
          <EmptyState
            titleAs="h3"
            icon={<Icon name="flag" size="large" />}
            title="Nothing ran that week"
            description={`${name} wasn’t out.`}
          >
            <Button
              onClick={() => {
                pick({ week: null });
                allRef.current?.focus();
              }}
            >
              Show the whole season
            </Button>
          </EmptyState>
        )}
      </Part>
      <StatusRegion items={said} describe={sayIt} />
    </Container>
  );
}

export function CampaignPage() {
  const campaign = campaignOf(useParams().id);
  return campaign ? <Season campaign={campaign} /> : <NotFound />;
}
