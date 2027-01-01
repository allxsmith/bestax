import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router/dom';
import { Icon } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { screen } from './_screens';
import { createAppRouter } from '../../templates/_blocks/auth-kit/preview/App';
import { previewHandlers } from '../../templates/_blocks/auth-kit/preview/mocks';
import { configureAuth } from '../../templates/_blocks/auth-kit/src';
import { demoApi } from '../../templates/_blocks/auth-kit/src/api/demo';
import { startMockApi } from '../../templates/_blocks/auth-kit/src/mocks/browser';
// the demo's own settings, from its main.tsx
configureAuth({ appId: 'auth-kit-preview', appName: 'Larkspur', tagline: 'Shared notes for small teams.', brand: { icon: <Icon name="seedling" /> }, teamPath: '/app/team', securityPath: '/app/account/security', teamName: 'Harbor Team' });
// The demo's mock API hashes and numbers things, and the page specs run in has no crypto for that. Any answer does here.
let n = 0; const bits = (size: number) => async (...a: any[]) => { const o = new Uint8Array(size), v = new Uint8Array(a.map(x => x?.buffer ?? x).filter(x => x instanceof ArrayBuffer).pop() ?? new ArrayBuffer(0)); let h = 2166136261; for (let i = 0; i < size; i++) { for (const b of v) h = Math.imul(h ^ b, 16777619); h = Math.imul(h ^ i, 16777619); o[i] = h >>> 24; } return o.buffer; };
if (!crypto.subtle) Object.defineProperty(crypto, 'subtle', { value: { importKey: async () => ({}), deriveBits: bits(32), digest: bits(32), sign: bits(20) } });
if (!crypto.randomUUID) crypto.randomUUID = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
let api: Promise<unknown> | undefined;
/** The demo app, opened at one of its pages on its own mock API. */
function At({ path, as }: { path: string; as?: string }) {
  const [router, setRouter] = useState<ReturnType<typeof createAppRouter>>();
  useEffect(() => { let gone = false; void (async () => { await (api ??= startMockApi(previewHandlers)); if (as) await demoApi.signInAs(as); if (gone) return; history.replaceState(null, '', path); setRouter(createAppRouter()); })(); return () => { gone = true; }; }, []);
  return router ? <RouterProvider router={router} /> : null;
}
const at = (name: string, path: string, as?: string) => screen('Auth kit, ' + name, () => <At path={path} as={as} />, { height: 900, settle: 3000 });
// Each screen is one page of the auth kit's own demo.
export default kit({
  name: 'PatternsAccounts', group: 'Patterns', page: 'Accounts', sets: [],
  screens: [
    at('sign in', '/sign-in'), at('sign up', '/sign-up'), at('forgot password', '/forgot-password'), at('access denied', '/errors/403'), at('page not found', '/nowhere'),
    at('dashboard', '/app', 'demo@example.com'), at('team', '/app/team', 'demo@example.com'), at('security center', '/app/account/security', 'demo@example.com'),
  ],
});
