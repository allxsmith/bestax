import { useState } from 'react';

/**
 * What the contact form opens with, from its address. A link that changes the
 * address starts the form again, unless something's been typed: then the
 * words stay, and so does the topic they were typed under.
 */
export function useFormStart<Start>(address: string, start: Start) {
  const [seen, setSeen] = useState(address);
  const [opened, setOpened] = useState({ key: address, start });
  const [isTyped, setTyped] = useState(false);
  if (seen !== address) {
    setSeen(address);
    if (!isTyped) setOpened({ key: address, start });
  }
  return {
    ...opened,
    /** Goes on an element around the form. */
    onInput: () => setTyped(true),
    /** Call it once the form is sent. */
    onSent: () => setTyped(false),
  };
}
