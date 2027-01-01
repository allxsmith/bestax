import { http, HttpResponse } from 'msw/http';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';
import { isoBase64URL } from '@simplewebauthn/server/helpers';
import {
  addInvitedUser,
  addUserOnce,
  db,
  holderOf,
  type SignUpRecord,
  type UserRecord,
} from '../db.ts';
import { authConfig } from '../../config.ts';
import {
  body,
  clearCookie,
  cookie,
  fail,
  isEmail,
  logEvent,
  passkeyState,
  publicUser,
  send,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  SIGN_UP_COOKIE,
  SIGN_UP_TTL_MS,
  staleSignIn,
  startSession,
  text,
} from '../http.ts';
import {
  codeMatches,
  hashCode,
  hashPassword,
  newCode,
  passwordProblem,
} from '../password.ts';
import {
  allowedTopOrigins,
  authenticatorSelection,
  expectedOrigin,
  rpID,
  passkeyUser,
  rpName,
  supportedAlgorithmIDs,
} from '../rp.ts';
import { newUserHandle } from '../seed.ts';
import {
  credentialRecord,
  passkeyName,
  saveChallenge,
  takeChallenge,
} from '../webauthn.ts';

// Sign up in three steps: the details and the terms, the code emailed to
// the address, then a passkey or a password. Nothing becomes an account
// until the last step, and a sign-up for an email that already has one
// looks the same from here: the email says so instead of carrying a code,
// so the form never tells a stranger who has an account.

const CODE_TTL_MS = 1000 * 60 * 10;
const RESEND_AFTER_MS = 1000 * 30;
const MAX_ATTEMPTS = 5;

async function pendingSignUp(cookies: Record<string, string>) {
  const id = cookies[SIGN_UP_COOKIE];
  if (!id) return undefined;
  const record = await (await db()).get('signUps', id);
  if (!record || record.createdAt + SIGN_UP_TTL_MS < Date.now()) return;
  return record;
}

// Sends a new code, or, for an email that already has an account, the email
// saying so. Either way the record changes the same way, with a code that
// expires and a time it was sent, so the verify page's answers and the wait
// between codes look the same for both: the taken one's code is one nobody
// was sent.
async function sendCode(record: SignUpRecord) {
  const code = newCode();
  const sent = {
    ...record,
    codeHash: await hashCode(code),
    codeExpiresAt: Date.now() + CODE_TTL_MS,
    codeSentAt: Date.now(),
    attempts: 0,
  };
  if (record.taken) {
    await send({
      channel: 'email',
      to: record.email,
      subject: `You already have a ${authConfig.appName} account`,
      text:
        'Someone, maybe you, tried to create an account with this email ' +
        'address. You already have one, so sign in instead, or reset your ' +
        "password if you've forgotten it. If this wasn't you, you can " +
        'ignore this email.',
    });
    return sent;
  }
  await send({
    channel: 'email',
    to: record.email,
    subject: `Your ${authConfig.appName} verification code`,
    text: `Enter ${code} to verify your email address. It expires in 10 minutes.`,
    code,
  });
  return sent;
}

const taken = () => fail(409, 'taken', 'That email already has an account.');

// Makes the account a verified sign-up describes, and signs it in.
async function finish(
  record: SignUpRecord,
  request: Request,
  credentials: Pick<
    UserRecord,
    'passwordHash' | 'passwordSalt' | 'passwordChangedAt'
  >
) {
  const account = {
    id: crypto.randomUUID(),
    email: record.email,
    name: record.name,
    webauthnUserId: record.webauthnUserId,
    ...credentials,
    createdAt: Date.now(),
  };
  let user: UserRecord;
  let invitedBy: string | undefined;
  if (record.invitation) {
    // An invited sign-up makes its account only while the invitation
    // stands, with the invitation's role, and spends it as it does.
    const invited = await addInvitedUser(account, record.invitation);
    if (invited.refused === 'invitation') {
      await (await db()).delete('signUps', record.id);
      return {
        problem: fail(
          409,
          'invitation',
          'This invitation has expired, been used, or been withdrawn. Ask whoever invited you to send a new one.'
        ),
      };
    }
    if (invited.refused) return { problem: taken() };
    user = invited.user;
    invitedBy = invited.invitation.invitedByName;
  } else {
    user = { ...account, role: 'owner' };
    if (!(await addUserOnce(user)).created) return { problem: taken() };
  }
  await (await db()).delete('signUps', record.id);
  await logEvent(
    user,
    'Account created',
    request,
    invitedBy ? `Invited by ${invitedBy}, as ${user.role}` : undefined
  );
  const session = await startSession(user, 'sign-up', request);
  if (!session) return { problem: staleSignIn() };
  const headers = new Headers();
  headers.append(
    'Set-Cookie',
    cookie(SESSION_COOKIE, session.id, SESSION_TTL_MS)
  );
  headers.append('Set-Cookie', clearCookie(SIGN_UP_COOKIE));
  return { user, headers };
}

