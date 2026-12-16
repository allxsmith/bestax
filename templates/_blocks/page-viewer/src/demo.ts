// What a template's mock API offers the page viewer: the demo accounts, the
// messages it would have sent, a reset, and who is signed in. The auth kit's
// mock answers these paths (its mocks/handlers/demo.ts). A template with no
// mock, or one moved to a real backend, has none of them, so every read here
// answers null when nothing serves its path, and the viewer then shows the
// pages and nothing else. The viewer never imports a mock, only fetches.

export interface DemoAccount {
  email: string;
  name: string;
  role: string;
  // The seeded password, left out once the demo has changed it.
  password?: string;
  about: string;
  // One unused recovery code, for an account with two-factor on, to get in
  // without the second step, left out once it has been spent or replaced.
  recoveryCode?: string;
}

export interface DemoMessage {
  id: number;
  channel: 'email' | 'sms';
  to: string;
  subject: string;
  text: string;
  // The code or link the message carries, for a button that copies or
  // opens it.
  code?: string;
  link?: string;
  sentAt: number;
}

export interface DemoUser {
  email: string;
  name: string;
  role: string;
}

// A read that answers null when nothing serves `path`: no server, a 404, or
// a host's fallback page where JSON should be. A dev server and a static
// host both answer an unknown path with the app's index.html, so the type
// of the answer is what tells the two apart.
async function read<T>(path: string): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      headers: { accept: 'application/json' },
    });
  } catch {
    return null;
  }
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || !type.includes('json')) return null;
  return (await response.json().catch(() => null)) as T | null;
}

// A request that changes something, which throws with the API's own words
// when it fails, for the viewer to show.
async function send(path: string, body?: unknown) {
  const response = await fetch(path, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  if (response.ok) return;
  const answer = (await response.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  throw new Error(
    answer?.error?.message ?? `${path} answered ${response.status}.`
  );
}

export const demoApi = {
  // Whether a mock is there at all: the viewer shows accounts and an inbox
  // only when it is.
  available: () =>
    read<{ ok?: boolean }>('/api/demo/health').then(body => body?.ok === true),

  accounts: () =>
    read<{ accounts: DemoAccount[] }>('/api/demo/accounts').then(
      body => body?.accounts ?? null
    ),

  // Newest first.
  outbox: () =>
    read<{ messages: DemoMessage[] }>('/api/demo/outbox').then(
      body => body?.messages ?? null
    ),

  // Who the API says is signed in, as the app's own pages ask it: null when
  // signed out (`{ user: null }`), and undefined when the API couldn't say,
  // so a failed read never shows a signed-in visitor as signed out.
  session: () =>
    read<{ user: DemoUser | null }>('/api/session').then(body =>
      body === null ? undefined : (body.user ?? null)
    ),

  signInAs: (email: string) => send('/api/demo/sign-in-as', { email }),

  signOut: () => send('/api/sign-out'),

  reset: () => send('/api/demo/reset'),
};
