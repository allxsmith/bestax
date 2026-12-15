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
 * `page-viewer` runs the page viewer over the kit, in Chromium: signing in
 * and out as a demo account from it, the page list following the session,
 * the inbox showing the code the mock sent, and the reset.
 *
 * The runner hands in Playwright and the build, so this file imports only
 * Node's own modules.
 */
/* global document */
import { existsSync, statSync } from 'node:fs';
import { join, normalize, sep } from 'node:path';

const APP_NAME = 'Larkspur';
const PASSWORD = 'correct horse battery 9';
const OWNER = {
  email: 'avery.okonjo@example.com',
  password: 'lantern-harbor-42',
};
const MEMBER = {
  email: 'rosa.lindqvist@example.com',
  password: 'quiet-meadow-17',
};
// Where the framed scenarios load the app. Both answer from the build, never
// the network: Playwright fulfils every request to them.
const FRAMED_APP = 'https://preview.webcontainer.example';
const STACKBLITZ = 'https://stackblitz.com';
const UNLISTED = 'https://elsewhere.example';

export const SCENARIOS = [
  'top',
  'no-sw',
  'stackblitz',
  'unlisted-top',
  'firefox',
  'webkit',
  'page-viewer',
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
  if (scenarios.includes('page-viewer')) {
    const browser = await playwright.chromium.launch();
    try {
      await guarded(record, 'page-viewer', () =>
        pageViewer('page-viewer', { browser, app, record })
      );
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

async function errorText(frame) {
  const error = frame.getByTestId('error');
  return (await error.count()) ? (await error.textContent()).trim() : '';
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

  await passwordFlows(scenario, { frame, go, record });
  await context.close();
}

/** The flows with no passkey in them, in any browser. */
async function passwordFlows(scenario, { frame, go, record }) {
  // A demo account with a password, and a role that a page refuses.
  await go('/sign-in');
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

  // The error pages.
  await go('/no-such-page');
  await frame.getByRole('heading', { name: 'Page not found' }).waitFor();
  record(scenario, 'an unknown address gets the 404 page', true);
  await go('/errors/401');
  await frame.getByRole('heading', { name: 'Sign in to continue' }).waitFor();
  record(scenario, 'the 401 page opens', true);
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
    await button.click();
    await panel.getByRole('tab', { name: /Accounts/ }).click();
    await panel.getByRole('button', { name: 'Sign in as Avery' }).click();
    await waitForPath(frame, u => u.pathname === '/app');
    await signedInAs('Avery Okonjo').waitFor();
    record(
      scenario,
      'signs in as a demo account, and the guard moves on to the app',
      (await frame.getByTestId('account').textContent()).trim() === OWNER.email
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
    await waitForPath(frame, u => u.pathname === '/sign-in');
    record(
      scenario,
      'signs out, and the guard sends the page to sign in',
      true
    );
    await panel.getByRole('tab', { name: /Pages/ }).click();
    record(
      scenario,
      'locks the pages behind sign-in once signed out',
      (await pages.getByLabel('Sign in to open it').count()) === 2
    );

    // Sign up, so the mock sends a code, and read it from the inbox.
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
