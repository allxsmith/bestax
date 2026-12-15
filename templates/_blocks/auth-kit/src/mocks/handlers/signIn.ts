import { http, HttpResponse } from 'msw/http';
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
} from '@simplewebauthn/server';
import { db, type UserRecord } from '../db.ts';
import {
  body,
  cookie,
  fail,
  logEvent,
  passkeyState,
  publicUser,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  startSession,
  text,
} from '../http.ts';
import { hashPassword, verifyPassword } from '../password.ts';
import { allowedTopOrigins, expectedOrigin, rpID } from '../rp.ts';
import { saveChallenge, takeChallenge } from '../webauthn.ts';

async function signedIn(
  user: UserRecord,
  method: 'password' | 'passkey',
  request: Request,
  detail?: string
) {
  const session = await startSession(user, method, request);
  await logEvent(user, 'Signed in', request, detail);
  return HttpResponse.json(
    { user: publicUser(user), passkeys: await passkeyState(user, rpID()) },
    {
      headers: {
        'Set-Cookie': cookie(SESSION_COOKIE, session.id, SESSION_TTL_MS),
      },
    }
  );
}

let standIn: ReturnType<typeof hashPassword> | undefined;
const standInHash = () => (standIn ??= hashPassword(crypto.randomUUID()));

export const signInHandlers = [
  // One answer for an unknown email and a wrong password, so the form never
  // tells a stranger who has an account.
  http.post('/api/sign-in/password', async ({ request }) => {
    const input = await body(request);
    const email = text(input.email).toLowerCase();
    const password = typeof input.password === 'string' ? input.password : '';
    const user = email
      ? await (await db()).getFromIndex('users', 'email', email)
      : undefined;
    // An email with no password to check is checked against a stand-in
    // hash, so the answer takes as long, and its timing doesn't tell a
    // stranger which emails have accounts.
    const stored =
      user?.passwordHash && user.passwordSalt
        ? { hash: user.passwordHash, salt: user.passwordSalt }
        : await standInHash();
    const ok = await verifyPassword(password, stored.hash, stored.salt);
    if (!user?.passwordHash || !ok)
      return fail(
        401,
        'credentials',
        "That email and password don't match an account."
      );
    return signedIn(user, 'password', request, 'With a password');
  }),

  // A passkey sign-in asks for no email first: the passkey says whose it is.
  http.post('/api/sign-in/passkey/options', async () => {
    const options = await generateAuthenticationOptions({
      rpID: rpID(),
      userVerification: 'required',
    });
    await saveChallenge(options.challenge, 'authenticate');
    return HttpResponse.json({ options });
  }),

  http.post('/api/sign-in/passkey', async ({ request }) => {
    const { response, autofill } = (await body(request)) as {
      response?: AuthenticationResponseJSON;
      autofill?: boolean;
    };
    if (!response) return fail(400, 'response', 'No passkey was sent.');
    const database = await db();
    const credential = await database.get('credentials', response.id);
    const user = credential && (await database.get('users', credential.userId));
    // The browser offered a passkey this API doesn't know: one whose account
    // was deleted or reset, or that was removed. The app tells the browser,
    // so it can stop offering it.
    if (!credential || !user)
      return fail(
        404,
        'unknown_credential',
        "That passkey isn't registered here anymore."
      );
    // A discoverable passkey names its account too, and it has to be the
    // one that owns the credential.
    const handle = response.response.userHandle;
    if (handle && handle !== user.webauthnUserId)
      return fail(
        400,
        'passkey',
        "That passkey doesn't belong to this account."
      );
    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response,
        expectedChallenge: async challenge =>
          Boolean(await takeChallenge(challenge, 'authenticate')),
        expectedOrigin: expectedOrigin(),
        expectedRPID: rpID(),
        expectedTopOrigin: allowedTopOrigins,
        credential: {
          id: credential.id,
          publicKey: credential.publicKey,
          counter: credential.counter,
          transports: credential.transports,
        },
        requireUserVerification: true,
      });
    } catch (cause) {
      return fail(400, 'passkey', (cause as Error).message);
    }
    if (!verification.verified)
      return fail(400, 'passkey', 'The passkey could not be verified.');
    await database.put('credentials', {
      ...credential,
      counter: verification.authenticationInfo.newCounter,
      lastUsedAt: Date.now(),
    });
    return signedIn(
      user,
      'passkey',
      request,
      autofill ? 'With a passkey, from autofill' : 'With a passkey'
    );
  }),
];
