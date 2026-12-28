// Which side of its button a menu hangs from, so it opens inside the window
// wherever its button lands in a row that wraps.
import { useId, useState } from 'react';

/** The menu and a little room, in pixels. `is-sided` holds it to 12rem. */
const WIDTH = 208;

/** Props for a `Dropdown` with the class `is-sided`. */
export function useMenuSide() {
  const id = useId();
  const [right, setRight] = useState(false);
  return {
    id,
    right,
    onActiveChange: (isOpen: boolean) => {
      const button = document.getElementById(`${id}-trigger`);
      if (isOpen && button)
        setRight(
          button.getBoundingClientRect().left + WIDTH > window.innerWidth
        );
    },
  };
}
