import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { Button, Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { md, NOW, s } from '../blocks/skelderby-world';
import { GateList } from '../composites/GateList.tsx';
import { useFocusAfter, useTitle } from '../composites/hooks.ts';
import { Fen } from '../fen/Fen.tsx';
import { Legend } from '../fen/Legend.tsx';
import { useGapmarsh } from '../gapmarsh.tsx';
import { headline, inText, listed, underline } from '../say.ts';
import { cutBy, endOf } from '../walk.ts';

/** The map, with gates to close, and what's left of the ways in. */
export function MapPage() {
  useTitle('The map');
  const {
    places,
    ways,
    points,
    closed,
    setIsClosed,
    openAll,
    asItIs,
    asTried,
  } = useGapmarsh();
  const mapRef = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter(mapRef, closed.length);

  // "Try it on the map" comes with its gate, which takes the focus.
  // Coming back to the page, or reloading it, leaves the focus alone.
  const { state } = useLocation() as { state: { gate?: string } | null };
  const isNew = useNavigationType() !== 'POP';
  const gate = isNew && state?.gate;
  useEffect(() => {
    if (!gate) return;
    mapRef.current
      ?.querySelector<HTMLElement>(`[data-gate="${CSS.escape(gate)}"]`)
      ?.focus();
  }, [gate]);

  const nowhere = places.filter(({ id }) =>
    points.some(point => point.place === id && !cutBy({ places, ways }, point))
  );
  const islands = places.filter(({ kind }) => kind !== 'outside');
  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <Title as="h1" className="heading-1">
            {headline(asItIs, asTried, closed)}
          </Title>
          <Paragraph className="lead is-quiet" mb="0">
            {underline(places, asTried, closed)}
          </Paragraph>
        </div>
        {closed.length > 0 && (
          <Button
            className="is-line"
            onClick={() => {
              focusAfter();
              openAll();
            }}
          >
            <Icon name="rotate-left" size="small" />
            <span>{s(closed.length, 'Open it', 'Open them')} again</span>
          </Button>
        )}
      </div>
      <div className="split is-map">
        <div className="map-side">
          <div ref={mapRef} tabIndex={-1} role="group" aria-label="The map">
            <Fen
              closed={closed}
              onPress={point => setIsClosed(point.id, !closed.includes(point))}
            />
          </div>
          <Legend />
        </div>
        <section>
          <Title as="h2" className="heading-2">
            What each gate would cut
          </Title>
          <GateList />
          <Paragraph className="is-quiet ruled" mb="0">
            {closed.length
              ? 'The numbers change as gates close, since a way in can pass more than one.'
              : nowhere.length
                ? `${capital(listed(nowhere.map(inText)))} ${s(nowhere.length, 'leads', 'lead')} to no data. ${s(nowhere.length, 'It’s still an open door', 'They’re still open doors')}.`
                : 'Every one of these gates has a way to the data behind it.'}
          </Paragraph>
        </section>
      </div>
      <ul className="columns-4 part">
        {places
          .filter(({ kind }) => kind === 'data')
          .map(({ id, name, holds }) => {
            const waysIn = asTried.routes.filter(
              route => endOf(route) === id
            ).length;
            return (
              <li key={id}>
                <Title as="h2" className="heading-3">
                  {name}
                </Title>
                <p className="is-quiet">{holds}.</p>
                <p className={waysIn ? 'count is-open' : 'count is-safe'}>
                  {waysIn
                    ? `${waysIn} ${s(waysIn, 'way')} in`
                    : 'No way in that we know'}
                </p>
              </li>
            );
          })}
      </ul>
      <Paragraph className="is-quiet measure" mb="0">
        This is a map of what was looked at on {md(NOW)}: {islands.length}{' '}
        places, not every one there is. A way nobody has drawn isn’t a closed
        one.
      </Paragraph>
    </div>
  );
}

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
