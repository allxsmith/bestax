import { Link, useParams } from 'react-router';
import { Button, Icon, Title } from '@allxsmith/bestax-bulma';
import { md, s, words } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { Whole } from '../composites/Whole.tsx';
import { listed, lower, standing } from '../composites/words.ts';
import { useLatchround } from '../latchround.tsx';
import { lastLook, lookAt, pageOf, type Look } from '../reach.ts';
import type { Finding } from '../scanner.ts';
import { NotFound } from './NotFound.tsx';

const LOOKS: Record<Look, { says: string; className: string }> = {
  seen: { says: 'Seen', className: 'look is-seen' },
  'not seen': { says: 'Not seen', className: 'look is-lit' },
  'not reached': { says: 'Not reached', className: 'look hatched' },
};

/** What the last look at it means, in a few sentences. */
function useVerdict(finding: Finding) {
  const { rooms, keys, scans, lastNight } = useLatchround();
  const look = lastLook(rooms, finding, scans);
  if (look === lastNight)
    return lastNight.saw.includes(finding.id)
      ? 'Last night’s scan got to this page and saw it again. It stays open until one gets here and doesn’t.'
      : 'Last night’s scan got to this page and didn’t see it, so it can be closed.';
  const page = pageOf(rooms, finding);
  if (!page)
    return `Its page isn’t on the plan any more, so no scan can look for it. Ask ${finding.team} whether it moved or went away.`;
  const missing = keys.filter(
    ({ id }) => page.needs.includes(id) && !lastNight.keys.includes(id)
  );
  const since = look ? scans.indexOf(look) : scans.length;
  return `The scan needs ${listed(missing.map(({ give }) => lower(give)))} to get here. ${missing.map(({ why }) => why).join(' ')} ${words(since)} ${s(since, 'scan has', 'scans have')} gone by without reaching it, so this may be fixed or it may not.`;
}

function Details({ finding }: { finding: Finding }) {
  useTitle(finding.id);
  const { rooms, scans, lastNight } = useLatchround();
  const look = lastLook(rooms, finding, scans);
  const verdict = useVerdict(finding);
  const room = rooms.find(({ id }) => id === finding.room);
  return (
    <div className="wrap page is-finding">
      <Link to="/findings" className="go">
        <Icon name="arrow-left" size="small" />
        Findings
      </Link>
      <p className="is-quiet">
        <strong>{finding.id}</strong>, {finding.severity}, due {md(finding.due)}
      </p>
      <Title as="h1" className="heading-1">
        {finding.title}
      </Title>
      <section
        className={look === lastNight ? 'verdict is-lit' : 'verdict hatched'}
      >
        <div>
          <div>
            <Title as="h2" className="heading-2">
              {standing(finding, scans, look)}
            </Title>
            <p>
              <Whole>{verdict}</Whole>
            </p>
          </div>
          {room && (
            <Button as={Link} to="/" state={{ room: room.id }} color="primary">
              <span>Show it on the plan</span>
              <Icon name="arrow-right" size="small" />
            </Button>
          )}
        </div>
      </section>
      <div className="facts">
        <section className="part">
          <Title as="h2" className="heading-2">
            Where
          </Title>
          <p>
            <strong>{room?.name ?? 'Not on the plan'}</strong>
            <span className="address">
              {finding.host}
              <wbr />
              {finding.page}
            </span>
          </p>
          <p className="is-quiet">First seen {md(finding.found)}</p>
        </section>
        <section className="part">
          <Title as="h2" className="heading-2">
            What’s wrong
          </Title>
          <p>{finding.wrong}</p>
          <p className="is-quiet">It touches: {lower(finding.touches)}</p>
        </section>
        <section className="part">
          <Title as="h2" className="heading-2">
            How to fix it
          </Title>
          <p>{finding.fix}</p>
          <p className="is-quiet">
            {finding.team}, about {finding.hours} {s(finding.hours, 'hour')}
          </p>
        </section>
      </div>
      <section className="part">
        <Title as="h2" className="heading-2">
          Every time it was looked for
        </Title>
        <ul className="looks">
          {scans.toReversed().map(scan => {
            const { says, className } = LOOKS[lookAt(rooms, finding, scan)];
            return (
              <li key={scan.id} className={className}>
                <strong className="on-hatch">{md(scan.on)}</strong>
                <span className="on-hatch">{says}</span>
              </li>
            );
          })}
        </ul>
        <p className="is-quiet">It’s done when: {lower(finding.done)}</p>
      </section>
    </div>
  );
}

/** A finding: where it is, how to fix it, and every scan that looked for it. */
export function FindingPage() {
  const { id } = useParams();
  const { findings } = useLatchround();
  const finding = findings.find(one => one.id === id);
  return finding ? <Details key={id} finding={finding} /> : <NotFound />;
}
