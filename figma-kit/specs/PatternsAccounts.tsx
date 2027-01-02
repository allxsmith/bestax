import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router/dom';
import { Icon } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { say, screen } from './_screens';
import { createAppRouter } from '../../templates/_blocks/auth-kit/preview/App';
import { previewHandlers } from '../../templates/_blocks/auth-kit/preview/mocks';
import { configureAuth } from '../../templates/_blocks/auth-kit/src';
import { demoApi } from '../../templates/_blocks/auth-kit/src/api/demo';
import { startMockApi } from '../../templates/_blocks/auth-kit/src/mocks/browser';
import { db } from '../../templates/_blocks/auth-kit/src/mocks/db';
// the demo's own settings, from its main.tsx
configureAuth({
  appId: 'auth-kit-preview',
  appName: 'Larkspur',
  tagline: 'Shared notes for small teams.',
  brand: { icon: <Icon name="seedling" /> },
  teamPath: '/app/team',
  securityPath: '/app/account/security',
  teamName: 'Harbor Team',
  idleTimeoutMinutes: false,
});
// The demo's mock API hashes and numbers things, and the page specs run in has no crypto for that. Any answer does here.
let n = 0;
const bits =
  (size: number) =>
  async (...a: any[]) => {
    const o = new Uint8Array(size),
      v = new Uint8Array(
        a
          .map(x => x?.buffer ?? x)
          .filter(x => x instanceof ArrayBuffer)
          .pop() ?? new ArrayBuffer(0)
      );
    let h = 2166136261;
    for (let i = 0; i < size; i++) {
      for (const b of v) h = Math.imul(h ^ b, 16777619);
      h = Math.imul(h ^ i, 16777619);
      o[i] = h >>> 24;
    }
    return o.buffer;
  };
if (!crypto.subtle)
  Object.defineProperty(crypto, 'subtle', {
    value: {
      importKey: async () => ({}),
      deriveBits: bits(32),
      digest: bits(32),
      sign: bits(20),
    },
  });
if (!crypto.randomUUID)
  crypto.randomUUID = () =>
    `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
let api: Promise<unknown> | undefined;
/** What the account did lately and where it is signed in, as its security page lists them. The demo's store keeps every sign-in of every run, so they go first. */
async function signIn(email: string) {
  const d = await db(),
    before = new Set(await d.getAllKeys('sessions'));
  await demoApi.signInAs(email);
  const me = (await d.getAll('users')).find(u => u.email === email)!,
    now = Date.now(),
    ago = (days: number, hours = 0, minutes = 0) =>
      now - ((days * 24 + hours) * 60 + minutes) * 6e4;
  const agent = {
      mac: navigator.userAgent,
      phone: 'iPhone Safari/605',
      pc: 'Windows Firefox/146.0',
      android: 'Android Chrome/143.0',
    },
    all = await d.getAllFromIndex('sessions', 'userId', me.id);
  const mine = all.find(s => !before.has(s.id))!;
  for (const s of all) if (s.id !== mine.id) await d.delete('sessions', s.id);
  for (const [id, userAgent, lastSeenAt] of [
    ['phone', agent.phone, ago(0, 1, 18)],
    ['pc', agent.pc, ago(1, -6, -12)],
    ['android', agent.android, ago(4, 2, 5)],
  ] as const)
    await d.put('sessions', {
      ...mine,
      id,
      userAgent,
      lastSeenAt,
      method: 'password',
    });
  for (const e of await d.getAllFromIndex('events', 'userId', me.id))
    await d.delete('events', e.id!);
  for (const [type, userAgent, at, detail] of [
    ['Signed in', agent.mac, now, 'With a password'],
    ['Signed in', agent.phone, ago(1, 3, 40), 'With an emailed link'],
    ['Invitation sent', agent.mac, ago(3, 1, 25), 'rosa.lindqvist@example.com'],
    ['Signed a device out', agent.mac, ago(7, -4, -10), 'Edge on Windows'],
    ['New recovery codes', agent.pc, ago(12, 0, 35), undefined],
  ] as const)
    await d.add('events', { userId: me.id, type, userAgent, at, detail });
}
/** The demo app, opened at one of its pages on its own mock API. */
function At({ path, as }: { path: string; as?: string }) {
  const [router, setRouter] = useState<ReturnType<typeof createAppRouter>>();
  useEffect(() => {
    let gone = false;
    void (async () => {
      await (api ??= startMockApi(previewHandlers));
      if (as) await signIn(as);
      if (gone) return;
      history.replaceState(null, '', path);
      setRouter(createAppRouter());
    })();
    return () => {
      gone = true;
    };
  }, []);
  return router ? <RouterProvider router={router} /> : null;
}
const DEMO = { 'demo@example.com': 'casey.miller@example.com' },
  FRONT = { 'A demo: nothing leaves your browser': 'Your notes stay private' };
const at = (
  name: string,
  path: string,
  words: Record<string, string>,
  as?: string
) =>
  screen('Auth kit, ' + name, () => <At path={path} as={as} />, {
    height: 900,
    settle: 3000,
    css: '[data-testid=demo-account]{display:none}',
    act: say(words),
  });
// Each screen is one page of the auth kit's own demo, without what it says about being one.
export default kit({
  name: 'PatternsAccounts',
  group: 'Patterns',
  page: 'Accounts',
  sets: [],
  screens: [
    at('sign in', '/sign-in', FRONT),
    at('sign up', '/sign-up', FRONT),
    at('forgot password', '/forgot-password', FRONT),
    at('access denied', '/errors/403', FRONT),
    at('page not found', '/nowhere', FRONT),
    at(
      'dashboard',
      '/app',
      {
        ...DEMO,
        'Your account, as the session the API gave this browser sees it.':
          'Your account and this sign-in.',
        owner: 'Owner',
        'The demo account button': 'Your password',
        '12/15/2026, 10:00:00 AM': 'Today, 10:00 AM',
        "An app's own page behind a fresh check: showing the key asks you to confirm it's you, unless you did in the last five minutes.":
          "Anyone with this key can copy your workspace. We ask you to confirm it's you before we show it.",
      },
      'demo@example.com'
    ),
    at(
      'team',
      '/app/team',
      {
        ...DEMO,
        'demo@': 'casey.miller@',
        ' A member gets the 403 page here.': '',
      },
      'demo@example.com'
    ),
    at(
      'security center',
      '/app/account/security',
      {
        ...DEMO,
        'demo@': 'casey.miller@',
        'Last seen Today, 08:42 AM': 'Last seen today, 8:42 AM',
      },
      'demo@example.com'
    ),
  ],
});
