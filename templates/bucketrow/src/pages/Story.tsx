import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import {
  DescriptionList,
  Icon,
  Paragraph,
  SegmentedControl,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { due, finding, low, md, team, words } from '../blocks/skelderby-world';
import { useIncidents, useLatest, useTelling } from '../bucketrow.ts';
import { Bucket } from '../composites/Bucket.tsx';
import { sayIt, useSaid, useTitle } from '../composites/hooks.ts';
import { Row } from '../composites/Row.tsx';
import { Top } from '../composites/Top.tsx';
import type { Kind, Reader, ShortIncident } from '../incidents.ts';
import {
  clock,
  clockOf,
  dayOf,
  EVERYONE,
  heardAfter,
  isFull,
  KINDS,
  long,
  READERS,
  rowOf,
  spanOf,
  toldCustomersWhy,
  toldTo,
  halfOf,
  type HungIncident,
} from '../telling.ts';
import { AllIncidents } from './AllIncidents.tsx';
import { NotFound } from './NotFound.tsx';

/** The moments a reader is told of, in the words meant for them. */
function Told({
  incident,
  reader,
  picked,
}: {
  incident: HungIncident;
  reader: Reader;
  picked: string | null;
}) {
  return (
    <ol className={`told is-for-${reader}`}>
      {toldTo(incident, reader).map(moment => (
        <li
          key={moment.key}
          id={rowOf(moment)}
          tabIndex={-1}
          className={picked === moment.key ? 'is-picked' : undefined}
        >
          <Bucket kind={moment.kind} />
          <span className="told-time">{clockOf(moment)}</span>
          <div>
            {/* On a phone the time is here too, in place of its own column. */}
            {reader === 'customers' ? (
              <Paragraph className="told-what is-just-time is-quiet">
                {clockOf(moment)}
              </Paragraph>
            ) : (
              <Paragraph className="told-what is-quiet">
                <span className="told-what-time">{clockOf(moment)}. </span>
                {KINDS[moment.kind]}
                {reader === 'responders' && `, ${team(moment.team).name}`}
              </Paragraph>
            )}
            <Paragraph>{moment[reader]}</Paragraph>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** When each reader first heard, and how much of it they were told. */
const Heard = ({ incident }: { incident: HungIncident }) => (
  <>
    <Title as="h2" className="heading-2">
      Who heard, and when
    </Title>
    <dl className="lines">
      {EVERYONE.map(reader => {
        const after = heardAfter(incident, reader);
        return (
          <div key={reader}>
            <dt className="is-quiet">{READERS[reader].name}</dt>
            <dd className="heard">
              <b>{after === undefined ? 'Never' : `${long(after)} in`}</b>
              <span>
                {toldTo(incident, reader).length} of {incident.moments.length}{' '}
                moments
              </span>
            </dd>
          </div>
        );
      })}
    </dl>
    <Paragraph className="side-end">{incident.startNote}</Paragraph>
    <Title as="h2" className="heading-2 side-next">
      What’s on a bucket
    </Title>
    <ul className="lines">
      {(Object.keys(KINDS) as Kind[]).map(kind => (
        <li key={kind} className="mark-line">
          <Bucket kind={kind} />
          {KINDS[kind]}
        </li>
      ))}
    </ul>
    <Paragraph className="side-end is-quiet">
      A dashed one is a moment that telling leaves out.
    </Paragraph>
  </>
);

/** What a shorter telling doesn't say, so nobody takes it for all there is. */
function LeftOut({
  incident,
  reader,
}: {
  incident: HungIncident;
  reader: Reader;
}) {
  const out = incident.moments.filter(moment => !moment[reader]);
  const isUnexplained = reader === 'customers' && !toldCustomersWhy(incident);
  return (
    <>
      <Title as="h2" className="heading-2">
        Left out of this telling
      </Title>
      <Paragraph className="side-start">
        {words(out.length)} of {low(incident.moments.length)} moments{' '}
        {out.length === 1 ? 'has' : 'have'} an empty bucket here.
      </Paragraph>
      <ul className="lines">
        {out.map(moment => (
          <li key={moment.key} className="out-line">
            <span className="is-quiet">{clockOf(moment)}</span>
            <span>
              {KINDS[moment.kind]}, {team(moment.team).name}
            </span>
          </li>
        ))}
      </ul>
      <Paragraph className="side-end">
        {isUnexplained
          ? `Customers were never told why it happened. If that should change, it’s a decision for ${team(incident.tellsCustomers).name}, and this is where you’d see it.`
          : 'Nothing here contradicts the full story. It’s the same row with fewer buckets.'}
      </Paragraph>
    </>
  );
}

/** One incident on its row, told for whoever is asking. */
function Full({ incident }: { incident: HungIncident }) {
  const { reader, setReader, picked, pick } = useTelling();
  const { start, end } = spanOf(incident);
  const told = toldTo(incident, reader).length;
  const all = incident.moments.length;
  const { name, lead } = READERS[reader];
  useTitle(incident.title);
  const said = useSaid(
    `As told to ${name.toLowerCase()}: ${told} of ${all} moments.`
  );

  // A moment found in the search gets the focus, but not as the page first opens.
  const { hash, key: visit } = useLocation();
  useEffect(() => {
    if (hash && visit !== 'default')
      document.getElementById(hash.slice(1))?.focus({ preventScroll: true });
  }, [hash, visit]);

  return (
    <>
      <Top
        line={`${dayOf(incident)}, ${clock(start, halfOf(start) !== halfOf(end))} to ${clock(end)}`}
        title={incident.title}
      >
        <SegmentedControl
          aria-label="Who it’s told for"
          className="readers"
          value={reader}
          onChange={next => setReader(next as Reader)}
        >
          {EVERYONE.map(each => (
            <SegmentedControl.Segment key={each} value={each}>
              <span className="reader-name">{READERS[each].name}</span>{' '}
              <span className="reader-asks">{READERS[each].asks}</span>
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
        <Row
          incident={incident}
          reader={reader}
          picked={picked}
          onPick={pick}
        />
      </Top>
      <StatusRegion items={said} describe={sayIt} />
      <div className="wrap page story">
        <section>
          <Title as="h2" className="heading-2">
            As told to {name.toLowerCase()}
          </Title>
          <Paragraph className="told-lead is-quiet">{lead}</Paragraph>
          <Told incident={incident} reader={reader} picked={picked} />
        </section>
        <aside className="side" aria-label="About this telling">
          {told === all ? (
            <Heard incident={incident} />
          ) : (
            <LeftOut incident={incident} reader={reader} />
          )}
        </aside>
      </div>
    </>
  );
}

/** An incident that fits in three lines. */
function Short({ incident }: { incident: ShortIncident }) {
  useTitle(incident.title);
  const mended = incident.finding ? finding(incident.finding) : undefined;
  return (
    <>
      <Top
        line={`${dayOf(incident)}, for ${long(incident.minutes)}`}
        title={incident.title}
        text="Not every incident needs a row of buckets. This one fits in three lines."
      />
      <div className="wrap page">
        <DescriptionList hasDividers className="facts is-short">
          <DescriptionList.Item
            label="What happened"
            value={incident.happened}
          />
          <DescriptionList.Item label="Why" value={incident.why} />
          <DescriptionList.Item label="What fixed it" value={incident.fixed} />
        </DescriptionList>
        <Paragraph className="short-end is-quiet">
          {team(incident.team).name} had this one.
          {mended &&
            ` ${mended.id} is there so it doesn’t come back, due ${md(due(mended))}.`}
        </Paragraph>
        <Link className="short-back" to="/incidents">
          <Icon name="arrow-left" size="small" /> All incidents
        </Link>
      </div>
    </>
  );
}

/** The latest incident, which the home page tells. */
export function Story() {
  const latest = useLatest();
  return latest ? <Full incident={latest} /> : <AllIncidents />;
}

/** Any incident, by its id. */
export function OneIncident() {
  const { id } = useParams();
  const incident = useIncidents().find(each => each.id === id);
  if (!incident) return <NotFound />;
  return isFull(incident) ? (
    <Full incident={incident} />
  ) : (
    <Short incident={incident} />
  );
}
