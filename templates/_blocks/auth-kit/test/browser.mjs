/**
 * The auth kit's flows, run in real browsers against a build of its preview,
 * by docs/scripts/part-browser-test.mjs (`browser-test block:auth-kit`).
 *
 * Chromium runs every flow, passkeys included, with a virtual authenticator
 * from the DevTools protocol (ctap2, internal transport, resident keys, user
 * verification), so no real passkey is made anywhere. It runs them four ways:
 *
 * - `top`: the app as its own page, with msw's service worker.
 * - `no-sw`: service workers blocked, so the mock runs on its fetch
 *   interceptor, the path StackBlitz always takes.
 * - `stackblitz`: the app in a cross-origin frame inside a page served as
 *   https://stackblitz.com, with the passkey features delegated, as
 *   StackBlitz's editor shows its preview. The kit lists that top origin, so
 *   passkeys work there.
 * - `unlisted-top`: the same frame inside a page from a site the kit doesn't
 *   list, where the mock must refuse the passkey.
 *
 * Firefox and WebKit have no virtual authenticator here, so they run what
 * needs none: the password, code and session flows, when their browsers are
 * installed.
 *
 * `invitations` runs the team's invitations, in Chromium: who may invite
 * whom as what, the link's week and single use, revoking and resending,
 * declining, and the address an invitation is tied to. What becomes of its
 * note is checked in Firefox and WebKit too.
 *
 * `removal` takes someone off the team, in Chromium, with msw's service
 * worker and without it: who may, what goes with the account, the dialog
 * that asks first, and what the removed person is told.
 *
 * `page-viewer` runs the page viewer over the kit, in Chromium: signing in
 * and out as a demo account from it, the page list following the session,
 * the inbox showing the code the mock sent, and the reset.
 * `viewer-without-accounts` runs it on a demo with an inbox and no accounts.
 *
 * `folder` runs two copies of the kit in folders of one host, as the live
 * demos are to be (folder.mjs).
 *
 * The runner hands in Playwright and the build, so this file imports only
 * Node's own modules and its neighbours, and takes the QR decoder from the build's own
 * packages.
 */
/* global document, indexedDB, location, window */
import { existsSync, statSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { folder } from './folder.mjs';

const APP_NAME = 'Larkspur';
// The preview's appId, which names the mock API's database.
const APP_ID = 'auth-kit-preview';
const PASSWORD = 'correct horse battery 9';
// The demo account the sign-in page offers: short, to be typed.
const OWNER = {
  email: 'demo@example.com',
  password: 'demo1234',
};
// The address the owner was first seeded with, which a database from then
// still has until the mock moves it.
const FIRST_OWNER_EMAIL = 'avery.okonjo@example.com';
const FIRST_OWNER_PASSWORD = 'lantern-harbor-42';
// The name the owner was first seeded with, which is the address's.
const FIRST_OWNER_NAME = FIRST_OWNER_EMAIL.split('@')[0]
  .split('.')
  .map(part => part[0].toUpperCase() + part.slice(1))
  .join(' ');
// The short address single sign-on's hint offers.
const SSO_DEMO = 'demo@sso.example';
const MEMBER = {
  email: 'rosa.lindqvist@example.com',
  password: 'quiet-meadow-17',
};
// Seeded with two-factor on, and this among his recovery codes.
const TWO_FACTOR = {
  email: 'mateo.ferreira@example.com',
  password: 'copper-kettle-58',
  recoveryCode: 'k7mq-3xtd',
};
// Made by the lock flows, one per scenario, and given a new password there.
const LINDEN = {
  name: 'Linden Achterberg',
  password: 'pine-needle-trail-31',
  reset: 'pine-needle-trail-32',
};
// Where the framed scenarios load the app. Both answer from the build, never
// the network: Playwright fulfils every request to them.
const FRAMED_APP = 'https://preview.webcontainer.example';
const STACKBLITZ = 'https://stackblitz.com';
const UNLISTED = 'https://elsewhere.example';
// The build being tested, for the packages it installed.
let buildDir = '';

export const SCENARIOS = [
  'top',
  'no-sw',
  'stackblitz',
  'unlisted-top',
  'firefox',
  'webkit',
  'invitations',
  'removal',
  'page-viewer',
  'viewer-without-accounts',
  'folder',
];

/**
 * Runs `scenarios` against the build in `dist`, served at `url` (the
 * preview's address on this machine, on localhost). Resolves to
 * the results, one `{ scenario, step, ok, detail }` per check, where `ok`
 * is null for a fact worth printing that passes or fails nothing.
 */
export async function run({
  playwright,
  url,
  dist,
  serveInFolders,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const unknown = scenarios.filter(name => !SCENARIOS.includes(name));
  if (unknown.length) {
    throw new Error(
      `No scenario ${unknown.join(', ')}; the scenarios are ${SCENARIOS.join(', ')}`
    );
  }
  const results = [];
  const record = (scenario, step, ok, detail = '') => {
    results.push({ scenario, step, ok, detail });
    const mark = ok === true ? 'PASS' : ok === false ? 'FAIL' : 'INFO';
    const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
    log(`${mark} [${scenario}] ${step}${text ? ` :: ${text}` : ''}`);
  };
  const app = url.replace(/\/$/, '');
  buildDir = dist;

  const chromiumRuns = scenarios.filter(s =>
    ['top', 'no-sw', 'stackblitz', 'unlisted-top'].includes(s)
  );
  if (chromiumRuns.length) {
    const browser = await playwright.chromium.launch();
    record('chromium', 'browser version', null, browser.version());
    try {
      for (const scenario of chromiumRuns) {
        await guarded(record, scenario, () =>
          chromiumScenario(scenario, { browser, app, dist, record })
        );
      }
    } finally {
      await browser.close();
    }
  }
  for (const [name, flow] of [
    ['invitations', invitationFlows],
    ['removal', removalFlows],
    ['page-viewer', pageViewer],
    ['viewer-without-accounts', viewerWithoutAccounts],
    [
      'folder',
      (scenario, { browser, record }) =>
        folder(scenario, {
          browser,
          record,
          serveInFolders,
          addAuthenticator,
          appName: APP_NAME,
        }),
    ],
  ]) {
    if (!scenarios.includes(name)) continue;
    const browser = await playwright.chromium.launch();
    try {
      await guarded(record, name, () => flow(name, { browser, app, record }));
    } finally {
      await browser.close();
    }
  }
  for (const name of ['firefox', 'webkit']) {
    if (!scenarios.includes(name)) continue;
    const type = playwright[name];
    if (!existsSync(type.executablePath())) {
      record(name, 'browser installed', null, 'not installed, skipped');
      continue;
    }
    const browser = await type.launch();
    record(name, 'browser version', null, browser.version());
    try {
      await guarded(record, name, () =>
        withoutPasskeys(name, { browser, app, record })
      );
    } finally {
      await browser.close();
    }
  }
  return results;
}

async function guarded(record, scenario, run) {
  try {
    await run();
  } catch (error) {
    record(scenario, 'ran to the end', false, String(error?.stack ?? error));
  }
}

// The build's file for a path, as a static host for a single-page app
// answers: the file itself, else index.html for a path with no extension.
function distFile(dist, pathname) {
  const file = normalize(join(dist, decodeURIComponent(pathname)));
  if (!file.startsWith(normalize(dist) + sep)) return null;
  if (existsSync(file) && statSync(file).isFile()) return file;
  const last = pathname.split('/').pop() ?? '';
  return last.includes('.') ? null : join(dist, 'index.html');
}

async function serveFramed(context, dist, top) {
  await context.route(`${FRAMED_APP}/**`, route => {
    const file = distFile(dist, new URL(route.request().url()).pathname);
    return file
      ? route.fulfill({ path: file })
      : route.fulfill({ status: 404 });
  });
  await context.route(`${top}/**`, route =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>Editor</title>
<style>body{margin:0}iframe{border:0;width:100%;height:1400px}</style>
<iframe src="${FRAMED_APP}/" allow="publickey-credentials-create; publickey-credentials-get"></iframe>`,
    })
  );
}

async function addAuthenticator(cdp) {
  await cdp.send('WebAuthn.enable', { enableUI: false });
  const { authenticatorId } = await cdp.send(
    'WebAuthn.addVirtualAuthenticator',
    {
      options: {
        protocol: 'ctap2',
        ctap2Version: 'ctap2_1',
        transport: 'internal',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    }
  );
  return authenticatorId;
}

// Waits until the frame's address passes `test`, and returns it either way.
async function waitForPath(frame, test, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const url = new URL(frame.url());
    if (test(url)) return url;
    await new Promise(done => setTimeout(done, 100));
  }
  return new URL(frame.url());
}

// bestax draws the checkbox over a hidden input, so the test clicks the box
// a visitor sees, beside the label's links.
async function agreeToTerms(frame) {
  const box = frame.getByRole('checkbox', { name: /I agree/ });
  await box.locator('xpath=following-sibling::span[1]').click();
  if (!(await box.isChecked())) throw new Error('the terms box did not tick');
}

// Holds back the page's answers from one path until released, and counts
// what the page sends: `window.held`, until restored or the page reloads.
const holdAnswer = (frame, path) =>
  frame.evaluate(path => {
    const reach = window.fetch;
    let release;
    const released = new Promise(resolve => (release = resolve));
    window.held = {
      release,
      sent: [],
      waiting: false,
      restore: () => (window.fetch = reach),
    };
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : input;
      const { pathname } = new URL(url, location.href);
      window.held.sent.push(pathname);
      const answer = await reach(input, init);
      if (pathname === path) {
        window.held.waiting = true;
        await released;
      }
      return answer;
    };
  }, path);

const requestsTo = (frame, path) =>
  frame.evaluate(
    path => window.held.sent.filter(sent => sent === path).length,
    path
  );

// The API fails when asked which ways the account can confirm it's them.
const failOptions = frame =>
  frame.evaluate(() => {
    const reach = window.fetch;
    window.fetch = (input, init) =>
      String(input instanceof Request ? input.url : input).includes(
        '/api/account/step-up/options'
      )
        ? Promise.resolve(
            Response.json(
              { error: { code: 'down', message: 'There are no options.' } },
              { status: 500 }
            )
          )
        : reach(input, init);
  });

// The error a page or a dialog shows, or '' when none comes.
const errorIn = place =>
  place
    .getByTestId('error')
    .first()
    .textContent({ timeout: 10000 })
    .then(
      text => text.trim(),
      () => ''
    );

// The error on the page now, or ''. Read in one step: the address changes
// before the last page goes, so its error can be there and gone a moment on.
async function errorText(frame) {
  const [text = ''] = await frame.getByTestId('error').allTextContents();
  return text.trim();
}

/** A Chromium scenario, with a virtual authenticator. */
async function chromiumScenario(scenario, { browser, app, dist, record }) {
  const framed = scenario === 'stackblitz' || scenario === 'unlisted-top';
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
    // Playwright's routing and a service worker don't mix, and StackBlitz
    // never lets msw's worker register anyway.
    serviceWorkers: scenario === 'top' ? 'allow' : 'block',
  });
  const base = framed ? FRAMED_APP : app;
  const top = scenario === 'stackblitz' ? STACKBLITZ : UNLISTED;
  if (framed) await serveFramed(context, dist, top);
  const page = await context.newPage();
  const optionsRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/sign-in/passkey/options')
      optionsRequests.push(Date.now());
  });
  const cdp = await context.newCDPSession(page);
  const authenticatorId = await addAuthenticator(cdp);
  const presence = enabled =>
    cdp.send('WebAuthn.setAutomaticPresenceSimulation', {
      authenticatorId,
      enabled,
    });
  const credentials = async () =>
    (await cdp.send('WebAuthn.getCredentials', { authenticatorId }))
      .credentials;

  let frame;
  if (framed) {
    await page.goto(`${top}/`);
    await page.waitForTimeout(500);
    frame = page.frames().find(f => new URL(f.url()).origin === FRAMED_APP);
    if (!frame) throw new Error('the app frame never loaded');
  } else {
    frame = page.mainFrame();
  }
  const go = path => frame.goto(`${base}${path}`);
  await go('/');
  await frame.getByRole('heading', { name: APP_NAME }).waitFor();
  const controlled = await frame.evaluate(() =>
    Boolean(navigator.serviceWorker?.controller)
  );
  record(
    scenario,
    scenario === 'top'
      ? 'the mock runs in its service worker'
      : 'the mock runs on its fetch interceptor',
    scenario === 'top' ? controlled : !controlled
  );

  // Sign up with a passkey: details and terms, the emailed code, the passkey.
  const email = `juniper.${scenario.replace(/\W/g, '')}@example.com`;
  await go('/sign-up');
  await frame.getByLabel('Name').fill('Juniper Vale');
  await frame.getByLabel('Email').fill(email);
  await agreeToTerms(frame);
  await frame.getByRole('button', { name: 'Continue' }).click();
  await waitForPath(frame, u => u.pathname === '/sign-up/verify');
  const code = (await frame.getByTestId('demo-code').textContent()).trim();
  record(
    scenario,
    'the demo inbox shows a six-digit code',
    /^\d{6}$/.test(code),
    code
  );
  await frame.getByLabel('Verification code').fill(code);
  await frame.getByRole('button', { name: 'Verify email' }).click();
  let url = await waitForPath(frame, u => u.pathname === '/sign-up/finish');
  record(
    scenario,
    'the code verifies the email',
    url.pathname === '/sign-up/finish',
    (await errorText(frame)) || url.pathname
  );
  await frame.getByTestId('sign-up-passkey').click();
  if (scenario === 'unlisted-top') {
    await frame.getByTestId('error').waitFor({ timeout: 15000 });
    const error = await errorText(frame);
    record(
      scenario,
      'a frame on an unlisted site gets no passkey',
      /Unexpected cross-origin response top origin/.test(error),
      error
    );
    await context.close();
    return;
  }
  url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'sign up with a passkey',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );
  const made = await credentials();
  record(
    scenario,
    'the virtual authenticator holds one passkey for this host',
    made.length === 1 && made[0].rpId === new URL(base).hostname,
    made.map(c => c.rpId)
  );
  await frame.getByTestId('welcome').waitFor();

  // A reload keeps the session: IndexedDB plus msw's cookie store.
  await go('/app');
  await frame.getByTestId('welcome').waitFor();
  record(
    scenario,
    'a reload keeps the session',
    (await frame.getByTestId('welcome').textContent()).includes('Juniper Vale')
  );

  // Sign out. Chrome's virtual authenticator answers a conditional
  // (autofill) request at once while it simulates presence, so presence is
  // off whenever the sign-in page should wait.
  await presence(false);
  await frame.getByTestId('sign-out').click();
  url = await waitForPath(frame, u => u.pathname === '/sign-in');
  record(scenario, 'sign out', url.pathname === '/sign-in', url.pathname);
  await go('/app/team');
  url = await waitForPath(frame, u => u.pathname === '/sign-in');
  record(
    scenario,
    'the guard sends a signed-out visitor to sign in, and back',
    url.searchParams.get('next') === '/app/team',
    url.pathname + url.search
  );
  record(
    scenario,
    'the tab is named after the page',
    (await frame.evaluate(() => document.title)) === `Sign in - ${APP_NAME}`,
    await frame.evaluate(() => document.title)
  );

  // The passkey button: a modal request, no email first. It cancels the
  // pending autofill request on its own.
  await frame.getByTestId('sign-in-passkey').waitFor();
  await presence(true);
  await frame.getByTestId('sign-in-passkey').click();
  url = await waitForPath(frame, u => u.pathname === '/app/team');
  record(
    scenario,
    'sign in with the passkey button, back to ?next=',
    url.pathname === '/app/team',
    (await errorText(frame)) || url.pathname
  );

  // Autofill: with presence on, the conditional request resolves with the
  // authenticator's passkey as the page loads, so no button is pressed.
  await presence(false);
  await go('/app');
  await frame.getByTestId('sign-out').click();
  await waitForPath(frame, u => u.pathname === '/sign-in');
  await presence(true);
  await go('/sign-in?next=%2Fapp');
  url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'sign in through passkey autofill',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );
  await frame.getByTestId('welcome').waitFor();

  if (scenario !== 'top') {
    await movedOwner(scenario, { frame, go, record });
    await context.close();
    return;
  }

  // A passkey the API no longer knows: reset the mock, then sign in with
  // the passkey still in the authenticator. The page says so, tells the
  // browser to forget it, and starts autofill again.
  await presence(false);
  await frame.getByTestId('sign-out').click();
  await waitForPath(frame, u => u.pathname === '/sign-in');
  await frame.evaluate(() => fetch('/api/demo/reset', { method: 'POST' }));
  await go('/sign-in');
  await frame.getByTestId('sign-in-passkey').waitFor();
  await page.waitForTimeout(500);
  const before = optionsRequests.length;
  await presence(true);
  await frame.getByTestId('sign-in-passkey').click();
  await frame.getByTestId('error').waitFor({ timeout: 15000 });
  const unknown = await errorText(frame);
  record(
    scenario,
    'an unknown passkey is refused in words',
    /isn't registered here anymore/.test(unknown),
    unknown
  );
  await page.waitForTimeout(1500);
  await presence(false);
  const left = await credentials();
  record(
    scenario,
    'the browser was told to forget it',
    left.length === 0,
    `${left.length} passkey(s) left`
  );
  record(
    scenario,
    'autofill starts again after the failed try',
    optionsRequests.length - before >= 2,
    `${optionsRequests.length - before} options request(s) since the click`
  );

  // The authenticator answers on its own again, for the security center's
  // new passkey.
  await presence(true);
  await passwordFlows(scenario, {
    frame,
    go,
    record,
    presence,
    credentials,
  });
  await context.close();
  if (scenario === 'top') {
    await coverArt(scenario, { browser, app, record });
    await longAddresses(scenario, { browser, app, record });
    await personalAccounts(scenario, { browser, app, record });
    await leavingPasskeyPrompts(scenario, { browser, app, record });
    await mainLandmarks(scenario, { browser, app, record });
    await teamOnAPhone(scenario, { browser, app, record });
    await resultsInView(scenario, { browser, app, record });
    await methodKeepsScroll(scenario, { browser, app, record });
  }
}

/**
 * A database seeded with the owner's first, long address and password gets
 * the short ones when the mock next opens it, and a password the visitor
 * set stays. The mock opens its database once, so this runs where a page
 * load starts it again: without the service worker.
 */
async function movedOwner(scenario, { frame, go, record }) {
  await frame.getByTestId('sign-out').click();
  await waitForPath(frame, u => u.pathname === '/sign-in');
  // Puts the owner back at the first address with `password`, hashed as
  // the mock hashes one, under `named`, and forgets that the move and the
  // rename ever ran.
  const seedAsBefore = (password, named = FIRST_OWNER_NAME) =>
    frame.evaluate(
      async ({ name, from, to, password, named }) => {
        const encode = bytes =>
          btoa(String.fromCharCode(...bytes))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const key = await crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(password),
          'PBKDF2',
          false,
          ['deriveBits']
        );
        const bits = await crypto.subtle.deriveBits(
          { name: 'PBKDF2', hash: 'SHA-512', salt, iterations: 210_000 },
          key,
          256
        );
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const tx = database.transaction(['users', 'meta'], 'readwrite');
        const users = tx.objectStore('users');
        const user = await ask(users.index('email').get(from));
        users.put({
          ...user,
          name: named,
          email: to,
          passwordHash: encode(new Uint8Array(bits)),
          passwordSalt: encode(salt),
        });
        tx.objectStore('meta').delete('demo-owner-moved');
        tx.objectStore('meta').delete('demo-owner-renamed');
        await new Promise(resolve => (tx.oncomplete = resolve));
        database.close();
      },
      {
        name: `${APP_ID}-mock-api`,
        from: OWNER.email,
        to: FIRST_OWNER_EMAIL,
        password,
        named,
      }
    );
  // A database from after the move and before the rename: the owner at the
  // short address, under `named`, with the move's marker and not the
  // rename's, and an invitation of theirs under that name.
  const nameAsBefore = named =>
    frame.evaluate(
      async ({ name, email, named }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const tx = database.transaction(
          ['users', 'invitations', 'meta'],
          'readwrite'
        );
        const users = tx.objectStore('users');
        const user = await ask(users.index('email').get(email));
        users.put({ ...user, name: named });
        tx.objectStore('invitations').put({
          id: 'sent-before-the-rename',
          tokenHash: 'sent-before-the-rename',
          email: 'sent.before@example.com',
          role: 'member',
          invitedBy: user.id,
          invitedByName: named,
          createdAt: Date.now(),
          sentAt: Date.now(),
          expiresAt: Date.now() + 60_000,
        });
        const meta = tx.objectStore('meta');
        meta.put({ key: 'demo-owner-moved', value: Date.now() });
        meta.delete('demo-owner-renamed');
        await new Promise(resolve => (tx.oncomplete = resolve));
        database.close();
      },
      { name: `${APP_ID}-mock-api`, email: OWNER.email, named }
    );
  // The name on that invitation now, which is then taken out.
  const inviterName = () =>
    frame.evaluate(async name => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const store = database
        .transaction('invitations', 'readwrite')
        .objectStore('invitations');
      const { invitedByName } = await ask(store.get('sent-before-the-rename'));
      await ask(store.delete('sent-before-the-rename'));
      database.close();
      return invitedByName;
    }, `${APP_ID}-mock-api`);
  // The home page, not sign-in, where the passkey from above would sign
  // in by autofill before anything else.
  const reopen = async () => {
    await go('/');
    await frame.getByRole('heading', { name: APP_NAME }).waitFor();
  };
  const signIn = account =>
    frame.evaluate(async account => {
      const response = await fetch('/api/sign-in/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(account),
      });
      const body = await response.json();
      if (response.ok) await fetch('/api/sign-out', { method: 'POST' });
      return `${response.status} ${body.user?.email ?? body.error?.code}`;
    }, account);
  // The name the owner's account has, read by signing in to it.
  const nameOf = account =>
    frame.evaluate(async account => {
      const response = await fetch('/api/sign-in/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(account),
      });
      const body = await response.json();
      if (response.ok) await fetch('/api/sign-out', { method: 'POST' });
      return body.user?.name ?? body.error?.code;
    }, account);

  await seedAsBefore(FIRST_OWNER_PASSWORD);
  const before = await signIn({
    email: FIRST_OWNER_EMAIL,
    password: FIRST_OWNER_PASSWORD,
  });
  await reopen();
  const moved = await signIn(OWNER);
  const offered = (
    await frame.evaluate(() =>
      fetch('/api/demo/accounts').then(response => response.json())
    )
  ).accounts[0];
  record(
    scenario,
    "an owner seeded with the first address and password gets the demo account's",
    before === `200 ${FIRST_OWNER_EMAIL}` &&
      moved === `200 ${OWNER.email}` &&
      offered.email === OWNER.email &&
      offered.password === OWNER.password,
    `${before}, ${moved}`
  );
  const renamed = await nameOf(OWNER);
  record(
    scenario,
    "an owner seeded with the first name and address gets the demo account's name",
    renamed === 'Casey Miller',
    renamed
  );

  await nameAsBefore(FIRST_OWNER_NAME);
  await reopen();
  const renamedLater = await nameOf(OWNER);
  const invitedBy = await inviterName();
  record(
    scenario,
    'an owner moved to the short address before the rename gets the name too, on their invitations as well',
    renamedLater === 'Casey Miller' && invitedBy === 'Casey Miller',
    `${renamedLater}, ${invitedBy}`
  );

  const OWN_NAME = 'Someone Else';
  await nameAsBefore(OWN_NAME);
  await reopen();
  const keptName = await nameOf(OWNER);
  const keptInviter = await inviterName();
  record(
    scenario,
    'the rename keeps a name the visitor chose',
    keptName === OWN_NAME && keptInviter === OWN_NAME,
    `${keptName}, ${keptInviter}`
  );

  const own = 'a password of my own 7';
  await seedAsBefore(own);
  await reopen();
  const kept = await signIn({ email: OWNER.email, password: own });
  const notSeeded = await signIn(OWNER);
  record(
    scenario,
    'the move keeps a password the visitor set',
    kept === `200 ${OWNER.email}` && notSeeded === '401 credentials',
    `${kept}, ${notSeeded}`
  );
}

/**
 * artFit: 'cover': the preview, opened with ?art=cover, gives the kit art of
 * its own to fill the panel. On a wide screen the art is a layer the size of
 * the whole panel, under the brand and the pitch; on a phone it runs the
 * band's full width. Without the switch the art stays in its box.
 */
async function coverArt(scenario, { browser, app, record }) {
  const measure = () => {
    const visible = el => el && el.getClientRects().length > 0;
    const panel = [...document.querySelectorAll('.hero.is-primary')].find(
      visible
    );
    const layer = panel?.querySelector(':scope > .is-overlay');
    const art = panel?.querySelector('svg.bxs');
    const box = el => el && el.getBoundingClientRect().toJSON();
    const name = [...document.querySelectorAll('[data-testid="brand-mark"]')]
      .find(visible)
      ?.parentElement?.querySelector('a');
    const at = name && box(name);
    const top =
      at &&
      document.elementFromPoint(at.x + at.width / 2, at.y + at.height / 2);
    const email = document.querySelector('input[type="email"]');
    return {
      panel: box(panel),
      layer: box(layer),
      art: box(art),
      nameOnTop: Boolean(top && name.contains(top)),
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight,
      emailTop: box(email)?.top,
    };
  };
  const near = (a, b) => Math.abs(a - b) <= 1;
  for (const [size, viewport] of [
    ['wide', { width: 1100, height: 900 }],
    ['phone', { width: 390, height: 844 }],
  ]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(`${app}/sign-in?art=cover`);
    await page.getByLabel('Email').waitFor();
    const cover = await page.evaluate(measure);
    if (size === 'wide') {
      record(
        scenario,
        'covering art fills the whole panel, under the brand',
        Boolean(cover.layer && cover.art) &&
          near(cover.layer.width, cover.panel.width) &&
          near(cover.layer.height, cover.panel.height) &&
          near(cover.art.height, cover.panel.height) &&
          cover.nameOnTop,
        JSON.stringify(cover)
      );
    } else {
      record(
        scenario,
        "covering art runs the phone band's full width, half as tall",
        Boolean(cover.art) &&
          near(cover.art.width, cover.width) &&
          near(cover.art.height, cover.width / 2) &&
          cover.emailTop < cover.height,
        JSON.stringify(cover)
      );
    }
    if (size === 'wide') {
      // An art that gives its own fit keeps it: the layer still covers the
      // panel, but a contained scene inside it is shorter than the layer.
      await page.goto(`${app}/sign-in?art=cover-own`);
      await page.getByLabel('Email').waitFor();
      const own = await page.evaluate(measure);
      record(
        scenario,
        'covering art that gives its own fit keeps it',
        Boolean(own.layer && own.art) && own.art.height < own.layer.height - 1,
        JSON.stringify(own)
      );
    }
    await page.goto(`${app}/sign-in`);
    await page.getByLabel('Email').waitFor();
    const boxed = await page.evaluate(measure);
    record(
      scenario,
      `the default art stays in its box (${size})`,
      !boxed.layer && Boolean(boxed.art) && boxed.art.width < boxed.width,
      JSON.stringify(boxed)
    );
    await context.close();
  }
}

/**
 * A long address stays inside its box, on a wide screen and a phone: the link
 * an email carries, and an account's email in its row. Then the security
 * center of an app that names no team page (the preview with ?team=off),
 * whose only owner is told why the account stays and pointed nowhere.
 */
async function longAddresses(scenario, { browser, app, record }) {
  const fits = element =>
    element.evaluate(el => el.scrollWidth <= el.clientWidth);
  for (const [size, viewport] of [
    ['wide', { width: 1440, height: 900 }],
    ['phone', { width: 390, height: 844 }],
  ]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto(`${app}/sign-in/link`);
    await page.getByLabel('Email').fill(MEMBER.email);
    await page.getByRole('button', { name: 'Send the link' }).click();
    const message = page.getByTestId('demo-message').first();
    await message.waitFor();
    record(
      scenario,
      `an emailed link keeps inside the demo inbox (${size})`,
      /token=/.test(await message.textContent()) && (await fits(message)),
      await message.evaluate(el => `${el.scrollWidth} in ${el.clientWidth}`)
    );
    const gap = await page
      .getByRole('link', { name: 'Back to sign in' })
      .evaluate(link => {
        const words = document.createRange();
        words.selectNodeContents(link.lastChild);
        return (
          words.getBoundingClientRect().left -
          link.querySelector('i').getBoundingClientRect().right
        );
      });
    record(
      scenario,
      `the back link's arrow stands off its words (${size})`,
      gap >= 4,
      `${gap}px`
    );
    await page.getByTestId('demo-link').first().click();
    const row = page.getByTestId('account-row');
    await row.waitFor();
    const off = await row.evaluate(el => {
      const middle = part => {
        const box = part.getBoundingClientRect();
        return box.top + box.height / 2;
      };
      return Math.abs(
        middle(el.querySelector('.media-content')) -
          middle(el.querySelector('.media-left'))
      );
    });
    record(
      scenario,
      `an account row with no name centers its email (${size})`,
      off <= 1,
      `${off}px off`
    );
    await page.goto(`${app}/sign-in/sso`);
    await page.getByLabel('Work email').fill('sam.ortega@ashgrove.example');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.waitForURL('**/sso/authorize**');
    await row.waitFor();
    record(
      scenario,
      `an account row shows a long email whole (${size})`,
      await fits(row.locator('.media-content')),
      await row
        .locator('.media-content')
        .evaluate(el => `${el.scrollWidth} in ${el.clientWidth}`)
    );
    await context.close();
  }

  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${app}/sign-in`);
  await page.getByLabel('Email').waitFor();
  await api(page, '/api/sign-in/password', OWNER);
  await page.goto(`${app}/app/account/security?team=off`);
  const reason = page.getByTestId('last-owner');
  await reason.waitFor();
  record(
    scenario,
    'with no team page, the only owner is told why and pointed nowhere',
    !/Team page|Make someone/.test(await reason.textContent()) &&
      (await page.getByRole('link', { name: 'Go to Team' }).count()) === 0,
    await reason.textContent()
  );
  await context.close();
}

/** The team page on a phone: its table, the invite dialog, a pending row. */
async function teamOnAPhone(scenario, { browser, app, record }) {
  const context = await browser.newContext({
    viewport: { width: 375, height: 800 },
  });
  const page = await context.newPage();
  await page.goto(`${app}/sign-in`);
  await page.getByLabel('Email').waitFor();
  await api(page, '/api/sign-in/password', OWNER);
  await page.goto(`${app}/app/team`);
  const table = page.getByTestId('team');
  await table.waitFor();
  const [room, needed] = await table.evaluate(el => {
    const box = el.closest('.table-container');
    return [box.clientWidth, box.scrollWidth];
  });
  record(
    scenario,
    "the team's table shows its roles on a phone",
    room > 0 && needed <= room,
    `${needed}px in ${room}px`
  );
  // Each piece of an address is a text of its own, so one on two lines broke
  // somewhere other than after its @ or a dot.
  await page.setViewportSize({ width: 390, height: 844 });
  const broken = await table.evaluate(el =>
    [...el.querySelectorAll('tbody p')]
      .filter(line => line.textContent.includes('@'))
      .flatMap(line => [...line.childNodes])
      .filter(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const lines = [...range.getClientRects()].map(({ top }) => top);
        return new Set(lines).size > 1;
      })
      .map(node => node.textContent)
  );
  record(
    scenario,
    "the team table's addresses break after the @ or a dot on a phone",
    broken.length === 0,
    broken.join(', ')
  );
  // "You" sits beside the name, or right under it where it doesn't fit.
  const loose = [];
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const you = table.getByText('You', { exact: true });
    const tag = await you.boundingBox();
    const name = await you.locator('xpath=preceding-sibling::p').boundingBox();
    const [has, needs] = await table.evaluate(el => {
      const box = el.closest('.table-container');
      return [box.clientWidth, box.scrollWidth];
    });
    const gap = Math.round(tag.y - (name.y + name.height));
    if (gap > 2 || needs > has)
      loose.push(`${width}: ${gap}px apart, ${needs}px in ${has}px`);
  }
  record(
    scenario,
    "the team table's You tag keeps close to its name on a phone",
    loose.length === 0,
    loose.join('; ')
  );
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole('button', { name: 'Invite someone' }).first().click();
  const dialog = page.getByRole('dialog');
  const title = await dialog.getByText(/^Invite someone to/).boundingBox();
  const close = await dialog
    .getByRole('button', { name: /close/i })
    .boundingBox();
  record(
    scenario,
    "the invite dialog's close button has its place beside the title on a phone",
    title.x + title.width <= close.x && close.x + close.width <= 375 - 8,
    `title to ${Math.round(title.x + title.width)}, close to ${Math.round(close.x + close.width)}`
  );
  await api(page, '/api/team/invitations', {
    email: 'phone.guest@example.com',
    role: 'member',
  });
  await page.goto(`${app}/app/team`);
  const row = page.getByTestId('invitations');
  const tile = await row.locator('.icon').first().boundingBox();
  const who = await row
    .getByText(/phone\./)
    .first()
    .boundingBox();
  record(
    scenario,
    'a pending invitation has its icon beside its address on a phone',
    tile.x + tile.width <= who.x && who.y < tile.y + tile.height
  );
  await context.close();
}

/**
 * The passkey prompts of sign-in and sign-up, as the visitor leaves the page
 * or signs in another way. Autofill's request, which waits in the background
 * on purpose, is the one with mediation: 'conditional'.
 */
async function leavingPasskeyPrompts(scenario, { browser, app, record }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const authenticatorId = await addAuthenticator(cdp);
  await cdp.send('WebAuthn.setAutomaticPresenceSimulation', {
    authenticatorId,
    enabled: false,
  });
  // Every request the page makes of the browser, from the home page on.
  const start = async () => {
    await page.goto(`${app}/`);
    await page.getByRole('heading', { name: APP_NAME }).first().waitFor();
    await page.evaluate(() => {
      window.prompts = [];
      for (const name of ['get', 'create']) {
        const ask = navigator.credentials[name].bind(navigator.credentials);
        navigator.credentials[name] = options => {
          const background = options.mediation === 'conditional';
          window.prompts.push({ background, signal: options.signal });
          return ask(options);
        };
      }
    });
  };
  // A page of the app's, without loading the document again.
  const visit = async path => {
    await page.evaluate(path => {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new window.PopStateEvent('popstate'));
    }, path);
    await waitForPath(page, u => u.pathname === path);
  };
  const back = async () => {
    await page.evaluate(() => window.history.back());
    await waitForPath(page, u => u.pathname === '/');
    await page.getByRole('link', { name: 'Sign in' }).first().waitFor();
  };
  const opened = background =>
    page.waitForFunction(
      background => window.prompts.some(each => each.background === background),
      background
    );
  // How many prompts opened, and how many of them are open now.
  const prompts = background =>
    page.evaluate(background => {
      const these = window.prompts.filter(
        each => each.background === background
      );
      return {
        asked: these.length,
        open: these.filter(each => !each.signal.aborted).length,
      };
    }, background);
  const signIn = async () => {
    await visit('/sign-in');
    await page.getByTestId('sign-in-passkey').waitFor();
    await opened(true);
  };
  const usePassword = async password => {
    await page.getByLabel('Email').fill(OWNER.email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  };

  // Leaving before the API has answered with the options.
  await start();
  await signIn();
  await holdAnswer(page, '/api/sign-in/passkey/options');
  await page.getByTestId('sign-in-passkey').click();
  await page.waitForFunction(() => window.held.waiting);
  await back();
  await page.evaluate(() => window.held.release());
  await page.waitForTimeout(1000);
  const late = await prompts(false);
  record(
    scenario,
    'leaving sign-in before its passkey prompt opens keeps it from opening',
    late.asked === 0,
    `${late.asked} prompts`
  );

  // Leaving with it open.
  await start();
  await signIn();
  await page.getByTestId('sign-in-passkey').click();
  await opened(false);
  await back();
  const left = await prompts(false);
  record(
    scenario,
    'leaving sign-in with its passkey prompt open closes it',
    left.asked === 1 && left.open === 0,
    JSON.stringify(left)
  );

  // The password form, with the prompt open. The answer is held back, so
  // it's the submission that closes the prompt and not the page after it.
  await start();
  await signIn();
  await holdAnswer(page, '/api/sign-in/password');
  await page.getByTestId('sign-in-passkey').click();
  await opened(false);
  await usePassword('not the password');
  await page.waitForFunction(() => window.held.waiting);
  const instead = await prompts(false);
  await page.evaluate(() => window.held.release());
  await page.getByTestId('error').waitFor();
  await page
    .waitForFunction(
      () =>
        window.prompts.filter(each => each.background && !each.signal.aborted)
          .length === 1,
      undefined,
      { timeout: 10000 }
    )
    .catch(() => {});
  const again = await prompts(true);
  record(
    scenario,
    'signing in with the password closes the passkey prompt',
    instead.asked === 1 && instead.open === 0,
    JSON.stringify(instead)
  );
  record(
    scenario,
    "a refused password has the email field's passkeys waiting again",
    again.open === 1,
    JSON.stringify(again)
  );

  // The same before the prompt opens: autofill's request goes on waiting.
  await start();
  await signIn();
  await page.evaluate(() => {
    // Both answers wait: the passkey's options, then the password's.
    const reach = window.fetch;
    window.reached = [];
    window.fetch = async (input, init) => {
      const { pathname } = new URL(
        input instanceof Request ? input.url : input,
        location.href
      );
      const answer = await reach(input, init);
      if (!/sign-in\/(passkey\/options|password)$/.test(pathname))
        return answer;
      window.reached.push(pathname);
      return new Promise(() => {});
    };
  });
  await page.getByTestId('sign-in-passkey').click();
  await page.waitForFunction(() => window.reached.length === 1);
  await usePassword('not the password');
  await page.waitForFunction(() => window.reached.length === 2);
  const waiting = await prompts(true);
  record(
    scenario,
    "the email field's passkeys go on waiting until a prompt opens",
    waiting.open === 1,
    JSON.stringify(waiting)
  );

  // The last step of sign-up.
  await start();
  const email = 'wren.solberg@example.com';
  await api(page, '/api/sign-up', { name: 'Wren Solberg', email, terms: true });
  const { messages } = (
    await api(page, `/api/demo/outbox?to=${encodeURIComponent(email)}`)
  ).body;
  await api(page, '/api/sign-up/verify', { code: messages[0].code });
  await visit('/sign-up/finish');
  await holdAnswer(page, '/api/sign-up/passkey');
  await page.getByTestId('sign-up-passkey').click();
  await opened(false);
  await back();
  const signUp = await prompts(false);
  const sent = await requestsTo(page, '/api/sign-up/passkey');
  record(
    scenario,
    'leaving sign-up with its passkey prompt open closes it',
    signUp.asked === 1 && signUp.open === 0 && sent === 0,
    `${JSON.stringify(signUp)}, ${sent} passkeys sent`
  );

  // A password manager's own prompt ignores the page's signal, and can be
  // answered after the visitor left. The passkey it made has no account.
  await start();
  await visit('/sign-up/finish');
  await holdAnswer(page, '/api/sign-up/passkey');
  await page.evaluate(() => {
    const make = navigator.credentials.create.bind(navigator.credentials);
    window.asked = false;
    const answered = new Promise(resolve => (window.answer = resolve));
    navigator.credentials.create = async ({ publicKey }) => {
      window.asked = true;
      await answered;
      const made = await make({ publicKey });
      window.madeId = made.id;
      return made;
    };
    window.forgotten = [];
    window.PublicKeyCredential.signalUnknownCredential = async told => {
      window.forgotten.push(told.credentialId);
    };
  });
  await page.getByTestId('sign-up-passkey').click();
  await page.waitForFunction(() => window.asked);
  await back();
  await cdp.send('WebAuthn.setAutomaticPresenceSimulation', {
    authenticatorId,
    enabled: true,
  });
  await page.evaluate(() => window.answer());
  await page.waitForFunction(() => window.madeId);
  await page.waitForTimeout(500);
  const stray = await page.evaluate(() =>
    window.forgotten.includes(window.madeId)
  );
  const strays = await requestsTo(page, '/api/sign-up/passkey');
  record(
    scenario,
    'a passkey made after leaving sign-up is one the browser is told to forget',
    stray && strays === 0,
    `forgotten ${stray}, ${strays} passkeys sent`
  );
  await context.close();
}

/**
 * How a change went shows in the window wherever the page is scrolled, and
 * its words land in a live region that was there before them.
 */
async function resultsInView(scenario, { browser, app, record }) {
  const password = 'orchard-lantern-42';
  for (const [width, height] of [
    [390, 844],
    [1100, 900],
  ]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await addAuthenticator(await context.newCDPSession(page));
    const open = async (path, there) => {
      await page.goto(`${app}${path}`);
      await there.first().waitFor();
    };
    const button = (name, options) =>
      page.getByRole('button', { name, ...options });
    // Uses a control a little way down the window, as someone who scrolled
    // to it does. What was said before it no longer counts.
    const use = async control => {
      await control.evaluate(el => {
        window.heard = [];
        window.scrollTo(
          0,
          el.getBoundingClientRect().top + window.scrollY - 120
        );
      });
      await control.click();
    };
    // Follows the regions on the page now, for words that come to one.
    const listen = () =>
      page.evaluate(() => {
        window.heard = [];
        for (const region of document.querySelectorAll('[role="status"]'))
          new window.MutationObserver(changes => {
            // Nothing is read out from behind a dialog.
            if (document.querySelector('[aria-modal="true"]')) return;
            // Only what's new, since a region can still hold the last words.
            for (const { type, target, addedNodes } of changes)
              for (const node of type === 'characterData'
                ? [target]
                : addedNodes)
                window.heard.push(node.textContent);
          }).observe(region, {
            childList: true,
            subtree: true,
            characterData: true,
          });
      });
    const lands = async (
      what,
      words,
      { id = 'notice', scrolls = true } = {}
    ) => {
      const result = page.getByTestId(id).filter({ hasText: words });
      const came = await result.waitFor({ timeout: 15000 }).then(
        () => true,
        () => false
      );
      const box = came
        ? await result.evaluate(async el => {
            // Where it lands, once it has slid in.
            await Promise.all(el.getAnimations().map(each => each.finished));
            const { top, right, bottom, left } = el.getBoundingClientRect();
            return [top, right, bottom, left].map(Math.round);
          })
        : [];
      const scrolled = await page.evaluate(() => Math.round(window.scrollY));
      const said =
        id === 'error'
          ? (await result.getAttribute('role').catch(() => '')) === 'alert'
          : await page
              .waitForFunction(
                words => window.heard.some(text => text.includes(words)),
                words,
                { timeout: 5000 }
              )
              .then(
                () => true,
                () => false
              );
      const [top, right, bottom, left] = box;
      record(
        scenario,
        `${what} shows its result in view at ${width}px${scrolls ? ', scrolled down' : ''}`,
        came &&
          (!scrolls || scrolled > 0) &&
          top >= 0 &&
          left >= 0 &&
          bottom <= height &&
          right <= width &&
          said,
        came
          ? `at ${top} to ${bottom} of ${height}, scrolled ${scrolled}, ${said ? 'announced' : 'not announced'}`
          : 'no result'
      );
    };

    await open('/sign-in', page.getByLabel('Email'));
    // Two more sessions, for the devices to sign out.
    for (let session = 0; session < 3; session += 1)
      await api(page, '/api/sign-in/password', OWNER);
    const security = page.getByRole('heading', { name: 'Security' });
    await open('/app/account/security', security);
    await button('Add a passkey').click();
    const check = page.getByRole('dialog', { name: "Confirm it's you" });
    await check
      .getByLabel('Your password', { exact: true })
      .fill(OWNER.password);
    await check.getByRole('button', { name: 'Confirm with' }).click();
    const added = page.getByRole('dialog', { name: 'Add a passkey' });
    await added.getByLabel('Name').waitFor();
    await listen();
    await added.getByLabel('Name').fill('Desk key');
    await added.getByRole('button', { name: 'Done' }).click();
    await added.waitFor({ state: 'hidden' });
    // Once the change has settled, the page keeps the scroll it's given.
    await page.getByTestId('notice').waitFor();

    const actions = page.getByRole('button', { name: 'Actions for' }).last();
    await use(actions);
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    // The same words as the last answer's, which show and are said again.
    await page.evaluate(() => (window.heard = []));
    await button('Save', { exact: true }).click();
    await lands('renaming a passkey', 'Passkey renamed');
    await use(actions);
    await page.getByRole('menuitem', { name: 'Remove' }).click();
    await button('Remove passkey').click();
    await lands('removing a passkey', 'Passkey removed');
    await use(
      page
        .getByTestId('session')
        .filter({ hasNotText: 'This device' })
        .last()
        .getByRole('button', { name: 'Sign out' })
    );
    await lands('signing out a device', 'That device is signed out');
    await use(button('Sign out everywhere else'));
    await lands('signing out everywhere else', 'signed out');
    // An address isn't taken as the password. The error stays until the
    // visitor goes on, and then it's out of the next dialog's way.
    const setPassword = async value => {
      await use(button('Change password'));
      await page.getByLabel('New password', { exact: true }).waitFor();
      if (value === password)
        record(
          scenario,
          `the next dialog opens with the last error gone at ${width}px`,
          (await page.getByTestId('error').count()) === 0
        );
      await page.getByLabel('New password', { exact: true }).fill(value);
      await button('Save the new password').click();
    };
    await setPassword(OWNER.email);
    await lands('a refused password', 'email address', { id: 'error' });
    await setPassword(password);
    await lands('changing the password', 'Password changed');

    // The team page fits a desktop window, so only the phone scrolls.
    if (width === 390) {
      await open('/app/team', page.getByTestId('team'));
      await listen();
      const role = page.getByRole('combobox', { name: /role$/ }).last();
      await role.selectOption('admin');
      await use(button(/^Save .* role$/).last());
      await lands('changing a role', 'is now an admin');
      // The team loads again slowly, so the dialog stays open a while after
      // the answer.
      await page.evaluate(() => {
        const ask = window.fetch;
        window.fetch = async (input, init) => {
          const { method, url } = new window.Request(input, init);
          if (method === 'GET' && new URL(url).pathname.startsWith('/api/team'))
            await new Promise(done => setTimeout(done, 1500));
          return ask(input, init);
        };
      });
      await use(button(/^Remove /).last());
      await button('Remove from the team').click();
      // The focus goes to the table's heading, and the page scrolls to it.
      await lands('removing someone', 'is off the team', { scrolls: false });
    }

    // A signed-out page keeps its error with the form, and scrolls to it,
    // the second time too.
    if (width === 390) {
      await api(page, '/api/sign-out', {});
      await page.setViewportSize({ width, height: 560 });
      await open('/sign-in', page.getByLabel('Email'));
      await page.evaluate(() => {
        navigator.credentials.get = () =>
          Promise.reject(new window.DOMException('', 'NotAllowedError'));
      });
      const tops = [];
      for (let attempt = 0; attempt < 2; attempt += 1) {
        await use(page.getByTestId('sign-in-passkey'));
        await page.getByTestId('error').waitFor();
        await page
          .waitForFunction(
            () =>
              document
                .querySelector('[data-testid="error"]')
                .getBoundingClientRect().top >= 0,
            undefined,
            { timeout: 5000 }
          )
          .catch(() => {});
        tops.push(
          await page
            .getByTestId('error')
            .evaluate(el => Math.round(el.getBoundingClientRect().top))
        );
      }
      record(
        scenario,
        'a refused passkey sign-in scrolls to its error on a phone, again too',
        tops.every(top => top >= 0),
        `at ${tops.join(' and ')}`
      );
      // A message the page opens with is no reason to lose the place.
      await open('/sign-in?again=expired', page.getByTestId('error'));
      const sso = page.getByRole('link', { name: 'Continue with SSO' });
      await sso.scrollIntoViewIfNeeded();
      const left = await page.evaluate(() => Math.round(window.scrollY));
      await sso.click();
      await waitForPath(page, u => u.pathname === '/sign-in/sso');
      await page.goBack();
      await page.getByTestId('error').waitFor();
      await page
        .waitForFunction(left => Math.abs(window.scrollY - left) < 2, left, {
          timeout: 3000,
        })
        .catch(() => {});
      await page.waitForTimeout(300);
      const returned = await page.evaluate(() => Math.round(window.scrollY));
      record(
        scenario,
        'Back to a sign-in page with a message keeps its place on a phone',
        left > 0 && Math.abs(returned - left) < 2,
        `${left} to ${returned}`
      );
    }
    await context.close();
  }
  // The demo's address breaks where it must on the narrowest phone. Once the
  // first account's password is changed, the page offers the next one, whose
  // address is too long for one line.
  const context = await browser.newContext({
    viewport: { width: 320, height: 640 },
  });
  const page = await context.newPage();
  const demo = page.getByTestId('demo-account');
  await page.goto(`${app}/sign-in`);
  await demo.waitFor();
  await api(page, '/api/sign-in/password', OWNER);
  await api(page, '/api/account/step-up', {
    method: 'password',
    password: OWNER.password,
  });
  await api(page, '/api/account/password', { password });
  await api(page, '/api/sign-out', {});
  await page.reload();
  const [address, right, edge] = await demo.evaluate(el => {
    const strongs = [...el.querySelectorAll('strong')];
    const rights = strongs.map(each => each.getBoundingClientRect().right);
    return [
      strongs.find(each => each.textContent.includes('@')).textContent,
      Math.round(Math.max(...rights)),
      Math.round(el.getBoundingClientRect().right),
    ];
  });
  record(
    scenario,
    "the demo's address stays in its notice at 320px",
    address !== OWNER.email && right <= edge,
    `${address} to ${right} of ${edge}`
  );
  await context.close();
}

/**
 * Choosing another way to confirm a sign-in changes the address in place, so
 * the page stays where it was scrolled. The window is short, as a phone's is
 * with its keyboard up, so the page has somewhere to scroll.
 */
async function methodKeepsScroll(scenario, { browser, app, record }) {
  const context = await browser.newContext({
    viewport: { width: 375, height: 560 },
  });
  const page = await context.newPage();
  await page.goto(`${app}/sign-in`);
  await page.getByLabel('Email').waitFor();
  await api(page, '/api/sign-in/password', TWO_FACTOR);
  await page.goto(`${app}/sign-in/two-factor`);
  const tab = page.getByRole('tab', { name: 'Recovery code' });
  await tab.waitFor();
  await page.evaluate(() => window.scrollTo(0, 100));
  const top = () => page.evaluate(() => Math.round(window.scrollY));
  const before = await top();
  await tab.click();
  await waitForPath(page, u => u.searchParams.get('method') === 'recovery');
  await page.getByRole('textbox', { name: 'Recovery code' }).waitFor();
  // The router restores the scroll as it draws the page: two frames on, it has.
  await page.evaluate(
    () =>
      new Promise(done =>
        window.requestAnimationFrame(() => window.requestAnimationFrame(done))
      )
  );
  const after = await top();
  record(
    scenario,
    'choosing another second step keeps the scroll',
    before === 100 && after === before,
    `${before} to ${after}`
  );
  await context.close();
}

/**
 * The kit's pages and the preview's have one main landmark each, with the
 * page's heading in it, for a screen reader to jump to.
 */
async function mainLandmarks(scenario, { browser, app, record }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const wrong = [];
  let looked = 0;
  const look = async name => {
    await page.getByRole('heading', { level: 1 }).first().waitFor();
    looked += 1;
    const [mains, headed] = await page.evaluate(() => [
      document.querySelectorAll('main, [role="main"]').length,
      Boolean(document.querySelector('main h1')),
    ]);
    if (mains !== 1 || !headed) wrong.push(`${name}: ${mains}`);
  };
  for (const path of [
    '/sign-in',
    '/sign-in/link',
    '/sign-in/sso',
    '/sign-up',
    '/forgot-password',
    '/reset-password?token=none',
    '/account-recovery',
    '/invitation?token=none',
    '/legal/terms',
    '/errors/401',
    '/errors/403',
    '/no-such-page',
  ]) {
    await page.goto(`${app}${path}`);
    await look(path);
  }
  await page.goto(`${app}/sign-in`);
  await page.getByLabel('Email').waitFor();
  await api(page, '/api/sign-in/password', TWO_FACTOR);
  await page.goto(`${app}/sign-in/two-factor`);
  await waitForPath(page, u => u.pathname === '/sign-in/two-factor');
  await look('/sign-in/two-factor');
  await api(page, '/api/sign-in/password', OWNER);
  for (const path of ['/', '/app', '/app/team', '/app/account/security']) {
    await page.goto(`${app}${path}`);
    await waitForPath(page, u => u.pathname === path);
    await look(path);
  }
  record(
    scenario,
    'every page has one main landmark, with its heading in it',
    wrong.length === 0,
    wrong.join(', ') || `${looked} pages`
  );
  await context.close();
}

/**
 * Personal accounts (the preview with ?accounts=personal): the owner account
 * the team's rule holds on to can go, by the same check and phrase, and the
 * kit's pages speak of no team. Without the setting the rule stands.
 */
async function personalAccounts(scenario, { browser, app, record }) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${app}/sign-in`);
  await page.getByLabel('Email').waitFor();
  await api(page, '/api/sign-in/password', OWNER);
  const setting = '?accounts=personal';
  const teamWords = /\bteam\b|\bowner|\bmember|workspace|\brole\b/i;
  const button = page.getByRole('button', { name: 'Delete account' });

  await page.goto(`${app}/app/account/security`);
  await page.getByTestId('last-owner').waitFor();
  const heldBack = (await button.count()) === 0;
  await page.goto(`${app}/app/account/security${setting}`);
  await button.waitFor();
  record(
    scenario,
    "a personal account isn't held by the team's rule, and a team's is",
    heldBack && (await page.getByTestId('last-owner').count()) === 0
  );

  // The demo's accounts, and the page for one the visitor can't open.
  const { accounts } = (await api(page, '/api/demo/accounts')).body;
  const said = accounts.map(({ role, about }) => `${role}: ${about}`);
  await page.goto(`${app}/errors/403${setting}`);
  const closed = page.getByText("this page isn't open to that account");
  const refusal = await closed.textContent({ timeout: 10000 }).catch(() => '');
  record(
    scenario,
    'nothing speaks of a team or a role to a personal account',
    accounts.length > 0 &&
      Boolean(refusal) &&
      ![...said, refusal].some(words => teamWords.test(words)),
    [...said, refusal].join(' | ')
  );

  // The same confirm steps: a fresh check, then the phrase.
  await page.goto(`${app}/app/account/security${setting}`);
  await button.waitFor();
  const early = await api(page, '/api/account/delete', {
    confirm: 'delete my account',
  });
  await button.click();
  await page.getByRole('dialog', { name: "Confirm it's you" }).waitFor();
  await page.getByLabel('Your password', { exact: true }).fill(OWNER.password);
  await page
    .getByRole('button', { name: 'Confirm with your password' })
    .click();
  const deleting = page.getByRole('dialog', { name: 'Delete your account?' });
  await deleting.waitFor();
  const last = deleting.getByRole('button', { name: 'Delete my account' });
  const armedBefore = await last.isEnabled();
  await deleting.getByRole('textbox').fill('delete my account');
  await last.click();
  const url = await waitForPath(page, u => u.pathname === '/account-deleted');
  const again = await api(page, '/api/sign-in/password', OWNER);
  record(
    scenario,
    'a personal account is deleted by the same steps',
    early.body?.error?.code === 'step_up' &&
      !armedBefore &&
      url.pathname === '/account-deleted' &&
      again.status >= 400,
    `${early.status} ${url.pathname} ${again.status}`
  );
  await context.close();
}

