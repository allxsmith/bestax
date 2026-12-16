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
  reload(): void;
}

// The demo as the API gives it, or null when nothing answers its paths, as
// on a copy moved to a real backend, which leaves the viewer its pages.
async function load() {
  const [accounts, messages, user] = await Promise.all([
    demoApi.accounts(),
    demoApi.outbox(),
    demoApi.session(),
  ]);
  if (accounts === null) return null;
  return { accounts, messages: messages ?? [], user };
}

// What the mock API says about the demo: its accounts, what it sent and
// who is signed in. Null for a template whose mock has no demo paths
// (template.demo false), which asks for none of them. Read again each time
// `settled` changes, which is each finished navigation, and on `reload`.
export function useDemo(settled: unknown): Demo | null {
  const [data, setData] = useState<Awaited<ReturnType<typeof load>>>(null);
  // Bumped to read the demo again after the viewer's own change to it.
  const [asked, setAsked] = useState(0);
  const [seen, setSeen] = useState(readSeen);

  useEffect(() => {
    if (!template.demo || settled === undefined) return;
    let live = true;
    void load().then(next => {
      if (!live) return;
      // A session the API couldn't read keeps the one shown last.
      setData(last =>
        next && next.user === undefined
          ? { ...next, user: last?.user ?? null }
          : next
      );
    });
    return () => {
      live = false;
    };
  }, [settled, asked]);

  const reload = useCallback(() => setAsked(count => count + 1), []);
  const newest =
    data?.messages.reduce((top, message) => Math.max(top, message.id), 0) ?? 0;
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
    user: data.user ?? null,
    unread: data.messages.filter(message => message.id > seen).length,
    markSeen,
    reload,
  };
}
