import { isoBase64URL } from '@simplewebauthn/server/helpers';
import type { DemoAccount } from '../api/demo.ts';
import { authConfig } from '../config.ts';
import type { InvitationRecord, UserRecord } from './db.ts';
import { hashCode, hashPassword, normalizeRecoveryCode } from './password.ts';
import { newTotpSecret } from './totp.ts';

type SeedAccount = DemoAccount & {
  password: string;
  role: UserRecord['role'];
  // What the page viewer says of it where accounts are personal, when
  // `about` speaks of the team.
  aboutPersonal?: string;
  // Two-factor on, with a backup phone and these recovery codes.
  twoFactor?: { phone: string; recoveryCodes: string[] };
};

// The demo accounts: invented people, with passwords the page viewer shows
// so a visitor can sign in as each one. A reset puts them back. The phone
// number is in the range set aside for fiction.
// The first is the one the sign-in page offers, so its email and password
// are short and easy to type.
export const DEMO_ACCOUNTS: SeedAccount[] = [
  {
    email: 'demo@example.com',
    name: 'Casey Miller',
    role: 'owner',
    password: 'demo1234',
    about: 'Owns the workspace, so every page is open to them.',
    aboutPersonal: 'Signs in with a password, with two-factor off.',
  },
  {
    email: 'rosa.lindqvist@example.com',
    name: 'Rosa Lindqvist',
    role: 'member',
    password: 'quiet-meadow-17',
    about: 'A member, so anything kept for owners and admins is closed.',
    aboutPersonal: 'Someone else, with an account of their own.',
  },
  {
    email: 'mateo.ferreira@example.com',
    name: 'Mateo Ferreira',
    role: 'admin',
    password: 'copper-kettle-58',
    about:
      'Has two-factor on: the demo authenticator shows his code, and texts go to the demo inbox.',
    recoveryCode: 'k7mq-3xtd',
    twoFactor: {
      phone: '+1 202 555 0142',
      recoveryCodes: [
        'k7mq-3xtd',
        'p2wh-9cfn',
        'zr6b-v4ky',
        'h3tn-q8me',
        'd5xa-w7gp',
        'u9jc-2rbs',
        'f4ve-m6hz',
        'y8kt-c3nw',
        'b2qs-x5dj',
        'n6gr-t9pa',
      ],
    },
  },
];

// What the page viewer shows of each account: no two-factor internals, and
// "personal" in the role's place where accounts are.
export const demoAccountList = (): DemoAccount[] =>
  DEMO_ACCOUNTS.map(
    ({ email, name, role, password, about, aboutPersonal, recoveryCode }) => ({
      email,
      name,
      role: authConfig.personalAccounts ? 'personal' : role,
      password,
      about: (authConfig.personalAccounts && aboutPersonal) || about,
      recoveryCode,
    })
  );

export function newUserHandle() {
  return isoBase64URL.fromBuffer(crypto.getRandomValues(new Uint8Array(32)));
}

// The demo accounts as records, their passwords hashed, for the seed.
export async function demoUsers() {
  const now = Date.now();
  return Promise.all(
    DEMO_ACCOUNTS.map(async account => {
      const { hash, salt } = await hashPassword(account.password);
      const user: UserRecord = {
        id: crypto.randomUUID(),
        email: account.email,
        name: account.name,
        role: account.role,
        webauthnUserId: newUserHandle(),
        passwordHash: hash,
        passwordSalt: salt,
        passwordChangedAt: now - 1000 * 60 * 60 * 24 * 42,
        createdAt: now,
      };
      if (account.twoFactor) {
        user.mfaEnabledAt = now;
        user.totpSecret = newTotpSecret();
        user.phone = account.twoFactor.phone;
        user.recoveryCodes = await Promise.all(
          account.twoFactor.recoveryCodes.map(code =>
            hashCode(normalizeRecoveryCode(code))
          )
        );
      }
      return user;
    })
  );
}

// The invitations the app's demo starts with, from its owner, sent a couple
// of days ago. Nobody has their links, so they are there to send again or
// revoke.
export function demoInvitations(owner: UserRecord) {
  const sentAt = Date.now() - 1000 * 60 * 60 * 24 * 2;
  return Promise.all(
    (authConfig.demoInvitations ?? []).map(
      async ({ email, role }): Promise<InvitationRecord> => ({
        id: crypto.randomUUID(),
        tokenHash: await hashCode(newUserHandle()),
        email,
        role,
        invitedBy: owner.id,
        invitedByName: owner.name,
        createdAt: sentAt,
        sentAt,
        expiresAt: sentAt + 1000 * 60 * 60 * 24 * 7,
      })
    )
  );
}