/** The flows with no passkey in them, in any browser. */
async function passwordFlows(
  scenario,
  { frame, go, record, presence, credentials }
) {
  // The preview gives configureAuth a brand icon (a seedling), so every
  // visible brand tile shows it and none shows the kit's key.
  const brandTiles = () =>
    frame.evaluate(() => {
      const tiles = [
        ...document.querySelectorAll('[data-testid="brand-mark"]'),
      ].filter(tile => tile.getClientRects().length > 0);
      return {
        tiles: tiles.length,
        seedling: tiles.filter(tile => tile.querySelector('.fa-seedling'))
          .length,
        key: tiles.filter(tile => tile.querySelector('.fa-key')).length,
      };
    });
  const branded = marks =>
    marks.tiles > 0 && marks.seedling === marks.tiles && marks.key === 0;

  // A demo account with a password, and a role that a page refuses.
  await go('/sign-in');
  await frame.getByLabel('Email').waitFor();
  const signInMarks = await brandTiles();
  record(
    scenario,
    "the template's brand replaces the key on the sign-in page",
    branded(signInMarks),
    JSON.stringify(signInMarks)
  );
  await frame.getByLabel('Email').fill(MEMBER.email);
  await frame.getByLabel('Password', { exact: true }).fill(MEMBER.password);
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  let url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'sign in with a password',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );
  await frame.getByTestId('welcome').waitFor();
  const appMarks = await brandTiles();
  record(
    scenario,
    "the template's brand replaces the key in the app's navbar",
    branded(appMarks),
    JSON.stringify(appMarks)
  );
  await go('/app/team');
  await frame
    .getByRole('heading', { name: "You don't have access to this page" })
    .waitFor();
  const forbidden = await frame.locator('body').innerText();
  record(
    scenario,
    'a member gets the 403 page, which says who is signed in',
    forbidden.includes(MEMBER.email),
    forbidden.slice(0, 120)
  );
  await go('/app');
  await frame.getByTestId('sign-out').click();
  await waitForPath(frame, u => u.pathname === '/sign-in');

  // A wrong password gets one answer whether or not the email has an account.
  await frame.getByLabel('Email').fill(OWNER.email);
  await frame.getByLabel('Password', { exact: true }).fill('not the password');
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'a wrong password is refused',
    /don't match an account/.test(await errorText(frame)),
    await errorText(frame)
  );

  // The page says which account to try, and fills it in at a press, over
  // whatever was typed, each time.
  const offer = await frame.getByTestId('demo-account').textContent();
  await frame.getByTestId('use-demo-account').click();
  await frame.getByLabel('Password', { exact: true }).fill('typed over it');
  await frame.getByTestId('use-demo-account').click();
  const typed = {
    email: await frame.getByLabel('Email').inputValue(),
    password: await frame.getByLabel('Password', { exact: true }).inputValue(),
  };
  record(
    scenario,
    'the sign-in page names the demo account, and fills it in',
    offer.includes(OWNER.email) &&
      offer.includes(OWNER.password) &&
      typed.email === OWNER.email &&
      typed.password === OWNER.password,
    offer
  );
  // The demo accounts say which has two-factor on, so the page offers one
  // whose password alone signs in.
  const listed = (
    await frame.evaluate(() =>
      fetch('/api/demo/accounts').then(response => response.json())
    )
  ).accounts;
  record(
    scenario,
    'the demo accounts say which has two-factor on',
    listed.find(each => each.email === OWNER.email)?.hasTwoFactor === false &&
      listed.find(each => each.email === TWO_FACTOR.email)?.hasTwoFactor ===
        true,
    listed.map(each => `${each.email} ${each.hasTwoFactor}`).join(', ')
  );
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  const filledIn = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'the demo account as filled in signs in',
    filledIn.pathname === '/app' &&
      (await frame.getByTestId('welcome').textContent()).includes('Casey'),
    filledIn.pathname
  );
  await frame.getByTestId('sign-out').click();
  await waitForPath(frame, u => u.pathname === '/sign-in');

  // ?next= only goes somewhere inside the app, however it's disguised.
  for (const next of [
    '%2F%2Felsewhere.example',
    '%2F%09%2Felsewhere.example',
    '%2F%5Celsewhere.example',
    '%2F.%2F%2Felsewhere.example',
    '%2F..%2F%2Felsewhere.example',
  ]) {
    await go(`/sign-in?next=${next}`);
    await frame.getByLabel('Email').fill(OWNER.email);
    await frame.getByLabel('Password', { exact: true }).fill(OWNER.password);
    await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
    const landed = await waitForPath(frame, u => u.pathname === '/app');
    record(
      scenario,
      `?next=${next} lands in the app instead`,
      landed.pathname === '/app' && landed.hostname !== 'elsewhere.example',
      landed.href
    );
    await frame.getByTestId('sign-out').click();
    await waitForPath(frame, u => u.pathname === '/sign-in');
  }

  // Signing up with an email that has an account looks the same here; the
  // email says so, and carries no code.
  await go('/sign-up');
  await frame.getByLabel('Name').fill('Someone Else');
  await frame.getByLabel('Email').fill(OWNER.email);
  await agreeToTerms(frame);
  await frame.getByRole('button', { name: 'Continue' }).click();
  await waitForPath(frame, u => u.pathname === '/sign-up/verify');
  const inbox = await frame.getByTestId('demo-inbox').textContent();
  record(
    scenario,
    "a taken email's sign-up says so by email, with no code",
    /already have/.test(inbox) &&
      (await frame.getByTestId('demo-code').count()) === 0,
    inbox.slice(0, 80)
  );
  await frame.getByLabel('Verification code').fill('000000');
  await frame.getByRole('button', { name: 'Verify email' }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    "a taken email's code is refused as any wrong code is",
    /doesn't match/.test(await errorText(frame)),
    await errorText(frame)
  );

  // Sign up with a password: a wrong code first, then the right one.
  const email = `wren.${scenario.replace(/\W/g, '')}@example.com`;
  await go('/sign-up');
  await frame.getByLabel('Name').fill('Wren Castell');
  await frame.getByLabel('Email').fill(email);
  await agreeToTerms(frame);
  await frame.getByRole('button', { name: 'Continue' }).click();
  await waitForPath(frame, u => u.pathname === '/sign-up/verify');
  const code = (await frame.getByTestId('demo-code').textContent()).trim();
  const wrong = code === '000000' ? '111111' : '000000';
  await frame.getByLabel('Verification code').fill(wrong);
  await frame.getByRole('button', { name: 'Verify email' }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'a wrong code is refused',
    /doesn't match/.test(await errorText(frame)),
    await errorText(frame)
  );
  await frame.getByLabel('Verification code').fill(code);
  await frame.getByRole('button', { name: 'Verify email' }).click();
  await waitForPath(frame, u => u.pathname === '/sign-up/finish');
  await frame.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await frame.getByTestId('sign-up-password').click();
  url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'sign up with a password',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );
  await go('/app');
  await frame.getByTestId('welcome').waitFor();
  record(
    scenario,
    'a reload keeps the new account signed in',
    (await frame.getByTestId('welcome').textContent()).includes('Wren Castell')
  );

  await linkFlows(scenario, { frame, go, record });
  await twoFactorFlows(scenario, { frame, go, record });
  await recoveryFlows(scenario, { frame, go, record });
  // Mateo, as recovery left him: a new password, no second factor and no
  // passkey, so the step-up asks for the password.
  await securityFlows(scenario, {
    frame,
    go,
    record,
    presence,
    credentials,
    account: { email: TWO_FACTOR.email, password: 'recovered at last 7' },
    passkeys: scenario === 'top',
  });

  // The error pages.
  await go('/no-such-page');
  await frame.getByRole('heading', { name: 'Page not found' }).waitFor();
  record(scenario, 'an unknown address gets the 404 page', true);
  await go('/errors/401');
  await frame.getByRole('heading', { name: 'Sign in to continue' }).waitFor();
  record(scenario, 'the 401 page opens', true);

  const linden = {
    ...LINDEN,
    email: `linden.${scenario.replace(/\W/g, '')}@example.com`,
  };
  await lockFlows(scenario, { frame, go, record, presence, linden });
  await idleFlows(scenario, {
    frame,
    go,
    record,
    account: { email: linden.email, password: linden.reset },
  });
  await accountChangeFlows(scenario, {
    frame,
    go,
    record,
    linden: { email: linden.email, password: linden.reset },
  });
}

