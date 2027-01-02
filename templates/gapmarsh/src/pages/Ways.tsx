import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { s } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { RouteList } from '../composites/RouteList.tsx';
import { useGapmarsh } from '../gapmarsh.tsx';
import { endOf } from '../walk.ts';

/** Every way from outside to the data, by what it leads to. */
export function Ways() {
  useTitle('Every way in');
  const { places, asItIs } = useGapmarsh();
  const { routes } = asItIs;
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        Every way in, step by step
      </Title>
      <Paragraph className="lead is-quiet" mb="0">
        {routes.length} of them, by what they lead to. It says what’s connected,
        not how anyone would get through.
      </Paragraph>
      <div className="halves">
        {places
          .filter(({ kind }) => kind === 'data')
          .map(({ id, name, holds }) => {
            const leading = routes.filter(route => endOf(route) === id);
            return (
              <section key={id} className="part">
                <div className="part-head">
                  <Title as="h2" className="heading-2">
                    {name}
                  </Title>
                  <strong>
                    {leading.length} {s(leading.length, 'way')}
                  </strong>
                </div>
                <p className="is-quiet">{holds}.</p>
                <RouteList routes={leading} />
              </section>
            );
          })}
      </div>
    </div>
  );
}
