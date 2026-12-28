// Who may open the front desk. The demo knows its staff by email, and a
// client who signs up isn't one of them. With a real backend, let the server
// say who works here, and check it there as well.
import { data, type MiddlewareFunction } from 'react-router';
import { sessionContext, type SessionInfo } from '../blocks/auth-kit';

const STAFF = ['demo@example.com', 'mateo.ferreira@example.com'];

export const isStaff = (session: SessionInfo | null) =>
  Boolean(session && STAFF.includes(session.user.email.toLowerCase()));

/** Shuts the desk to a signed-in client. Goes after `requireSignedIn`. */
export const requireStaff: MiddlewareFunction = async ({ context }) => {
  const session = context.get(sessionContext);
  if (!isStaff(session))
    throw data({ email: session?.user.email }, { status: 403 });
};