/**
 * The security center: the step-up that sensitive changes ask for, a new
 * password signing other devices out, signing one device out, and, where
 * the browser has an authenticator, adding, naming and removing a passkey.
 */
async function securityFlows(
  scenario,
  { frame, go, record, presence, credentials, account, passkeys }
) {
  // Ages the account's fresh check past its five minutes.
  const forgetFreshCheck = () =>
    frame.evaluate(
      async ({ name, email }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const tx = database.transaction(['users', 'sessions'], 'readwrite');
        const user = await ask(
          tx.objectStore('users').index('email').get(email)
        );
        const sessions = tx.objectStore('sessions');
        for (const session of await ask(
          sessions.index('userId').getAll(user.id)
        ))
          sessions.put({
            ...session,
            steppedUpAt: Date.now() - 10 * 60 * 1000,
          });
        await new Promise(resolve => (tx.oncomplete = resolve));
        database.close();
      },
      { name: `${APP_ID}-mock-api`, email: account.email }
    );
  // A fresh sign-in, whoever the flows before left signed in.
  await frame.evaluate(() => fetch('/api/sign-out', { method: 'POST' }));
  await passwordSignIn(frame, go, account);
  await waitForPath(frame, u => u.pathname === '/app');
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  record(
    scenario,
    'the security center lists this device',
    (await frame.getByTestId('session').first().textContent()).includes(
      'This device'
    )
  );

  // An app's own change behind the same fresh check: the preview's export
  // key. Its handler refuses without the check, its page asks for it with
  // the kit's dialog, and the check then covers it for the five minutes.
  const exportKey = () =>
    frame.evaluate(async () => {
      const response = await fetch('/api/workspace/export-key', {
        method: 'POST',
      });
      const answer = await response.json().catch(() => ({}));
      return `${response.status} ${answer.error?.code ?? (answer.key ? 'key' : '')}`;
    });
  const unchecked = await exportKey();
  record(
    scenario,
    "an app's own handler refuses without a fresh check",
    unchecked === '403 step_up',
    unchecked
  );
  await go('/app');
  await frame.getByRole('button', { name: 'Show the export key' }).click();
  const appCheck = frame.getByRole('dialog', { name: "Confirm it's you" });
  await appCheck.waitFor();
  record(
    scenario,
    "an app's own page asks for the check, and says what it's for",
    (await appCheck.textContent()).includes(
      'Showing the export key needs a fresh check'
    ) && (await frame.getByTestId('export-key').count()) === 0
  );
  await frame.getByLabel('Your password', { exact: true }).fill('not it');
  await frame
    .getByRole('button', { name: 'Confirm with your password' })
    .click();
  await appCheck.getByTestId('error').waitFor();
  record(
    scenario,
    "a wrong password keeps the app's check open, and shows no key",
    /check out/.test(await appCheck.getByTestId('error').textContent()) &&
      (await frame.getByTestId('export-key').count()) === 0,
    await appCheck.getByTestId('error').textContent()
  );
  await frame
    .getByLabel('Your password', { exact: true })
    .fill(account.password);
  await frame
    .getByRole('button', { name: 'Confirm with your password' })
    .click();
  await frame.getByTestId('export-key').waitFor();
  const covered = await exportKey();
  record(
    scenario,
    "the check makes the app's change, and covers the next one",
    /^lark_demo_/.test(await frame.getByTestId('export-key').textContent()) &&
      (await appCheck.count()) === 0 &&
      covered === '200 key',
    covered
  );
  await forgetFreshCheck();
  const lapsed = await exportKey();
  record(
    scenario,
    "the app's change asks again once the check has run out",
    lapsed === '403 step_up',
    lapsed
  );
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();

  // A new password asks for the current one first, then signs the other
  // devices out and keeps this one.
  const stepUpWithPassword = async password => {
    await frame.getByRole('dialog', { name: "Confirm it's you" }).waitFor();
    await frame.getByLabel('Your password', { exact: true }).fill(password);
    await frame
      .getByRole('button', { name: 'Confirm with your password' })
      .click();
  };
  // Spaces at either end are part of a password, and the check keeps them.
  const changed = `  ${account.password} again  `;
  const openPassword = () =>
    frame.getByRole('button', { name: 'Change password' }).click();
  const savePassword = async password => {
    await frame.getByLabel('New password', { exact: true }).fill(password);
    await frame.getByRole('button', { name: 'Save the new password' }).click();
  };

  // The API refuses a new password without a fresh check, whatever the page
  // does, and the page knows each device by a handle, never its session.
  const guarded = await frame.evaluate(async email => {
    const status = (
      await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: `not checked ${email}` }),
      })
    ).status;
    const { sessions } = await fetch('/api/account/security').then(response =>
      response.json()
    );
    return { status, ids: sessions.map(each => each.id) };
  }, account.email);
  record(
    scenario,
    'a new password without a fresh check is refused',
    guarded.status === 403,
    guarded.status
  );
  const stored = await frame.evaluate(async name => {
    const ask = request =>
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const database = await ask(indexedDB.open(name));
    const keys = await ask(
      database.transaction('sessions').objectStore('sessions').getAllKeys()
    );
    database.close();
    return keys;
  }, `${APP_ID}-mock-api`);
  record(
    scenario,
    'devices are listed by a handle, not their session',
    guarded.ids.length > 0 && !guarded.ids.some(id => stored.includes(id)),
    `${guarded.ids.length} listed`
  );
  // A reset link emailed before the new password stops working with it.
  const resetToken = await frame.evaluate(async email => {
    await fetch('/api/password/forgot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const { messages } = await fetch(
      `/api/demo/outbox?to=${encodeURIComponent(email)}`
    ).then(response => response.json());
    const link = messages.findLast(m =>
      m.subject.startsWith('Reset your')
    )?.link;
    return new URL(link, location.origin).searchParams.get('token');
  }, account.email);
  const resetWorks = () =>
    frame.evaluate(
      async token =>
        (await fetch(`/api/password/reset?token=${encodeURIComponent(token)}`))
          .ok,
      resetToken
    );
  const resetBefore = await resetWorks();
  // The check comes before the new password is typed, so it never rides
  // along with the check. Cancel puts the check away, and the same change
  // asks again.
  const checkDialog = frame.getByRole('dialog', { name: "Confirm it's you" });
  await openPassword();
  await checkDialog.waitFor();
  const typedFirst = await frame
    .getByLabel('New password', { exact: true })
    .count();
  record(
    scenario,
    'a new password is asked for only after the check',
    typedFirst === 0,
    `${typedFirst} new password field(s) with the check`
  );
  await checkDialog.getByRole('button', { name: 'Cancel' }).click();
  await checkDialog.waitFor({ state: 'hidden' });
  await openPassword();
  const askedAgain = await checkDialog.waitFor({ timeout: 10000 }).then(
    () => true,
    () => false
  );
  record(scenario, 'the fresh check asks again after Cancel', askedAgain);
  // A change the check let through but the API refuses says why on the page,
  // rather than asking for the check again.
  await stepUpWithPassword(account.password);
  await savePassword(account.email);
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'a change refused after the check says why on the page',
    /email address/.test(await errorText(frame)) &&
      (await checkDialog.count()) === 0,
    await errorText(frame)
  );
  await openPassword();
  await savePassword(changed);
  await frame.getByTestId('notice').waitFor();
  const resetAfter = await resetWorks();
  record(
    scenario,
    'a new password ends the reset links emailed before it',
    resetBefore && !resetAfter,
    `${resetBefore} -> ${resetAfter}`
  );
  record(
    scenario,
    'a new password, after the fresh check, changes',
    /Password changed/.test(await frame.getByTestId('notice').textContent()),
    await frame.getByTestId('notice').textContent()
  );

  // Another sign-in in this browser leaves this session behind as another
  // device, which its Sign out button ends.
  await frame.evaluate(
    ({ email, password }) =>
      fetch('/api/sign-in/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      }),
    { email: account.email, password: changed }
  );
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  const before = await frame.getByTestId('session').count();
  await frame
    .getByTestId('session')
    .filter({ hasNotText: 'This device' })
    .first()
    .getByRole('button', { name: 'Sign out' })
    .click();
  await frame.getByTestId('notice').waitFor();
  let after = await frame.getByTestId('session').count();
  for (let tries = 0; after >= before && tries < 20; tries += 1) {
    await frame.waitForTimeout(250);
    after = await frame.getByTestId('session').count();
  }
  record(
    scenario,
    'signing another device out ends its session',
    before >= 2 && after === before - 1,
    `${before} -> ${after}`
  );

  // A right password clears the wrong tries before it, so old misses don't
  // add up to a lockout: nine wrong, the right one, then one more wrong
  // stays short of the ten that lock.
  const tries = await frame.evaluate(
    async ({ right }) => {
      const check = async password =>
        (
          await fetch('/api/account/step-up', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ method: 'password', password }),
          })
        ).status;
      const seen = [];
      for (let times = 0; times < 9; times += 1)
        seen.push(await check('not the password'));
      seen.push(await check(right));
      seen.push(await check('not the password'));
      return seen;
    },
    { right: changed }
  );
  record(
    scenario,
    'a right password clears the wrong tries before it',
    tries.at(-2) === 200 && tries.at(-1) === 400,
    tries.join(',')
  );
  await forgetFreshCheck();

  // Leaving the page while the check is being answered stops the change, as
  // Cancel does. Both pages are reached by link, so Back stays in the app.
  const follow = async (name, path) => {
    await frame.getByRole('link', { name, exact: true }).first().click();
    await waitForPath(frame, u => u.pathname === path);
  };
  // Goes back from a page that waits, lets the answer come, and gives what
  // follows it the time to be sent.
  const leave = async (path, back = 1) => {
    await frame.evaluate(steps => window.history.go(-steps), back);
    const left = await waitForPath(frame, u => u.pathname === path);
    await frame.evaluate(() => window.held.release());
    await frame.waitForTimeout(1000);
    return left.pathname === path;
  };
  await go('/app/account/security');
  await follow('Dashboard', '/app');
  await holdAnswer(frame, '/api/account/step-up');
  await frame.getByRole('button', { name: 'Show the export key' }).click();
  await stepUpWithPassword(changed);
  await frame.waitForFunction(() => window.held.waiting);
  // Its form posts to the index route, `/app?index`, which is an entry of its
  // own in the history, so the page before is two back.
  const leftApp = await leave('/app/account/security', 2);
  const keysAsked = await requestsTo(frame, '/api/workspace/export-key');
  record(
    scenario,
    "leaving an app's own page during the check stops the change",
    leftApp && keysAsked === 1,
    `${keysAsked} request for the key`
  );
  await forgetFreshCheck();
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();

  if (!passkeys) return;
  // A passkey: added after a fresh check, named, then removed.
  await frame.getByRole('button', { name: 'Add a passkey' }).click();
  await stepUpWithPassword(changed);
  await frame.getByRole('dialog', { name: 'Add a passkey' }).waitFor();
  await frame.getByLabel('Name').fill('Test key');
  await frame.getByRole('button', { name: 'Done' }).click();
  await frame.getByTestId('passkeys').getByText('Test key').waitFor();
  record(scenario, 'a passkey is added after a fresh check, and named', true);
  // Once the check has run out, the step-up offers the passkey. The prompt
  // it opens spends the click, so adding another then waits for Continue.
  await forgetFreshCheck();
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  // While a passkey check runs, the dialog stays, and its Cancel ends the
  // browser's prompt, so the change can't go ahead behind it.
  await frame.getByRole('button', { name: 'Actions for Test key' }).click();
  await frame.getByRole('menuitem', { name: 'Remove' }).click();
  await frame.getByRole('button', { name: 'Remove passkey' }).click();
  const checkingDialog = frame.getByRole('dialog', {
    name: "Confirm it's you",
  });
  await checkingDialog.waitFor();
  await presence(false);
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  await frame.waitForTimeout(500);
  await checkingDialog.getByRole('button', { name: 'Cancel' }).click();
  const stopped = await checkingDialog
    .getByTestId('error')
    .waitFor({ timeout: 10000 })
    .then(
      async () => checkingDialog.getByTestId('error').textContent(),
      () => ''
    );
  const stillThere = (
    await frame.getByTestId('passkeys').textContent()
  ).includes('Test key');
  record(
    scenario,
    'Cancel during a passkey check ends it there',
    /canceled/.test(stopped) && stillThere,
    stopped || 'no error in the dialog'
  );
  await presence(true);
  await checkingDialog.getByRole('button', { name: 'Cancel' }).click();
  await checkingDialog.waitFor({ state: 'hidden' });
  // Cancel before the prompt opens, while the check's options are held
  // back, stops the prompt opening at all once they come, though the
  // authenticator would answer it at once.
  await frame.evaluate(() => {
    const reach = window.fetch;
    window.reachableFetch = reach;
    const held = new Promise(resolve => (window.releaseOptions = resolve));
    window.fetch = (input, init) =>
      window.holdOptions &&
      String(input instanceof Request ? input.url : input).includes(
        '/api/account/step-up/options'
      )
        ? held.then(() => reach(input, init))
        : reach(input, init);
  });
  await frame.getByRole('button', { name: 'Actions for Test key' }).click();
  await frame.getByRole('menuitem', { name: 'Remove' }).click();
  await frame.getByRole('button', { name: 'Remove passkey' }).click();
  await checkingDialog.waitFor();
  // Only the check's own options are held, not the dialog's.
  await frame.evaluate(() => (window.holdOptions = true));
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  await frame.waitForTimeout(300);
  await checkingDialog.getByRole('button', { name: 'Cancel' }).click();
  await frame.evaluate(() => window.releaseOptions());
  const early = await checkingDialog
    .getByTestId('error')
    .waitFor({ timeout: 10000 })
    .then(
      async () => checkingDialog.getByTestId('error').textContent(),
      () => ''
    );
  await frame.evaluate(() => (window.fetch = window.reachableFetch));
  await frame.waitForTimeout(1000);
  const stillListed = await frame.evaluate(async () =>
    (await fetch('/api/account/security').then(r => r.json())).passkeys.some(
      passkey => passkey.name === 'Test key'
    )
  );
  record(
    scenario,
    'Cancel before the passkey prompt opens stops it',
    /canceled/.test(early) && stillListed,
    early || 'no error in the dialog'
  );
  await checkingDialog.getByRole('button', { name: 'Cancel' }).click();
  await checkingDialog.waitFor({ state: 'hidden' });
  // Cancel after the prompt, while the API's answer is on its way, stops the
  // change as well, on an app's own page and on the security page.
  await go('/app');
  await holdAnswer(frame, '/api/account/step-up');
  await frame.getByRole('button', { name: 'Show the export key' }).click();
  await checkingDialog.waitFor();
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  await frame.waitForFunction(() => window.held.waiting);
  await checkingDialog.getByRole('button', { name: 'Cancel' }).click();
  await frame.evaluate(() => window.held.release());
  const appLate = await errorIn(checkingDialog);
  const keyRequests = await requestsTo(frame, '/api/workspace/export-key');
  await frame.evaluate(() => window.held.restore());
  record(
    scenario,
    "Cancel while the check is being answered stops an app's own change",
    /canceled/.test(appLate) &&
      keyRequests === 1 &&
      (await frame.getByTestId('export-key').count()) === 0,
    `${appLate || 'no error in the dialog'}, ${keyRequests} request for the key`
  );
  // Once the check has passed the change is on its way, so the dialog offers
  // no Cancel that couldn't stop it.
  await forgetFreshCheck();
  await go('/app');
  await frame.getByRole('button', { name: 'Show the export key' }).click();
  await checkingDialog.waitFor();
  await holdAnswer(frame, '/api/workspace/export-key');
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  await frame.waitForFunction(() => window.held.waiting);
  const offered = await checkingDialog
    .getByRole('button', { name: 'Cancel' })
    .count();
  await frame.evaluate(() => window.held.release());
  await frame.getByTestId('export-key').waitFor();
  await frame.evaluate(() => window.held.restore());
  record(
    scenario,
    'no Cancel is offered once the change is on its way',
    offered === 0,
    `${offered} offered`
  );
  // When the API can't say which ways the account has, the page says so
  // rather than failing.
  await forgetFreshCheck();
  await go('/app');
  await failOptions(frame);
  await frame.getByRole('button', { name: 'Show the export key' }).click();
  const appFailure = await errorIn(frame);
  await go('/app/account/security');
  await failOptions(frame);
  await frame.getByRole('button', { name: 'Actions for Test key' }).click();
  await frame.getByRole('menuitem', { name: 'Remove' }).click();
  await frame.getByRole('button', { name: 'Remove passkey' }).click();
  const securityFailure = await errorIn(frame);
  record(
    scenario,
    "a check the API can't offer says so on the page",
    /no options/.test(appFailure) && /no options/.test(securityFailure),
    `${appFailure || 'nothing'}; ${securityFailure || 'nothing'}`
  );
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  await holdAnswer(frame, '/api/account/step-up');
  await frame.getByRole('button', { name: 'Actions for Test key' }).click();
  await frame.getByRole('menuitem', { name: 'Remove' }).click();
  await frame.getByRole('button', { name: 'Remove passkey' }).click();
  await checkingDialog.waitFor();
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  await frame.waitForFunction(() => window.held.waiting);
  await checkingDialog.getByRole('button', { name: 'Cancel' }).click();
  await frame.evaluate(() => window.held.release());
  const late = await errorIn(checkingDialog);
  const removals = await requestsTo(frame, '/api/account/passkeys/remove');
  await frame.evaluate(() => window.held.restore());
  const keptLate = await frame.evaluate(async () =>
    (await fetch('/api/account/security').then(r => r.json())).passkeys.some(
      passkey => passkey.name === 'Test key'
    )
  );
  record(
    scenario,
    "Cancel while the passkey's check is being answered stops the change",
    /canceled/.test(late) && keptLate,
    `${late || 'no error in the dialog'}, ${removals} removals sent`
  );
  // Leaving the security center during a passkey check stops its change too.
  const removeTestKey = async () => {
    await frame.getByRole('button', { name: 'Actions for Test key' }).click();
    await frame.getByRole('menuitem', { name: 'Remove' }).click();
    await frame.getByRole('button', { name: 'Remove passkey' }).click();
    await checkingDialog.waitFor();
  };
  await forgetFreshCheck();
  await go('/app');
  await follow('Security', '/app/account/security');
  await holdAnswer(frame, '/api/account/step-up');
  await removeTestKey();
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  await frame.waitForFunction(() => window.held.waiting);
  const leftAnswer = await leave('/app');
  const removed = await requestsTo(frame, '/api/account/passkeys/remove');
  record(
    scenario,
    "leaving while the passkey's check is being answered stops the change",
    leftAnswer && removed === 1,
    `${removed} removals sent`
  );
  // With the browser's prompt still open, leaving closes it: the request the
  // page made of the browser is aborted.
  const watchPrompts = () =>
    frame.evaluate(() => {
      window.prompts = [];
      for (const name of ['get', 'create']) {
        const ask = navigator.credentials[name].bind(navigator.credentials);
        navigator.credentials[name] = options => {
          window.prompts.push(options.signal);
          return ask(options);
        };
      }
    });
  const promptOpens = () =>
    frame.waitForFunction(() => window.prompts.length === 1);
  const promptClosed = () => frame.evaluate(() => window.prompts[0].aborted);
  await forgetFreshCheck();
  await go('/app');
  await follow('Security', '/app/account/security');
  await holdAnswer(frame, '/api/account/step-up');
  await removeTestKey();
  await watchPrompts();
  await presence(false);
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  await promptOpens();
  const leftPrompt = await leave('/app');
  const checkClosed = await promptClosed();
  const answered = await requestsTo(frame, '/api/account/step-up');
  record(
    scenario,
    'leaving with the passkey prompt open closes it',
    leftPrompt && checkClosed && answered === 0,
    `closed ${checkClosed}, ${answered} checks sent`
  );
  // The same for the prompt that adds a passkey, after its check.
  await go('/app');
  await follow('Security', '/app/account/security');
  await holdAnswer(frame, '/api/account/passkeys');
  await watchPrompts();
  await frame.getByRole('button', { name: 'Add a passkey' }).click();
  await stepUpWithPassword(changed);
  await promptOpens();
  const leftAdding = await leave('/app');
  const addClosed = await promptClosed();
  const addsSent = await requestsTo(frame, '/api/account/passkeys');
  await presence(true);
  record(
    scenario,
    'leaving while a passkey is being added closes its prompt',
    leftAdding && addClosed && addsSent === 0,
    `closed ${addClosed}, ${addsSent} passkeys sent`
  );
  // The API took a check above, which would cover the next change.
  await forgetFreshCheck();
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  await frame.getByRole('button', { name: 'Add a passkey' }).click();
  await frame.getByRole('button', { name: 'Use your passkey' }).click();
  const waitsForContinue = await frame
    .getByRole('dialog', { name: 'Add a passkey' })
    .getByRole('button', { name: 'Continue' })
    .waitFor({ timeout: 10000 })
    .then(
      () => true,
      async () => (await errorText(frame)) || false
    );
  record(
    scenario,
    'after a passkey check, adding one waits for Continue',
    waitsForContinue === true,
    String(waitsForContinue)
  );
  await frame.getByRole('button', { name: 'Cancel' }).click();
  await frame.getByRole('button', { name: 'Actions for Test key' }).click();
  await frame.getByRole('menuitem', { name: 'Remove' }).click();
  await frame.getByRole('button', { name: 'Remove passkey' }).click();
  await frame
    .getByTestId('notice')
    .filter({ hasText: 'Passkey removed' })
    .waitFor();
  // The activity list names it, so only the passkeys table is read, as
  // it settles.
  const listed = () =>
    frame.evaluate(() =>
      Boolean(
        document
          .querySelector('[data-testid="passkeys"]')
          ?.textContent.includes('Test key')
      )
    );
  let still = await listed();
  for (let tries = 0; still && tries < 20; tries += 1) {
    await frame.waitForTimeout(250);
    still = await listed();
  }
  record(
    scenario,
    'a passkey is removed',
    !still,
    await frame.getByTestId('notice').textContent()
  );
  // The browser is told the account's passkeys, and forgets the one gone.
  let kept = (await credentials()).length;
  for (let tries = 0; kept > 0 && tries < 12; tries += 1) {
    await frame.waitForTimeout(250);
    kept = (await credentials()).length;
  }
  record(
    scenario,
    'the browser forgets a removed passkey too',
    kept === 0,
    `${kept} passkey(s) left`
  );

  // While the browser asks, the dialog's Cancel ends the request. The
  // authenticator doesn't answer here, and the fresh check still covers it.
  await presence(false);
  await frame.getByRole('button', { name: 'Add a passkey' }).click();
  const waiting = frame.getByRole('dialog', { name: 'Add a passkey' });
  await waiting.getByText('Waiting for your browser').waitFor();
  await waiting.getByRole('button', { name: 'Cancel' }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'Cancel ends the browser’s passkey request',
    /canceled/.test(await frame.getByTestId('error').textContent()),
    await frame.getByTestId('error').textContent()
  );
  await presence(true);
}

