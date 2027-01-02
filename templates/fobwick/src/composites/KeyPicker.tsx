import { Link } from 'react-router';
import { useFobwick } from '../fobwick.tsx';
import type { Key } from '../keyStore.ts';
import { useCurrentInView } from './hooks.ts';

/** The row of keys at the top of a page about one of them. */
export function KeyPicker({
  current,
  to,
}: {
  current: string;
  /** The same page for another key. */
  to: (key: Key) => string;
}) {
  const { keys } = useFobwick();
  const rowRef = useCurrentInView(current);
  return (
    <nav className="key-picker wrap" aria-label="Keys" ref={rowRef}>
      {keys.map(key => (
        <Link
          key={key.id}
          to={to(key)}
          aria-current={key.id === current ? 'page' : undefined}
        >
          {key.name}
        </Link>
      ))}
    </nav>
  );
}
