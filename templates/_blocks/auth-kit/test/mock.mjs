/**
 * Waits until the demo's mock API answers `page`, for a browser test that
 * calls it from the page.
 *
 * The mock's worker takes charge of a page a moment before the mock answers,
 * and a request in between goes to the site, which sends back its own HTML.
 * So this asks until the answer is JSON. It asks from the test's side:
 * `page.waitForFunction` counts an async function's promise as a yes.
 */
export async function mockAnswers(page) {
  for (let tries = 0; tries < 100; tries++) {
    const isUp = await page.evaluate(async () => {
      const answer = await fetch('/api/demo/accounts').catch(() => null);
      return !!answer?.headers.get('content-type')?.includes('json');
    });
    if (isUp) return;
    await page.waitForTimeout(100);
  }
  throw new Error('the mock API never answered');
}
