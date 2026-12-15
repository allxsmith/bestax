import { useEffect, useId, useRef, useState } from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

/** How long the search waits after a keystroke before it updates the link. */
const SETTLE_MS = 200;

/**
 * The gallery's search: titles, descriptions, kinds, industries, tags and
 * the components a template uses, forgiving a typo or two.
 *
 * The box keeps what is typed in its own state and writes it to the query
 * string once typing pauses. Docusaurus holds a page's render back after
 * each change of address until the route is ready, so a box drawn straight
 * from the address would put the old text back between keystrokes, moving
 * the caret and dropping letters.
 */
export default function SearchBox({ state, setState, className }) {
  const id = useId();
  const [text, setText] = useState(state.q);
  const typing = useRef(false);
  // The state the pause writes into, as it stands when it writes.
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  // A change of address from elsewhere (Clear, the back button, a link)
  // reaches the box, unless the reader is mid-word.
  useEffect(() => {
    if (!typing.current) setText(state.q);
  }, [state.q]);

  useEffect(() => {
    if (!typing.current) return undefined;
    const timer = setTimeout(() => {
      typing.current = false;
      setState({ ...latest.current, q: text, page: 1 });
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [text, setState]);

  return (
    <div className={clsx(styles.search, className)}>
      <label htmlFor={id} className={styles.srOnly}>
        Search templates
      </label>
      <input
        id={id}
        type="search"
        value={text}
        onChange={event => {
          typing.current = true;
          setText(event.target.value);
        }}
        placeholder="Search templates"
        autoComplete="off"
      />
    </div>
  );
}