export const signUpHandlers = [
  http.post('/api/sign-up', async ({ request }) => {
    const input = await body(request);
    const name = text(input.name);
    const email = text(input.email).toLowerCase();
    if (!name) return fail(400, 'name', 'Enter your name.');
    if (!isEmail(email))
      return fail(400, 'email', 'Enter a valid email address.');
    if (input.terms !== true)
      return fail(400, 'terms', 'Accept the terms to create an account.');
    const database = await db();
    // An address held for an email change's undo counts as taken too.
    const taken = Boolean(
      (await database.getFromIndex('users', 'email', email)) ||
      (await holderOf(database.transaction('meta').store, email))
    );
    const record = await sendCode({
      id: crypto.randomUUID(),
      email,
      name,
      webauthnUserId: newUserHandle(),
      termsAcceptedAt: Date.now(),
      taken,
      codeExpiresAt: 0,
      codeSentAt: Date.now(),
      attempts: 0,
      createdAt: Date.now(),
    });
    await database.put('signUps', record);
    return HttpResponse.json(
      { email },
      {
        headers: {
          'Set-Cookie': cookie(SIGN_UP_COOKIE, record.id, SIGN_UP_TTL_MS),
        },
      }
    );
  }),

  http.get('/api/sign-up', async ({ cookies }) => {
    const record = await pendingSignUp(cookies);
    if (!record) return fail(404, 'no_sign_up', 'No sign-up in progress.');
    // An invited sign-up says so, while its invitation still stands.
    const invitation = record.invitation
      ? await (await db()).get('invitations', record.invitation.id)
      : undefined;
    return HttpResponse.json({
      email: record.email,
      name: record.name,
      verified: Boolean(record.verifiedAt),
      invitation:
        invitation && invitation.tokenHash === record.invitation?.tokenHash
          ? {
              role: invitation.role,
              invitedBy: invitation.invitedByName,
              team: authConfig.teamName ?? null,
            }
          : undefined,
    });
  }),

  http.post('/api/sign-up/resend', async ({ cookies }) => {
    const record = await pendingSignUp(cookies);
    if (!record) return fail(404, 'no_sign_up', 'Start the sign-up again.');
    if (record.verifiedAt)
      return fail(409, 'verified', 'Your email is already verified.');
    if (Date.now() - record.codeSentAt < RESEND_AFTER_MS)
      return fail(
        429,
        'too_soon',
        'Wait half a minute before asking for another code.'
      );
    await (await db()).put('signUps', await sendCode(record));
    return HttpResponse.json({ ok: true });
  }),

  http.post('/api/sign-up/verify', async ({ request, cookies }) => {
    const record = await pendingSignUp(cookies);
    if (!record) return fail(404, 'no_sign_up', 'Start the sign-up again.');
    if (record.verifiedAt) return HttpResponse.json({ ok: true });
    const code = text((await body(request)).code);
    const database = await db();
    if (record.attempts >= MAX_ATTEMPTS)
      return fail(429, 'attempts', 'Too many tries. Send a new code.');
    if (record.codeExpiresAt < Date.now())
      return fail(400, 'expired', 'That code has expired. Send a new one.');
    if (!(await codeMatches(code, record.codeHash))) {
      await database.put('signUps', {
        ...record,
        attempts: record.attempts + 1,
      });
      return fail(
        400,
        'code',
        "That code doesn't match. Check the email and try again."
      );
    }
    await database.put('signUps', {
      ...record,
      codeHash: undefined,
      verifiedAt: Date.now(),
    });
    return HttpResponse.json({ ok: true });
  }),

  http.post('/api/sign-up/passkey/options', async ({ cookies }) => {
    const record = await pendingSignUp(cookies);
    if (!record?.verifiedAt)
      return fail(403, 'unverified', 'Verify your email first.');
    const options = await generateRegistrationOptions({
      rpName: rpName(),
      rpID: rpID(),
      userName: passkeyUser(record.email),
      userDisplayName: record.name,
      userID: isoBase64URL.toBuffer(record.webauthnUserId),
      attestationType: 'none',
      authenticatorSelection,
      supportedAlgorithmIDs,
    });
    await saveChallenge(options.challenge, 'sign-up', { signUpId: record.id });
    return HttpResponse.json({ options });
  }),

  http.post('/api/sign-up/passkey', async ({ request, cookies }) => {
    const record = await pendingSignUp(cookies);
    if (!record?.verifiedAt)
      return fail(403, 'unverified', 'Verify your email first.');
    const { response } = (await body(request)) as {
      response?: RegistrationResponseJSON;
    };
    if (!response) return fail(400, 'response', 'No passkey was sent.');
    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response,
        expectedChallenge: async challenge =>
          (await takeChallenge(challenge, 'sign-up'))?.signUpId === record.id,
        expectedOrigin: expectedOrigin(),
        expectedRPID: rpID(),
        expectedTopOrigin: allowedTopOrigins,
        requireUserVerification: true,
        supportedAlgorithmIDs,
      });
    } catch (cause) {
      return fail(400, 'passkey', (cause as Error).message);
    }
    if (!verification.verified)
      return fail(400, 'passkey', 'The passkey could not be verified.');
    const done = await finish(record, request, {});
    if (done.problem) return done.problem;
    const name = passkeyName(request.headers.get('user-agent'));
    await (
      await db()
    ).add(
      'credentials',
      credentialRecord(done.user.id, verification.registrationInfo, name)
    );
    await logEvent(done.user, 'Passkey added', request, name);
    return HttpResponse.json(
      {
        user: publicUser(done.user),
        passkeys: await passkeyState(done.user, rpID()),
      },
      { headers: done.headers }
    );
  }),

  http.post('/api/sign-up/password', async ({ request, cookies }) => {
    const record = await pendingSignUp(cookies);
    if (!record?.verifiedAt)
      return fail(403, 'unverified', 'Verify your email first.');
    const { password } = await body(request);
    const problem = passwordProblem(password, record.email);
    if (problem) return fail(400, 'password', problem);
    const { hash, salt } = await hashPassword(password as string);
    const done = await finish(record, request, {
      passwordHash: hash,
      passwordSalt: salt,
      passwordChangedAt: Date.now(),
    });
    if (done.problem) return done.problem;
    return HttpResponse.json(
      { user: publicUser(done.user) },
      { headers: done.headers }
    );
  }),
];
