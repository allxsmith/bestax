import { http, HttpResponse } from 'msw/http';
import { db } from '../db.ts';
import { body, fail, logEvent } from '../http.ts';
import { clearWrongPasswords } from '../lockout.ts';
import { peekToken, sentToAccount, takeTokenWithUser } from '../tokens.ts';

// The link a password lock emails (mocks/lockout.ts). Opening it shows whose
// account it unlocks, and only a press of its button uses it, as with every
// emailed link, so a mail scanner that follows links can't spend it. It
// works signed in or out.

const expired = () =>
  fail(
    410,
    'expired',
    'This link has expired or has been used. A lock ends on its own 15 minutes after it starts.'
  );

export const unlockHandlers = [
  http.get('/api/sign-in/unlock', async ({ request }) => {
    const token = new URL(request.url).searchParams.get('token');
    const record = await peekToken(token, 'unlock');
    const user =
      record?.userId && (await (await db()).get('users', record.userId));
    if (!user || !sentToAccount(record, user)) return expired();
    return HttpResponse.json({ email: user.email, name: user.name });
  }),

  http.post('/api/sign-in/unlock', async ({ request }) => {
    const taken = await takeTokenWithUser(
      (await body(request)).token,
      'unlock'
    );
    if (!taken) return expired();
    const { user } = taken;
    await clearWrongPasswords(user.email, user);
    await logEvent(
      user,
      'Passwords unlocked',
      request,
      'From the emailed link'
    );
    return HttpResponse.json({ email: user.email });
  }),
];
