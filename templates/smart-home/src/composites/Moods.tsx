import { Button, Icon } from '@allxsmith/bestax-bulma';
import { MOODS } from '../data/moods';
import { useMood } from '../home';

/** The whole house in one press: dinner, a film, going out, goodnight. */
export function Moods({ className }: { className?: string }) {
  const setMood = useMood();
  return (
    <div
      className={`moods${className ? ` ${className}` : ''}`}
      role="group"
      aria-label="Moods"
    >
      {MOODS.map(mood => (
        <Button key={mood.id} className="mood" onClick={() => setMood(mood)}>
          <Icon name={mood.icon} />
          <span className="mood-words">
            <strong>{mood.name}</strong>
            <span>{mood.about}</span>
          </span>
        </Button>
      ))}
    </div>
  );
}
