// The people watching the big room, each by picture and name, with the hands
// that are up.
import type { CSSProperties } from 'react';
import { Avatar, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import type { TeamCall } from '../blocks/scripted-team';
import { DEALERS } from '../data/dealers';
import { ME } from '../data/script';
import { useHumbrook } from './humbrook';
import { counted } from './words';

/** Someone's picture, drawn or as initials, dealers included. */
export function Disc({ id, size = 36 }: { id: string; size?: number }) {
  const { people } = useHumbrook();
  const person = people.find(one => one.id === id);
  return (
    <span
      className="face-frame"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {person?.picture ?? (
        <Avatar
          name={person?.name ?? id}
          size={size}
          style={{
            background: DEALERS.find(one => one.id === id)?.color,
            color: '#fff',
          }}
        />
      )}
    </span>
  );
}

export function Audience({ people }: { people?: TeamCall['people'] }) {
  const { people: known } = useHumbrook();
  const here = people
    ? people.filter(({ part }) => part === 'listening')
    : DEALERS.map(({ id }) => ({ who: id, handAt: undefined }));
  const seats = [...here].sort(
    (a, b) => Number(b.who === ME) - Number(a.who === ME)
  );
  const hands = here.filter(({ handAt }) => handAt !== undefined).length;
  return (
    <section className="audience" aria-label="In the audience">
      <Paragraph textSize="7" mb="2">
        <Strong>In the audience</Strong>{' '}
        <span className="is-quiet">
          {here.length} people,{' '}
          {hands === 0
            ? 'no hands up'
            : `${counted(hands).toLowerCase()} ${hands === 1 ? 'hand' : 'hands'} up`}
        </span>
      </Paragraph>
      {/* Two rows, whether the visitor sits with the 18 or not. */}
      <ul
        style={
          {
            '--audience-columns': Math.max(9, Math.ceil(here.length / 2)),
          } as CSSProperties
        }
      >
        {seats.map(({ who, handAt }) => (
          <li
            key={who}
            className={handAt === undefined ? undefined : 'has-hand'}
          >
            <span className="audience-face">
              <Disc id={who} size={34} />
              {handAt !== undefined && (
                <Icon name="hand" size="small" ariaLabel="Hand up" />
              )}
            </span>
            <span>
              {who === ME ? 'You' : known.find(({ id }) => id === who)?.first}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
