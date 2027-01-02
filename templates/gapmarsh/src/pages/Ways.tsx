import { Link } from 'react-router';
import { Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { s } from '../blocks/skelderby-world';
import { useTitle } from '../composites/hooks.ts';
import { useGapmarsh } from '../gapmarsh.tsx';
import { endOf, isCut, type Route } from '../walk.ts';

const key = (route: Route) => route.map(({ to }) => to).join('>');

/** Every way from outside to the data, by what it leads to. */
export function Ways() {
  useTitle('Every way in');
  const { places, points, asItIs } = useGapmarsh();
  const { routes } = asItIs;
  const nameOf = (id: string) => places.find(one => one.id === id)!.name;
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
            const leading = routes
              .filter(route => endOf(route) === id)
              .sort((one, two) => one.length - two.length);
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
                <ul className="lines routes">
                  {leading.map(route => {
                    const [door, ...inner] = route;
                    const found = points.find(
                      point => point.finding && isCut(door!, [point])
                    );
                    return (
                      <li key={key(route)}>
                        <ol>
                          <li>
                            <Link to={`/places/${door!.to}`}>
                              {nameOf(door!.to)}
                            </Link>
                          </li>
                          {inner.slice(0, -1).map(({ to }) => (
                            <li key={to}>
                              <Icon name="arrow-right" size="small" />
                              {nameOf(to)}
                            </li>
                          ))}
                        </ol>
                        {found && (
                          <span className="is-quiet">{found.finding!.id}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
      </div>
    </div>
  );
}
