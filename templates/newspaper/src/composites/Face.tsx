import { Link } from 'react-router';
import { Paragraph } from '@allxsmith/bestax-bulma';
import { TeamFace } from '../scenes/team-face';
import { writerOf } from '../data/paper';
import { Mark } from './Mark';

/** A writer's face in a circle, or the bell where the paper itself writes. */
export function Face({
  name,
  size,
}: {
  name: string;
  size?: 'medium' | 'large' | 'huge';
}) {
  const writer = writerOf(name);
  return (
    <span className={`face ${size ? `is-${size}` : ''}`} aria-hidden="true">
      {writer ? (
        <TeamFace kind={writer.face} still fit="cover" label="" />
      ) : (
        <Mark />
      )}
    </span>
  );
}

/** A writer's name, a link to their page where they have one. */
export function WriterName({ name }: { name: string }) {
  const writer = writerOf(name);
  return writer ? (
    <Link to={`/writers/${writer.id}`} className="quiet-link">
      {name}
    </Link>
  ) : (
    <>{name}</>
  );
}

/** A face, a name, and a line under it: their job, or what you give it. */
export function Byline({ name, note }: { name: string; note?: string }) {
  return (
    <div className="byline">
      <Face name={name} />
      <div>
        <Paragraph className="is-strong">
          <WriterName name={name} />
        </Paragraph>
        <Paragraph className="is-quiet">
          {note ?? writerOf(name)?.job ?? 'The paper’s view'}
        </Paragraph>
      </div>
    </div>
  );
}
