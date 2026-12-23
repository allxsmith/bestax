import { useEffect, type ComponentType } from 'react';
import {
  Outlet,
  redirect,
  useMatches,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  type RouteObject,
} from 'react-router';
import { authApi } from './api/auth.ts';
import { authConfig } from './config.ts';
import {
  Forbidden,
  Loading,
  NotFound,
  RouteError,
  Unauthorized,
} from './pages/ErrorPages.tsx';
import {
  FinishSignUp,
  finishSignUpAction,
  finishSignUpLoader,
} from './pages/FinishSignUp.tsx';
import {
  AccountRecovery,
  accountRecoveryAction,
  accountRecoveryLoader,
  CancelRecovery,
  cancelRecoveryAction,
  cancelRecoveryLoader,
} from './pages/AccountRecovery.tsx';
import {
  ConfirmEmailLink,
  confirmEmailLinkAction,
  confirmEmailLinkLoader,
  EmailLink,
  emailLinkAction,
} from './pages/EmailLink.tsx';
import {
  Invitation,
  invitationAction,
  InvitationJoined,
  invitationJoinedLoader,
  invitationLoader,
} from './pages/Invitation.tsx';
import { Privacy, Terms } from './pages/Legal.tsx';
import {
  AccountDeleted,
  accountDeletedLoader,
  UndoEmailChange,
  undoEmailAction,
  undoEmailLoader,
} from './pages/AccountChanges.tsx';
import {
  AccountLocked,
  UnlockAccount,
  unlockAction,
  unlockLoader,
} from './pages/Lockout.tsx';
import {
  ForgotPassword,
  forgotPasswordAction,
  ResetPassword,
  resetPasswordAction,
  resetPasswordLoader,
} from './pages/ResetPassword.tsx';
import { SignIn, signInAction, signInLoader } from './pages/SignIn.tsx';
import { SignUp, signUpAction } from './pages/SignUp.tsx';
import {
  SsoAuthorize,
  ssoAuthorizeAction,
  ssoAuthorizeLoader,
  SsoCallback,
  ssoCallbackLoader,
  SsoStart,
  ssoStartAction,
} from './pages/Sso.tsx';
import {
  SecurityCenter,
  securityAction,
  securityLoader,
} from './pages/SecurityCenter.tsx';
import {
  TwoFactorSetup,
  twoFactorSetupAction,
  twoFactorSetupLoader,
} from './pages/TwoFactorSetup.tsx';
import {
  TwoFactorSignIn,
  twoFactorAction,
  twoFactorLoader,
} from './pages/TwoFactorSignIn.tsx';
import {
  VerifyEmail,
  verifyEmailAction,
  verifyEmailLoader,
} from './pages/VerifyEmail.tsx';
import { SessionTimeout } from './components/SessionTimeout.tsx';
import {
  loadSession,
  requireSignedOut,
  ROOT_ROUTE_ID,
  sessionContext,
  signedOutUrl,
} from './session.ts';

// Every page route carries a handle with its title and the group it belongs
// to. The page viewer lists the pages from the router with them, so its list
// never goes stale, and PageTitle names the tab after them.
export type PageGroup = 'Public' | 'App' | 'Account' | 'Errors';

export interface PageHandle {
  title: string;
  group: PageGroup;
}

export const page = (title: string, group: PageGroup) => ({
  handle: { title, group } satisfies PageHandle,
});

function isPageHandle(handle: unknown): handle is PageHandle {
  return (
    typeof handle === 'object' &&
    handle !== null &&
    typeof (handle as PageHandle).title === 'string'
  );
}

// Names the browser tab after the deepest page that has a title.
export function PageTitle() {
  const matches = useMatches();
  const title = matches
    .map(match => match.handle)
    .filter(isPageHandle)
    .pop()?.title;
  useEffect(() => {
    document.title = title
      ? `${title} - ${authConfig.appName}`
      : authConfig.appName;
  }, [title]);
  return null;
}