/** The emailed sign-in link, single sign-on, and a password reset. */
async function linkFlows(scenario, { frame, go, record }) {
  const signOut = async () => {
    await go('/app');
    await frame.getByTestId('sign-out').click();
    await waitForPath(frame, u => u.pathname === '/sign-in');
  };
  await signOut();

  // A sign-in link, from a guarded page, comes back to it.
  await go('/sign-in?next=%2Fapp%2Fteam');
  await frame.getByRole('link', { name: 'Email me a sign-in link' }).click();
  await frame
    .getByRole('heading', { name: 'Email me a sign-in link' })
    .waitFor();
  await frame.getByLabel('Email').fill(OWNER.email);
  await frame.getByRole('button', { name: 'Send the link' }).click();
  await frame.getByTestId('demo-link').click();
  await frame
    .getByRole('heading', { name: 'Sign in with this link' })
    .waitFor();
  const link = frame.url();
  await frame.getByRole('button', { name: 'Sign in' }).click();
  let url = await waitForPath(frame, u => u.pathname === '/app/team');
  record(
    scenario,
    'sign in with an emailed link, back to ?next=',
    url.pathname === '/app/team',
    (await errorText(frame)) || url.pathname
  );
  await signOut();
  await frame.goto(link);
  await frame
    .getByRole('heading', { name: "This link can't be used" })
    .waitFor();
  record(scenario, 'a used sign-in link is refused', true);

  // Single sign-on, through the demo's identity provider.
  await go('/sign-in');
  await frame.getByRole('link', { name: 'Continue with SSO' }).click();
  await frame
    .getByRole('heading', { name: 'Continue with single sign-on' })
    .waitFor();
  await frame.getByLabel('Work email').fill('someone@elsewhere.example');
  await frame.getByRole('button', { name: 'Continue' }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'an organization without SSO is told so',
    /hasn't set up single sign-on/.test(await errorText(frame)),
    await errorText(frame)
  );
  // The page offers a short address to try, and the provider knows it.
  const hint = await frame.getByText(/In the demo, use/).textContent();
  const easy = await frame.evaluate(async email => {
    const post = (path, json) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(json),
      }).then(response => response.json());
    const started = await post('/api/sign-in/sso', { email });
    const state = new URL(started.redirect, location.origin).searchParams.get(
      'state'
    );
    return fetch(
      `/api/demo/sso/authorize?state=${encodeURIComponent(state)}`
    ).then(response => response.json());
  }, SSO_DEMO);
  record(
    scenario,
    "single sign-on's hint is a short address its provider knows",
    hint.includes(SSO_DEMO) &&
      easy.name === 'Sam Ortega' &&
      easy.organization === 'Ashgrove Studio',
    `${hint} -> ${easy.name}, ${easy.organization}`
  );
  await frame.getByLabel('Work email').fill('sam.ortega@ashgrove.example');
  await frame.getByRole('button', { name: 'Continue' }).click();
  await frame
    .getByRole('heading', { name: 'Sign in to Ashgrove Studio' })
    .waitFor();
  await frame.getByRole('button', { name: 'Continue' }).click();
  url = await waitForPath(frame, u => u.pathname === '/app');
  await frame.getByTestId('welcome').waitFor();
  record(
    scenario,
    'single sign-on makes the account and signs in',
    (await frame.getByTestId('welcome').textContent()).includes('Sam Ortega'),
    url.pathname
  );
  // An account single sign-on made has nothing else to confirm with, so a
  // sign-in this recent is the fresh check, and it takes no password or
  // passkey of its own. A second sign-in leaves the first as another device.
  await frame.evaluate(async () => {
    const post = (path, json) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(json),
      }).then(response => response.json());
    const started = await post('/api/sign-in/sso', {
      email: 'sam.ortega@ashgrove.example',
    });
    const state = new URL(started.redirect, location.origin).searchParams.get(
      'state'
    );
    const back = new URL(
      (await post('/api/demo/sso/authorize', { state })).redirect,
      location.origin
    ).searchParams;
    await post('/api/sign-in/sso/callback', {
      state: back.get('state'),
      code: back.get('code'),
    });
  });
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  const offered = await frame
    .getByRole('button', {
      name: /Add a passkey|Change password|Set a password/,
    })
    .count();
  await frame.getByRole('button', { name: 'Sign out everywhere else' }).click();
  await frame.getByTestId('notice').waitFor();
  record(
    scenario,
    'single sign-on’s fresh sign-in is the check, with no password or passkey offered',
    offered === 0 &&
      /One other device/.test(await frame.getByTestId('notice').textContent()),
    `${offered} offered: ${await frame.getByTestId('notice').textContent()}`
  );
  await signOut();

  // A callback from a sign-in this browser didn't start last is refused, so
  // a link to someone else's callback can't sign a visitor in to their
  // account. The older of two sign-ins stands in for another browser's.
  const callback = await frame.evaluate(async () => {
    const post = (path, json) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(json),
      }).then(response => response.json());
    const first = await post('/api/sign-in/sso', {
      email: 'noor.haddad@ashgrove.example',
    });
    const state = new URL(first.redirect, location.origin).searchParams.get(
      'state'
    );
    const approved = await post('/api/demo/sso/authorize', { state });
    await post('/api/sign-in/sso', { email: 'noor.haddad@ashgrove.example' });
    return approved.redirect;
  });
  await go(callback);
  await frame
    .getByRole('heading', { name: "Single sign-on didn't finish" })
    .waitFor();
  record(
    scenario,
    "a callback from a sign-in this browser didn't start is refused",
    /started somewhere else/.test(await errorText(frame)),
    await errorText(frame)
  );

  // Nor a sign-in link, for the same reason.
  await go('/sign-in/link');
  await frame.getByLabel('Email').fill('sam.ortega@ashgrove.example');
  await frame.getByRole('button', { name: 'Send the link' }).click();
  await frame.getByTestId('demo-inbox').waitFor();
  const ssoLink = await frame.getByTestId('demo-inbox').textContent();
  record(
    scenario,
    'an account single sign-on made gets no sign-in link',
    /signs in with single sign-on/.test(ssoLink) &&
      (await frame.getByTestId('demo-link').count()) === 0,
    ssoLink.slice(0, 80)
  );

  // An account single sign-on made gets no reset link: it has no password,
  // and one of its own would be a way in its organization can't close.
  await go('/forgot-password');
  await frame.getByLabel('Email').fill('sam.ortega@ashgrove.example');
  await frame.getByRole('button', { name: 'Send the link' }).click();
  await frame.getByTestId('demo-inbox').waitFor();
  const ssoReset = await frame.getByTestId('demo-inbox').textContent();
  record(
    scenario,
    'an account single sign-on made is pointed back to it, with no link',
    /signs in with single sign-on/.test(ssoReset) &&
      (await frame.getByTestId('demo-link').count()) === 0,
    ssoReset.slice(0, 80)
  );

  // A forgotten password: the reset link, a new password, then sign in.
  const fresh = 'a brand new password 4';
  await go('/sign-in');
  await frame.getByRole('link', { name: 'Forgot your password?' }).click();
  await frame.getByRole('heading', { name: 'Reset your password' }).waitFor();
  await frame.getByLabel('Email').fill(MEMBER.email);
  await frame.getByRole('button', { name: 'Send the link' }).click();
  await frame.getByTestId('demo-link').click();
  await frame.getByRole('heading', { name: 'Choose a new password' }).waitFor();
  const resetLink = frame.url();
  // Asking again at once sends no second email.
  const resets = await frame.evaluate(async email => {
    await fetch('/api/password/forgot', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const { messages } = await fetch(
      `/api/demo/outbox?to=${encodeURIComponent(email)}`
    ).then(response => response.json());
    return messages.filter(m => m.subject.startsWith('Reset your')).length;
  }, MEMBER.email);
  record(
    scenario,
    'a second reset email within half a minute is held back',
    resets === 1,
    `${resets} reset email(s)`
  );
  await frame.getByLabel('New password', { exact: true }).fill(fresh);
  await frame.getByRole('button', { name: 'Save the new password' }).click();
  await frame
    .getByRole('heading', { name: 'Your password is changed' })
    .waitFor();
  record(scenario, 'a reset link sets a new password', true);
  await frame.goto(resetLink);
  await frame
    .getByRole('heading', { name: "This link can't be used" })
    .waitFor();
  record(scenario, 'a used reset link is refused', true);
  await go('/sign-in');
  await frame.getByLabel('Email').fill(MEMBER.email);
  await frame.getByLabel('Password', { exact: true }).fill(MEMBER.password);
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  await frame.getByTestId('error').waitFor();
  record(scenario, 'the old password stops working', true);
  await frame.getByLabel('Password', { exact: true }).fill(fresh);
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'the new password signs in',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );

  // A session carries the account's credentials version from when its
  // sign-in was checked, and a reset raises it, so a session a sign-in
  // under way writes after a reset is refused. Set this session back a
  // version, as such a sign-in would have written it, and ask again.
  const stale = await frame.evaluate(
    async ({ name, email }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction(['users', 'sessions'], 'readwrite');
      const user = await ask(tx.objectStore('users').index('email').get(email));
      const sessions = tx.objectStore('sessions');
      const mine = await ask(sessions.index('userId').getAll(user.id));
      for (const session of mine)
        sessions.put({
          ...session,
          credentialsVersion: session.credentialsVersion - 1,
        });
      await new Promise(resolve => (tx.oncomplete = resolve));
      const answer = await fetch('/api/session').then(r => r.json());
      // Put the sessions back as they were, so the flows after this one
      // carry on signed in.
      const back = database.transaction('sessions', 'readwrite');
      for (const session of mine) back.objectStore('sessions').put(session);
      await new Promise(resolve => (back.oncomplete = resolve));
      database.close();
      return { sessions: mine.length, user: answer.user };
    },
    { name: `${APP_ID}-mock-api`, email: MEMBER.email }
  );
  record(
    scenario,
    'a session from before a reset is refused',
    stale.sessions > 0 && stale.user === null,
    JSON.stringify(stale)
  );
}

async function signOutFrom(frame, go) {
  await go('/app');
  await frame.getByTestId('sign-out').click();
  await waitForPath(frame, u => u.pathname === '/sign-in');
}

async function passwordSignIn(
  frame,
  go,
  { email, password },
  path = '/sign-in'
) {
  await go(path);
  await frame.getByLabel('Email').fill(email);
  await frame.getByLabel('Password', { exact: true }).fill(password);
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
}

async function chooseFactor(frame, name) {
  await frame.getByRole('tab', { name }).click();
}

// What a QR code on the page holds: the modules its SVG draws, made into
// pixels, then decoded by the qr package's own decoder from the build's
// packages. Drawn here rather than on a canvas, which some engines taint
// for an SVG image. Anything that goes wrong is the answer, so it fails
// its one check.
async function scanQr(frame, testId) {
  try {
    const qr = frame.getByTestId(testId);
    const modules = Number((await qr.getAttribute('viewBox')).split(' ')[2]);
    const drawn = (await qr.locator('path').getAttribute('d')) ?? '';
    const scale = 4;
    const size = modules * scale;
    const data = new Uint8Array(size * size * 4).fill(255);
    for (const [, x, y] of drawn.matchAll(/M(\d+) (\d+)/g))
      for (let dy = 0; dy < scale; dy += 1)
        for (let dx = 0; dx < scale; dx += 1) {
          const at =
            ((Number(y) * scale + dy) * size + Number(x) * scale + dx) * 4;
          data.fill(0, at, at + 3);
        }
    const decoder = await import(
      pathToFileURL(join(buildDir, '..', 'node_modules', 'qr', 'decode.js'))
        .href
    );
    return (decoder.default ?? decoder.decodeQR)({
      width: size,
      height: size,
      data,
    });
  } catch (error) {
    return `no QR code: ${error.message}`;
  }
}

/** Two-factor: each second factor, and turning it on and off. */
async function twoFactorFlows(scenario, { frame, go, record }) {
  await signOutFrom(frame, go);

  // An authenticator code, after a wrong one, lands on ?next=.
  await passwordSignIn(frame, go, TWO_FACTOR, '/sign-in?next=%2Fapp%2Fteam');
  let url = await waitForPath(frame, u => u.pathname === '/sign-in/two-factor');
  record(
    scenario,
    'a password asks an account with two-factor for a code',
    url.pathname === '/sign-in/two-factor',
    url.pathname
  );
  const pin = () =>
    frame.getByLabel('The six-digit code from your authenticator app');
  const totp = (await frame.getByTestId('demo-totp').textContent()).trim();
  await pin().fill(totp === '000000' ? '111111' : '000000');
  await frame.getByRole('button', { name: 'Verify' }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'a wrong authenticator code is refused',
    /doesn't match/.test(await errorText(frame)),
    await errorText(frame)
  );
  await pin().fill(totp);
  await frame.getByRole('button', { name: 'Verify' }).click();
  url = await waitForPath(frame, u => u.pathname === '/app/team');
  record(
    scenario,
    'an authenticator code signs in, back to ?next=',
    url.pathname === '/app/team',
    (await errorText(frame)) || url.pathname
  );

  // The same code again is refused: each one works once.
  await signOutFrom(frame, go);
  await passwordSignIn(frame, go, TWO_FACTOR);
  await waitForPath(frame, u => u.pathname === '/sign-in/two-factor');
  await pin().fill(totp);
  await frame.getByRole('button', { name: 'Verify' }).click();
  await frame.getByTestId('error').waitFor();
  record(scenario, 'a used authenticator code is refused', true);

  // A texted code.
  await chooseFactor(frame, 'Text message');
  await frame.getByRole('button', { name: 'Text me a code' }).click();
  await frame.getByTestId('demo-code').waitFor();
  const texted = (await frame.getByTestId('demo-code').textContent()).trim();
  await frame.getByLabel('Texted code').fill(texted);
  await frame.getByRole('button', { name: 'Verify' }).click();
  url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'a texted code signs in',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );

  // With the API out of reach as the second step loads, the page says so
  // and can try again, rather than calling the sign-in expired.
  await signOutFrom(frame, go);
  await frame.evaluate(() => {
    const reach = window.fetch;
    window.fetch = (input, init) =>
      String(input instanceof Request ? input.url : input).endsWith(
        '/api/sign-in/mfa'
      ) && !init?.method
        ? Promise.reject(new TypeError('Failed to fetch'))
        : reach(input, init);
  });
  await frame.getByLabel('Email').fill(TWO_FACTOR.email);
  await frame.getByLabel('Password', { exact: true }).fill(TWO_FACTOR.password);
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  const unreached = await frame
    .getByRole('heading', { name: 'Something went wrong' })
    .waitFor({ timeout: 10000 })
    .then(
      () => true,
      () => false
    );
  record(
    scenario,
    "a second step the API can't load isn't called expired",
    unreached && !new URL(frame.url()).searchParams.has('again'),
    frame.url()
  );
  // A fresh load, with every request, and the mock started before the next
  // fetch.
  await go('/sign-in');
  await frame.getByLabel('Email').waitFor();

  // A sign-in's codes sent at once: each takes one of its five tries before
  // it's compared, so five are compared and the rest refused.
  const atOnce = await frame.evaluate(async ({ email, password }) => {
    const post = (path, json) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(json),
      });
    await post('/api/sign-out', {});
    await post('/api/sign-in/password', { email, password });
    const answers = await Promise.all(
      Array.from({ length: 10 }, () =>
        post('/api/sign-in/mfa', { method: 'totp', code: '000000' }).then(
          response => response.status
        )
      )
    );
    // Opened again, the second step offers nothing more.
    const reopened = (await fetch('/api/sign-in/mfa')).status;
    return { answers, reopened };
  }, TWO_FACTOR);
  const compared = atOnce.answers.filter(status => status === 400).length;
  record(
    scenario,
    "a sign-in's codes sent at once stop at its five tries",
    compared === 5 && !atOnce.answers.includes(200),
    atOnce.answers.join(',')
  );
  record(
    scenario,
    'a sign-in out of tries offers nothing more',
    atOnce.reopened === 429,
    atOnce.reopened
  );
  // A try over the limit leaves the sign-in for a try let in before it: a
  // recovery code that's the fifth try still signs in, though a sixth
  // arrives while it's being checked. The mock's hashing of that code, in
  // this page, is held until the sixth has its answer.
  const lastIn = await frame.evaluate(
    async ({ name, email, password, code }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const post = (path, json) =>
        fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(json),
        }).then(response => response.status);
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction(['users', 'meta'], 'readwrite');
      const user = await ask(tx.objectStore('users').index('email').get(email));
      tx.objectStore('meta').delete(`mfa-failures:${user.id}`);
      await new Promise(resolve => (tx.oncomplete = resolve));
      database.close();
      await post('/api/sign-in/password', { email, password });
      for (let tries = 0; tries < 4; tries += 1)
        await post('/api/sign-in/mfa', { method: 'totp', code: '000000' });
      const normal = code.toLowerCase().replace(/[^a-z0-9]/g, '');
      // The signal, or false after ten seconds, so a precondition that slips
      // fails the check rather than hanging the run.
      const within = signal =>
        Promise.race([
          signal.then(() => true),
          new Promise(resolve => setTimeout(() => resolve(false), 10000)),
        ]);
      const digest = crypto.subtle.digest;
      let begun;
      const started = new Promise(resolve => (begun = resolve));
      let release;
      const released = new Promise(resolve => (release = resolve));
      crypto.subtle.digest = function (algorithm, data) {
        if (new TextDecoder().decode(data) !== normal)
          return digest.call(this, algorithm, data);
        begun();
        return released.then(() => digest.call(this, algorithm, data));
      };
      try {
        const fifth = post('/api/sign-in/mfa', { method: 'recovery', code });
        if (!(await within(started)))
          return 'the fifth try was never let in to be checked';
        // Each answer waits ten seconds at most, so a stall fails the check
        // rather than hanging the run.
        const bounded = answer =>
          Promise.race([
            answer,
            new Promise(resolve => setTimeout(() => resolve('none'), 10000)),
          ]);
        const sixth = await bounded(
          post('/api/sign-in/mfa', { method: 'totp', code: '000000' })
        );
        release();
        return `${await bounded(fifth)} ${sixth}`;
      } finally {
        release();
        crypto.subtle.digest = digest;
      }
    },
    {
      name: `${APP_ID}-mock-api`,
      email: TWO_FACTOR.email,
      password: TWO_FACTOR.password,
      code: 'p2wh-9cfn',
    }
  );
  record(
    scenario,
    'a try over the limit leaves the sign-in to one let in before it',
    lastIn === '200 429',
    lastIn
  );

  // Those wrong codes counted against the account too: cleared, and the
  // account signed in again, for the flows after.
  await frame.evaluate(
    async ({ name, email }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction(['users', 'meta'], 'readwrite');
      const user = await ask(tx.objectStore('users').index('email').get(email));
      tx.objectStore('meta').delete(`mfa-failures:${user.id}`);
      await new Promise(resolve => (tx.oncomplete = resolve));
      database.close();
      await fetch('/api/demo/sign-in-as', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    },
    { name: `${APP_ID}-mock-api`, email: TWO_FACTOR.email }
  );

  // A recovery code works once.
  for (const attempt of ['first', 'again']) {
    await signOutFrom(frame, go);
    await passwordSignIn(frame, go, TWO_FACTOR);
    await waitForPath(frame, u => u.pathname === '/sign-in/two-factor');
    await chooseFactor(frame, 'Recovery code');
    await frame
      .getByRole('textbox', { name: 'Recovery code' })
      .fill(TWO_FACTOR.recoveryCode.toUpperCase());
    await frame.getByRole('button', { name: 'Verify' }).click();
    if (attempt === 'first') {
      url = await waitForPath(frame, u => u.pathname === '/app');
      record(
        scenario,
        'a recovery code signs in',
        url.pathname === '/app',
        (await errorText(frame)) || url.pathname
      );
    } else {
      await frame.getByTestId('error').waitFor();
      record(scenario, 'a used recovery code is refused', true);
    }
  }

  // An emailed link asks for the second factor too, keeping where it was
  // going, and a second step that has run out starts again with it.
  await go('/sign-in/link?next=%2Fapp%2Fteam');
  await frame.getByLabel('Email').fill(TWO_FACTOR.email);
  await frame.getByRole('button', { name: 'Send the link' }).click();
  await frame.getByTestId('demo-link').click();
  await frame
    .getByRole('heading', { name: 'Sign in with this link' })
    .waitFor();
  await frame.getByRole('button', { name: 'Sign in' }).click();
  url = await waitForPath(frame, u => u.pathname === '/sign-in/two-factor');
  record(
    scenario,
    'an emailed link asks for the second factor too',
    url.pathname === '/sign-in/two-factor',
    url.pathname
  );
  record(
    scenario,
    "a link's second step keeps where it was going",
    url.searchParams.get('next') === '/app/team',
    url.search
  );
  await frame.evaluate(async name => {
    const ask = request =>
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const database = await ask(indexedDB.open(name));
    const tx = database.transaction('tokens', 'readwrite');
    const tokens = tx.objectStore('tokens');
    for (const token of await ask(tokens.getAll()))
      if (token.purpose === 'mfa')
        tokens.put({ ...token, expiresAt: Date.now() - 1000 });
    await new Promise(resolve => (tx.oncomplete = resolve));
    database.close();
  }, `${APP_ID}-mock-api`);
  await go('/sign-in/two-factor?next=%2Fapp%2Fteam');
  url = await waitForPath(frame, u => u.pathname === '/sign-in');
  record(
    scenario,
    'a second step that ran out starts again, keeping where it was going',
    url.searchParams.get('next') === '/app/team' &&
      url.searchParams.get('again') === 'expired',
    url.search
  );

  // Turning it on: the app's code, a backup phone, then the recovery codes,
  // one of which signs in. A recovery code turns it off again.
  await passwordSignIn(frame, go, OWNER);
  await waitForPath(frame, u => u.pathname === '/app');
  // Setting two-factor up takes a recent sign-in: a session started 20
  // minutes ago is told to sign in again, and one started now goes on.
  const setSessionAge = minutes =>
    frame.evaluate(
      async ({ name, email, minutes }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const tx = database.transaction(['users', 'sessions'], 'readwrite');
        const user = await ask(
          tx.objectStore('users').index('email').get(email)
        );
        const sessions = tx.objectStore('sessions');
        for (const session of await ask(
          sessions.index('userId').getAll(user.id)
        ))
          sessions.put({
            ...session,
            createdAt: Date.now() - minutes * 60 * 1000,
          });
        await new Promise(resolve => (tx.oncomplete = resolve));
        database.close();
      },
      { name: `${APP_ID}-mock-api`, email: OWNER.email, minutes }
    );
  await setSessionAge(20);
  await go('/app/account/two-factor');
  await frame.getByRole('button', { name: 'Add an authenticator' }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'setting up two-factor on an old sign-in asks to sign in again',
    /sign in again/.test(await errorText(frame)),
    await errorText(frame)
  );
  await setSessionAge(0);
  // Setup finished in another tab: this tab's code is refused, and the page
  // shows two-factor on rather than a form that can't pass. It's turned off
  // again for the setup after.
  await go('/app/account/two-factor');
  await frame.getByRole('button', { name: 'Add an authenticator' }).click();
  await frame.getByTestId('totp-secret').waitFor();
  // The QR code holds the otpauth link the page offers, with the key it
  // shows, so scanning it and typing the key add the same account.
  const scanned = await scanQr(frame, 'totp-qr');
  const offered = await frame
    .getByRole('link', { name: 'open this link' })
    .getAttribute('href');
  const key = (await frame.getByTestId('totp-secret').textContent()).replace(
    /\s/g,
    ''
  );
  record(
    scenario,
    'the QR code holds the same otpauth link as the key',
    scanned === offered &&
      scanned.startsWith('otpauth://totp/') &&
      new URL(scanned).searchParams.get('secret') === key,
    scanned
  );
  // It stays black on white in a dark scheme, and in forced colors, where
  // the browser can emulate them, so it scans in either.
  const qrColors = async media => {
    await frame.page().emulateMedia(media);
    return frame.evaluate(() => {
      const qr = document.querySelector('[data-testid="totp-qr"]');
      const fill = selector =>
        window.getComputedStyle(qr.querySelector(selector)).fill;
      return `${fill('rect')} ${fill('path')}`;
    });
  };
  const blackOnWhite = 'rgb(255, 255, 255) rgb(0, 0, 0)';
  const inDark = await qrColors({ colorScheme: 'dark' });
  const inForced =
    scenario === 'top'
      ? await qrColors({ colorScheme: 'light', forcedColors: 'active' })
      : blackOnWhite;
  await frame.page().emulateMedia({ colorScheme: null, forcedColors: null });
  record(
    scenario,
    'the QR code stays black on white in a dark scheme and in forced colors',
    inDark === blackOnWhite && inForced === blackOnWhite,
    `${inDark} / ${inForced}`
  );
  record(
    scenario,
    'the QR code is one image, named for screen readers',
    (await frame.getByRole('img', { name: /^QR code to add / }).count()) === 1
  );
  const elsewhere = await frame.evaluate(async () => {
    const { code } = await fetch('/api/demo/authenticator').then(response =>
      response.json()
    );
    return (
      await fetch('/api/account/two-factor/confirm', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code }),
      })
    ).status;
  });
  await frame.getByLabel('Code from the app').fill('000000');
  await frame.getByRole('button', { name: 'Turn on two-factor' }).click();
  await frame.getByTestId('error').waitFor();
  // The error can show before the page's loader has read the account
  // again, so wait for the state to say On rather than read it once.
  const on = await frame
    .getByTestId('mfa-state')
    .filter({ hasText: /^\s*On\s*$/ })
    .waitFor({ timeout: 10000 })
    .then(
      () => true,
      () => false
    );
  const shown = {
    elsewhere,
    on,
    form: await frame.getByTestId('totp-secret').count(),
  };
  record(
    scenario,
    'a setup finished in another tab leaves no form here',
    shown.elsewhere === 200 && shown.on && shown.form === 0,
    JSON.stringify(shown)
  );
  await frame.evaluate(async () => {
    const { code } = await fetch('/api/demo/authenticator').then(response =>
      response.json()
    );
    await fetch('/api/account/two-factor/disable', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code }),
    });
  });
  await go('/app/account/two-factor');
  await frame.getByRole('button', { name: 'Add an authenticator' }).click();
  await frame.getByTestId('totp-secret').waitFor();
  const setupCode = (await frame.getByTestId('demo-totp').textContent()).trim();
  await frame.getByLabel('Code from the app').fill(setupCode);
  await frame.getByLabel('Backup phone (optional)').fill('+1 202 555 0177');
  await frame.getByRole('button', { name: 'Turn on two-factor' }).click();
  await frame.getByTestId('recovery-codes').waitFor();
  const codes = (await frame.getByTestId('recovery-codes').innerText())
    .split(/\s+/)
    .filter(Boolean);
  record(
    scenario,
    'turning on two-factor shows ten recovery codes',
    codes.length === 10,
    codes.length
  );
  await signOutFrom(frame, go);
  await passwordSignIn(frame, go, OWNER);
  await waitForPath(frame, u => u.pathname === '/sign-in/two-factor');
  await chooseFactor(frame, 'Recovery code');
  await frame.getByRole('textbox', { name: 'Recovery code' }).fill(codes[0]);
  await frame.getByRole('button', { name: 'Verify' }).click();
  url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'a new recovery code signs in',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );
  // With two-factor on, the right password alone is no fresh check.
  const passwordOnly = await frame.evaluate(
    async password =>
      (
        await fetch('/api/account/step-up', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ method: 'password', password }),
        })
      ).status,
    OWNER.password
  );
  record(
    scenario,
    'with two-factor on, the password alone is no fresh check',
    passwordOnly === 400,
    passwordOnly
  );
  // A fresh check by code counts wrong codes against the account, as a
  // sign-in's second step does, so a stolen session can't guess its way to
  // one. The tenth locks codes out, and the lock is then lifted for the
  // flows after.
  const statuses = await frame.evaluate(async () => {
    const seen = [];
    for (let tries = 0; tries < 10; tries += 1)
      seen.push(
        (
          await fetch('/api/account/step-up', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ method: 'code', code: '000000' }),
          })
        ).status
      );
    return seen;
  });
  record(
    scenario,
    'wrong codes in a fresh check lock codes out, as at sign-in',
    statuses.at(-1) === 429 && statuses.slice(0, -1).every(s => s === 400),
    statuses.join(',')
  );
  const liftLock = () =>
    frame.evaluate(
      async ({ name, email }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const tx = database.transaction(['users', 'meta'], 'readwrite');
        const user = await ask(
          tx.objectStore('users').index('email').get(email)
        );
        tx.objectStore('meta').delete(`mfa-failures:${user.id}`);
        await new Promise(resolve => (tx.oncomplete = resolve));
        database.close();
      },
      { name: `${APP_ID}-mock-api`, email: OWNER.email }
    );
  await liftLock();
  // With the current code and the next both spent, the demo authenticator
  // shows none rather than one the API won't take yet.
  const spentAhead = await frame.evaluate(
    async ({ name, email }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction('users', 'readwrite');
      const users = tx.objectStore('users');
      const user = await ask(users.index('email').get(email));
      users.put({
        ...user,
        // Far enough ahead that a step rolling over before the fetch
        // still leaves nothing to show.
        totpLastStep: Math.floor(Date.now() / 30000) + 3,
      });
      await new Promise(resolve => (tx.oncomplete = resolve));
      database.close();
      return (await fetch('/api/demo/authenticator').then(r => r.json())).code;
    },
    { name: `${APP_ID}-mock-api`, email: OWNER.email }
  );
  record(
    scenario,
    'the demo authenticator shows no code the API would refuse',
    spentAhead === null,
    String(spentAhead)
  );
  // Wrong codes sent all at once: the one that sets the lock isn't undone by
  // another counted alongside it, so the next try is still locked out.
  const burst = await frame.evaluate(async () => {
    const wrong = () =>
      fetch('/api/account/step-up', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ method: 'code', code: '000000' }),
      }).then(response => response.status);
    await Promise.all(Array.from({ length: 12 }, wrong));
    return wrong();
  });
  record(
    scenario,
    'wrong codes sent at once still lock codes out',
    burst === 429,
    burst
  );
  await liftLock();
  // Codes sent at once each take a try before they're compared, so once
  // the tries reach ten the rest are refused uncompared, the right code
  // among them too. After nine wrong ones, the mock's code checking, in
  // this page, is held for the burst, and the right code goes once a wrong
  // one is being compared, which only the one holding the tenth try can be.
  const right = await frame.evaluate(async name => {
    // The spent-ahead check above left the last step in the future: back
    // to a while ago, so the demo has a code the API takes.
    const ask = request =>
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const database = await ask(indexedDB.open(name));
    const tx = database.transaction('users', 'readwrite');
    for (const user of await ask(tx.objectStore('users').getAll()))
      if (user.totpSecret)
        tx.objectStore('users').put({
          ...user,
          totpLastStep: Math.floor(Date.now() / 30000) - 4,
        });
    await new Promise(resolve => (tx.oncomplete = resolve));
    database.close();
    const { code } = await fetch('/api/demo/authenticator').then(response =>
      response.json()
    );
    if (!/^\d{6}$/.test(code ?? '')) return `no code to try (${code})`;
    const check = guess =>
      fetch('/api/account/step-up', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ method: 'code', code: guess }),
      }).then(response => response.status);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let tries = 0; tries < 9; tries += 1) await check(wrong);
    // The signal, or false after ten seconds, so a precondition that slips
    // fails the check rather than hanging the run.
    const within = signal =>
      Promise.race([
        signal.then(() => true),
        new Promise(resolve => setTimeout(() => resolve(false), 10000)),
      ]);
    const sign = crypto.subtle.sign;
    let begun;
    const started = new Promise(resolve => (begun = resolve));
    let release;
    const released = new Promise(resolve => (release = resolve));
    crypto.subtle.sign = function (...args) {
      begun();
      return released.then(() => sign.apply(this, args));
    };
    try {
      const wrongs = Array.from({ length: 20 }, () => check(wrong));
      if (!(await within(started))) return 'no try was let in to be checked';
      const answer = check(code);
      setTimeout(release, 1000);
      const result = await answer;
      await Promise.all(wrongs);
      return result;
    } finally {
      release();
      crypto.subtle.sign = sign;
    }
  }, `${APP_ID}-mock-api`);
  record(
    scenario,
    'codes sent at once stop at the lock, the right one too',
    right === 429,
    right
  );
  await liftLock();
  await go('/app/account/two-factor');
  await frame
    .getByLabel('Current code from your app, or a recovery code')
    .fill(codes[1]);
  await frame.getByRole('button', { name: 'Turn off two-factor' }).click();
  await frame.getByTestId('notice').waitFor();
  // The notice can show before the page's loader has read the account
  // again, so wait for the state to say Off rather than read it once.
  const mfaOff = await frame
    .getByTestId('mfa-state')
    .filter({ hasText: /^\s*Off\s*$/ })
    .waitFor({ timeout: 10000 })
    .then(
      () => true,
      () => false
    );
  record(
    scenario,
    'a recovery code turns two-factor off',
    mfaOff,
    await frame.getByTestId('mfa-state').textContent()
  );
}

