/**
 * Everything the landing page says, in one place. Keyfold, its people and
 * its mail are invented. The demo accounts aren't here: the page reads them
 * from the mock API, as the page viewer does, so the two always agree.
 */
import type { Question } from './blocks/faq';
import type { SiteLink } from './blocks/site-navbar';

export const PRODUCT = {
  name: 'Keyfold',
  tagline: 'Every account page your React app needs.',
  about:
    'Keyfold is every account page a React app needs: sign up, passkeys, two-factor and recovery, built with bestax.',
};

/** The landing page's sections, linked from the navbar and the footer. */
export const NAV: SiteLink[] = [
  { label: 'In the kit', to: '/#features' },
  { label: 'Every page', to: '/#pages' },
  { label: 'Demo accounts', to: '/#accounts' },
  { label: 'FAQ', to: '/#faq' },
];

export interface KitFeature {
  /** A Font Awesome icon's name. */
  icon: string;
  title: string;
  text: string;
  /** The way into the real page. */
  link: { label: string; to: string };
  /** The page is behind sign-in. */
  signedIn?: boolean;
  /** The page is for a signed-out visitor, and sends one signed in to the app. */
  signedOut?: boolean;
}

export const FEATURES: KitFeature[] = [
  {
    icon: 'fingerprint',
    title: 'Passkeys',
    text: "A fingerprint, face or screen lock, offered right in the email field's autofill. Real WebAuthn, checked by the mock the way a server would.",
    link: { label: 'Sign in with a passkey', to: '/sign-in' },
    signedOut: true,
  },
  {
    icon: 'user-plus',
    title: 'Sign up',
    text: 'An email, a code that proves it, the terms to agree to, and a name to finish with.',
    link: { label: 'Create an account', to: '/sign-up' },
    signedOut: true,
  },
  {
    icon: 'envelope-open-text',
    title: 'Email links',
    text: "Sign in with a link instead of a password. The page viewer's inbox catches what the mock sends.",
    link: { label: 'Email me a link', to: '/sign-in/link' },
    signedOut: true,
  },
  {
    icon: 'mobile-screen-button',
    title: 'Two-factor',
    text: 'An authenticator app or a text after the password, with ten recovery codes to keep somewhere safe.',
    link: { label: 'Set up two-factor', to: '/app/account/two-factor' },
    signedIn: true,
  },
  {
    icon: 'life-ring',
    title: 'Account recovery',
    text: 'Lost the phone as well? A recovery code gets them back in, or a hold gives the owner a day to say no.',
    link: { label: 'Start a recovery', to: '/account-recovery' },
    signedOut: true,
  },
  {
    icon: 'user-shield',
    title: 'Security center',
    text: "Passkeys, password and two-factor, where they're signed in, and what happened lately, on one page.",
    link: { label: 'Open the security center', to: '/app/account/security' },
    signedIn: true,
  },
  {
    icon: 'building',
    title: 'Single sign-on',
    text: "A work email's domain goes to its provider, with the provider's consent step mocked.",
    link: { label: 'Try single sign-on', to: '/sign-in/sso' },
    signedOut: true,
  },
  {
    icon: 'key',
    title: 'Password reset',
    text: 'A link by email, then a new password, checked for strength as they type it.',
    link: { label: 'Reset a password', to: '/forgot-password' },
    signedOut: true,
  },
  {
    icon: 'user-lock',
    title: 'Guards and error pages',
    text: 'requireSignedIn and requireRole on any route, with 401, 403 and 404 pages to land on.',
    link: { label: 'See the 403 page', to: '/errors/403' },
  },
];

/** The kit's smaller pages, which are easy to forget: [icon, label]. */
export const SMALL_ONES: [string, string][] = [
  ['hourglass-half', 'Session timeout warning'],
  ['shield-halved', 'Step-up before a risky change'],
  ['lock', 'Locked account'],
  ['at', 'Email change'],
  ['trash-can', 'Delete account'],
  ['envelope-circle-check', 'Invitation accept'],
];

export interface PageLink {
  title: string;
  /** The page's path, which the kit's routes and App.tsx give. */
  path: string;
  /** The page is behind sign-in. */
  signedIn?: boolean;
  /** The page is for a signed-out visitor, and sends one signed in to the app. */
  signedOut?: boolean;
  /** The roles it's open to, when not every account. */
  roles?: string;
}

export interface PageGroup {
  icon: string;
  title: string;
  pages: PageLink[];
}

/**
 * Every page, grouped the way a visitor meets them. Each opens on its own,
 * signed in or out as its flags say.
 */
