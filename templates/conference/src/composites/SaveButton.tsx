import { Icon, IconButton } from '@allxsmith/bestax-bulma';
import { toggleSaved, useSaved } from '../saved';

/** The bookmark on a session: adds it to "My schedule", or takes it out. */
export function SaveButton({ talk, title }: { talk: string; title: string }) {
  const saved = useSaved().includes(talk);
  return (
    <IconButton
      icon={<Icon name="bookmark" variant={saved ? 'solid' : 'regular'} />}
      size="small"
      color={saved ? 'primary' : undefined}
      isInverted={saved}
      aria-pressed={saved}
      aria-label={`Save “${title}” to my schedule`}
      onClick={() => toggleSaved(talk)}
    />
  );
}