/** Account recovery: canceled once, then finished. */
async function recoveryFlows(scenario, { frame, go, record }) {
  await signOutFrom(frame, go);
  // With none under way, the page's question gets an answer rather than an
  // error, so a capture, which fails a page on any 4xx from its own origin,
  // takes the page (#2785).
  // The sign-in page asks for passkey options as it loads. Leaving it while
  // that is on its way can take the request from the mock to the static host,
  // which has no such path, so a page that asks for nothing comes between.
  await go('/legal/terms');
  await frame.page().waitForLoadState('networkidle');
  const refused = [];
  const watch = response => {
    const { origin, pathname } = new URL(response.url());
    if (origin === new URL(frame.url()).origin && response.status() >= 400)
      refused.push(`${response.status()} ${pathname}`);
  };
  frame.page().on('response', watch);
  await go('/account-recovery');
  await frame.getByRole('heading', { name: 'Recover your account' }).waitFor();
  frame.page().off('response', watch);
  record(
    scenario,
    'the recovery page loads with no 4xx from its own origin',
    refused.length === 0,
    refused.join(', ')
  );
  const none = await frame.evaluate(() =>
    fetch('/api/recovery').then(async response => ({
      status: response.status,
      body: await response.json(),
    }))
  );
  record(
    scenario,
    'with no recovery under way, the API answers 200 with recovery null',
    none.status === 200 && none.body.recovery === null,
    JSON.stringify(none)
  );
  const start = async email => {
    await go('/account-recovery');
    await frame.getByLabel('Email').fill(email);
    await frame.getByRole('button', { name: 'Send a code' }).click();
    await frame.getByTestId('demo-code').waitFor();
    const code = (await frame.getByTestId('demo-code').textContent()).trim();
    await frame.getByLabel('Code').fill(code);
    await frame.getByRole('button', { name: 'Continue' }).click();
    await frame
      .getByRole('heading', { name: 'Your request is on hold' })
      .waitFor();
  };

  // A mistyped email can be swapped for another before the code.
  await go('/account-recovery');
  await frame.getByLabel('Email').fill(OWNER.email);
  await frame.getByRole('button', { name: 'Send a code' }).click();
  await frame.getByTestId('demo-code').waitFor();
  await frame.getByRole('button', { name: 'Use a different email' }).click();
  await frame.getByRole('heading', { name: 'Recover your account' }).waitFor();
  record(scenario, 'a recovery can start again with another email', true);
  // The same address again within half a minute is told to wait, rather
  // than shown the empty form with nothing sent.
  await frame.getByLabel('Email').fill(OWNER.email);
  await frame.getByRole('button', { name: 'Send a code' }).click();
  await frame.getByTestId('error').waitFor();
  record(
    scenario,
    'a second recovery code within half a minute is held back, and says so',
    /half a minute/.test(await errorText(frame)),
    await errorText(frame)
  );

  // The owner signing in stops a recovery someone else started. One address
  // gets one recovery email a half-minute, so each of these is a different
  // account's.
  const wren = {
    email: `wren.${scenario.replace(/\W/g, '')}@example.com`,
    password: PASSWORD,
  };
  await start(wren.email);
  await passwordSignIn(frame, go, wren);
  await waitForPath(frame, u => u.pathname === '/app');
  await signOutFrom(frame, go);
  await go('/account-recovery');
  await frame.getByRole('heading', { name: 'Recover your account' }).waitFor();
  record(scenario, 'signing in stops a recovery in progress', true);

  // The owner cancels it from the email's link.
  await start(MEMBER.email);
  record(scenario, 'a verified recovery waits on hold', true);
  await frame.getByTestId('demo-link').click();
  await frame
    .getByRole('heading', { name: 'Cancel account recovery' })
    .waitFor();
  await frame.getByRole('button', { name: 'Cancel the recovery' }).click();
  await frame.getByTestId('notice').waitFor();
  // The page's loader runs again after the cancel; give it time to.
  await frame.waitForTimeout(1500);
  record(
    scenario,
    'a canceled recovery shows no error beside its notice',
    (await frame.getByTestId('error').count()) === 0,
    await errorText(frame)
  );
  await go('/account-recovery');
  await frame.getByRole('heading', { name: 'Recover your account' }).waitFor();
  record(scenario, "the email's link cancels the recovery", true);

  // Finished: a new password, and two-factor off.
  const fresh = 'recovered at last 7';
  const versionOf = email =>
    frame.evaluate(
      async ({ name, email }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const user = await ask(
          database
            .transaction('users')
            .objectStore('users')
            .index('email')
            .get(email)
        );
        database.close();
        return user.credentialsVersion ?? 0;
      },
      { name: `${APP_ID}-mock-api`, email }
    );
  const versionBefore = await versionOf(TWO_FACTOR.email);
  await start(TWO_FACTOR.email);
  await frame
    .getByRole('button', { name: 'Skip the wait (demo only)' })
    .click();
  await frame.getByRole('heading', { name: 'Choose a new password' }).waitFor();
  await frame.getByLabel('New password', { exact: true }).fill(fresh);
  await frame.getByRole('button', { name: 'Recover my account' }).click();
  let url = await waitForPath(frame, u => u.pathname === '/sign-in');
  record(
    scenario,
    'recovery finishes with a new password',
    (await frame.getByTestId('notice').textContent()).includes('recovered'),
    url.pathname + url.search
  );
  // Finishing raises the account's credentials version, as a reset does,
  // so a session a sign-in under way writes afterwards is refused.
  const versionAfter = await versionOf(TWO_FACTOR.email);
  record(
    scenario,
    "finishing a recovery raises the account's credentials version",
    versionAfter === versionBefore + 1,
    `${versionBefore} -> ${versionAfter}`
  );
  await passwordSignIn(frame, go, { email: TWO_FACTOR.email, password: fresh });
  url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'after recovery, the new password signs in without a second factor',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );

  // Guesses at a recovery code sent all at once each take a try first, so
  // no more than five are ever compared.
  const guesses = await frame.evaluate(async () => {
    const post = (path, json) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(json),
      }).then(response => response.status);
    const started = await post('/api/recovery', {
      email: 'nobody.here@example.com',
    });
    return [
      started,
      ...(await Promise.all(
        Array.from({ length: 8 }, () =>
          post('/api/recovery/verify', { code: '000000' })
        )
      )),
    ];
  });
  const [started, ...answers] = guesses;
  record(
    scenario,
    'recovery code guesses sent at once stop at five',
    started === 200 &&
      answers.filter(status => status === 400).length === 5 &&
      answers.filter(status => status === 429).length === 3,
    guesses.join(',')
  );
  // Out of tries, the recovery is over for the page, which offers a fresh
  // start, while its token stays for a guess let in before the last.
  const afterwards = await frame.evaluate(async name => {
    const ask = request =>
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const page = await fetch('/api/recovery').then(async response => ({
      status: response.status,
      recovery: (await response.json()).recovery,
    }));
    const database = await ask(indexedDB.open(name));
    const tokens = await ask(
      database.transaction('tokens').objectStore('tokens').getAll()
    );
    database.close();
    const kept = tokens.some(
      token =>
        token.purpose === 'recovery' &&
        token.email === 'nobody.here@example.com'
    );
    return { page, kept };
  }, `${APP_ID}-mock-api`);
  record(
    scenario,
    'a recovery out of tries offers a fresh start and keeps its token',
    afterwards.page.status === 200 &&
      afterwards.page.recovery === null &&
      afterwards.kept,
    JSON.stringify(afterwards)
  );

  // A code confirmed late still leaves the time to finish after the hold:
  // the recovery lasts past it as long as it would have from the start.
  const lasts = await frame.evaluate(
    async ({ name, email }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const post = (path, json) =>
        fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(json),
        });
      // The flows before sent this address a recovery email moments ago, so
      // the half-minute between them is waived here.
      const database = await ask(indexedDB.open(name));
      const waiving = database.transaction('meta', 'readwrite');
      waiving.objectStore('meta').delete(`sent:recovery:${email}`);
      await new Promise(resolve => (waiving.oncomplete = resolve));
      const startedLate = await post('/api/recovery', { email }).then(
        r => r.status
      );
      const { messages } = await fetch(
        `/api/demo/outbox?to=${encodeURIComponent(email)}`
      ).then(response => response.json());
      const code = messages
        .filter(m => m.code)
        .sort((a, b) => b.sentAt - a.sentAt)[0]?.code;
      // As if the code came in two days after the email.
      const ageing = database.transaction('tokens', 'readwrite');
      const store = ageing.objectStore('tokens');
      for (const token of await ask(store.getAll()))
        if (token.purpose === 'recovery' && !token.verifiedAt)
          store.put({ ...token, expiresAt: Date.now() + 60 * 60 * 1000 });
      await new Promise(resolve => (ageing.oncomplete = resolve));
      const { readyAt } = await post('/api/recovery/verify', { code }).then(
        response => response.json()
      );
      const tokens = await ask(
        database.transaction('tokens').objectStore('tokens').getAll()
      );
      database.close();
      const token = tokens.find(
        each => each.purpose === 'recovery' && each.readyAt === readyAt
      );
      return {
        readyAt,
        expiresAt: token?.expiresAt,
        seen: startedLate === 200 ? '' : `start answered ${startedLate}`,
      };
    },
    { name: `${APP_ID}-mock-api`, email: OWNER.email }
  );
  record(
    scenario,
    'a recovery confirmed late lasts past its hold',
    lasts.expiresAt - lasts.readyAt >= 47 * 60 * 60 * 1000,
    `${Math.round((lasts.expiresAt - lasts.readyAt) / 3600000)}h after the hold${lasts.seen}`
  );

  // A recovery confirmed by two right codes at once starts its hold once,
  // and warns the owner once.
  const twice = await frame.evaluate(
    async ({ name, email }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const post = (path, json) =>
        fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(json),
        });
      const outbox = () =>
        fetch(`/api/demo/outbox?to=${encodeURIComponent(email)}`)
          .then(response => response.json())
          .then(body => body.messages);
      // The flows before sent this address a recovery email moments ago.
      const database = await ask(indexedDB.open(name));
      const waiving = database.transaction('meta', 'readwrite');
      waiving.objectStore('meta').delete(`sent:recovery:${email}`);
      await new Promise(resolve => (waiving.oncomplete = resolve));
      database.close();
      await post('/api/recovery/restart', {});
      const since = Date.now();
      await post('/api/recovery', { email });
      const code = (await outbox()).find(m => m.code)?.code;
      const answers = await Promise.all(
        [1, 2].map(() =>
          post('/api/recovery/verify', { code }).then(response =>
            response.json().then(body => ({
              status: response.status,
              readyAt: body.readyAt,
            }))
          )
        )
      );
      const warnings = (await outbox()).filter(
        m =>
          m.channel === 'email' &&
          m.sentAt >= since &&
          m.subject.startsWith('Someone is recovering')
      ).length;
      return { answers, warnings };
    },
    { name: `${APP_ID}-mock-api`, email: OWNER.email }
  );
  record(
    scenario,
    'two right recovery codes at once start the hold once',
    twice.answers.every(a => a.status === 200) &&
      twice.answers[0].readyAt === twice.answers[1].readyAt &&
      twice.warnings === 1,
    JSON.stringify(twice)
  );

  // The warning's cancel link, once the recovery is over (dropped for
  // another email here), says so rather than reporting a cancel.
  const lateCancel = await frame.evaluate(
    async ({ name, email }) => {
      const post = (path, json) =>
        fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(json),
        });
      const { messages } = await fetch(
        `/api/demo/outbox?to=${encodeURIComponent(email)}`
      ).then(response => response.json());
      const link = messages.find(m =>
        m.link?.startsWith('/account-recovery/cancel')
      )?.link;
      const token = new URL(link, location.origin).searchParams.get('token');
      const page = async () =>
        (await fetch(`/api/recovery/cancel?token=${encodeURIComponent(token)}`))
          .status;
      // Over because it ran out, though its record lingers until swept: the
      // page and the press both say so.
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction('tokens', 'readwrite');
      for (const each of await ask(tx.objectStore('tokens').getAll()))
        if (each.purpose === 'recovery' && each.email === email)
          tx.objectStore('tokens').put({
            ...each,
            expiresAt: Date.now() - 1000,
          });
      await new Promise(resolve => (tx.oncomplete = resolve));
      database.close();
      const expired = await page();
      const press = (await post('/api/recovery/cancel', { token })).status;
      return `${expired} ${press}`;
    },
    { name: `${APP_ID}-mock-api`, email: OWNER.email }
  );
  record(
    scenario,
    'a cancel link for a recovery already over says so',
    lateCancel === '410 410',
    lateCancel
  );
}

// The API's answer to a password sign-in, from the page.
const signInAnswer = (frame, email, password) =>
  frame.evaluate(
    async ({ email, password }) => {
      const response = await fetch('/api/sign-in/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const body = await response.json();
      return `${response.status} ${body.error?.code ?? 'ok'}`;
    },
    { email, password }
  );

// Wrong passwords for `email`, one after another, as the API answers each.
const wrongPasswords = (frame, email, times) =>
  frame.evaluate(
    async ({ email, times }) => {
      const seen = [];
      for (let tries = 0; tries < times; tries += 1)
        seen.push(
          (
            await fetch('/api/sign-in/password', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ email, password: 'not the password' }),
            })
          ).status
        );
      return seen;
    },
    { email, times }
  );

// The newest message the API sent `email`.
const lastSent = (frame, email) =>
  frame.evaluate(
    async email =>
      (
        await fetch(`/api/demo/outbox?to=${encodeURIComponent(email)}`).then(
          response => response.json()
        )
      ).messages[0] ?? null,
    email
  );

/**
 * A password lock: ten wrong passwords pause password sign-in, for an email
 * with no account as for one with, the emailed link lifts it, a new
 * password ends it, the security center's fresh check counts toward it, and
 * a passkey still signs in while it holds.
 */
async function lockFlows(scenario, { frame, go, record, presence, linden }) {
  // An account of its own, with a password, made through the API.
  await frame.evaluate(async ({ name, email, password }) => {
    const post = (path, json) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(json),
      });
    await post('/api/sign-out', {});
    await post('/api/sign-up', { name, email, terms: true });
    const { messages } = await fetch(
      `/api/demo/outbox?to=${encodeURIComponent(email)}`
    ).then(response => response.json());
    await post('/api/sign-up/verify', {
      code: messages.find(m => m.code)?.code,
    });
    await post('/api/sign-up/password', { password });
    await post('/api/sign-out', {});
  }, linden);

  // Nine wrong passwords are refused as wrong, and the tenth, on the form,
  // shows the locked page, with the lock's email in the demo inbox.
  const nine = await wrongPasswords(frame, linden.email, 9);
  await go('/sign-in?next=%2Fapp%2Faccount%2Fsecurity');
  await frame.getByLabel('Email').fill(linden.email);
  await frame.getByLabel('Password', { exact: true }).fill('not it either');
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  const locked = await frame
    .getByRole('heading', { name: 'Your account is locked' })
    .waitFor({ timeout: 10000 })
    .then(
      () => true,
      async () => (await errorText(frame)) || false
    );
  const inbox =
    locked === true ? await frame.getByTestId('demo-inbox').textContent() : '';
  record(
    scenario,
    'the tenth wrong password locks password sign-in',
    nine.every(status => status === 401) &&
      locked === true &&
      /account is locked/.test(inbox),
    `${nine.join(',')} then ${locked}`
  );
  const whileLocked = await signInAnswer(frame, linden.email, linden.password);
  record(
    scenario,
    'while locked, the right password is refused too',
    whileLocked === '429 password_locked',
    whileLocked
  );

  // An email with no account locks the same way, so a lock tells a
  // stranger nothing, and its email says there's no account.
  const nobody = `nobody.locked.${scenario.replace(/\W/g, '')}@example.com`;
  const theirs = await wrongPasswords(frame, nobody, 11);
  const ours = [...nine, 429, 429];
  const told = await lastSent(frame, nobody);
  record(
    scenario,
    'an email with no account locks the same way',
    theirs.join() === ours.join() &&
      /no account/.test(told?.text) &&
      !told?.link,
    `${theirs.join(',')}; ${told?.subject}`
  );

  // The emailed link shows whose account it unlocks, and a press lifts the
  // lock: the right password signs in again.
  await frame.getByTestId('demo-link').click();
  await frame.getByRole('heading', { name: 'Unlock your account' }).waitFor();
  const unlockLink = frame.url();
  const named = (await frame.locator('body').innerText()).includes(linden.name);
  await frame.getByRole('button', { name: 'Unlock my account' }).click();
  await frame.getByTestId('notice').waitFor();
  record(
    scenario,
    'the emailed link unlocks password sign-in',
    named && /back on/.test(await frame.getByTestId('notice').textContent()),
    await frame.getByTestId('notice').textContent()
  );
  await frame.getByRole('link', { name: 'Go to sign in' }).click();
  await frame.getByLabel('Email').fill(linden.email);
  await frame.getByLabel('Password', { exact: true }).fill(linden.password);
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  let url = await waitForPath(frame, u => u.pathname === '/app');
  record(
    scenario,
    'once unlocked, the right password signs in',
    url.pathname === '/app',
    (await errorText(frame)) || url.pathname
  );
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  const activity = await frame.locator('body').innerText();
  record(
    scenario,
    'the activity list shows the lock and the unlock',
    activity.includes('Passwords locked') &&
      activity.includes('Passwords unlocked')
  );
  await frame.goto(unlockLink);
  await frame
    .getByRole('heading', { name: "This link can't be used" })
    .waitFor();
  record(scenario, 'a used unlock link is refused', true);

  // Wrong passwords in the security center's fresh check count toward the
  // same lock, so a stolen session can't guess more than a stranger.
  const checks = await frame.evaluate(async () => {
    const seen = [];
    for (let tries = 0; tries < 10; tries += 1) {
      const response = await fetch('/api/account/step-up', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ method: 'password', password: 'a guess' }),
      });
      seen.push(
        `${response.status} ${(await response.json()).error?.code ?? 'ok'}`
      );
    }
    return seen;
  });
  const afterChecks = await signInAnswer(frame, linden.email, linden.password);
  record(
    scenario,
    'wrong passwords in a fresh check lock password sign-in too',
    checks.at(-1) === '429 password_locked' &&
      checks.slice(0, -1).every(answer => answer === '400 step_up_failed') &&
      afterChecks === '429 password_locked',
    `${checks.at(-1)}; then ${afterChecks}`
  );

  // A new password ends the lock: the guesses were at the old one.
  const reset = await frame.evaluate(
    async ({ email, password }) => {
      const post = (path, json) =>
        fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(json),
        });
      await post('/api/password/forgot', { email });
      const { messages } = await fetch(
        `/api/demo/outbox?to=${encodeURIComponent(email)}`
      ).then(response => response.json());
      const link = messages.find(m => m.subject.startsWith('Reset your'))?.link;
      const token = new URL(link, location.origin).searchParams.get('token');
      return (await post('/api/password/reset', { token, password })).status;
    },
    { email: linden.email, password: linden.reset }
  );
  const afterReset = await signInAnswer(frame, linden.email, linden.reset);
  record(
    scenario,
    'a new password ends the lock',
    reset === 200 && afterReset === '200 ok',
    `reset ${reset}; then ${afterReset}`
  );

  // Passwords sent at once: each takes its try before it's checked, so
  // once the tries reach ten the rest are refused unchecked, the right one
  // among them too, and the next is still locked out. The mock's password
  // hashing, in this page, is held for the burst, and the right one goes
  // once a wrong one is being checked, which only the one holding the
  // tenth try can be.
  await wrongPasswords(frame, linden.email, 9);
  const burst = await frame.evaluate(
    async ({ email, right }) => {
      const send = password =>
        fetch('/api/sign-in/password', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ email, password }),
        }).then(response => response.status);
      // The signal, or false after ten seconds, so a precondition that slips
      // fails the check rather than hanging the run.
      const within = signal =>
        Promise.race([
          signal.then(() => true),
          new Promise(resolve => setTimeout(() => resolve(false), 10000)),
        ]);
      const derive = crypto.subtle.deriveBits;
      let begun;
      const started = new Promise(resolve => (begun = resolve));
      let release;
      const released = new Promise(resolve => (release = resolve));
      crypto.subtle.deriveBits = function (...args) {
        begun();
        return released.then(() => derive.apply(this, args));
      };
      try {
        const wrong = Array.from({ length: 20 }, () => send('all at once'));
        if (!(await within(started)))
          return { right: 'no try was let in to be checked' };
        const answer = send(right);
        setTimeout(release, 1000);
        const result = await answer;
        await Promise.all(wrong);
        return { right: result, next: await send('one more') };
      } finally {
        release();
        crypto.subtle.deriveBits = derive;
      }
    },
    { email: linden.email, right: linden.reset }
  );
  record(
    scenario,
    'passwords sent at once stop at the lock, the right one too',
    burst.right === 429 && burst.next === 429,
    JSON.stringify(burst)
  );
  await unlockFromEmail(frame, linden.email);

  if (!presence) return;
  // A passkey still signs in while passwords are locked, from the locked
  // page's own address, and keeps ?next=. The account gets one first.
  await go('/app/account/security');
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  await frame.getByRole('button', { name: 'Add a passkey' }).click();
  await frame.getByRole('dialog', { name: "Confirm it's you" }).waitFor();
  await frame.getByLabel('Your password', { exact: true }).fill(linden.reset);
  await frame
    .getByRole('button', { name: 'Confirm with your password' })
    .click();
  await frame.getByLabel('Name').fill('Linden key');
  await frame.getByRole('button', { name: 'Done' }).click();
  await frame.getByTestId('passkeys').getByText('Linden key').waitFor();
  // Autofill on a sign-in page would answer with the new passkey at once
  // while the authenticator simulates presence, so presence waits for the
  // locked page's own button.
  await presence(false);
  await frame.evaluate(() => fetch('/api/sign-out', { method: 'POST' }));
  await wrongPasswords(frame, linden.email, 10);
  await go('/sign-in/locked?next=%2Fapp%2Faccount%2Fsecurity');
  await frame
    .getByRole('heading', { name: 'Your account is locked' })
    .waitFor();
  await presence(true);
  await frame.getByTestId('locked-passkey').click();
  url = await waitForPath(frame, u => u.pathname === '/app/account/security');
  record(
    scenario,
    'a passkey still signs in while passwords are locked',
    url.pathname === '/app/account/security',
    (await errorText(frame)) || url.pathname
  );
  // The passkey stays in the authenticator, so presence is off again and
  // the sign-in pages after this keep autofill waiting.
  await presence(false);
  // Lifted for the flows after, as the owner's link would.
  await unlockFromEmail(frame, linden.email);
}

// Lifts a lock through the newest unlock link sent to `email`.
const unlockFromEmail = (frame, email) =>
  frame.evaluate(async email => {
    const { messages } = await fetch(
      `/api/demo/outbox?to=${encodeURIComponent(email)}`
    ).then(response => response.json());
    const link = messages.find(m =>
      m.link?.startsWith('/sign-in/unlock')
    )?.link;
    const token = new URL(link, location.origin).searchParams.get('token');
    return (
      await fetch('/api/sign-in/unlock', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
      })
    ).status;
  }, email);

// Sets back when each of the account's sessions was last active, by
// `minutes`, or only those `pick` chooses from the list, oldest first.
const idleFor = (frame, email, minutes, pick = 'all') =>
  frame.evaluate(
    async ({ name, email, minutes, pick }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction(['users', 'sessions'], 'readwrite');
      const user = await ask(tx.objectStore('users').index('email').get(email));
      const sessions = tx.objectStore('sessions');
      const mine = (await ask(sessions.index('userId').getAll(user.id))).sort(
        (a, b) => a.createdAt - b.createdAt
      );
      const aged = pick === 'oldest' ? mine.slice(0, 1) : mine;
      for (const session of aged)
        sessions.put({
          ...session,
          lastSeenAt: Date.now() - minutes * 60 * 1000,
        });
      await new Promise(resolve => (tx.oncomplete = resolve));
      database.close();
      return aged.length;
    },
    { name: `${APP_ID}-mock-api`, email, minutes, pick }
  );

// Ends every session the account has, as signing it out from another device
// does: this tab isn't told.
const endSessions = (frame, email) =>
  frame.evaluate(
    async ({ name, email }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction(['users', 'sessions'], 'readwrite');
      const user = await ask(tx.objectStore('users').index('email').get(email));
      const sessions = tx.objectStore('sessions');
      for (const id of await ask(sessions.index('userId').getAllKeys(user.id)))
        sessions.delete(id);
      await new Promise(resolve => (tx.oncomplete = resolve));
      database.close();
    },
    { name: `${APP_ID}-mock-api`, email }
  );

/**
 * The idle timeout: the API ends a session with no activity for its limit,
 * and the page warns a minute before, with ?idle-seconds= on the preview
 * making the limit short enough to watch.
 */
