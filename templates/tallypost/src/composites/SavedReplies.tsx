import { Dropdown } from '@allxsmith/bestax-bulma';
import { useMail } from './useMail';
import { useMenuSide } from './useMenuSide';

/** The replies the team wrote once, to put in a message. */
export function SavedReplies({ onPick }: { onPick: (text: string) => void }) {
  const { replies } = useMail();
  const side = useMenuSide();
  if (!replies.length) return null;
  return (
    <Dropdown
      {...side}
      up
      icon="bolt"
      label="Saved replies"
      className="is-small is-sided"
    >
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
