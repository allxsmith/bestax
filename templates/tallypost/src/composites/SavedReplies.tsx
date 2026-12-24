import { Dropdown } from '@allxsmith/bestax-bulma';
import { useMail } from './useMail';

/** The replies the team wrote once, to put in a message. */
export function SavedReplies({ onPick }: { onPick: (text: string) => void }) {
  const { replies } = useMail();
  if (!replies.length) return null;
  return (
    <Dropdown up icon="bolt" label="Saved replies" className="is-small">
      {replies.map(one => (
        <Dropdown.Item
          key={one.id}
          as="button"
          onClick={() => onPick(one.text)}
        >
          {one.name}
        </Dropdown.Item>
      ))}
    </Dropdown>
  );
}