async function idleFlows(scenario, { frame, go, record, account }) {
  await frame.evaluate(() => fetch('/api/sign-out', { method: 'POST' }));
  await passwordSignIn(frame, go, account);
  await waitForPath(frame, u => u.pathname === '/app');

  // A session idle past the limit drops off the devices list, and once the
  // last one is, a request answers as signed out.
  await frame.evaluate(
    ({ email, password }) =>
      fetch('/api/sign-in/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password }),
      }),
    account
  );
  const left = await frame.evaluate(() =>
    fetch('/api/session/idle').then(response => response.json())
  );
  await idleFor(frame, account.email, 16, 'oldest');
  const listed = await frame.evaluate(
    async () =>
      (await fetch('/api/account/security').then(r => r.json())).sessions.length
  );
  record(
    scenario,
    'a session idle past the limit drops off the devices list',
    left.idleMs > 14 * 60 * 1000 && listed === 1,
    `${Math.round(left.idleMs / 1000)}s left, ${listed} listed`
  );
  const others = await frame.evaluate(async password => {
    const post = (path, json) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(json),
      }).then(response => response.json());
    await post('/api/account/step-up', { method: 'password', password });
    return (await post('/api/account/sessions/sign-out-others', {})).count;
  }, account.password);
  record(
    scenario,
    'signing every other device out counts only the devices listed',
    others === 0,
    `${others} counted`
  );
  await idleFor(frame, account.email, 16);
  const after = await frame.evaluate(async () => ({
    session: (await fetch('/api/session').then(r => r.json())).user,
    security: (await fetch('/api/account/security')).status,
    idle: (await fetch('/api/session/idle').then(r => r.json())).idleMs,
  }));
  record(
    scenario,
    'a request after the idle limit answers as signed out',
    after.session === null && after.security === 401 && after.idle === 0,
    JSON.stringify(after)
  );

  // Asked right at the limit, the API still says the session went idle: no
  // answer has nothing left without saying why. The page's clock, which the
  // mock reads, moves a millisecond each time it's read, from a little
  // before the limit to a little after it. The session starts through the API,
  // on a page that loaded signed out: nothing there asks about it, or signs
  // it out, as the clock moves.
  await go('/sign-in');
  await frame.getByLabel('Email').waitFor();
  await api(frame, '/api/sign-in/password', account);
  const atLimit = await frame.evaluate(async name => {
    const ask = request =>
      new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const database = await ask(indexedDB.open(name));
    const store = database.transaction('sessions').objectStore('sessions');
    const [newest] = (await ask(store.getAll())).sort(
      (a, b) => b.createdAt - a.createdAt
    );
    database.close();
    const limit = newest.lastSeenAt + 15 * 60 * 1000;
    const now = Date.now;
    const answers = [];
    try {
      for (let early = 40; early >= -10; early -= 1) {
        let reads = 0;
        Date.now = () => limit - early + reads++;
        const response = await fetch('/api/session/idle');
        answers.push(await response.json());
      }
    } finally {
      Date.now = now;
    }
    return {
      before: answers.filter(answer => answer.idleMs > 0).length,
      idle: answers.filter(answer => answer.timedOut === true).length,
      unsaid: answers.filter(answer => answer.idleMs === 0 && !answer.timedOut)
        .length,
    };
  }, `${APP_ID}-mock-api`);
  record(
    scenario,
    'a session asked about right at its limit is said to have gone idle',
    atLimit.before > 0 && atLimit.idle > 0 && atLimit.unsaid === 0,
    JSON.stringify(atLimit)
  );
  await api(frame, '/api/sign-out', {});

  // With a ten-second limit the warning shows with five seconds left, and
  // keys and clicks reach the API every two and a half.
  const warning = frame.getByRole('alertdialog', { name: 'Still there?' });
  const warns = (timeout = 20000) =>
    warning.waitFor({ timeout }).then(
      () => true,
      () => false
    );
  await passwordSignIn(frame, go, account, '/sign-in?idle-seconds=10');
  await waitForPath(frame, u => u.pathname === '/app');
  await frame.getByRole('link', { name: 'Security', exact: true }).click();
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  const shows = await warns();
  const says = shows ? await warning.innerText() : '';
  const focused = await frame.evaluate(() =>
    document.activeElement?.textContent?.trim()
  );
  record(
    scenario,
    'the warning shows before the limit, with the time left',
    shows && /signed out in 0:0[0-5]\b/.test(says),
    says.replace(/\s+/g, ' ').slice(0, 80)
  );
  record(
    scenario,
    'the warning has "Stay signed in" in focus',
    focused === 'Stay signed in',
    focused
  );
  await warning.getByRole('button', { name: 'Stay signed in' }).click();
  await warning.waitFor({ state: 'hidden' });
  const stayed = await frame.evaluate(() =>
    fetch('/api/session/idle').then(response => response.json())
  );
  record(
    scenario,
    '"Stay signed in" keeps the session and puts the warning away',
    stayed.idleMs > 8000,
    `${stayed.idleMs}ms left`
  );

  // Someone using the page keeps the warning away.
  let seen = false;
  for (let presses = 0; presses < 20 && !seen; presses += 1) {
    await frame.page().keyboard.press('Shift');
    await frame.waitForTimeout(600);
    seen = (await warning.count()) > 0;
  }
  record(scenario, 'someone using the page keeps the warning away', !seen);

  // The account in use in another tab: the API heard of it two seconds into
  // this tab's warning, so when the countdown ends there's more than a
  // warning's worth left, and the page carries on.
  await warns();
  await frame.waitForTimeout(2000);
  await frame.evaluate(() =>
    fetch('/api/session/keep-alive', { method: 'POST' })
  );
  const putAway = await warning
    .waitFor({ state: 'hidden', timeout: 8000 })
    .then(
      () => true,
      () => false
    );
  record(
    scenario,
    "activity in another tab puts this tab's warning away",
    putAway && new URL(frame.url()).pathname === '/app/account/security',
    frame.url()
  );

  // Left alone, the page signs out at the limit, and the sign-in page says
  // why and goes back where the visitor was.
  await warns();
  let url = await waitForPath(frame, u => u.pathname === '/sign-in', 20000);
  const notice = await frame
    .getByTestId('notice')
    .textContent({ timeout: 5000 })
    .catch(() => '');
  record(
    scenario,
    'at the limit the page signs out, and the sign-in page says why',
    url.searchParams.get('timedout') === '1' &&
      url.searchParams.get('next') === '/app/account/security' &&
      /signed you out/.test(notice),
    url.pathname + url.search
  );
  await frame.getByLabel('Email').fill(account.email);
  await frame.getByLabel('Password', { exact: true }).fill(account.password);
  await frame.getByRole('button', { name: 'Sign in', exact: true }).click();
  url = await waitForPath(frame, u => u.pathname === '/app/account/security');
  record(
    scenario,
    'signing in again goes back where the visitor was',
    url.pathname === '/app/account/security',
    (await errorText(frame)) || url.pathname
  );

  // "Sign out now" signs out at once, with no notice.
  await warns();
  await warning.getByRole('button', { name: 'Sign out now' }).click();
  url = await waitForPath(frame, u => u.pathname === '/sign-in');
  record(
    scenario,
    '"Sign out now" signs out at once',
    url.pathname === '/sign-in' && !url.searchParams.has('timedout'),
    url.pathname + url.search
  );

  // The API slow to answer it, past the countdown's end: still one sign-out,
  // and the same landing.
  await passwordSignIn(frame, go, account, '/sign-in?idle-seconds=10');
  await waitForPath(frame, u => u.pathname === '/app');
  await frame.getByRole('link', { name: 'Security', exact: true }).click();
  await frame.getByRole('heading', { name: 'Security' }).waitFor();
  await warns();
  await holdAnswer(frame, '/api/sign-out');
  await warning.getByRole('button', { name: 'Sign out now' }).click();
  await frame.waitForFunction(() => window.held.waiting);
  await frame.waitForTimeout(6000);
  const signOuts = await requestsTo(frame, '/api/sign-out');
  await frame.evaluate(() => window.held.release());
  url = await waitForPath(frame, u => u.pathname === '/sign-in');
  await frame.getByLabel('Email').waitFor();
  record(
    scenario,
    'a slow "Sign out now" signs out once',
    signOuts === 1 && url.pathname + url.search === '/sign-in',
    `${signOuts} sent, ${url.pathname + url.search}`
  );

  // A session that ended another way, signed out from another device, say,
  // signs this tab out too, without saying it went idle. The limit is the
  // usual one here: with a short one, a slow machine lets the session go
  // idle before it's ended.
  await passwordSignIn(frame, go, account, '/sign-in?idle-seconds=900');
  await waitForPath(frame, u => u.pathname === '/app');
  await endSessions(frame, account.email);
  await frame.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange'))
  );
  url = await waitForPath(frame, u => u.pathname === '/sign-in');
  record(
    scenario,
    'a session ended another way signs out without the idle notice',
    url.pathname === '/sign-in' &&
      !url.searchParams.has('timedout') &&
      url.searchParams.get('next') === '/app',
    url.pathname + url.search
  );

  // The page's requests fail from here (the page's own fetch refuses them,
  // as a dropped connection would, or never answers them), first the
  // security center's: its error page keeps the warning.
  const unreachable = (pattern, hang = false) =>
    frame.evaluate(
      ({ pattern, hang }) => {
        const reach = window.reachableFetch ?? window.fetch;
        window.reachableFetch = reach;
        window.refusedPaths = [...(window.refusedPaths ?? []), pattern];
        window.hungPaths = [
          ...(window.hungPaths ?? []),
          ...(hang ? [pattern] : []),
        ];
        window.fetch = (input, init) => {
          const url = String(input instanceof Request ? input.url : input);
          if (window.hungPaths.some(path => url.includes(path)))
            return new Promise(() => {});
          if (window.refusedPaths.some(path => url.includes(path)))
            return Promise.reject(new TypeError('Failed to fetch'));
          return reach(input, init);
        };
      },
      { pattern, hang }
    );
  await passwordSignIn(frame, go, account, '/sign-in?idle-seconds=10');
  await waitForPath(frame, u => u.pathname === '/app');
  await unreachable('/api/account/security');
  await frame.getByRole('link', { name: 'Security', exact: true }).click();
  await frame.getByRole('heading', { name: 'Something went wrong' }).waitFor();
  record(scenario, 'the error page keeps the warning', await warns());

  // Requests that never answer, the sign-out's included: the warning still
  // ends, a moment late, and the sign-in page loads in the page's place.
  // Whoever pressed "Stay signed in" was there, so it doesn't say they were
  // away.
  await unreachable('/api/session/', true);
  await unreachable('/api/sign-out', true);
  await warning.getByRole('button', { name: 'Stay signed in' }).click();
  // The page itself, not only a moment of its address, since a session still
  // alive would be sent on to the app; and whether it has the notice.
  const signInPage = async () => {
    await waitForPath(frame, u => u.pathname === '/sign-in', 30000);
    const opened = await frame
      .getByLabel('Password', { exact: true })
      .waitFor({ timeout: 10000 })
      .then(
        () => true,
        () => false
      );
    const url = new URL(frame.url());
    return {
      opened: opened && url.pathname === '/sign-in',
      away: (await frame.getByTestId('notice').count()) > 0,
      at: url.pathname + url.search,
    };
  };
  let ended = await signInPage();
  record(
    scenario,
    'a request that never answers still lets the warning end',
    ended.opened && !ended.away,
    ended.at
  );

  // With the API out of reach, sign-out included, "Stay signed in" can't
  // reach it, and the warning still ends on time, on the sign-in page.
  const cutOff = async (hang = false) => {
    await passwordSignIn(frame, go, account, '/sign-in?idle-seconds=10');
    await waitForPath(frame, u => u.pathname === '/app');
    await warns();
    await unreachable('/api/session/', hang);
    await unreachable('/api/sign-out', hang);
  };
  await cutOff();
  await warning.getByRole('button', { name: 'Stay signed in' }).click();
  ended = await signInPage();
  record(
    scenario,
    'with the API out of reach, the warning still ends on time',
    ended.opened && !ended.away,
    ended.at
  );

  // The same press on a session already ended from another device: it didn't
  // go idle either.
  await cutOff(true);
  await endSessions(frame, account.email);
  await warning.getByRole('button', { name: 'Stay signed in' }).click();
  ended = await signInPage();
  record(
    scenario,
    '"Stay signed in" on a session ended elsewhere never says the visitor was away',
    ended.opened && !ended.away,
    ended.at
  );

  // A laptop that slept through the countdown wakes with the warning still
  // up. Pressing it then is no sign anyone was there, so the page says why.
  // The clock jumps and the press comes before any timer can run. The API is
  // out of reach, since a service worker's clock doesn't jump: it would take
  // the press, and a second warning, left alone, would say why instead.
  await cutOff();
  await warning
    .getByRole('button', { name: 'Stay signed in' })
    .evaluate(button => {
      const now = Date.now;
      Date.now = () => now() + 60 * 60 * 1000;
      button.click();
    });
  ended = await signInPage();
  record(
    scenario,
    '"Stay signed in" pressed after the countdown ended still says why',
    ended.opened && ended.away,
    ended.at
  );

  // Nobody pressed anything: the sign-in page says why, with no answer from
  // the API at all.
  for (const hang of [true, false]) {
    await cutOff(hang);
    ended = await signInPage();
    record(
      scenario,
      `a warning left alone says why, with requests that ${hang ? 'never answer' : 'fail'}`,
      ended.opened && ended.away,
      ended.at
    );
  }
  // A fresh load, with the usual limit and every request, for anything
  // after: the tab forgets the test's limit first.
  await frame.evaluate(() => sessionStorage.removeItem('idle-seconds'));
  await go('/');
}

// A request to the mock API from the page, as the app makes one: its status
// and its JSON. With a body it's a POST.
const api = (frame, path, body) =>
  frame.evaluate(
    async ({ path, body }) => {
      const response = await fetch(
        path,
        body === undefined
          ? {}
          : {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            }
      );
      return {
        status: response.status,
        body: await response.json().catch(() => null),
      };
    },
    { path, body }
  );

// The token an emailed link carries.
const tokenOf = link =>
  link ? new URL(link, 'https://app.example').searchParams.get('token') : null;

// Reads or changes what the mock API keeps for an account: its id by email,
// what's left under an id, its sessions' fresh check aged past its five
// minutes, or a `meta` key gone.
const inDatabase = (frame, op, arg) =>
  frame.evaluate(
    async ({ name, op, arg }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const store = each => database.transaction(each).objectStore(each);
      try {
        if (op === 'userId')
          return (await ask(store('users').index('email').get(arg)))?.id;
        if (op === 'left') {
          const left = {
            user: (await ask(store('users').count(arg))) > 0 ? 1 : 0,
          };
          for (const each of ['credentials', 'sessions', 'events'])
            left[each] = await ask(store(each).index('userId').count(arg));
          left.tokens = (await ask(store('tokens').getAll())).filter(
            token => token.userId === arg
          ).length;
          return left;
        }
        if (op === 'findToken')
          return (await ask(store('tokens').getAll())).find(
            token =>
              token.purpose === arg.purpose && token.userId === arg.userId
          );
        if (op === 'getToken' || op === 'putToken') {
          if (op === 'putToken') {
            const tx = database.transaction('tokens', 'readwrite');
            tx.objectStore('tokens').put(arg);
            await new Promise(resolve => (tx.oncomplete = resolve));
            return true;
          }
          // Stored under its SHA-256, base64url, as the mock keys it.
          const digest = new Uint8Array(
            await crypto.subtle.digest('SHA-256', new TextEncoder().encode(arg))
          );
          const id = btoa(String.fromCharCode(...digest))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
          return ask(store('tokens').get(id));
        }
        if (op === 'stale') {
          const tx = database.transaction('sessions', 'readwrite');
          const sessions = tx.objectStore('sessions');
          for (const session of await ask(sessions.index('userId').getAll(arg)))
            sessions.put({ ...session, steppedUpAt: Date.now() - 600000 });
          await new Promise(resolve => (tx.oncomplete = resolve));
          return true;
        }
        const tx = database.transaction('meta', 'readwrite');
        tx.objectStore('meta').delete(arg);
        await new Promise(resolve => (tx.oncomplete = resolve));
        return true;
      } finally {
        database.close();
      }
    },
    { name: `${APP_ID}-mock-api`, op, arg }
  );

// Signs in through the demo identity provider, as "Continue with SSO" does.
const ssoSignIn = (frame, email) =>
  frame.evaluate(async email => {
    const post = (path, body) =>
      fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }).then(response => response.json());
    const started = await post('/api/sign-in/sso', { email });
    const state = new URL(started.redirect, location.origin).searchParams.get(
      'state'
    );
    const back = await post('/api/demo/sso/authorize', { state });
    const query = new URL(back.redirect, location.origin).searchParams;
    return (
      await fetch('/api/sign-in/sso/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          state: query.get('state'),
          code: query.get('code'),
        }),
      })
    ).status;
  }, email);

/**
 * Changing the account's email and deleting the account: the code to the
 * new address, an address with an account that looks the same, the codes'
 * tries, the old address's undo and the hold on it, the team's last owner,
 * the Team page's roles, and deleting.
 */
