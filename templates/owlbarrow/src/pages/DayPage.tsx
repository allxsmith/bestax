import { Link, useSearchParams } from 'react-router';
import {
  Button,
  Container,
  Icon,
  Paragraph,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  NOW,
  md,
  s,
  service,
  sum,
  team,
  wd,
  words,
} from '../blocks/skelderby-world';
import { Hills } from '../composites/Hills';
import { Key, Keys } from '../composites/Keys';
import { Owl } from '../composites/Mark';
import { Panel } from '../composites/Panel';
import { SeverityMark } from '../composites/Severity';
import { useTitle } from '../composites/hooks';
import { useWatching } from '../composites/watching';
import {
  blindTo,
  clock,
  figure,
  forHowLong,
  names,
  shortSpan,
  silentAt,
  since,
  type SourceDay,
} from '../data/day';
import type { Alert } from '../data/store';
import { holderOf, isFree, when } from '../data/write';

const CAME = 'came';
const WHOLE = 'whole';

/** The last day as hills, and what nobody could have seen in it. */
export function DayPage() {
  useTitle('The last day');
  const { days, silent, alerts } = useWatching();
  const [params, setParams] = useSearchParams();
  const isWhole = params.get('show') !== CAME;
  const first = silent[0];
  // Those raised in a silence that goes on, whoever has them by now.
  const unseen = alerts.filter(alert =>
    silentAt(days, alert).some(
      ({ silence }) => silence && silence.start <= alert.time
    )
  );
  const waiting = alerts.filter(isFree);
  const isMeanwhile = isWhole && unseen.length > 0;
  const shown = isMeanwhile ? unseen : waiting;
  const others = alerts.filter(alert => !shown.includes(alert));
  const holes = days.filter(day => day.silences.some(one => !one.isLate));
  const hasLate = days.some(day => day.counts.some(count => count.late > 0));
  const start = days.find(day => day.counts.length > 0)?.counts[0]!.time;

  return (
    <Container className="page-width page-top">
      <div className="day-head">
        <div>
          <Paragraph className="is-quiet" mb="3">
            {wd(NOW)}, {md(NOW)}, {clock(NOW)}
          </Paragraph>
          <Title as="h1" mb="4">
            {isWhole ? (
              days.length > 0 ? (
                <Silence of={silent} hasHole={holes.length > 0} />
              ) : (
                'No sources yet'
              )
            ) : (
              <Calm count={waiting.length} />
            )}
          </Title>
          <Paragraph className="is-quiet page-lead">
            {days.length > 0 ? (
              <Lead silent={silent} holes={holes} isWhole={isWhole} />
            ) : (
              'No source is connected yet.'
            )}
          </Paragraph>
        </div>
        <SegmentedControl
          aria-label="What to draw"
          color="primary"
          className="day-picks"
          hasAddons={false}
          value={isWhole ? WHOLE : CAME}
          onChange={value =>
            setParams(value === CAME ? { show: CAME } : {}, {
              replace: true,
              preventScrollReset: true,
            })
          }
        >
          <SegmentedControl.Segment value={CAME}>
            What came in
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value={WHOLE}>
            What should have
          </SegmentedControl.Segment>
        </SegmentedControl>
      </div>

      <Hills days={days} isWhole={isWhole} />
      <div className="day-key">
        <Keys>
          <Key mark="came">Lines that came</Key>
          {isWhole && holes.length > 0 && (
            <Key mark="night">Silent, drawn at its usual height</Key>
          )}
          {isWhole && hasLate && (
            <Key mark="late">Came late, all there now</Key>
          )}
        </Keys>
        <span className="is-quiet">
          Each hill is measured against its own busiest.
        </span>
      </div>

      <div className={isWhole && first ? 'pair has-owl' : 'pair is-one'}>
        {isWhole && first && <Unseen />}
        <Panel
          title={
            isMeanwhile
              ? 'And this happened meanwhile'
              : `The new ${s(waiting.length, 'alert')}`
          }
        >
          {shown.length === 0 && (
            <Paragraph className="is-quiet">No alert is waiting.</Paragraph>
          )}
          {shown.map(alert => (
            <Fresh key={alert.id} alert={alert} isWhole={isWhole} />
          ))}
        </Panel>
      </div>
      <div className="pair">
        <Panel
          title={
            start ? `Other alerts since ${wd(start)} morning` : 'Other alerts'
          }
        >
          {others.length === 0 && (
            <Paragraph className="is-quiet">No other alerts.</Paragraph>
          )}
          <ul className="lines">
            {others.map(alert => (
              <li key={alert.id} className="two-sides">
                <Link to={`/alerts/${alert.id}`}>{alert.title}</Link>
                <span className="is-quiet">
                  {alert.ended === null ? holderOf(alert) : 'Closed'}
                </span>
                <span className="is-quiet">
                  {days.find(day => day.id === alert.source)?.name},{' '}
                  {alert.severity}
                </span>
                <span className="is-quiet">{when(alert.time)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <SilentBefore />
      </div>
    </Container>
  );
}

function Silence({ of, hasHole }: { of: SourceDay[]; hasHole: boolean }) {
  if (of.length === 0)
    return hasHole ? 'Talking again, with a hole' : 'Nothing is silent';
  if (of.length > 1) return `${words(of.length)} sources are silent`;
  const silence = of[0]!.silence!;
  return `${of[0]!.name} went silent ${silence.isOlder ? '' : 'at '}${since(silence)}`;
}

/** How long it's been, or what never came. */
function Lead({
  silent,
  holes,
  isWhole,
}: {
  silent: SourceDay[];
  holes: SourceDay[];
  isWhole: boolean;
}) {
  if (silent.length > 0) {
    const called = names(silent.map(day => day.called));
    const longest = silent
      .map(day => day.silence!)
      .reduce((one, other) => (other.start < one.start ? other : one));
    const isOne = silent.length === 1;
    return isWhole
      ? `No alert about ${called} since, and nobody could have seen one. ${isOne ? 'That’s' : 'The longest silence is'} ${forHowLong(longest)}.`
      : `Nothing about ${called}${isOne ? '' : ', the longest'} since ${since(longest)}. It looks like calm.`;
  }
  if (holes.length > 0) {
    const missing = sum(
      holes.flatMap(day => day.silences.map(one => one.missing))
    );
    return `Every source is talking, but about ${figure(missing)} lines about ${names(holes.map(day => day.called))} never came.`;
  }
  return 'Every source has sent its lines, so a quiet hour here was a quiet hour.';
}

const Calm = ({ count }: { count: number }) =>
  `${count ? words(count) : 'No'} new ${s(count, 'alert')}, and a quiet night`;

/** The watches that can't say anything now, and who was told. */
function Unseen() {
  const { silent, watches, taken, takeSilence } = useWatching();
  const ids = silent.map(day => day.id);
  return (
    <Panel title="What nobody could have seen" className="is-night">
      <div className="owl-perch">
        <Owl size={70} />
      </div>
      <Paragraph mb="4">
        These watches read the log from {names(silent.map(day => day.called))}.
        Without it they say nothing.
      </Paragraph>
      <ul className="lines">
        {blindTo(watches, ids).map(watch => (
          <li key={watch.id} className="two-sides">
            <strong>{watch.name}</strong>
            <span>
              {watch.needs.every(id => ids.includes(id))
                ? 'blind'
                : 'half blind'}
            </span>
          </li>
        ))}
        {silent.map(day => {
          const isMine = taken.includes(day.id);
          return (
            <li key={day.id} className="take-line">
              <Button onClick={() => takeSilence(day, !isMine)}>
                {isMine ? 'Give it back' : 'Take it'}
                {silent.length > 1 && (
                  <span className="is-sr-only">: {day.name}</span>
                )}
              </Button>
              <span>
                {team(service(day.service).team).name} was told
                {day.silence!.isOlder
                  ? ''
                  : ` at ${clock(day.silence!.told)}`}.{' '}
                {isMine ? 'You have it now.' : 'Nobody has it yet.'}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Fresh({ alert, isWhole }: { alert: Alert; isWhole: boolean }) {
  const { days } = useWatching();
  return (
    <div className="fresh">
      <Paragraph className="is-quiet facts-line" mb="2">
        <span>{alert.id}</span>
        <SeverityMark severity={alert.severity} />
        <span>{when(alert.time)}</span>
      </Paragraph>
      <h3>{alert.title}</h3>
      <Paragraph mb="4">{alert.seen}</Paragraph>
      {!isFree(alert) && (
        <Paragraph mb="4">
          <strong>
            {alert.ended === null
              ? `${holderOf(alert)}.`
              : `Closed. ${alert.ended}`}
          </strong>
        </Paragraph>
      )}
      {isWhole && alert.doubt && silentAt(days, alert).length > 0 && (
        <Paragraph className="doubt" mb="4">
          {alert.doubt}
        </Paragraph>
      )}
      <Button as={Link} to={`/alerts/${alert.id}`} color="primary">
        <span>Open {alert.id}</span>
        <Icon name="arrow-right" size="small" />
      </Button>
    </div>
  );
}

function SilentBefore() {
  const { days, past } = useWatching();
  return (
    <Panel title="Silent before">
      {past.length === 0 && (
        <Paragraph className="is-quiet">No source has gone silent.</Paragraph>
      )}
      <ul className="lines">
        {past.map(({ source, day, minutes, told }) => (
          <li key={`${source} ${md(day)}`} className="past-line">
            <span className="is-quiet">{md(day)}</span>
            <div>
              <Link to={`/sources/${source}`}>
                {days.find(one => one.id === source)?.name ?? source}
              </Link>
              <span className="is-quiet">Told: {told}</span>
            </div>
            <strong>{shortSpan(minutes)}</strong>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
