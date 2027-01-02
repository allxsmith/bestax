import { useHumbrook } from './humbrook';

/** Who something is for: their picture and what the team calls them. */
export function PersonPill({
  who,
  isPlain,
}: {
  who: string;
  isPlain?: boolean;
}) {
  const { person, picture } = useHumbrook();
  return (
    <span className={`person-pill${isPlain ? ' is-plain' : ''}`}>
      <span className="person-pill-face" aria-hidden="true">
        {picture(who)}
      </span>
      {person(who)?.first ?? 'A guest'}
    </span>
  );
}