async function accountChangeFlows(scenario, { frame, go, record, linden }) {
  const tag = scenario.replace(/\W/g, '');
  const address = name => `${name}.${tag}@example.com`;
  const security = async () => {
    await go('/app/account/security');
    await frame.getByRole('heading', { name: 'Security' }).waitFor();
  };
  const dialog = name => frame.getByRole('dialog', { name });
  const stepUp = async password => {
    await dialog("Confirm it's you").waitFor();
    await frame.getByLabel('Your password', { exact: true }).fill(password);
    await frame
      .getByRole('button', { name: 'Confirm with your password' })
      .click();
  };
  const emailNow = async () =>
    (await api(frame, '/api/session')).body?.user?.email;
  const sessionsLeft = async id =>
    (await inDatabase(frame, 'left', id)).sessions;
  const oldEmail = linden.email;
  const newEmail = address('linden.new');
  const lindenId = await inDatabase(frame, 'userId', oldEmail);

  await api(frame, '/api/sign-out', {});
  await api(frame, '/api/sign-in/password', linden);
  await security();
  record(
    scenario,
    "the security center shows the account's email",
    (await frame.getByTestId('account-email').textContent()) === oldEmail
  );

  // Without a fresh check, the API sends no code.
  const unchecked = await api(frame, '/api/account/email', { email: newEmail });
  record(
    scenario,
    'an email change takes a fresh check',
    unchecked.status === 403 && unchecked.body?.error?.code === 'step_up',
    String(unchecked.status)
  );

  // A reset link sent to the old address before the change, to see it end.
  await inDatabase(frame, 'forget', `sent:reset:${oldEmail}`);
  await api(frame, '/api/password/forgot', { email: oldEmail });
  const resetBefore = tokenOf((await lastSent(frame, oldEmail))?.link);

  // The check, the new address, then the code the demo inbox shows.
  await frame.getByRole('button', { name: 'Change email' }).click();
  await stepUp(linden.password);
  await dialog('Change your email').waitFor();
  await frame.getByLabel('New email', { exact: true }).fill(newEmail);
  await frame.getByRole('button', { name: 'Send a code' }).click();
  const codeStep = dialog('Check your new inbox');
  await codeStep.waitFor();
  const code = (await codeStep.getByTestId('demo-code').textContent()).trim();
  record(
    scenario,
    'a code goes to the new address, and the demo inbox shows it',
    /^\d{6}$/.test(code) && (await lastSent(frame, newEmail))?.code === code,
    code
  );

  // Another code too soon is refused, and the dialog stays on the code
  // already sent.
  await codeStep.getByRole('button', { name: 'Send a new code' }).click();
  const tooSoon = await codeStep
    .getByText(/We just sent a code there/)
    .waitFor()
    .then(
      () => true,
      () => false
    );
  record(
    scenario,
    'another code too soon keeps the dialog on the code, and says why',
    tooSoon &&
      (await codeStep.getByLabel('Code', { exact: true }).count()) === 1
  );

  // A wrong code keeps the dialog on the code, and says so.
  await frame
    .getByLabel('Code', { exact: true })
    .fill(code === '000000' ? '111111' : '000000');
  await codeStep.getByRole('button', { name: 'Change email' }).click();
  const saidWrong = await codeStep
    .getByText(/That code isn.t right/)
    .waitFor()
    .then(
      () => true,
      () => false
    );
  record(
    scenario,
    'a wrong code changes nothing, and the dialog says so',
    saidWrong && (await emailNow()) === oldEmail
  );

  // The right one changes it, and tells the old address, with an undo.
  await frame.evaluate(() => {
    window.detailsSent = [];
    if (window.PublicKeyCredential)
      window.PublicKeyCredential.signalCurrentUserDetails = async options => {
        window.detailsSent.push(options);
      };
  });
  await frame.getByLabel('Code', { exact: true }).fill(code);
  await codeStep.getByRole('button', { name: 'Change email' }).click();
  const doneStep = dialog('Email changed');
  await doneStep.waitFor();
  const notice = await lastSent(frame, oldEmail);
  const undoFirst = tokenOf(notice?.link);
  record(
    scenario,
    'the right code changes the email, and the old address gets an undo link',
    (await emailNow()) === newEmail &&
      notice?.subject === `Your ${APP_NAME} email was changed` &&
      Boolean(undoFirst) &&
      (await doneStep.getByTestId('demo-link').count()) === 1,
    notice?.subject
  );
  const details = await frame.evaluate(() => window.detailsSent);
  record(
    scenario,
    "the browser's passkeys get the new email",
    details.some(each => each.name === newEmail),
    JSON.stringify(details)
  );
  await doneStep.getByRole('button', { name: 'Done' }).click();
  record(
    scenario,
    'the page shows the new email, and the activity logs the change',
    (await frame.getByTestId('account-email').textContent()) === newEmail &&
      (await frame.getByTestId('activity').getByText('Email changed').count()) >
        0
  );
  const resetAfter = await api(
    frame,
    `/api/password/reset?token=${encodeURIComponent(resetBefore)}`
  );
  record(
    scenario,
    'a change ends the links sent to the old address',
    Boolean(resetBefore) && resetAfter.status === 410,
    String(resetAfter.status)
  );

  // An address with an account: the same code step, an email that says so
  // to that address, and no code works.
  // The dialog opens at once while the check is fresh. If the check runs out
  // before the address is sent, the check's dialog takes its place, alone,
  // and passing it carries on to the code.
  await frame.getByRole('button', { name: 'Change email' }).click();
  await dialog('Change your email').waitFor();
  await inDatabase(frame, 'stale', lindenId);
  await frame.getByLabel('New email', { exact: true }).fill(OWNER.email);
  await frame.getByRole('button', { name: 'Send a code' }).click();
  await dialog("Confirm it's you").waitFor();
  const alone = (await frame.getByRole('dialog').count()) === 1;
  await stepUp(linden.password);
  await codeStep.waitFor();
  record(
    scenario,
    'a check that ran out asks again, alone, then carries on to the code',
    alone
  );
  const told = await lastSent(frame, OWNER.email);
  // The demo inbox out of reach changes nothing about the change itself.
  await frame.evaluate(() => {
    const real = window.fetch;
    window.realFetch = real;
    window.fetch = (input, init) =>
      String(input instanceof Request ? input.url : input).includes(
        '/api/demo/outbox'
      )
        ? Promise.resolve(new Response('{}', { status: 503 }))
        : real(input, init);
  });
  await frame.getByLabel('Code', { exact: true }).fill('123456');
  await codeStep.getByRole('button', { name: 'Change email' }).click();
  const takenWrong = await codeStep
    .getByText(/That code isn.t right/)
    .waitFor()
    .then(
      () => true,
      () => false
    );
  record(
    scenario,
    'an address with an account looks the same, its email says so, and no code works',
    takenWrong &&
      told?.subject === `This address already has a ${APP_NAME} account` &&
      !told.code &&
      (await emailNow()) === newEmail,
    told?.subject
  );
  await frame.evaluate(() => {
    window.fetch = window.realFetch;
  });
  record(
    scenario,
    'with the demo inbox out of reach, a wrong code still says so on the code step',
    takenWrong
  );
  await codeStep.getByRole('button', { name: 'Cancel' }).click();

  // Codes sent at once: each takes a try before its code is checked, so
  // once five are spent the right code is refused unchecked. The page's
  // own hashing of a code is held, so the wrong ones are still being
  // checked when the right one is sent.
  const burstTo = address('linden.burst');
  const burstChange = (
    await api(frame, '/api/account/email', { email: burstTo })
  ).body?.change;
  const burstCode = (await lastSent(frame, burstTo))?.code;
  const burst = await frame.evaluate(
    async ({ change, right }) => {
      const subtle = crypto.subtle;
      const digest = subtle.digest;
      let held = 0;
      let release;
      const released = new Promise(resolve => (release = resolve));
      let fiveHeld;
      const allHeld = new Promise(resolve => (fiveHeld = resolve));
      subtle.digest = async function (algorithm, data) {
        if (data.byteLength === 6) {
          held += 1;
          if (held >= 5) fiveHeld();
          await released;
        }
        return digest.call(subtle, algorithm, data);
      };
      const send = code =>
        fetch('/api/account/email/confirm', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ change, code }),
        }).then(response => response.status);
      const within = (ms, value) =>
        new Promise(resolve => setTimeout(() => resolve(value), ms));
      try {
        const wrong = ['100001', '100002', '100003', '100004', '100005']
          .filter(each => each !== right)
          .slice(0, 5)
          .map(send);
        const ready = await Promise.race([
          allHeld.then(() => 'held'),
          within(10000, 'the wrong codes never reached their check'),
        ]);
        if (ready !== 'held') return { problem: ready };
        const rightAnswer = send(right);
        const early = await Promise.race([rightAnswer, within(1500, 'held')]);
        release();
        const status = early === 'held' ? await rightAnswer : early;
        await Promise.all(wrong);
        return { status };
      } finally {
        release();
        subtle.digest = digest;
      }
    },
    { change: burstChange, right: burstCode }
  );
  record(
    scenario,
    'codes sent at once stop at five tries, the right one among them too',
    burst.status === 429 && (await emailNow()) === newEmail,
    burst.problem ?? String(burst.status)
  );

  // A code works only from the session that asked for it: signed in again
  // elsewhere, the same account can't confirm it.
  const elsewhere = address('linden.elsewhere');
  const asked = (await api(frame, '/api/account/email', { email: elsewhere }))
    .body?.change;
  await api(frame, '/api/sign-in/password', { ...linden, email: newEmail });
  const fromOther = await api(frame, '/api/account/email/confirm', {
    change: asked,
    code: (await lastSent(frame, elsewhere))?.code,
  });
  record(
    scenario,
    'a code works only from the session that asked for it',
    Boolean(asked) &&
      fromOther.status === 410 &&
      (await emailNow()) === newEmail,
    String(fromOther.status)
  );
  await api(frame, '/api/account/step-up', {
    method: 'password',
    password: linden.password,
  });

  // Two more changes, each with its own undo: the first change's undo
  // outlives them, and an undo ends only the links issued after its own.
  const changeTo = async to => {
    const { change } = (await api(frame, '/api/account/email', { email: to }))
      .body;
    await api(frame, '/api/account/email/confirm', {
      change,
      code: (await lastSent(frame, to))?.code,
    });
  };
  const thirdEmail = address('linden.third');
  const fourthEmail = address('linden.fourth');
  await changeTo(thirdEmail);
  const undoSecond = tokenOf((await lastSent(frame, newEmail))?.link);
  await changeTo(fourthEmail);
  const undoThird = tokenOf((await lastSent(frame, thirdEmail))?.link);
  const peek = async token =>
    (await api(frame, `/api/email/undo?token=${encodeURIComponent(token)}`))
      .status;
  const firstOutlived = (await peek(undoFirst)) === 200;
  const sessionsBefore = await sessionsLeft(lindenId);
  const undone = await api(frame, '/api/email/undo', { token: undoSecond });
  record(
    scenario,
    'a later change keeps an earlier undo link, and an undo ends only the links after its own',
    firstOutlived &&
      undone.status === 200 &&
      (await peek(undoFirst)) === 200 &&
      (await peek(undoThird)) === 410,
    `${undone.status}`
  );
  record(
    scenario,
    'an undo ends every session of the account',
    sessionsBefore > 0 &&
      (await sessionsLeft(lindenId)) === 0 &&
      !(await emailNow()),
    `${sessionsBefore} before`
  );

  // Whoever holds the new address can set a new password, which ends the
  // links sent to it, but not the undo sent to the old address.
  await inDatabase(frame, 'forget', `sent:reset:${newEmail}`);
  await api(frame, '/api/password/forgot', { email: newEmail });
  await api(frame, '/api/password/reset', {
    token: tokenOf((await lastSent(frame, newEmail))?.link),
    password: 'larch-hollow-trail-64',
  });
  record(
    scenario,
    "a new password leaves the old address's undo link",
    (await peek(undoFirst)) === 200
  );
  // The undo ended the third change's link, so its address is free again.
  await api(frame, '/api/sign-up', {
    name: LINDEN.name,
    email: thirdEmail,
    terms: true,
  });
  record(
    scenario,
    'an undo frees the addresses held for the links it ends',
    (await lastSent(frame, thirdEmail))?.subject ===
      `Your ${APP_NAME} verification code`
  );

  // While the first undo can still be used, the old address is held:
  // signing up with it gets the "you already have an account" email.
  await api(frame, '/api/sign-up', {
    name: LINDEN.name,
    email: oldEmail,
    terms: true,
  });
  const signUpTold = (await lastSent(frame, oldEmail))?.subject;
  await api(frame, '/api/sign-in/password', OWNER);
  await api(frame, '/api/account/step-up', {
    method: 'password',
    password: OWNER.password,
  });
  await api(frame, '/api/account/email', { email: oldEmail });
  const changeTold = await lastSent(frame, oldEmail);
  await api(frame, '/api/sign-out', {});
  record(
    scenario,
    'the old address is held while its undo can be used',
    signUpTold === `You already have a ${APP_NAME} account` &&
      changeTold?.subject ===
        `This address already has a ${APP_NAME} account` &&
      !changeTold.code,
    `${signUpTold} / ${changeTold?.subject}`
  );

  // A reset link for the new address that a request made just as the undo
  // landed, written after the undo's sweep, can't be used: it went to an
  // address the account no longer has.
  await inDatabase(frame, 'forget', `sent:reset:${newEmail}`);
  await api(frame, '/api/password/forgot', { email: newEmail });
  const lateReset = tokenOf((await lastSent(frame, newEmail))?.link);
  const lateRecord = await inDatabase(frame, 'getToken', lateReset);
  // So is an account recovery started at the new address.
  await api(frame, '/api/recovery', { email: newEmail });
  const lateRecovery = await inDatabase(frame, 'findToken', {
    purpose: 'recovery',
    userId: lindenId,
  });

  // The first undo, from its page: it puts the old address back and goes
  // straight on to a new password, and the old password no longer works.
  await go(`/email/undo?token=${encodeURIComponent(undoFirst)}`);
  await frame.getByRole('heading', { name: 'Undo the email change' }).waitFor();
  const shown = await frame.locator('main, body').first().textContent();
  await frame.evaluate(() => {
    window.detailsSent = [];
    if (window.PublicKeyCredential)
      window.PublicKeyCredential.signalCurrentUserDetails = async options => {
        window.detailsSent.push(options);
      };
  });
  await frame.getByRole('button', { name: 'Undo the change' }).click();
  await waitForPath(frame, u => u.pathname === '/reset-password');
  const restoredDetails = await frame.evaluate(() => window.detailsSent);
  record(
    scenario,
    "an undo gives the browser's passkeys the old email again",
    restoredDetails.some(each => each.name === oldEmail),
    JSON.stringify(restoredDetails)
  );
  const back = await frame
    .getByTestId('notice')
    .waitFor()
    .then(
      () => true,
      () => false
    );
  record(
    scenario,
    'the undo link puts the old address back, and goes on to a new password',
    shown.includes(oldEmail) &&
      back &&
      (await frame.getByText(oldEmail).count()) > 0
  );
  await inDatabase(frame, 'putToken', lateRecord);
  const lateUse = await api(frame, '/api/password/reset', {
    token: lateReset,
    password: 'spruce-gully-ridge-19',
  });
  record(
    scenario,
    'a link to the new address written after the undo is refused',
    Boolean(lateRecord) && lateUse.status === 410,
    String(lateUse.status)
  );
  const latePage = await api(
    frame,
    `/api/password/reset?token=${encodeURIComponent(lateReset)}`
  );
  record(
    scenario,
    "that link's page says it can't be used",
    latePage.status === 410,
    String(latePage.status)
  );
  await inDatabase(frame, 'putToken', lateRecovery);
  await api(frame, '/api/recovery/verify', {
    code: (await lastSent(frame, newEmail))?.code,
  });
  await api(frame, '/api/demo/recovery/skip-hold', {});
  const lateRecovered = await api(frame, '/api/recovery/complete', {
    password: 'tamarack-fen-crossing-52',
  });
  record(
    scenario,
    "an account recovery started at the new address before the undo can't finish",
    Boolean(lateRecovery) && lateRecovered.status !== 200,
    String(lateRecovered.status)
  );

  // Spent by the undo itself, before any new password ends the links.
  record(
    scenario,
    'an undo link works once',
    (await peek(undoFirst)) === 410,
    String(await peek(undoFirst))
  );
  const oldPassword = await signInAnswer(frame, oldEmail, linden.password);
  record(
    scenario,
    'after an undo, the old password no longer signs in',
    oldPassword.startsWith('401'),
    oldPassword
  );
  const reborn = 'cedar-ridge-path-77';
  await frame.getByLabel('New password', { exact: true }).fill(reborn);
  await frame.getByRole('button', { name: 'Save the new password' }).click();
  await frame
    .getByRole('heading', { name: 'Your password is changed' })
    .waitFor();
  record(
    scenario,
    "the undo's new password signs in",
    (await signInAnswer(frame, oldEmail, reborn)) === '200 ok'
  );
  await go(`/email/undo?token=${encodeURIComponent(undoFirst)}`);
  record(
    scenario,
    'a used undo link is refused',
    await frame
      .getByRole('heading', { name: "This link can't be used" })
      .waitFor()
      .then(
        () => true,
        () => false
      )
  );

  // Changing back to an address retires its undo link: there's nothing left
  // to undo.
  await api(frame, '/api/account/step-up', {
    method: 'password',
    password: reborn,
  });
  const awayEmail = address('linden.away');
  await changeTo(awayEmail);
  const undoAway = tokenOf((await lastSent(frame, oldEmail))?.link);
  await inDatabase(frame, 'forget', `sent:email-change:${oldEmail}`);
  await changeTo(oldEmail);
  record(
    scenario,
    'changing back to an address retires its undo link',
    Boolean(undoAway) &&
      (await peek(undoAway)) === 410 &&
      (await emailNow()) === oldEmail,
    String(await peek(undoAway))
  );

  // The team's only owner can't delete the account, and is sent to the
  // Team page to make someone else an owner. The other owners the flows
  // before made (each sign-up starts as one) become members first.
  await api(frame, '/api/sign-in/password', OWNER);
  const team = (await api(frame, '/api/team')).body;
  for (const member of team.members)
    if (member.role === 'owner' && member.email !== OWNER.email)
      await api(frame, '/api/team/role', { id: member.id, role: 'member' });
  await security();
  const blocked = await frame
    .getByTestId('last-owner')
    .waitFor()
    .then(
      () => true,
      () => false
    );
  await api(frame, '/api/account/step-up', {
    method: 'password',
    password: OWNER.password,
  });
  const refused = await api(frame, '/api/account/delete', {
    confirm: 'delete my account',
  });
  record(
    scenario,
    "the team's only owner sees why the account can't go, and the API refuses",
    blocked &&
      (await frame.getByRole('button', { name: 'Delete account' }).count()) ===
        0 &&
      refused.status === 409 &&
      refused.body?.error?.code === 'last_owner',
    String(refused.status)
  );
  const ownerId = team.members.find(each => each.email === OWNER.email)?.id;
  const self = await api(frame, '/api/team/role', {
    id: ownerId,
    role: 'member',
  });
  record(
    scenario,
    'nobody changes their own role',
    self.status === 400 && self.body?.error?.code === 'self',
    String(self.status)
  );
  await frame.getByRole('link', { name: 'Go to Team' }).click();
  await waitForPath(frame, u => u.pathname === '/app/team');
  // Choosing a role saves nothing, so arrowing through the select with the
  // keyboard changes no one's role; Save does.
  await frame
    .getByLabel(`${LINDEN.name}'s role`, { exact: true })
    .selectOption('owner');
  await frame.waitForTimeout(500);
  const unsaved = (await api(frame, '/api/team')).body?.members?.find(
    each => each.id === lindenId
  )?.role;
  record(
    scenario,
    'choosing a role saves nothing until Save',
    unsaved === 'member',
    unsaved
  );
  await frame
    .getByRole('button', { name: `Save ${LINDEN.name}'s role` })
    .click();
  const madeOwner = await frame
    .getByTestId('notice')
    .filter({ hasText: `${LINDEN.name} is now an owner.` })
    .waitFor()
    .then(
      () => true,
      () => false
    );
  // On a phone the table keeps inside its card: it fits, or scrolls in a
  // box of its own.
  await frame.page().setViewportSize({ width: 390, height: 844 });
  const contained = await frame.evaluate(() => {
    const table = document.querySelector('[data-testid="team"]');
    const box = table.parentElement;
    const card = table.closest('.card').getBoundingClientRect();
    return (
      box.getBoundingClientRect().right <= card.right + 1 &&
      (box.scrollWidth <= box.clientWidth ||
        /auto|scroll/.test(window.getComputedStyle(box).overflowX))
    );
  });
  await frame.page().setViewportSize({ width: 1100, height: 900 });
  record(
    scenario,
    'on a phone the team table keeps inside its card',
    contained
  );
  await security();
  record(
    scenario,
    'an owner makes someone else an owner on the Team page, and can then delete',
    madeOwner &&
      (await frame.getByTestId('last-owner').count()) === 0 &&
      (await frame.getByRole('button', { name: 'Delete account' }).count()) ===
        1
  );
  // Rosa, a member, by the demo's own sign-in: a flow before may have
  // given her a new password.
  await api(frame, '/api/demo/sign-in-as', { email: MEMBER.email });
  const memberSees = await api(frame, '/api/team');
  const memberSets = await api(frame, '/api/team/role', {
    id: lindenId,
    role: 'member',
  });
  record(
    scenario,
    'only owners change roles, and a member sees no team',
    memberSees.status === 403 && memberSets.status === 403,
    `${memberSees.status} ${memberSets.status}`
  );

  // Deleting: a fresh check, the phrase, then a signed-out page with the
  // goodbye email, and the browser told to forget the passkeys.
  await api(frame, '/api/sign-in/password', {
    email: oldEmail,
    password: reborn,
  });
  await security();
  await frame.evaluate(() => {
    window.signalsSent = [];
    if (window.PublicKeyCredential)
      window.PublicKeyCredential.signalAllAcceptedCredentials =
        async options => {
          window.signalsSent.push(options);
        };
  });
  const unconfirmed = await api(frame, '/api/account/delete', {
    confirm: 'delete my account',
  });
  record(
    scenario,
    'deleting takes a fresh check',
    unconfirmed.status === 403 && unconfirmed.body?.error?.code === 'step_up',
    String(unconfirmed.status)
  );
  await frame.getByRole('button', { name: 'Delete account' }).click();
  await stepUp(reborn);
  const deleting = dialog('Delete your account?');
  await deleting.waitFor();
  const deleteButton = deleting.getByRole('button', {
    name: 'Delete my account',
  });
  const armedBefore = await deleteButton.isEnabled();
  await deleting.getByRole('textbox').fill('delete my account');
  const armedAfter = await deleteButton.isEnabled();
  const noPhrase = await api(frame, '/api/account/delete', {
    confirm: 'delete it',
  });
  record(
    scenario,
    'deleting takes the phrase, and typing it arms the button',
    noPhrase.status === 400 && !armedBefore && armedAfter,
    String(noPhrase.status)
  );
  await deleteButton.click();
  await waitForPath(frame, u => u.pathname === '/account-deleted');
  await frame
    .getByRole('heading', { name: 'Your account is deleted' })
    .waitFor();
  record(
    scenario,
    'deleting lands on a signed-out page, with the goodbye email',
    (await frame
      .getByText(`Your ${APP_NAME} account is deleted`, { exact: true })
      .count()) === 1 && !(await emailNow())
  );
  const signals = await frame.evaluate(() => window.signalsSent);
  record(
    scenario,
    "the browser is told to forget the account's passkeys",
    signals.some(each =>
      Object.values(each).some(
        value => Array.isArray(value) && value.length === 0
      )
    ),
    JSON.stringify(signals)
  );
  const left = await inDatabase(frame, 'left', lindenId);
  record(
    scenario,
    'everything the API kept for the account is gone, and it no longer signs in',
    Object.values(left).every(count => count === 0) &&
      (await signInAnswer(frame, oldEmail, reborn)).startsWith('401'),
    JSON.stringify(left)
  );

  // An account single sign-on made: its organization manages the address.
  const ssoStatus = await ssoSignIn(frame, 'noor.haddad@ashgrove.example');
  const ssoChange = await api(frame, '/api/account/email', {
    email: address('noor'),
  });
  await security();
  record(
    scenario,
    "an account single sign-on made can't change its email",
    ssoStatus === 200 &&
      ssoChange.status === 403 &&
      ssoChange.body?.error?.code === 'organization' &&
      (await frame.getByRole('button', { name: 'Change email' }).count()) === 0,
    `${ssoStatus} ${ssoChange.status}`
  );

  // The demo accounts the page viewer offers carry each role as it is
  // now, after an owner changes one.
  await api(frame, '/api/demo/sign-in-as', { email: OWNER.email });
  const mateo = (await api(frame, '/api/team')).body?.members?.find(
    each => each.email === TWO_FACTOR.email
  );
  await api(frame, '/api/team/role', { id: mateo?.id, role: 'member' });
  const offeredRole = (
    await api(frame, '/api/demo/accounts')
  ).body?.accounts?.find(each => each.email === TWO_FACTOR.email)?.role;
  record(
    scenario,
    'the demo accounts carry each role as it is now',
    offeredRole === 'member',
    offeredRole
  );

  // A demo account deleted drops out of the demo accounts the page viewer
  // offers. Rosa's fresh check is set in the database, since a flow before
  // may have given her a new password.
  await api(frame, '/api/demo/sign-in-as', { email: MEMBER.email });
  await frame.evaluate(
    async ({ name, email }) => {
      const ask = request =>
        new Promise((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await ask(indexedDB.open(name));
      const tx = database.transaction(['users', 'sessions'], 'readwrite');
      const user = await ask(tx.objectStore('users').index('email').get(email));
      const sessions = tx.objectStore('sessions');
      for (const session of await ask(sessions.index('userId').getAll(user.id)))
        sessions.put({ ...session, steppedUpAt: Date.now() });
      await new Promise(resolve => (tx.oncomplete = resolve));
      database.close();
    },
    { name: `${APP_ID}-mock-api`, email: MEMBER.email }
  );
  const rosaGone = await api(frame, '/api/account/delete', {
    confirm: 'delete my account',
  });
  const offered = (await api(frame, '/api/demo/accounts')).body?.accounts ?? [];
  record(
    scenario,
    'a deleted demo account drops out of the demo accounts',
    rosaGone.status === 200 &&
      !offered.some(each => each.email === MEMBER.email) &&
      offered.some(each => each.email === OWNER.email),
    `${rosaGone.status} ${offered.map(each => each.email).join(', ')}`
  );
}

/** Firefox and WebKit: everything but a passkey ceremony. */
async function withoutPasskeys(scenario, { browser, app, record }) {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
  });
  const page = await context.newPage();
  const frame = page.mainFrame();
  const go = path => frame.goto(`${app}${path}`);
  await go('/');
  await frame.getByRole('heading', { name: APP_NAME }).waitFor();
  await passwordFlows(scenario, { frame, go, record });
  await context.close();
  await coverArt(scenario, { browser, app, record });
  await longAddresses(scenario, { browser, app, record });
  await personalAccounts(scenario, { browser, app, record });
  await mainLandmarks(scenario, { browser, app, record });
  await invitationNotes(scenario, { browser, app, record });
}

// The viewer on a demo with an inbox and no accounts, as a store that signs
// no one in has. The kit's mock runs, and the page is told it has none.
async function viewerWithoutAccounts(scenario, { browser, app, record }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  await context.addInitScript(() => {
    const real = window.fetch;
    window.fetch = (input, init) => {
      const path = new URL(input.url ?? String(input), location.href).pathname;
      return path === '/api/demo/accounts' && !window.accountsAreBack
        ? Promise.resolve(Response.json({ accounts: [] }))
        : real.call(window, input, init);
    };
  });
  const page = await context.newPage();
  const frame = page.mainFrame();
  const panel = page.getByRole('dialog', { name: 'Auth kit' });
  try {
    await frame.goto(`${app}/sign-up`);
    await frame.getByLabel('Name').fill('Juniper Vale');
    await frame.getByLabel('Email').fill('juniper.viewer@example.com');
    await agreeToTerms(frame);
    await frame.getByRole('button', { name: 'Continue' }).click();
    await waitForPath(frame, u => u.pathname === '/sign-up/verify');
    await page.getByRole('button', { name: /1 new message/ }).click();
    await panel.getByRole('tab', { name: /Inbox/ }).waitFor();
    const tabs = await panel.getByRole('tab').allTextContents();
    record(
      scenario,
      'lists the pages and the inbox, and no accounts',
      tabs.length === 2 && !tabs.some(name => /account/i.test(name)),
      tabs
    );
    record(
      scenario,
      'says nothing of being signed out',
      (await panel.getByText('Signed out', { exact: true }).count()) === 0
    );
    await panel.getByRole('tab', { name: /Inbox/ }).click();
    record(
      scenario,
      'the inbox shows what was sent',
      (await panel.getByTestId('viewer-message').count()) === 1
    );
    const about = /account|passkey|signs? (you )?(in|out)/i;
    const reset = panel.getByTestId('viewer-reset');
    const words = await reset.textContent({ timeout: 5000 });
    await reset.getByRole('button', { name: 'Reset the demo' }).click();
    const dialog = page.getByRole('alertdialog');
    const asked = await dialog.textContent();
    record(
      scenario,
      'the reset speaks of no account',
      !about.test(words) && !about.test(asked),
      { words, asked }
    );
    await dialog.getByRole('button', { name: 'Reset the demo' }).click();
    const empty = panel.getByTestId('inbox-empty');
    await empty.waitFor();
    record(
      scenario,
      'the reset clears the inbox, whose empty words speak of none either',
      !about.test(await empty.textContent()),
      await empty.textContent()
    );
    await page.evaluate(() => {
      window.accountsAreBack = true;
    });
    await reset.getByRole('button', { name: 'Reset the demo' }).click();
    await dialog.getByRole('button', { name: 'Reset the demo' }).click();
    await panel.getByRole('tab', { name: /Accounts/ }).waitFor();
    record(
      scenario,
      'accounts that come back leave the inbox showing',
      (await panel
        .getByRole('tab', { name: /Inbox/ })
        .getAttribute('aria-selected')) === 'true' && (await empty.isVisible())
    );
  } finally {
    await context.close();
  }
}

/** A note goes out in its writer's name alone, in every browser. */
async function invitationNotes(scenario, { browser, app, record }) {
  const context = await browser.newContext();
  const frame = (await context.newPage()).mainFrame();
  const signInAs = email => api(frame, '/api/demo/sign-in-as', { email });
  const emailTo = async email => (await lastSent(frame, email))?.text ?? '';
  const invite = async email =>
    (
      await api(frame, '/api/team/invitations', {
        email,
        role: 'member',
        note: '  Tea at ten  ',
      })
    ).body.invitation.id;
  const resend = id => api(frame, '/api/team/invitations/resend', { id });
  try {
    await frame.goto(`${app}/`);
    await frame.getByRole('heading', { name: APP_NAME }).waitFor();
    await signInAs(OWNER.email);
    const [mine, theirs] = [
      'same.sender@example.com',
      'new.sender@example.com',
    ];
    const mineId = await invite(mine);
    const theirsId = await invite(theirs);
    const sent = await emailTo(mine);
    record(scenario, 'a note goes in the email', sent.includes('“Tea at ten”'));
    const again = await resend(mineId);
    record(
      scenario,
      'and goes again when its writer sends the invitation again',
      again.status === 200 &&
        (await emailTo(mine)) !== sent &&
        (await emailTo(mine)).includes('“Tea at ten”'),
      `${again.status}`
    );
    await signInAs(TWO_FACTOR.email);
    const byOther = await resend(theirsId);
    record(
      scenario,
      'but not when someone else does',
      byOther.status === 200 &&
        (await emailTo(theirs)).startsWith('Join ') &&
        !(await emailTo(theirs)).includes('Tea at ten'),
      `${byOther.status} ${(await emailTo(theirs)).slice(0, 80)}`
    );
  } finally {
    await context.close();
  }
}

/**
 * Invitations to the team: owners and admins invite, only an owner makes an
 * owner, only an address with no account is invited, the link works once,
 * for 7 days, a revoke or a resend ends it at once, a decline tells the
 * inviter, and the account an invitation makes has the invitation's
 * address and role. An address that got an account another way keeps the
 * role it has.
 */
async function invitationFlows(scenario, { browser, app, record }) {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
  });
  const page = await context.newPage();
  const frame = page.mainFrame();
  const go = path => frame.goto(`${app}${path}`);
  const ADMIN = TWO_FACTOR;
  const TEAM = 'Harbor Team';
  const WEEK = 7 * 24 * 60 * 60 * 1000;
  const code = answer => `${answer.status} ${answer.body?.error?.code ?? ''}`;
  const signInAs = email => api(frame, '/api/demo/sign-in-as', { email });
  const signOut = () => api(frame, '/api/sign-out', {});
  const invite = (email, role) =>
    api(frame, '/api/team/invitations', { email, role });
  const tokenFor = async email => tokenOf((await lastSent(frame, email))?.link);
  const peek = token =>
    api(frame, `/api/invitation?token=${encodeURIComponent(token)}`);
  const accept = (token, more = {}) =>
    api(frame, '/api/invitation/accept', {
      token,
      name: 'Noor Haddad',
      terms: true,
      ...more,
    });
  const team = async () => (await api(frame, '/api/team')).body;
  const pending = async () =>
    (await team()).invitations.map(each => each.email);
  const heading = name => frame.getByRole('heading', { name, level: 1 });
  // The stored invitation for an address, read or changed as the mock
  // keeps it.
  const stored = (email, patch) =>
    frame.evaluate(
      async ({ name, email, patch }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const tx = database.transaction('invitations', 'readwrite');
        const store = tx.objectStore('invitations');
        const record = await ask(store.index('email').get(email));
        if (record && patch) store.put({ ...record, ...patch });
        await new Promise(resolve => (tx.oncomplete = resolve));
        database.close();
        return record ?? null;
      },
      { name: `${APP_ID}-mock-api`, email, patch }
    );
  // Sets an account's role in the store, as another owner's change would.
  const setRole = (email, role) =>
    frame.evaluate(
      async ({ name, email, role }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const tx = database.transaction('users', 'readwrite');
        const store = tx.objectStore('users');
        const user = await ask(store.index('email').get(email));
        store.put({ ...user, role });
        await new Promise(resolve => (tx.oncomplete = resolve));
        database.close();
      },
      { name: `${APP_ID}-mock-api`, email, role }
    );
  // An account exists for the address, by whether the demo can sign in as it.
  const hasAccount = async email => {
    await signOut();
    const answer = await signInAs(email);
    await signOut();
    return answer.status === 200;
  };
  try {
    await go('/');
    await frame.getByRole('heading', { name: APP_NAME }).waitFor();
    await api(frame, '/api/demo/reset', {});

    // Who may invite, and as what.
    await signInAs(MEMBER.email);
    const byMember = await invite('by.member@example.com', 'member');
    await signInAs(ADMIN.email);
    const adminOwner = await invite('admin.owner@example.com', 'owner');
    const adminAdmin = await invite('admin.admin@example.com', 'admin');
    const adminRoles = (await team()).inviteRoles;
    await signInAs(OWNER.email);
    const ownerOwner = await invite('owner.owner@example.com', 'owner');
    record(
      scenario,
      "a member can't invite anyone",
      code(byMember) === '403 forbidden' &&
        (await lastSent(frame, 'by.member@example.com')) === null,
      code(byMember)
    );
    record(
      scenario,
      'an admin invites members and admins, and only an owner invites an owner',
      code(adminOwner) === '403 role' &&
        (await lastSent(frame, 'admin.owner@example.com')) === null &&
        adminAdmin.status === 201 &&
        ownerOwner.status === 201 &&
        adminRoles.join() === 'admin,member',
      `${code(adminOwner)}, ${adminAdmin.status}, ${ownerOwner.status}, ${adminRoles}`
    );
    // An admin can't renew an invitation it couldn't have sent.
    await signInAs(ADMIN.email);
    const ownerInvite = (await team()).invitations.find(
      each => each.email === 'owner.owner@example.com'
    );
    const renewed = await api(frame, '/api/team/invitations/resend', {
      id: ownerInvite?.id,
    });
    await signInAs(OWNER.email);
    // The refused resend claimed no half-minute: the owner's goes out.
    const ownersResend = await api(frame, '/api/team/invitations/resend', {
      id: ownerInvite?.id,
    });
    record(
      scenario,
      "an admin can't resend an invitation to be an owner, and holds up nobody who can",
      code(renewed) === '403 role' && ownersResend.status === 200,
      `${code(renewed)}, ${ownersResend.status}`
    );

    // New people only: an address with an account is on the team already,
    // and one invitation an address.
    const before = await lastSent(frame, MEMBER.email);
    const existing = await invite(MEMBER.email, 'owner');
    const again = await invite('admin.admin@example.com', 'member');
    const rosa = (await team()).members.find(
      each => each.email === MEMBER.email
    );
    record(
      scenario,
      'an address on the team is not invited, and keeps its role',
      code(existing) === '409 member' &&
        rosa?.role === 'member' &&
        (await lastSent(frame, MEMBER.email))?.id === before?.id,
      `${code(existing)}, ${rosa?.role}`
    );
    record(
      scenario,
      'an address has one invitation at a time',
      code(again) === '409 invited',
      code(again)
    );

    // The Team page: the dialog sends one, the demo inbox shows its email,
    // and the page lists it as pending.
    const noor = 'noor.haddad@example.com';
    await go('/app/team');
    await heading('Team').waitFor();
    await frame.getByRole('button', { name: 'Invite someone' }).first().click();
    const inviteDialog = frame.getByRole('dialog', {
      name: `Invite someone to ${TEAM}`,
    });
    await inviteDialog.waitFor();
    const offered = await inviteDialog.getByRole('radio').count();
    await inviteDialog.getByLabel('Email').fill(MEMBER.email);
    await inviteDialog.getByRole('button', { name: 'Send invitation' }).click();
    await inviteDialog.getByTestId('error').waitFor();
    record(
      scenario,
      'the invite dialog says an address is already on the team',
      /already on the team/.test(
        await inviteDialog.getByTestId('error').textContent()
      ) && offered === 3,
      `${offered} roles offered`
    );
    await inviteDialog.getByLabel('Email').fill(noor);
    await inviteDialog.getByRole('button', { name: 'Send invitation' }).click();
    const sentDialog = frame.getByRole('dialog', { name: 'Invitation sent' });
    await sentDialog.waitFor();
    const emailed = await sentDialog.getByTestId('demo-inbox').textContent();
    await sentDialog.getByRole('button', { name: 'Done' }).click();
    await sentDialog.waitFor({ state: 'hidden' });
    const listed = await frame.getByTestId('invitations').textContent();
    const noorRecord = await stored(noor);
    record(
      scenario,
      'the Team page sends an invitation, shows its email and lists it',
      emailed.includes(`invited you to ${TEAM} on ${APP_NAME}`) &&
        listed.includes(noor) &&
        listed.includes('Invited by Casey Miller'),
      listed
    );
    record(
      scenario,
      'an invitation lasts 7 days, and the store keeps only its link’s hash',
      Math.abs(noorRecord.expiresAt - noorRecord.sentAt - WEEK) < 1000 &&
        Math.abs(noorRecord.sentAt - Date.now()) < 60000 &&
        !JSON.stringify(noorRecord).includes(await tokenFor(noor)),
      `${(noorRecord.expiresAt - noorRecord.sentAt) / WEEK} weeks`
    );
    // An admin's dialog offers no owner.
    await signInAs(ADMIN.email);
    await go('/app/team');
    await heading('Team').waitFor();
    await frame.getByRole('button', { name: 'Invite someone' }).first().click();
    await inviteDialog.waitFor();
    const adminOffered = await inviteDialog
      .getByRole('radio')
      .evaluateAll(radios => radios.map(radio => radio.value));
    record(
      scenario,
      "an admin's invite dialog offers member and admin",
      adminOffered.join() === 'member,admin',
      adminOffered.join()
    );
    await inviteDialog.getByRole('button', { name: 'Cancel' }).click();
    const button = (what, email) =>
      frame
        .getByRole('button', { name: `${what} the invitation for ${email}` })
        .count();
    const adminButtons = [
      await button('Resend', 'owner.owner@example.com'),
      await button('Revoke', 'owner.owner@example.com'),
      await button('Resend', noor),
    ];
    record(
      scenario,
      'an admin is offered no resend of an invitation to be an owner',
      adminButtons.join() === '0,1,1',
      adminButtons.join()
    );

    // The link, opened by whoever is signed in: it's for someone else,
    // and can't be accepted until they sign out.
    const noorToken = await tokenFor(noor);
    const whileSignedIn = await accept(noorToken);
    await go(`/invitation?token=${encodeURIComponent(noorToken)}`);
    await heading('This invitation is for someone else').waitFor();
    record(
      scenario,
      'signed in as another account, the invitation is not theirs to accept',
      code(whileSignedIn) === '409 signed_in',
      code(whileSignedIn)
    );
    await frame.getByRole('button', { name: 'Sign out and continue' }).click();
    await heading(`Join ${TEAM} on ${APP_NAME}`).waitFor();
    const tile = await frame.getByTestId('invitation').textContent();
    record(
      scenario,
      'signed out, the link shows the team, the address and the role',
      tile.includes(TEAM) &&
        tile.includes(`For ${noor}`) &&
        tile.includes('Member') &&
        (await api(frame, '/api/session')).body.user === null,
      tile
    );

    // Tied to its address: whatever the request says, the sign-up it
    // starts is for the invited address, already verified.
    const smuggled = await accept(noorToken, {
      email: 'someone.else@example.com',
      role: 'owner',
    });
    const started = (await api(frame, '/api/sign-up')).body;
    record(
      scenario,
      'accepting starts a sign-up for the invited address and no other',
      smuggled.status === 200 &&
        started.email === noor &&
        started.verified === true &&
        started.invitation?.role === 'member',
      JSON.stringify(started)
    );
    const unnamed = await accept(noorToken, { name: ' ' });
    const noTerms = await accept(noorToken, { terms: false });
    record(
      scenario,
      'accepting takes a name and the terms',
      code(unnamed) === '400 name' && code(noTerms) === '400 terms',
      `${code(unnamed)}, ${code(noTerms)}`
    );

    // Accepting on the page: a name and the terms, then a password, with
    // no emailed code, and the new account is on the team as invited.
    await go(`/invitation?token=${encodeURIComponent(noorToken)}`);
    await heading(`Join ${TEAM} on ${APP_NAME}`).waitFor();
    await frame.getByLabel('Your name').fill('Noor Haddad');
    await agreeToTerms(frame);
    await frame.getByRole('button', { name: 'Accept and continue' }).click();
    await waitForPath(frame, u => u.pathname === '/sign-up/finish');
    const joining = await frame.getByTestId('joining').textContent();
    await frame.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await frame.getByTestId('sign-up-password').click();
    await waitForPath(frame, u => u.pathname === '/invitation/joined');
    await heading(`You've joined ${TEAM}`).waitFor();
    const names = await frame
      .getByText('Casey Miller can see you on the team')
      .count();
    const joined = (await api(frame, '/api/session')).body.user;
    const mail = await frame.evaluate(
      async email =>
        (
          await fetch(`/api/demo/outbox?to=${encodeURIComponent(email)}`).then(
            response => response.json()
          )
        ).messages,
      noor
    );
    record(
      scenario,
      'the page after joining names whoever sent the invitation',
      names === 1
    );
    record(
      scenario,
      'an accepted invitation makes the account, with its address and role',
      joined?.email === noor &&
        joined?.role === 'member' &&
        joined?.name === 'Noor Haddad' &&
        joining.includes(`Joining ${TEAM} as a member`),
      JSON.stringify(joined)
    );
    record(
      scenario,
      'an invited sign-up is emailed no code',
      mail.length === 1 && mail.every(message => !message.code),
      `${mail.length} message(s)`
    );

    // Single use: the link is spent with the account.
    const usedPeek = await peek(noorToken);
    await signOut();
    const usedAccept = await accept(noorToken);
    await go(`/invitation?token=${encodeURIComponent(noorToken)}`);
    await heading("This invitation can't be used").waitFor();
    await signInAs(OWNER.email);
    record(
      scenario,
      'an invitation works once',
      code(usedPeek) === '404 invitation' &&
        code(usedAccept) === '404 invitation' &&
        !(await pending()).includes(noor),
      `${code(usedPeek)}, ${code(usedAccept)}`
    );

    // Revoke, from the page: the link stops at once, and so does a sign-up
    // it had already started.
    const revoked = 'revoked.soon@example.com';
    await invite(revoked, 'member');
    const revokedToken = await tokenFor(revoked);
    await signOut();
    const startedFirst = await accept(revokedToken);
    await signInAs(OWNER.email);
    await go('/app/team');
    await heading('Team').waitFor();
    await frame
      .getByRole('button', { name: `Revoke the invitation for ${revoked}` })
      .click();
    await frame.getByTestId('notice').filter({ hasText: 'revoked' }).waitFor();
    const afterRevoke = await peek(revokedToken);
    await signOut();
    const finishRevoked = await api(frame, '/api/sign-up/password', {
      password: PASSWORD,
    });
    record(
      scenario,
      'a revoked invitation stops working at once',
      startedFirst.status === 200 &&
        code(afterRevoke) === '404 invitation' &&
        code(finishRevoked) === '409 invitation' &&
        !(await hasAccount(revoked)),
      `${code(afterRevoke)}, ${code(finishRevoked)}`
    );

    // Resend: a new link, and the old one ends.
    await signInAs(OWNER.email);
    const resent = 'sent.twice@example.com';
    const first = (await invite(resent, 'member')).body.invitation;
    const firstToken = await tokenFor(resent);
    const resend = () =>
      api(frame, '/api/team/invitations/resend', { id: first.id });
    const second = await resend();
    const secondToken = await tokenFor(resent);
    const tooSoon = await resend();
    record(
      scenario,
      'resending sends a new link and ends the old one',
      second.status === 200 &&
        secondToken !== firstToken &&
        code(await peek(firstToken)) === '404 invitation' &&
        (await peek(secondToken)).status === 200,
      `${second.status}`
    );
    record(
      scenario,
      'an invitation is sent again at most once a half-minute',
      code(tooSoon) === '429 wait' && (await tokenFor(resent)) === secondToken,
      code(tooSoon)
    );

    // Expiry: past its week the link is dead, a sign-up it started makes
    // no account, the team stops listing it, and the address can be
    // invited again.
    const late = 'too.late@example.com';
    await invite(late, 'member');
    const lateToken = await tokenFor(late);
    await signOut();
    const lateStarted = await accept(lateToken);
    await stored(late, { expiresAt: Date.now() - 1000 });
    const latePeek = await peek(lateToken);
    const lateAccept = await accept(lateToken);
    const lateFinish = await api(frame, '/api/sign-up/password', {
      password: PASSWORD,
    });
    const lateAccount = await hasAccount(late);
    await signInAs(OWNER.email);
    const lateListed = (await pending()).includes(late);
    const lateAgain = await invite(late, 'member');
    record(
      scenario,
      'an invitation past its 7 days can’t be used',
      lateStarted.status === 200 &&
        code(latePeek) === '404 invitation' &&
        code(lateAccept) === '404 invitation' &&
        code(lateFinish) === '409 invitation' &&
        !lateAccount,
      `${code(latePeek)}, ${code(lateAccept)}, ${code(lateFinish)}`
    );
    record(
      scenario,
      'an expired invitation leaves the list, and its address can be invited again',
      !lateListed && lateAgain.status === 201,
      `${lateListed}, ${lateAgain.status}`
    );

    // Decline, on the page: the link is spent, no account is made, and
    // the inviter is told.
    const shy = 'no.thanks@example.com';
    await invite(shy, 'member');
    const shyToken = await tokenFor(shy);
    await signOut();
    await go(`/invitation?token=${encodeURIComponent(shyToken)}`);
    await heading(`Join ${TEAM} on ${APP_NAME}`).waitFor();
    await frame.getByRole('button', { name: 'Decline' }).click();
    await heading('Invitation declined').waitFor();
    const told = await lastSent(frame, OWNER.email);
    record(
      scenario,
      'declining spends the link, makes no account and emails the inviter',
      code(await peek(shyToken)) === '404 invitation' &&
        told?.subject === `${shy} declined your invitation` &&
        !(await hasAccount(shy)),
      told?.subject
    );

    // An address that got an account another way keeps the role it has:
    // the invitation can't be accepted, and stops being pending.
    const solo = 'signed.up.alone@example.com';
    await signInAs(OWNER.email);
    await invite(solo, 'member');
    const soloToken = await tokenFor(solo);
    await signOut();
    await api(frame, '/api/sign-up', {
      name: 'Solo Signer',
      email: solo,
      terms: true,
    });
    await api(frame, '/api/sign-up/verify', {
      code: (await lastSent(frame, solo)).code,
    });
    await api(frame, '/api/sign-up/password', { password: PASSWORD });
    const soloRole = (await api(frame, '/api/session')).body.user?.role;
    await signOut();
    const soloPeek = await peek(soloToken);
    const soloAccept = await accept(soloToken);
    await go(`/invitation?token=${encodeURIComponent(soloToken)}`);
    await heading(`You're already on ${TEAM}`).waitFor();
    await signInAs(solo);
    const soloAfter = (await api(frame, '/api/session')).body.user?.role;
    await signInAs(OWNER.email);
    record(
      scenario,
      'an invitation never changes the role of an address that has an account',
      soloRole === 'owner' &&
        soloPeek.body?.hasAccount === true &&
        code(soloAccept) === '409 member' &&
        soloAfter === 'owner',
      `${soloRole} -> ${soloAfter}, ${code(soloAccept)}`
    );
    // It stays on the team page, marked, so it can still be revoked.
    const soloListed = (await team()).invitations.find(
      each => each.email === solo
    );
    const soloRevoke = await api(frame, '/api/team/invitations/revoke', {
      id: soloListed?.id,
    });
    record(
      scenario,
      'an invitation whose address got an account is listed as such, and can be revoked',
      soloListed?.hasAccount === true &&
        soloRevoke.status === 200 &&
        code(await peek(soloToken)) === '404 invitation',
      `${soloListed?.hasAccount}, ${soloRevoke.status}`
    );

    // An invitation stands only while whoever sent it could still send it:
    // an admin's, once the admin is a member, opens nothing, finishes no
    // sign-up it started, and leaves the list.
    const vouched = 'vouched.for@example.com';
    await signInAs(ADMIN.email);
    await invite(vouched, 'admin');
    const vouchedToken = await tokenFor(vouched);
    await signOut();
    const vouchedStarted = await accept(vouchedToken);
    await setRole(ADMIN.email, 'member');
    const vouchedPeek = await peek(vouchedToken);
    const vouchedFinish = await api(frame, '/api/sign-up/password', {
      password: PASSWORD,
    });
    const vouchedAccount = await hasAccount(vouched);
    await signInAs(OWNER.email);
    const vouchedListed = (await pending()).includes(vouched);
    await setRole(ADMIN.email, 'admin');
    record(
      scenario,
      'an invitation stops working once its sender can no longer invite',
      vouchedStarted.status === 200 &&
        code(vouchedPeek) === '404 invitation' &&
        code(vouchedFinish) === '409 invitation' &&
        !vouchedAccount &&
        !vouchedListed,
      `${code(vouchedPeek)}, ${code(vouchedFinish)}, ${vouchedListed}`
    );
  } finally {
    await context.close();
  }
  await invitationNotes(scenario, { browser, app, record });
}