function Root() {
  return (
    <>
      <PageTitle />
      <Outlet />
    </>
  );
}

// A root page, or the root's error page, with the idle timeout's warning
// beside it, so whatever root a template gives keeps it. A page a guard
// refuses (the 403 page) has no session to read, so it has none, and the
// API still ends the session.
function withSessionTimeout(Page: ComponentType) {
  return function AuthRootPage() {
    return (
      <>
        <Page />
        <SessionTimeout />
      </>
    );
  };
}

// The root route of an app with accounts. Its middleware asks the API who
// is signed in on every navigation; the guards and loaders below read that
// answer, and pages read it with useSession. A template passes its own
// routes as `children`, with the kit's authRoutes and errorRoutes among
// them, and may give the root a Component of its own (one that renders
// PageTitle and an Outlet). The idle timeout's warning goes beside it.
export function authRoot(
  children: RouteObject[],
  { Component = Root }: { Component?: ComponentType } = {}
): RouteObject {
  return {
    id: ROOT_ROUTE_ID,
    path: '/',
    Component: withSessionTimeout(Component),
    ErrorBoundary: withSessionTimeout(RouteError),
    // Shown while the first navigation's middleware and loaders run.
    HydrateFallback: Loading,
    middleware: [loadSession],
    loader: ({ context }: LoaderFunctionArgs) => context.get(sessionContext),
    children,
  };
}

