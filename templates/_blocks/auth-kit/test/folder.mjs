/**
 * The auth kit served from a folder of a host, `/one/`, with a second copy at
 * `/two/`, as the gallery's live demos are to share one address: the
 * `folder` scenario of browser.mjs, in Chromium.
 *
 * Both are the same project, so without the names the demos' build gives what
 * each keeps (scripts/lib/demo-storage.mjs), the two would be one app.
 */
/* global indexedDB, window */
import { generateKeyPairSync, randomBytes } from 'node:crypto';

const OWNER = { email: 'demo@example.com', password: 'demo1234' };

const pathOf = page => {
  const { pathname, search } = new URL(page.url());
  return pathname + search;
};

/** Waits for the page's address to be `path`, and gives the one it has. */
async function arriveAt(page, path) {
  await page
    .waitForURL(url => url.pathname + url.search === path, { timeout: 15000 })
    .catch(() => {});
  return pathOf(page);
}

const post = (page, path, body = {}) =>
  page.evaluate(
    async ([path, body]) => {
      const answer = await fetch(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      return answer.json();
    },
    [path, body]
  );

const get = (page, path) =>
  page.evaluate(async path => (await fetch(path)).json(), path);

const signedInAs = async page =>
  (await get(page, '/api/session')).user?.email ?? null;

export async function folder(
  scenario,
  { browser, record, serveInFolders, addAuthenticator, appName }
) {
  const { url: host, close } = await serveInFolders(['one', 'two'], {
    shared: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1100, height: 900 },
  });
  const check = (step, got, want) =>
    record(
      scenario,
      step,
      JSON.stringify(got) === JSON.stringify(want),
      JSON.stringify(got) === JSON.stringify(want) ? '' : { got, want }
    );
  try {
    const page = await context.newPage();
    const missed = [];
    page.on('response', answer => {
      const { origin, pathname } = new URL(answer.url());
      if (
        `${origin}/` === host &&
        !answer.fromServiceWorker() &&
        !pathname.startsWith('/one/')
      )
        missed.push(pathname);
    });
    const go = async path => {
      await page.goto(`${host}one${path}`);
      await page.locator('h1').first().waitFor();
    };

    await go('/');
    check(
      "the mock's worker is its folder's own",
      await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL),
      `${host}one/mockServiceWorker.js`
    );

    // Signing in comes back to the page that asked for it.
    await go('/app/team');
    check(
      'a private page sends a visitor to sign in',
      await arriveAt(page, '/one/sign-in?next=%2Fapp%2Fteam'),
      '/one/sign-in?next=%2Fapp%2Fteam'
    );
    await page.getByLabel('Email').fill(OWNER.email);
    await page.getByLabel('Password', { exact: true }).fill(OWNER.password);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    check(
      'and signing in goes back to it',
      await arriveAt(page, '/one/app/team'),
      '/one/app/team'
    );
    await page.reload();
    await page.locator('h1').first().waitFor();
    check('a reload stays on it', pathOf(page), '/one/app/team');

    // The page viewer lists pages a new tab can open.
    await page.getByRole('button', { name: /pages/i }).first().click();
    const listed = await page
      .getByRole('navigation', { name: 'Pages' })
      .getByRole('link')
      .evaluateAll(links => links.map(link => link.getAttribute('href')));
    record(
      scenario,
      "the page viewer's links open in the folder",
      listed.length > 5 && listed.every(href => href.startsWith('/one/')),
      listed.filter(href => !href.startsWith('/one/')).slice(0, 5)
    );
    await page.keyboard.press('Escape');

    // An email's link is the whole address, folder and all.
    await post(page, '/api/sign-out');
    await post(page, '/api/sign-in/link', { email: OWNER.email });
    const { messages } = await get(page, '/api/demo/outbox');
    const sent = messages[0].text.match(/http\S+/)[0];
    check(
      'an emailed link names the folder',
      sent.split('?')[0],
      `${host}one/sign-in/link/confirm`
    );
    await page.goto(sent);
    await page.getByRole('button', { name: /sign in/i }).click();
    check(
      'and signs the visitor in',
      await arriveAt(page, '/one/app'),
      '/one/app'
    );

    // The second demo has accounts, settings and a reset of its own.
    const other = await context.newPage();
    await other.goto(`${host}two/`);
    await other.locator('h1').first().waitFor();
    check('the second demo starts signed out', await signedInAs(other), null);
    await post(other, '/api/demo/sign-in-as', { email: OWNER.email });
    check(
      'signing in to the second leaves the first signed in',
      [await signedInAs(other), await signedInAs(page)],
      [OWNER.email, OWNER.email]
    );
    await page.reload();
    await page.locator('h1').first().waitFor();
    check('after a reload too', await signedInAs(page), OWNER.email);
    const heard = await context.newPage();
    await heard.goto(`${host}one/`);
    await heard.evaluate(() => {
      window.heard = [];
      window.addEventListener('storage', event => {
        window.heard.push([event.key, event.newValue]);
      });
    });
    await other.evaluate(() => localStorage.setItem('theme', 'dark'));
    check(
      "the second's color scheme isn't the first's",
      await page.evaluate(() => localStorage.getItem('theme')),
      null
    );
    await page.evaluate(() => localStorage.setItem('theme', 'light'));
    await heard.waitForFunction(() => window.heard.length > 0);
    check(
      "a tab hears its own demo's changes, by their own names",
      await heard.evaluate(() => window.heard),
      [['theme', 'light']]
    );
    await post(other, '/api/demo/reset');
    check(
      "the second's reset leaves the first signed in",
      [await signedInAs(other), await signedInAs(page)],
      [null, OWNER.email]
    );
    await other.evaluate(() => localStorage.clear());
    check(
      'and clearing what it keeps clears only its own',
      await page.evaluate(() => localStorage.getItem('theme')),
      'light'
    );
    check(
      'a demo sees only its own databases',
      (await page.evaluate(() => indexedDB.databases())).map(
        ({ name }) => name
      ),
      ['auth-kit-preview-mock-api']
    );

    // The host's passkeys are every demo's to be offered, so one this demo
    // doesn't know stays where it is.
    const cdp = await context.newCDPSession(page);
    const authenticatorId = await addAuthenticator(cdp);
    const passkeys = async () =>
      (await cdp.send('WebAuthn.getCredentials', { authenticatorId }))
        .credentials;
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    await cdp.send('WebAuthn.addCredential', {
      authenticatorId,
      credential: {
        credentialId: randomBytes(32).toString('base64'),
        isResidentCredential: true,
        rpId: new URL(host).hostname,
        privateKey: privateKey
          .export({ type: 'pkcs8', format: 'der' })
          .toString('base64'),
        userHandle: randomBytes(32).toString('base64'),
        signCount: 1,
        userName: 'someone@example.com',
      },
    });
    await post(page, '/api/sign-out');
    await go('/sign-in');
    await page.getByTestId('sign-in-passkey').click();
    await page.getByTestId('error').first().waitFor();
    await page.waitForTimeout(500);
    check(
      "another demo's passkey is refused and kept",
      (await passkeys()).length,
      1
    );
    await cdp.send('WebAuthn.clearCredentials', { authenticatorId });

    // One made here says which demo it's for.
    await post(page, '/api/demo/sign-in-as', { email: OWNER.email });
    await post(page, '/api/account/step-up', {
      method: 'password',
      password: OWNER.password,
    });
    await go('/app/account/security');
    await page.getByRole('button', { name: 'Add a passkey' }).click();
    for (let tries = 0; tries < 50; tries++) {
      if ((await passkeys()).length) break;
      await page.waitForTimeout(100);
    }
    check(
      'a passkey made here names the app',
      (await passkeys()).map(({ userName }) => userName),
      [`${OWNER.email} (${appName})`]
    );
    check("nothing asked for the host's root", [...new Set(missed)], []);
  } finally {
    await context.close();
    await close();
  }
}
