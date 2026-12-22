import { http, HttpResponse } from 'msw/http';
import { addUserOnce } from '../db.ts';
import {
  body,
  clearCookie,
  cookie,
  fail,
  isEmail,
  logEvent,
  signedIn,
  text,
} from '../http.ts';
import { newUserHandle } from '../seed.ts';
import { issueToken, peekToken, takeSsoTokens } from '../tokens.ts';

// Single sign-on, mocked end to end. A real app sends the visitor to their
// organization's identity provider and back with a code. Here the provider
// is a page of the app (/sso/authorize) answered by /api/demo/sso/*, which
// a real backend doesn't have, and the organizations are invented.

// The demo's one organization. `sso.example` is a second domain of its
// own, short enough to type, for the address the sign-in page offers.
export const DEMO_SSO_EMAIL = 'demo@sso.example';

const ASHGROVE = {
  name: 'Ashgrove Studio',
  people: {
    [DEMO_SSO_EMAIL]: 'Sam Ortega',
    'sam.ortega@ashgrove.example': 'Sam Ortega',
    'noor.haddad@ashgrove.example': 'Noor Haddad',
  } as Record<string, string>,
};

export const SSO_ORGANIZATIONS: Record<
  string,
  { name: string; people: Record<string, string> }
> = {
  'ashgrove.example': ASHGROVE,
  'sso.example': ASHGROVE,
};

const STATE_TTL_MS = 1000 * 60 * 10;
const SSO_COOKIE = 'sso';
const CODE_TTL_MS = 1000 * 60;

const organizationOf = (email: string) =>
  SSO_ORGANIZATIONS[email.split('@')[1] ?? ''];

const expired = () =>
  fail(410, 'expired', 'This sign-in took too long. Start it again.');

export const ssoHandlers = [
  // Starts single sign-on for a work email, and answers with where to send
  // the visitor: the identity provider.
  http.post('/api/sign-in/sso', async ({ request }) => {
    const input = await body(request);
    const email = text(input.email).toLowerCase();
    if (!isEmail(email))
      return fail(400, 'email', 'Enter your work email address.');
    if (!organizationOf(email))
      return fail(
        404,
        'no_sso',
        "Your organization hasn't set up single sign-on here. Sign in another way."
      );
    const state = await issueToken(
      'sso-state',
      { email, next: text(input.next) || undefined },
      STATE_TTL_MS
    );
    // The state goes in a cookie too, so the callback takes it only from
    // the browser that started this sign-in: a link to someone else's
    // callback can't sign a visitor in to the account it was for.
    return HttpResponse.json(
      { redirect: `/sso/authorize?state=${encodeURIComponent(state)}` },
      { headers: { 'Set-Cookie': cookie(SSO_COOKIE, state, STATE_TTL_MS) } }
    );
  }),

  // The identity provider's side, for the demo: who is signing in, and
  // their consent, which hands back a one-minute code.
  http.get('/api/demo/sso/authorize', async ({ request }) => {
    const state = new URL(request.url).searchParams.get('state');
    const record = await peekToken(state, 'sso-state');
    const organization = record?.email && organizationOf(record.email);
    if (!record?.email || !organization) return expired();
    return HttpResponse.json({
      email: record.email,
      name: organization.people[record.email] ?? null,
      organization: organization.name,
    });
  }),

  http.post('/api/demo/sso/authorize', async ({ request }) => {
    const { state } = await body(request);
    const record = await peekToken(state, 'sso-state');
    const organization = record?.email && organizationOf(record.email);
    if (!record?.email || !organization) return expired();
    if (!organization.people[record.email])
      return fail(
        403,
        'not_in_directory',
        `${organization.name}'s directory has no one with that email.`
      );
    // The code names the sign-in it was issued for, so it works only with
    // that sign-in's state.
    const code = await issueToken(
      'sso-code',
      { email: record.email, ref: record.id },
      CODE_TTL_MS
    );
    const query = new URLSearchParams({ code, state: String(state) });
    return HttpResponse.json({ redirect: `/sso/callback?${query}` });
  }),

  // Back from the provider: the code proves who signed in there. The first
  // time someone does, they get an account.
  http.post('/api/sign-in/sso/callback', async ({ request, cookies }) => {
    const input = await body(request);
    if (!input.state || cookies[SSO_COOKIE] !== input.state)
      return fail(
        403,
        'other_browser',
        'This sign-in was started somewhere else, or started again since. Start it again here.'
      );
    // The account is read with the tokens, so a reset that lands while
    // this finishes ends the session it starts.
    const taken = await takeSsoTokens(input.state, input.code);
    const { state, code } = taken ?? {};
    if (!state || !code?.email || code.ref !== state.id) return expired();
    const organization = organizationOf(code.email);
    const name = organization?.people[code.email];
    if (!name) return expired();
    let user = taken?.user;
    if (!user) {
      // A sign-up finishing for this email meanwhile keeps its account,
      // and single sign-on signs in to it.
      const added = await addUserOnce({
        id: crypto.randomUUID(),
        email: code.email,
        name,
        role: 'member',
        sso: code.email.split('@')[1],
        webauthnUserId: newUserHandle(),
        createdAt: Date.now(),
      });
      // An address held for the undo of another account's email change
      // isn't anyone's to sign in to yet.
      if (!added.user)
        return fail(
          409,
          'held',
          'This address can’t be used to sign in yet. Ask your organization’s IT team.'
        );
      user = added.user;
      if (added.created)
        await logEvent(user, 'Account created', request, 'By single sign-on');
    }
    const response = await signedIn(
      user,
      'sso',
      request,
      `With single sign-on, through ${organization.name}`,
      { next: state.next ?? null }
    );
    response.headers.append('Set-Cookie', clearCookie(SSO_COOKIE));
    return response;
  }),
];