// The account pages for a signed-out visitor, signing out, and the legal
// pages the sign-up form links to.
export const authRoutes: RouteObject[] = [
  {
    middleware: [requireSignedOut],
    children: [
      {
        path: 'sign-up',
        Component: SignUp,
        action: signUpAction,
        ...page('Sign up', 'Account'),
      },
      {
        path: 'sign-up/verify',
        Component: VerifyEmail,
        loader: verifyEmailLoader,
        action: verifyEmailAction,
        ...page('Verify your email', 'Account'),
      },
      {
        path: 'sign-up/finish',
        Component: FinishSignUp,
        loader: finishSignUpLoader,
        action: finishSignUpAction,
        ...page('Choose how you sign in', 'Account'),
      },
      {
        path: 'sign-in',
        Component: SignIn,
        loader: signInLoader,
        action: signInAction,
        ...page('Sign in', 'Account'),
      },
      {
        path: 'sign-in/locked',
        Component: AccountLocked,
        ...page('Account locked', 'Account'),
      },
      {
        path: 'sign-in/two-factor',
        Component: TwoFactorSignIn,
        loader: twoFactorLoader,
        action: twoFactorAction,
        ...page('Two-factor sign-in', 'Account'),
      },
      {
        path: 'account-recovery',
        Component: AccountRecovery,
        loader: accountRecoveryLoader,
        action: accountRecoveryAction,
        ...page('Recover your account', 'Account'),
      },
      {
        path: 'sign-in/link',
        Component: EmailLink,
        action: emailLinkAction,
        ...page('Email me a sign-in link', 'Account'),
      },
      {
        path: 'sign-in/link/confirm',
        Component: ConfirmEmailLink,
        loader: confirmEmailLinkLoader,
        action: confirmEmailLinkAction,
        ...page('Sign in with this link', 'Account'),
      },
      {
        path: 'sign-in/sso',
        Component: SsoStart,
        action: ssoStartAction,
        ...page('Single sign-on', 'Account'),
      },
      {
        path: 'sso/authorize',
        Component: SsoAuthorize,
        loader: ssoAuthorizeLoader,
        action: ssoAuthorizeAction,
        ...page('Identity provider (demo)', 'Account'),
      },
      {
        path: 'sso/callback',
        Component: SsoCallback,
        loader: ssoCallbackLoader,
        ...page('Single sign-on', 'Account'),
      },
      {
        path: 'forgot-password',
        Component: ForgotPassword,
        action: forgotPasswordAction,
        ...page('Reset your password', 'Account'),
      },
      {
        path: 'account-deleted',
        Component: AccountDeleted,
        loader: accountDeletedLoader,
        ...page('Account deleted', 'Account'),
      },
    ],
  },
  // A reset link works signed in or out; a new password signs every
  // device out.
  {
    path: 'reset-password',
    Component: ResetPassword,
    loader: resetPasswordLoader,
    action: resetPasswordAction,
    ...page('Choose a new password', 'Account'),
  },
  // The link a password lock emails works signed in or out too.
  {
    path: 'sign-in/unlock',
    Component: UnlockAccount,
    loader: unlockLoader,
    action: unlockAction,
    ...page('Unlock your account', 'Account'),
  },
  // Signed out by SessionTimeout, the session is over or going, so the page
  // goes on to sign in even when the API can't take the sign-out; signing
  // in again goes back where the visitor was, and after inactivity, or once
  // the account is off the team, the sign-in page says so.
  {
    path: 'sign-out',
    action: async ({ request }: ActionFunctionArgs) => {
      const form = await request.formData();
      const reason = form.get('reason');
      const why =
        reason === 'idle' || reason === 'removed' ? reason : undefined;
      await authApi.signOut().catch((error: unknown) => {
        if (reason !== 'ended' && !why) throw error;
      });
      return redirect(signedOutUrl(String(form.get('next') ?? ''), why));
    },
  },
  // The link an email change sends the old address works signed in or out:
  // whoever changed it may be signed in on this very browser.
  {
    path: 'email/undo',
    Component: UndoEmailChange,
    loader: undoEmailLoader,
    action: undoEmailAction,
    ...page('Undo the email change', 'Account'),
  },
  // An invitation's link works signed in or out: signed in as someone else
  // (whoever sent it, opening it from the demo inbox), the page offers to
  // sign out and carry on.
  {
    path: 'invitation',
    Component: Invitation,
    loader: invitationLoader,
    action: invitationAction,
    ...page('Join the team', 'Account'),
  },
  // Where an invited sign-up lands, signed in.
  {
    path: 'invitation/joined',
    Component: InvitationJoined,
    loader: invitationJoinedLoader,
    ...page('You’ve joined the team', 'Account'),
  },
  // The owner may be signed in when the email's cancel link arrives.
  {
    path: 'account-recovery/cancel',
    Component: CancelRecovery,
    loader: cancelRecoveryLoader,
    action: cancelRecoveryAction,
    ...page('Cancel account recovery', 'Account'),
  },
  {
    path: 'legal/terms',
    Component: Terms,
    ...page('Terms of service', 'Public'),
  },
  {
    path: 'legal/privacy',
    Component: Privacy,
    ...page('Privacy policy', 'Public'),
  },
];

// The signed-in account's own pages. Put them among the children of the
// app's signed-in route (the one with requireSignedIn), so they sit inside
// its layout: under /app, two-factor is at /app/account/two-factor.
export const accountRoutes: RouteObject[] = [
  {
    path: 'account/security',
    Component: SecurityCenter,
    loader: securityLoader,
    action: securityAction,
    ...page('Security', 'App'),
  },
  {
    path: 'account/two-factor',
    Component: TwoFactorSetup,
    loader: twoFactorSetupLoader,
    action: twoFactorSetupAction,
    ...page('Two-factor sign-in', 'App'),
  },
];

// The error pages, at addresses of their own, and the 404 for any address
// no other route takes. Put them last among the root's children.
export const errorRoutes: RouteObject[] = [
  {
    path: 'errors/401',
    Component: Unauthorized,
    ...page('Sign in to continue', 'Errors'),
  },
  {
    path: 'errors/403',
    Component: Forbidden,
    ...page('No access', 'Errors'),
  },
  { path: '*', Component: NotFound, ...page('Page not found', 'Errors') },
];
