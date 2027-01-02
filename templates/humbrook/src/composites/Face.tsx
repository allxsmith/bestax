import { Avatar } from '@allxsmith/bestax-bulma';
import { useHumbrook } from './humbrook';

/** Someone's picture, or their initials. Their name is always beside it. */
export function Face({ id, size = 36 }: { id: string; size?: number }) {
  const { person, picture } = useHumbrook();
  return (
    <span
      className="face-frame"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {picture(id) ?? <Avatar name={person(id)?.name} size={size} />}
    </span>
  );
}