export const PAGE_GROUPS: PageGroup[] = [
  {
    icon: 'right-to-bracket',
    title: 'Getting in',
    pages: [
      { title: 'Sign in', path: '/sign-in', signedOut: true },
      { title: 'Create an account', path: '/sign-up', signedOut: true },
      { title: 'Email me a link', path: '/sign-in/link', signedOut: true },
      { title: 'Single sign-on', path: '/sign-in/sso', signedOut: true },
    ],
  },
  {
    icon: 'rotate-left',
    title: 'Getting back in',
    pages: [
      { title: 'Forgot password', path: '/forgot-password', signedOut: true },
      { title: 'Account recovery', path: '/account-recovery', signedOut: true },
      { title: 'Account locked', path: '/sign-in/locked', signedOut: true },
    ],
  },
  {
    icon: 'house-user',
    title: 'Once signed in',
    pages: [
      { title: 'Dashboard', path: '/app', signedIn: true },
      {
        title: 'Security center',
        path: '/app/account/security',
        signedIn: true,
      },
      {
        title: 'Two-factor setup',
        path: '/app/account/two-factor',
        signedIn: true,
      },
      {
        title: 'Team',
        path: '/app/team',
        signedIn: true,
        roles: 'Owner, admin',
      },
    ],
  },
  {
    icon: 'triangle-exclamation',
    title: 'When it says no',
    pages: [
      { title: 'Sign in first (401)', path: '/errors/401' },
      { title: 'Not allowed (403)', path: '/errors/403' },
      { title: 'Page not found (404)', path: '/nowhere' },
      { title: 'Terms of service', path: '/legal/terms' },
    ],
  },
];

/** How each role reads on the page: its tag's color, and a line on what it opens. */
export const ROLES: Record<
  string,
  { label: string; color: 'primary' | 'warning' | 'grey'; opens: string }
> = {
  owner: {
    label: 'Owner',
    color: 'primary',
    opens: 'Owner, with every page open',
  },
  admin: {
    label: 'Admin',
    color: 'warning',
    opens: 'Admin, with every page open',
  },
  member: {
    label: 'Member',
    color: 'grey',
    opens: 'Member, so the Team page answers 403',
  },
};

export const roleOf = (role: string) =>
  ROLES[role] ?? { label: role, color: 'grey' as const, opens: role };

/** In your app: [icon, point]. */
export const POINTS: [string, string][] = [
  [
    'route',
    'React Router in data mode, with middleware that guards the signed-in routes.',
  ],
  [
    'database',
    'A mock API on MSW that keeps accounts in IndexedDB, so they survive a reload.',
  ],
  [
    'fingerprint',
    'Passkeys through SimpleWebAuthn, checked the way a server would check them.',
  ],
  [
    'plug',
    "Your own backend in the mock's place: the pages only call fetch('/api/…').",
  ],
];

/** The two files the code panel shows, as a new app would write them. */
export const CODE_FILES = [
  {
    name: 'src/main.tsx',
    code: `import '@allxsmith/bestax-bulma/bestax.css';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';

configureAuth({
  appId: 'my-app',
  appName: 'My app',
  signedInPath: '/app',
});
void startApp(createAppRouter);`,
  },
  {
    name: 'src/App.tsx',
    code: `import { createBrowserRouter } from 'react-router';
import {
  accountRoutes,
  authRoot,
  authRoutes,
  errorRoutes,
  requireSignedIn,
} from './blocks/auth-kit';
import { page } from './blocks/page-viewer';
import { AppLayout } from './AppLayout.tsx';
import { Dashboard } from './Dashboard.tsx';
import { Home } from './Home.tsx';

export function createAppRouter() {
  const routes = [
    authRoot([
      { index: true, Component: Home, ...page('Home', 'Public') },
      ...authRoutes,
      {
        path: 'app',
        middleware: [requireSignedIn],
        Component: AppLayout,
        children: [
          { index: true, Component: Dashboard, ...page('Dashboard', 'App') },
          ...accountRoutes,
        ],
      },
      ...errorRoutes,
    ]),
  ];
  return createBrowserRouter(routes, {
    basename: import.meta.env.BASE_URL,
  });
}`,
  },
];

export const QUESTIONS: Question[] = [
  {
    question: 'Does anything I type leave my browser?',
    answer:
      'No. The mock API runs in your browser and keeps accounts, passkeys and sessions in IndexedDB. A passkey is made by your browser or password manager, as it would be for a real site, and stays there.',
  },
  {
    question: 'Can I put my own backend behind it?',
    answer:
      "Yes. The pages only call fetch('/api/…'), so a server that answers the same paths takes the mock's place. The kit's README lists every path and what it answers.",
  },
  {
    question: 'Do passkeys work in StackBlitz?',
    answer:
      'They do. The kit names StackBlitz as an allowed top origin, and the mock checks each passkey the way a server would.',
  },
  {
    question: 'Why does Rosa get a 403 page?',
    answer:
      "She's a member, and the Team page is for owners and admins. requireRole shows the 403 page to anyone else.",
  },
  {
    question: 'What does a reset do?',
    answer:
      'It puts the three demo accounts back as they were, removes any account you made, signs you out and empties the inbox.',
  },
];
