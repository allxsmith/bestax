import { Link } from 'react-router';
import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { due, md, s, team, words } from '../blocks/skelderby-world';
import { Mobile } from '../composites/Mobile.tsx';
import { useTitle } from '../composites/hooks.ts';
import { useFobwick } from '../fobwick.tsx';
import { countOf, findingOf, pageOf, things, type Progress } from '../keys.ts';
import type { Key } from '../keyStore.ts';

function fateOf(key: Key, { moved, isOff, isFinished, done }: Progress) {
  if (isFinished) return 'Replaced.';
  if (isOff) return 'Off, and nothing fell. One step is left.';
  const count = countOf(key, moved);
  const stops = `${things(count)} would${done ? ' still' : ''} stop.`;
  return stops;
}

/** Every key that got out, each with what hangs from it. */
export function AllKeys() {
  const { keys, progress } = useFobwick();
  useTitle('All keys');
  const left = keys.filter(key => !progress(key).isFinished).length;
  return (
    <div className="wrap page">
      <Title as="h1" className="heading-1">
        {left ? words(left) : 'No'} {s(left, 'key')} out in the open
      </Title>
      <Paragraph className="lead">
        {!keys.length
          ? 'Fobwick hasn’t found one yet. That’s only as good as where it looks.'
          : left
            ? 'Each was found somewhere it shouldn’t be. The more that hangs from one, the more care it takes to change.'
            : 'Each one was replaced, and nothing fell.'}
      </Paragraph>
      <ul className="wall">
        {keys.map(key => {
          const found = findingOf(key);
          const at = progress(key);
          return (
            <li key={key.id} className="wall-card">
              <div className="frame">
                <Mobile
                  hangs={key}
                  moved={at.moved}
                  isOff={at.isOff}
                  kind="card"
                />
              </div>
              <div className="wall-name">
                <Title as="h2" className="heading-2">
                  <Link to={pageOf(key.id, keys)}>{key.name}</Link>
                </Title>
                <span className="is-quiet">
                  {found.severity}, due {md(due(found))}
                </span>
              </div>
              <Paragraph>
                {key.where}. {key.had} people have seen it.
              </Paragraph>
              <Paragraph className="is-quiet">
                {team(key.team).name}. {fateOf(key, at)}
              </Paragraph>
            </li>
          );
        })}
        <li className="wall-unknown">
          <Title as="h2" className="heading-2">
            And the ones nobody has found
          </Title>
          <Paragraph className="is-quiet">
            Fobwick reads code, build output and shared notes. It doesn’t read
            email or chat, so a key pasted there won’t be on this wall.
          </Paragraph>
        </li>
      </ul>
    </div>
  );
}
