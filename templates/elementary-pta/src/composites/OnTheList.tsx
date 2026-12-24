import { Button, Icon, Span, Tag } from '@allxsmith/bestax-bulma';
import type { EventItem } from '../blocks/event-list';

/** The id of a shift's note, which takes the focus its button had. */
export const onTheListId = (shift: string) => `on-the-list-${shift}`;

/**
 * What stands in for "Sign up" on a shift this visitor is on: a note that
 * says so, and a way to bring somebody else while there's a spot.
 */
export function OnTheList({
  shift,
  onAdd,
}: {
  shift: EventItem;
  onAdd: (shift: EventItem) => void;
}) {
  const { id, title, time, spots } = shift;
  return (
    <>
      <Tag
        id={onTheListId(id)}
        tabIndex={-1}
        isRounded
        backgroundColor="success"
        backgroundColorShade="soft"
      >
        <Icon name="check" size="small" textColor="success" colorShade="bold" />
        <Span textColor="success" colorShade="bold">
          You’re on the list
        </Span>
      </Tag>
      {spots && spots.taken < spots.cap && (
        <Button
          size="small"
          aria-label={`Add someone: ${title}, ${time}`}
          onClick={() => onAdd(shift)}
        >
          <Icon name="user-plus" />
          <span>Add someone</span>
        </Button>
      )}
    </>
  );
}
