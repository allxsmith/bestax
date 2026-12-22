// The host on show, from the page's variables, and the range's moments its
// panels draw. Panels wait for the host's first figures, as they would for a
// store's answer.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useVariables } from './blocks/dashboard-frame';
import { useMoments, type Moments } from './blocks/dashboard-shell';
import { HOSTS, type Host, type Mount } from './data/hosts.ts';

interface Shown {
  host: Host;
  /** The mount the disk panels follow. */
  mount: Mount;
  /** The interface the network panels follow. */
  card: string;
  /** The variables' choices, and the way to change them. */
  set: ReturnType<typeof useVariables<'env' | 'host' | 'disk' | 'card'>>['set'];
  moments: Moments;
  /** The time of the newest figures. */
  at: number;
  /** Whether the host's first figures are still on their way. */
  loading: boolean;
}

const HostContext = createContext<Shown | null>(null);

export function useHost(): Shown {
  const shown = useContext(HostContext);
  if (!shown) throw new Error('useHost needs a HostProvider around it.');
  return shown;
}

/** How long the demo makes a host's figures take, in milliseconds. */
const DELAY = 350;

export function HostProvider({ children }: { children: ReactNode }) {
  const { values, set } = useVariables({
    env: 'production',
    host: '',
    disk: '/',
    card: 'eth0',
  });
  // The address can hold anything, so each choice falls back to one there is.
  const near = HOSTS.filter(other => other.environment === values.env);
  const hosts = near.length > 0 ? near : HOSTS;
  const host = hosts.find(other => other.id === values.host) ?? hosts[0];
  const mount =
    host.mounts.find(other => other.path === values.disk) ?? host.mounts[0];
  const card =
    host.interfaces.find(other => other.name === values.card)?.name ??
    host.interfaces[0].name;

  const [loaded, setLoaded] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(host.id), DELAY);
    return () => window.clearTimeout(timer);
  }, [host.id]);

  const moments = useMoments();
  const shown = useMemo(
    () => ({
      host,
      mount,
      card,
      set,
      moments,
      at: moments.times[moments.times.length - 1],
      loading: loaded !== host.id,
    }),
    [host, mount, card, set, moments, loaded]
  );
  return <HostContext.Provider value={shown}>{children}</HostContext.Provider>;
}
