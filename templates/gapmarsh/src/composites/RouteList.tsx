import { Link } from 'react-router';
import { Icon } from '@allxsmith/bestax-bulma';
import { useGapmarsh } from '../gapmarsh.tsx';
import { isCut, type Route } from '../walk.ts';

const key = (route: Route) => route.map(({ to }) => to).join('>');

/** Ways in, step by step, the shortest first, each with the finding at its door. */
export function RouteList({
  routes,
  hasEnd = false,
}: {
  routes: Route[];
  /** Names the data each one leads to, where the page doesn't. */
  hasEnd?: boolean;
}) {
  const { places, points } = useGapmarsh();
  const nameOf = (id: string) => places.find(one => one.id === id)!.name;
  return (
    <ul className="lines routes">
      {routes
        .toSorted((one, two) => one.length - two.length)
        .map(route => {
          const [door, ...inner] = route;
          const found = points.find(
            point => point.finding && isCut(door!, [point])
          );
          return (
            <li key={key(route)}>
              <ol>
                <li>
                  <Link to={`/places/${door!.to}`}>{nameOf(door!.to)}</Link>
                </li>
                {(hasEnd ? inner : inner.slice(0, -1)).map(({ to }) => (
                  <li key={to}>
                    <Icon name="arrow-right" size="small" />
                    {nameOf(to)}
                  </li>
                ))}
              </ol>
              {found && <span className="is-quiet">{found.finding!.id}</span>}
            </li>
          );
        })}
    </ul>
  );
}
