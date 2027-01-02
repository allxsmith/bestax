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
  lasted,
  names,
  shortSpan,
  silentAt,
  span,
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
  // Those raised while something was silent, and those nobody has.
  const fresh = alerts.filter(
    alert => silentAt(days, alert).length > 0 || isFree(alert)
  );
  const others = alerts.filter(alert => !fresh.includes(alert));
  const first = silent[0];
  const hasLate = days.some(day => day.silences.some(one => one.isLate));

  return (
    <Container className="page-width page-top">
      <div className="day-head">
        <div>
          <Paragraph className="is-quiet" mb="3">
            {wd(NOW)}, {md(NOW)}, {clock(NOW)}
          </Paragraph>
          <Title as="h1" mb="4">
            {isWhole ? <Silence of={silent} /> : <Calm count={fresh.length} />}
          </Title>
          <Paragraph className="is-quiet page-lead">
            {!first
              ? 'Every source has sent its lines, so a quiet hour here was a quiet hour.'
              : isWhole
                ? `No alert about ${names(silent.map(day => day.called))} since, and nobody could have seen one. That’s ${span(Math.max(...silent.map(day => lasted(day.silence!))))}.`
                : `Nothing about ${names(silent.map(day => day.called))} since ${clock(first.silence!.start)}. It looks like calm.`}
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
          {isWhole && silent.length > 0 && (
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
            isWhole && first
              ? 'And this happened meanwhile'
              : `The new ${s(fresh.length, 'alert')}`
          }
        >
          {fresh.length === 0 && (
            <Paragraph className="is-quiet">No alert is waiting.</Paragraph>
          )}
          {fresh.map(alert => (
            <Fresh key={alert.id} alert={alert} isWhole={isWhole} />
          ))}
        </Panel>
      </div>
      <div className="pair">
        <Panel
          title={`Other alerts since ${wd(days[0]!.counts[0]!.time)} morning`}
        >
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

function Silence({ of }: { of: SourceDay[] }) {
  if (of.length === 0) return 'Nothing is silent';
  if (of.length > 1) return `${words(of.length)} sources are silent`;
  return `${of[0]!.name} went silent at ${clock(of[0]!.silence!.start)}`;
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
                {team(service(day.service).team).name} was told at{' '}
                {clock(day.silence!.told)}.{' '}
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
