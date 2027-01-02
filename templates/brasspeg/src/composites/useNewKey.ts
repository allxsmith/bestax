import { useEffect, useState } from 'react';
import { store, type KeyShape } from '../vault';

/** The key a password would be cut as, and the logins that use it already. */
export function useNewKey(password: string) {
  const [found, setFound] = useState<
    KeyShape & { items: string[]; password: string }
  >();
  useEffect(() => {
    if (!password) return;
    let isCurrent = true;
    store.keyOf(password).then(
      key => isCurrent && setFound({ ...key, password }),
      // Locked while it was asked, and the page is on its way out.
      () => undefined
    );
    return () => {
      isCurrent = false;
    };
  }, [password]);
  // The last one stays while the next is worked out, so nothing blinks.
  return password ? found : undefined;
}
