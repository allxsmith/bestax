import { useCallback, useEffect, useState } from 'react';
import {
  demoApi,
  type DemoAccount,
  type DemoMessage,
  type DemoUser,
} from './demo.ts';
import { template } from './template.ts';

// The newest message the visitor has seen in the inbox, kept so the count
// of new ones survives a reload. Per template, since templates share a dev
// server's address.
const SEEN_KEY = `bestax-page-viewer:seen:${template.title}`;

function readSeen() {
  try {
    return Number(localStorage.getItem(SEEN_KEY)) || 0;
  } catch {
    return 0;
  }
}

export interface Demo {
  accounts: DemoAccount[];
  messages: DemoMessage[];
  user: DemoUser | null;
  // Messages newer than the newest one seen.
  unread: number;
  markSeen(): void;
  reload(): Promise<void>;
}

// What the mock API says about the demo: its accounts, what it sent and
// who is signed in. Null for a template whose mock has no demo paths
// (template.demo false), which asks for none of them. Read again each time
// `settled` changes, which is each finished navigation.
export function useDemo(settled: unknown): Demo | null {
  const [data, setData] = useState<{
    accounts: DemoAccount[];
    messages: DemoMessage[];
    user: DemoUser | null;
  } | null>(null);
  const [seen, setSeen] = useState(readSeen);

  const reload = useCallback(async () => {
    if (!template.demo) return;
    const [accounts, messages, user] = await Promise.all([
      demoApi.accounts(),
      demoApi.outbox(),
      demoApi.session(),
    ]);
    setData({ accounts: accounts ?? [], messages: messages ?? [], user });
  }, []);

  useEffect(() => {
    if (settled !== undefined) void reload();
  }, [reload, settled]);

  const newest = data?.messages.reduce((top, m) => Math.max(top, m.id), 0) ?? 0;
  const markSeen = useCallback(() => {
    setSeen(newest);
    try {
      localStorage.setItem(SEEN_KEY, String(newest));
    } catch {
      // Private browsing may refuse storage; the count then resets.
    }
  }, [newest]);

  if (!template.demo || !data) return null;
  return {
    ...data,
    unread: data.messages.filter(message => message.id > seen).length,
    markSeen,
    reload,
  };
}
