import '@allxsmith/bestax-bulma/bestax.css';
import { Icon } from '@allxsmith/bestax-bulma';
import { configureAuth, startApp } from './blocks/auth-kit';
import { createAppRouter } from './App.tsx';
import { KeyShield } from './scenes/key-shield';

// The auth kit on its own, in an invented workspace app, with a mark of
// its own on the brand tile in place of the kit's key, and the page viewer
// every template has.
configureAuth({
  appId: 'auth-kit-preview',
  appName: 'Larkspur',
  tagline: 'Shared notes for small teams.',
  brand: { icon: <Icon name="seedling" /> },
  teamPath: '/app/team',
  securityPath: '/app/account/security',
  teamName: 'Harbor Team',
});

// Opened with ?art=cover, the preview shows a template's own art filling
// the panel, as a landscape scene does with artFit: 'cover'. The kit has
// only its mascot to hand, so that stands in for the scene. With
// ?art=cover-own the art gives its own fit, which the kit leaves alone.
// The browser suite opens it both ways.
const art = new URLSearchParams(location.search).get('art');
if (art === 'cover') {
  configureAuth({ art: <KeyShield seed={7} />, artFit: 'cover' });
} else if (art === 'cover-own') {
  configureAuth({ art: <KeyShield seed={7} fit="contain" />, artFit: 'cover' });
}

// Opened with ?team=off, the preview is an app that names no team page.
if (new URLSearchParams(location.search).get('team') === 'off') {
  configureAuth({ teamPath: undefined });
}

// Opened with ?accounts=personal, the preview's accounts have no team.
if (new URLSearchParams(location.search).get('accounts') === 'personal') {
  configureAuth({ personalAccounts: true });
}

// Opened with ?idle-seconds=, the mock ends a session after that many
// seconds with no activity, so the browser suite sees the idle warning and
// the sign-out after it without waiting a quarter of an hour. The tab keeps
// the number, as a server keeps its limit, so a page the browser loads
// itself (the idle sign-out's fallback) has the same one.
function idleSecondsForTab() {
  const asked = new URLSearchParams(location.search).get('idle-seconds');
  try {
    if (asked) sessionStorage.setItem('idle-seconds', asked);
    return Number(asked ?? sessionStorage.getItem('idle-seconds'));
  } catch {
    return Number(asked);
  }
}
const idleSeconds = idleSecondsForTab();
if (idleSeconds > 0) configureAuth({ idleTimeoutMinutes: idleSeconds / 60 });

const router = await startApp(createAppRouter, {
  mockHandlers: async () => (await import('./mocks.ts')).previewHandlers,
});
void import('./blocks/page-viewer').then(viewer =>
  viewer.showPageViewer({ router })
);
