import { Link, useParams } from 'react-router';
import {
  Button,
  Buttons,
  Icon,
  Paragraph,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { md, s } from '../blocks/skelderby-world';
import { sayIt, useSaid, useTitle } from '../composites/hooks.ts';
import { RouteList } from '../composites/RouteList.tsx';
import { Fen } from '../fen/Fen.tsx';
import { useGapmarsh } from '../gapmarsh.tsx';
import type { Place, Point } from '../inventory.ts';
import { cutBy, endOf } from '../walk.ts';
import { NotFound } from './NotFound.tsx';

/** This page's map is the one as it stands, with no gate closed. */
const NONE: Point[] = [];

/** What's wrong at a gate, how to close it, and who's asked to. */
function GateDetails({ point }: { point: Point }) {
  const { places, ways, handed, hand, closed, setIsClosed } = useGapmarsh();
  const { id, title, wrong, fix, done, team, hours, finding } = point;
  const cut = cutBy({ places, ways }, point);
  const isHanded = handed.includes(id);
  const said = useSaid(
    isHanded ? `Handed to ${team}.` : `Taken back from ${team}.`
  );
  return (
    <>
      <section className="part" id={id}>
        <p className="is-quiet">
          {finding
            ? `${finding.id}, ${finding.severity}, due ${md(finding.due)}`
            : 'Not a finding yet'}
        </p>
        <Title as="h2" className="heading-2">
          {title}
        </Title>
        <p className="lead">{wrong}</p>
        <p className={cut ? 'count is-open' : 'count is-safe'}>
          {cut
            ? `${cut} ${s(cut, 'way')} in ${s(cut, 'passes', 'pass')} through here`
            : 'It leads to no data that we know'}
        </p>
      </section>
      <section className="part">
        <Title as="h2" className="heading-2">
          How to close it
        </Title>
        <p className="lead">
          {fix} {team}, about {hours} hours.
        </p>
        <p className="is-quiet">It’s done when {done}</p>
        <Buttons>
          <Button
            color={isHanded ? undefined : 'primary'}
            className={isHanded ? 'is-line' : undefined}
            onClick={() => void hand(id, !isHanded)}
          >
            {isHanded ? `Take it back from ${team}` : `Hand it to ${team}`}
          </Button>
          <Button
            as={Link}
            to="/"
            state={{ gate: id }}
            className="is-line"
            onClick={() => setIsClosed(id, true)}
          >
            {closed.includes(point) ? 'See it on the map' : 'Try it on the map'}
          </Button>
        </Buttons>
        {isHanded && (
          <p className="is-quiet handed">
            It’s with {team}
            {finding && `, due ${md(finding.due)}`}.
          </p>
        )}
        <StatusRegion items={said} describe={sayIt} />
      </section>
    </>
  );
}

function Opened({ place }: { place: Place }) {
  useTitle(place.name);
  const { places, ways, points, asItIs } = useGapmarsh();
  const gates = points.filter(point => point.place === place.id);
  const isData = place.kind === 'data';
  const routes = asItIs.routes.filter(route =>
    isData ? endOf(route) === place.id : route.some(({ to }) => to === place.id)
  );
  const passing = routes.length;
  const nameOf = (id: string) => places.find(one => one.id === id)!;
  const touches = ways.flatMap(({ from, to, why }) =>
    to === place.id
      ? [{ other: nameOf(from), why, how: 'can reach it' }]
      : from === place.id
        ? [{ other: nameOf(to), why, how: 'it can reach' }]
        : []
  );
  return (
    <div className="wrap page is-place">
      <Link to="/" className="go is-back">
        <Icon name="arrow-left" size="small" />
        The map
      </Link>
      <Title as="h1" className="heading-1">
        {place.name}
      </Title>
      <Paragraph className="lead is-quiet" mb="0">
        {place.host && `${place.host}. `}
        {place.holds}.
      </Paragraph>
      <div className="split is-place">
        <div className="place-map">
          <Fen closed={NONE} at={place} isSmall />
        </div>
        <div>
          {gates.map(point => (
            <GateDetails key={point.id} point={point} />
          ))}
          {!gates.length && (
            <section className="part">
              <Title as="h2" className="heading-2">
                No gate of its own
              </Title>
              <p className="lead">
                What closes it is a gate that comes before it on the map.
              </p>
              <p className={passing ? 'count is-open' : 'count is-safe'}>
                {passing
                  ? `${passing} ${s(passing, 'way')} in ${
                      isData
                        ? `${s(passing, 'leads', 'lead')} here`
                        : `${s(passing, 'passes', 'pass')} through here`
                    }`
                  : 'It leads to no data that we know'}
              </p>
              {passing > 0 && <RouteList routes={routes} hasEnd={!isData} />}
              <Link to="/first" className="go">
                What to close first
                <Icon name="arrow-right" size="small" />
              </Link>
            </section>
          )}
        </div>
      </div>
      <section className="part">
        <Title as="h2" className="heading-2">
          What it touches
        </Title>
        <ul className="lines touches">
          {touches.map(({ other, why, how }) => (
            <li key={`${other.id} ${how}`}>
              {other.kind === 'outside' ? (
                <strong>{other.name}</strong>
              ) : (
                <Link to={`/places/${other.id}`}>{other.name}</Link>
              )}
              <span className="is-quiet">{how}</span>
              <p className="is-quiet">{why}.</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** One place on the map: its gate, how to close it, and what it touches. */
export function PlacePage() {
  const { id } = useParams();
  const { places } = useGapmarsh();
  const place = places.find(one => one.id === id && one.kind !== 'outside');
  return place ? <Opened key={id} place={place} /> : <NotFound />;
}
