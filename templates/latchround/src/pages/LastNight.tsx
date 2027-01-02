import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router';
import { Paragraph, Switch, Title } from '@allxsmith/bestax-bulma';
import { md, s } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { Whole } from '../composites/Whole.tsx';
import { headline, starting } from '../composites/words.ts';
import { useLatchround } from '../latchround.tsx';
import { Plan } from '../plan/Plan.tsx';
import { PlanKey } from '../plan/PlanKey.tsx';
import { behind, lastLook, reached, stops, total } from '../reach.ts';
import type { Key } from '../scanner.ts';

/** What kept the scan from some pages, and a switch that gives it that. */
function Stop({ stop }: { stop: Key }) {
  const { rooms, given, setIsGiven } = useLatchround();
  const count = total(behind(rooms, stop));
  const isGiven = given.includes(stop.id);
  return (
    <li className={isGiven ? 'stop is-lit' : 'stop'}>
      <p className="stop-count">
        <strong>{count}</strong> {s(count, 'page')}
      </p>
      <Title as="h3" className="heading-3">
        {stop.missing}
      </Title>
      <p className="is-quiet">
        {stop.why} {stop.how}
      </p>
      <Switch
        role="switch"
        className="stop-switch"
        isRounded
        color="primary"
        checked={isGiven}
        onChange={event => setIsGiven(stop.id, event.target.checked)}
      >
        {stop.give}
      </Switch>
    </li>
  );
}

/** The site as a floor plan, lit where last night's scan went. */
export function LastNight() {
  useTitle('Last night');
  const { rooms, keys, scans, findings, next, lastNight, given, tried } =
    useLatchround();
  const location = useLocation();
  const state = location.state as { room?: string } | null;
  const shown = rooms.find(({ id }) => id === state?.room);
  const isArriving = useNavigationType() !== 'POP';
  // The id, since a scanner hands out new rooms each time it's read.
  const arrivedAt = isArriving && shown?.id;
  const planRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (arrivedAt) planRef.current?.focus();
  }, [arrivedAt, location.key]);

  const before = new Set(scans.slice(1).flatMap(({ saw }) => saw));
  const news = lastNight.saw.filter(id => !before.has(id)).length;
  const stopped = stops(rooms, keys, lastNight.keys).map(({ key }) => key);
  const unseen = findings.filter(
    finding => lastLook(rooms, finding, scans) !== lastNight
  );
  const starts =
    keys.find(({ id, starts: at }) => at && given.includes(id))?.starts ??
    next.starts;
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        <Whole>{headline(rooms, keys, given, tried)}</Whole>
      </Title>
      <Paragraph className="lead is-quiet" mb="0">
        {given.length
          ? `${reached(rooms, tried)} reached, where last night got to ${reached(rooms, lastNight.keys)}. Tonight’s scan would start at ${starts}.`
          : `It found ${news ? `${news} new ${s(news, 'thing')}` : 'nothing new'} in the rooms that are lit. Nobody knows about the dark ones.`}
      </Paragraph>
      <div
        className="plan-side"
        ref={planRef}
        tabIndex={-1}
        role="group"
        aria-label={
          shown ? `The plan, with ${shown.name} outlined` : 'The plan'
        }
      >
        <Plan had={tried} at={shown?.id} />
      </div>
      <PlanKey example={unseen[0]?.id} />
      <p className="is-quiet">
        The same in words, page by page, is under{' '}
        <Link to="/missed" className="in-text">
          Never reached
        </Link>
        .
      </p>
      {stopped.length > 0 && (
        <section className="part">
          <Title as="h2" className="heading-2">
            What stopped it
          </Title>
          <p className="is-quiet">Give it one and see what lights up.</p>
          <ul className="stops">
            {stopped.map(key => (
              <Stop key={key.id} stop={key} />
            ))}
          </ul>
        </section>
      )}
      {unseen.length > 0 && (
        <section className="part unseen">
          <div>
            <Title as="h2" className="heading-2">
              {starting(unseen.length, 'old finding')} nobody looked at
            </Title>
            <p className="is-quiet">
              {s(unseen.length, 'It was', 'They were')} found in rooms that are
              dark now. Not seeing one again doesn’t mean it’s fixed.
            </p>
          </div>
          <ul className="rows">
            {unseen.map(finding => {
              const look = lastLook(rooms, finding, scans);
              return (
                <li key={finding.id} className="unseen-row">
                  <strong className="is-rust">{finding.id}</strong>
                  <div>
                    <Link to={`/findings/${finding.id}`} className="row-link">
                      {finding.title}
                    </Link>
                    <p className="is-quiet">
                      {rooms.find(({ id }) => id === finding.room)?.name ??
                        'Not on the plan'}
                      , {finding.severity}
                    </p>
                  </div>
                  <span className="is-quiet">
                    {look ? `last looked at ${md(look.on)}` : 'never again'}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