/**
 * Taking someone off the team: only an owner may, never themselves; the
 * account goes with its sessions and the invitations it sent; and the removed
 * person's next request, or the page they left open, lands on a sign-in page
 * that says why.
 */
async function removalFlows(scenario, { browser, app, record }) {
  for (const serviceWorkers of ['allow', 'block'])
    await removal(scenario, { browser, app, record, serviceWorkers });
}

async function removal(scenario, { browser, app, record, serviceWorkers }) {
  const how = serviceWorkers === 'allow' ? '' : ' (no service worker)';
  const check = (step, ok, detail) =>
    record(scenario, `${step}${how}`, ok, detail);
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
    serviceWorkers,
  });
  const page = await context.newPage();
  const code = answer => `${answer.status} ${answer.body?.error?.code ?? ''}`;
  const signInAs = email => api(page, '/api/demo/sign-in-as', { email });
  const team = async () => (await api(page, '/api/team')).body;
  const remove = id => api(page, '/api/team/remove', { id });
  const idOf = async email =>
    (await team()).members.find(each => each.email === email)?.id;
  const names = async () => (await team()).members.map(each => each.email);
  // msw keeps the mocked cookies in localStorage. Putting back what it held
  // while someone was signed in makes this browser theirs again. It writes
  // them a moment after the answer, so the sign-in waits for that.
  const COOKIES = '__msw-cookie-store__';
  const cookies = where =>
    where.evaluate(key => window.localStorage.getItem(key), COOKIES);
  const signInKeeping = async email => {
    const before = await cookies(page);
    await signInAs(email);
    await page.waitForFunction(
      ([key, before]) => window.localStorage.getItem(key) !== before,
      [COOKIES, before]
    );
    return cookies(page);
  };
  const putBack = (where, kept) =>
    where.evaluate(
      ([key, kept]) => window.localStorage.setItem(key, kept),
      [COOKIES, kept]
    );
  const home = async where => {
    await where.goto(`${app}/`);
    await where.getByRole('heading', { name: APP_NAME }).waitFor();
  };
  // What the account still has in the stores that name it.
  const traces = id =>
    page.evaluate(
      async ({ name, id }) => {
        const ask = request =>
          new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
        const database = await ask(indexedDB.open(name));
        const left = [];
        for (const store of [
          'users',
          'credentials',
          'sessions',
          'events',
          'tokens',
          'challenges',
          'invitations',
        ]) {
          const rows = await ask(
            database.transaction(store).objectStore(store).getAll()
          );
          if (
            rows.some(
              row =>
                row.userId === id ||
                row.invitedBy === id ||
                (store === 'users' && row.id === id)
            )
          )
            left.push(store);
        }
        database.close();
        return left;
      },
      { name: `${APP_ID}-mock-api`, id }
    );
  const removedPage = async where => {
    await waitForPath(where, u => u.pathname === '/sign-in', 30000);
    const notice = where.getByTestId('notice');
    await notice.waitFor({ timeout: 10000 }).catch(() => {});
    return {
      at: new URL(where.url()).search,
      says: (await notice.count()) ? await notice.innerText() : '',
    };
  };
  const toldWhy = ({ at, says }) =>
    at === '?removed=1' &&
    says.includes("You're no longer on Harbor Team") &&
    says.includes('An owner removed you');
  try {
    await home(page);
    await api(page, '/api/demo/reset', {});

    // Who may.
    await signInAs(OWNER.email);
    const owner = await idOf(OWNER.email);
    const admin = await idOf(TWO_FACTOR.email);
    const member = await idOf(MEMBER.email);
    const self = await remove(owner);
    const nobody = await remove('no-such-account');
    await signInAs(TWO_FACTOR.email);
    const byAdmin = await remove(member);
    await signInAs(MEMBER.email);
    const byMember = await remove(admin);
    await api(page, '/api/sign-out', {});
    const byStranger = await remove(member);
    await signInAs(OWNER.email);
    const whole = await names();
    check(
      'only an owner removes someone, and never themselves',
      code(self) === '400 self' &&
        code(nobody) === '404 no_member' &&
        code(byAdmin) === '403 forbidden' &&
        code(byMember) === '403 forbidden' &&
        byStranger.status === 401 &&
        [owner, admin, member].every(Boolean) &&
        [OWNER, TWO_FACTOR, MEMBER].every(each => whole.includes(each.email)),
      [self, nobody, byAdmin, byMember, byStranger].map(code).join(', ')
    );

    // The admin signs in and invites someone, then the owner removes them
    // on the Team page.
    const guest = 'admins.guest@example.com';
    const adminsBrowser = await signInKeeping(TWO_FACTOR.email);
    await api(page, '/api/team/invitations', { email: guest, role: 'member' });
    const token = tokenOf((await lastSent(page, guest))?.link);
    const peek = () =>
      api(page, `/api/invitation?token=${encodeURIComponent(token)}`);
    const open = await peek();
    await signInAs(OWNER.email);
    await page.goto(`${app}/app/team`);
    const table = page.getByTestId('team');
    await table.waitFor();
    const own = await table
      .getByRole('row', { name: new RegExp(OWNER.email) })
      .getByRole('button', { name: /^Remove/ })
      .count();
    const button = table.getByRole('button', { name: 'Remove Mateo Ferreira' });
    const dialog = page.getByRole('alertdialog');
    await button.click();
    await dialog.waitFor();
    const asks = await dialog.innerText();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await dialog.waitFor({ state: 'detached' });
    const kept = (await names()).includes(TWO_FACTOR.email);
    const back = await button.evaluate(el => el === document.activeElement);
    check(
      'the page asks first, and Cancel removes nobody and gives focus back',
      own === 0 &&
        asks.includes('Remove Mateo Ferreira?') &&
        asks.includes('invitations they sent') &&
        kept &&
        back,
      `own ${own}, kept ${kept}, focus back ${back}`
    );
    await button.click();
    await dialog.getByRole('button', { name: 'Remove from the team' }).click();
    await page
      .getByTestId('notice')
      .filter({ hasText: 'Mateo Ferreira is off the team.' })
      .waitFor();
    await dialog.waitFor({ state: 'detached' });
    await page.waitForTimeout(300);
    const focus = await page.evaluate(() =>
      document.activeElement?.textContent?.trim()
    );
    check(
      'removing someone takes their row away, says so, and leaves focus on the list',
      (await button.count()) === 0 && focus === 'Members',
      `focus on ${focus}`
    );
    const left = await traces(admin);
    const closed = await peek();
    const listed = (await team()).invitations.some(
      each => each.email === guest
    );
    check(
      'the account goes with all it had, and the invitations it sent stop working',
      open.status === 200 &&
        code(closed) === '404 invitation' &&
        !listed &&
        left.length === 0,
      `${open.status} -> ${code(closed)}, left in: ${left.join(', ') || 'none'}`
    );
    const mail = await lastSent(page, TWO_FACTOR.email);
    check(
      'they get an email that says so',
      mail?.subject === "You're no longer on Harbor Team",
      mail?.subject
    );
    await putBack(page, adminsBrowser);
    await home(page);
    const session = (await api(page, '/api/session')).body;
    const idle = (await api(page, '/api/session/idle')).body;
    await page.goto(`${app}/app/account/security`);
    const told = await removedPage(page);
    check(
      "a removed person's next request lands on a sign-in page that says why",
      session.user === null &&
        session.removed === true &&
        idle.idleMs === 0 &&
        idle.removed === true &&
        toldWhy(told),
      `${session.removed}, ${idle.removed}, ${told.at}`
    );
    // An ordinary sign-out says nothing of the kind.
    await signInAs(OWNER.email);
    await api(page, '/api/sign-out', {});
    await page.goto(`${app}/app`);
    await waitForPath(page, u => u.pathname === '/sign-in');
    await page.getByLabel('Password', { exact: true }).waitFor();
    check(
      'someone who only signed out is told nothing about the team',
      (await page.getByTestId('notice').count()) === 0 &&
        !page.url().includes('removed')
    );

    // A page they left open finds out by itself, at its next look at the
    // session.
    await passwordSignIn(
      page,
      path => page.goto(`${app}${path}`),
      MEMBER,
      '/sign-in?idle-seconds=10'
    );
    await waitForPath(page, u => u.pathname === '/app');
    const membersBrowser = await cookies(page);
    const other = await context.newPage();
    await home(other);
    await api(other, '/api/demo/sign-in-as', { email: OWNER.email });
    const gone = await api(other, '/api/team/remove', { id: member });
    await putBack(other, membersBrowser);
    const alone = await removedPage(page);
    check(
      'a page left open goes to sign-in by itself, and says why',
      gone.status === 200 && toldWhy(alone),
      `${gone.status}, ${alone.at}`
    );
    await other.close();

    // On a phone the dialog fits, and so does the notice.
    await api(page, '/api/demo/reset', {});
    await signInAs(OWNER.email);
    const tight = [];
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`${app}/app/team`);
      await page.getByRole('button', { name: 'Remove Rosa Lindqvist' }).click();
      await dialog.waitFor();
      for (const name of ['Cancel', 'Remove from the team']) {
        const box = await dialog.getByRole('button', { name }).boundingBox();
        if (box.x < 0 || box.x + box.width > width)
          tight.push(`${name} at ${width}`);
      }
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth
      );
      if (wide > width) tight.push(`${wide}px page at ${width}`);
    }
    check('the dialog fits a phone', tight.length === 0, tight.join(', '));
  } finally {
    await context.close();
  }
}

/** The page viewer over the kit: the demo accounts, the inbox, the reset. */
async function pageViewer(scenario, { browser, app, record }) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  const frame = page.mainFrame();
  const go = path => frame.goto(`${app}${path}`);
  const button = page.getByRole('button', { name: /^Pages and demo tools/ });
  const panel = page.getByRole('dialog', { name: 'Auth kit' });
  const signedInAs = name =>
    panel.getByText(`Signed in as ${name}`, { exact: true });
  try {
    await go('/sign-in');
    // The kit sets its scheme itself, not through the color-scheme store, so
    // the viewer offers no switch and reads the scheme off the page.
    // The button's color once the page has the scheme: light on a dark page.
    const lightOn = async scheme => {
      await page.evaluate(
        value => document.documentElement.setAttribute('data-theme', value),
        scheme
      );
      const want = scheme === 'dark';
      for (let tries = 0; tries < 20; tries++) {
        const light = /\bis-light\b/.test(
          (await button.getAttribute('class')) ?? ''
        );
        if (light === want) return light;
        await page.waitForTimeout(100);
      }
      return !want;
    };
    record(
      scenario,
      'the button reads the scheme off the page: light on a dark one, dark on a light one',
      (await lightOn('dark')) && !(await lightOn('light'))
    );
    await button.click();
    await panel.getByText('Light and dark are up to this template').waitFor();
    record(
      scenario,
      'offers no scheme switch to a page that sets its own',
      (await panel.getByRole('radio').count()) === 0 &&
        (await panel
          .getByText('Light and dark are up to this template')
          .count()) === 1
    );
    await panel.getByRole('tab', { name: /Accounts/ }).click();
    const mateo = panel
      .getByTestId('viewer-account')
      .filter({ hasText: TWO_FACTOR.email });
    record(
      scenario,
      'gives the two-factor account its recovery code to copy, and no other',
      (await mateo
        .getByText(TWO_FACTOR.recoveryCode, { exact: true })
        .count()) === 1 &&
        (await panel
          .getByRole('button', { name: 'Copy the recovery code' })
          .count()) === 1
    );

    // A recovery code is offered only while it works: once Mateo signs in
    // with it, his card stops showing it.
    await panel.getByRole('button', { name: 'Close' }).click();
    await passwordSignIn(frame, go, TWO_FACTOR);
    await waitForPath(frame, u => u.pathname === '/sign-in/two-factor');
    await chooseFactor(frame, 'Recovery code');
    await frame
      .getByRole('textbox', { name: 'Recovery code' })
      .fill(TWO_FACTOR.recoveryCode);
    await frame.getByRole('button', { name: 'Verify' }).click();
    await waitForPath(frame, u => u.pathname === '/app');
    await button.click();
    await panel.getByRole('tab', { name: /Accounts/ }).click();
    await signedInAs('Mateo Ferreira').waitFor();
    record(
      scenario,
      'stops offering a recovery code once it has been used',
      (await mateo
        .getByText(TWO_FACTOR.recoveryCode, { exact: true })
        .count()) === 0 &&
        (await panel
          .getByRole('button', { name: 'Copy the recovery code' })
          .count()) === 0
    );

    await mateo.getByRole('button', { name: 'Sign out' }).click();
    await panel.getByText('Signed out', { exact: true }).waitFor();
    await waitForPath(frame, u => u.pathname === '/sign-in');

    // So is a password: once Rosa changes hers, her card says so in its
    // place. A fresh check with her password comes first, as the security
    // center asks before a new one.
    const rosa = panel
      .getByTestId('viewer-account')
      .filter({ hasText: MEMBER.email });
    await rosa.getByRole('button', { name: 'Sign in as Rosa' }).click();
    await waitForPath(frame, u => u.pathname === '/app');
    await signedInAs('Rosa Lindqvist').waitFor();
    const changed = await page.evaluate(async current => {
      const post = (path, body) =>
        fetch(path, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }).then(response => response.status);
      const checked = await post('/api/account/step-up', {
        method: 'password',
        password: current,
      });
      return checked === 200
        ? post('/api/account/password', { password: 'harbor-lantern-cedar-93' })
        : checked;
    }, MEMBER.password);
    await go('/app');
    await button.click();
    await panel.getByRole('tab', { name: /Accounts/ }).click();
    await signedInAs('Rosa Lindqvist').waitFor();
    await rosa
      .getByTestId('viewer-password-gone')
      .waitFor({ timeout: 5000 })
      .catch(() => {});
    record(
      scenario,
      'stops offering a password once the demo has changed it',
      changed === 200 &&
        (await rosa.getByText(MEMBER.password, { exact: true }).count()) ===
          0 &&
        (await rosa.getByTestId('viewer-password-gone').count()) === 1,
      { changed }
    );
    await rosa.getByRole('button', { name: 'Sign out' }).click();
    await panel.getByText('Signed out', { exact: true }).waitFor();
    await waitForPath(frame, u => u.pathname === '/sign-in');

    await panel.getByRole('button', { name: 'Sign in as Casey' }).click();
    await waitForPath(frame, u => u.pathname === '/app');
    await signedInAs('Casey Miller').waitFor();
    record(
      scenario,
      'signs in as a demo account, and the guard moves on to the app',
      (await frame.getByTestId('account').textContent()).includes(OWNER.email)
    );

    await panel.getByRole('tab', { name: /Pages/ }).click();
    const pages = panel.getByRole('navigation', { name: 'Pages' });
    record(
      scenario,
      'marks the page open, read from the router',
      (await pages.locator('[aria-current="page"]').textContent()).includes(
        'Dashboard'
      )
    );
    record(
      scenario,
      'shows no lock once signed in',
      (await pages.getByLabel('Sign in to open it').count()) === 0
    );
    const source = (await panel.getByTestId('source').textContent()).trim();
    record(
      scenario,
      "names the file the page's component comes from",
      source === 'src/Dashboard.tsx',
      source
    );

    await panel.getByRole('tab', { name: /Accounts/ }).click();
    await panel.getByRole('button', { name: 'Sign out' }).click();
    await panel.getByText('Signed out', { exact: true }).waitFor();
    const out = await waitForPath(frame, u => u.pathname === '/sign-in');
    record(
      scenario,
      'signs out, and the guard sends the page to sign in',
      out.pathname === '/sign-in',
      out.pathname
    );
    await panel.getByRole('tab', { name: /Pages/ }).click();
    // Every page under /app, the account pages among them, and no other.
    const appPages = pages.getByRole('link').filter({ hasText: /\/app\b/ });
    const locked = await pages.getByLabel('Sign in to open it').count();
    const underApp = await appPages.count();
    record(
      scenario,
      'locks the pages behind sign-in once signed out',
      underApp > 0 &&
        locked === underApp &&
        (await appPages.getByLabel('Sign in to open it').count()) === underApp,
      { locked, underApp }
    );

    // Sign up, so the mock sends a code, and read it from the inbox. What
    // the mock sent before (the notice of Rosa's new password among it) is
    // seen first, so the code is the one new message.
    await panel.getByRole('tab', { name: /Inbox/ }).click();
    await page
      .getByRole('button', { name: /^Pages and demo tools$/ })
      .waitFor();
    await panel.getByRole('button', { name: 'Close' }).click();
    await go('/sign-up');
    await frame.getByLabel('Name').fill('Juniper Vale');
    await frame.getByLabel('Email').fill('juniper.viewer@example.com');
    await agreeToTerms(frame);
    await frame.getByRole('button', { name: 'Continue' }).click();
    await waitForPath(frame, u => u.pathname === '/sign-up/verify');
    const sent = (await frame.getByTestId('demo-code').textContent()).trim();
    await page.getByRole('button', { name: /1 new message/ }).waitFor();
    record(scenario, "the button counts the message it hasn't shown", true);
    await button.click();
    await panel.getByRole('tab', { name: /Inbox/ }).click();
    const shown = (await panel.getByTestId('viewer-code').textContent()).trim();
    record(scenario, 'the inbox shows the code the mock sent', shown === sent, {
      sent,
      shown,
    });
    await page
      .getByRole('button', { name: /^Pages and demo tools$/ })
      .waitFor();
    record(scenario, 'and the count goes once the inbox is open', true);

    // A mock that stumbles: every demo read fails while the page moves, and
    // the viewer keeps what it showed rather than emptying the inbox or
    // dropping the accounts.
    const cards = panel.getByTestId('viewer-account');
    await panel.getByRole('tab', { name: /Accounts/ }).click();
    const cardsBefore = await cards.allTextContents();
    await panel.getByRole('tab', { name: /Inbox/ }).click();
    await page.evaluate(() => {
      const real = window.fetch;
      window.__failedReads = 0;
      window.__realFetch = real;
      window.fetch = (input, init) => {
        const path = new URL(String(input), location.href).pathname;
        if (/^\/api\/(demo\/(accounts|outbox)|session)$/.test(path)) {
          window.__failedReads++;
          return Promise.resolve(new Response('', { status: 503 }));
        }
        return real(input, init);
      };
    });
    await panel.getByRole('tab', { name: /Pages/ }).click();
    await pages.getByRole('link', { name: /Home/ }).click();
    await waitForPath(frame, u => u.pathname === '/');
    await page.waitForFunction(() => window.__failedReads >= 3);
    await page.waitForTimeout(200);
    const inbox = panel.getByRole('tab', { name: /Inbox/ });
    const accounts = panel.getByRole('tab', { name: /Accounts/ });
    if ((await inbox.count()) === 1) await inbox.click();
    record(
      scenario,
      'keeps the inbox when a read of it fails',
      (await panel.getByTestId('viewer-code').count()) === 1
    );
    if ((await accounts.count()) === 1) await accounts.click();
    const kept = await cards.allTextContents();
    record(
      scenario,
      'keeps the accounts when a read of them fails',
      cardsBefore.length > 0 &&
        kept.length === cardsBefore.length &&
        kept.every((text, i) => text === cardsBefore[i]),
      { before: cardsBefore.length, kept: kept.length }
    );
    await page.evaluate(() => {
      window.fetch = window.__realFetch;
    });

    await panel.getByRole('tab', { name: /Accounts/ }).click();
    await panel.getByRole('button', { name: 'Reset the demo' }).click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Reset the demo' })
      .click();
    await panel.getByRole('tab', { name: /Inbox/ }).click();
    await panel.getByText('Nothing sent yet').waitFor();
    record(scenario, 'the reset clears the inbox', true);
  } finally {
    await context.close();
  }
}
