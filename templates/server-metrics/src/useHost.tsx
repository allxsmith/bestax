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
import type { AlertRule } from './blocks/dashboard-panels';
import { HOSTS, type Mount } from './data/hosts.ts';
import {
  alertRules,
  hostAt,
  type HostThen,
  type Watched,
} from './data/metrics.ts';

interface Shown {
  /** The host as it stood at `at`. */
  host: HostThen;
  /** Its alert rules, with their states at `at`. */
  rules: (AlertRule & { row: Watched })[];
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
  const chosen = hosts.find(other => other.id === values.host) ?? hosts[0];
  const card =
    chosen.interfaces.find(other => other.name === values.card)?.name ??
    chosen.interfaces[0].name;

  const [loaded, setLoaded] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(chosen.id), DELAY);
    return () => window.clearTimeout(timer);
  }, [chosen.id]);

  const moments = useMoments();
  const disk = values.disk;
  const shown = useMemo(() => {
    const at = moments.times[moments.times.length - 1];
    const host = hostAt(chosen, at);
    return {
      host,
      rules: alertRules(host, at),
      mount: host.mounts.find(other => other.path === disk) ?? host.mounts[0],
      card,
      set,
      moments,
      at,
      loading: loaded !== chosen.id,
    };
  }, [chosen, disk, card, set, moments, loaded]);
  return <HostContext.Provider value={shown}>{children}</HostContext.Provider>;
}
