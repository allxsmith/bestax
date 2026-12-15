import { useId } from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

/**
 * The gallery's search: titles, descriptions, kinds, industries, tags and
 * the components a template uses, forgiving a typo or two.
 */
export default function SearchBox({ state, setState, className }) {
  const id = useId();
  return (
    <div className={clsx(styles.search, className)}>
      <label htmlFor={id} className={styles.srOnly}>
        Search templates
      </label>
      <input
        id={id}
        type="search"
        value={state.q}
        onChange={event =>
          setState({ ...state, q: event.target.value, page: 1 })
        }
        placeholder="Search templates"
        autoComplete="off"
      />
    </div>
  );
}
