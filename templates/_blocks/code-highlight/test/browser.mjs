/**
 * The code highlighter in Chromium, against a build of its preview, by
 * docs/scripts/part-browser-test.mjs (`browser-test block:code-highlight`):
 * TypeScript, TSX and SQL get CodeBlock's token types line by line, a
 * comment over several lines keeps its type on each, and a language Prism
 * doesn't know renders plain.
 *
 * The runner hands in Playwright and the build, so this file imports
 * nothing.
 */

export const SCENARIOS = ['tokens'];

export async function run({ playwright, url, log = console.log }) {
  const results = [];
  const record = (scenario, step, ok, detail = '') => {
    results.push({ scenario, step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const browser = await playwright.chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url);
    const block = title =>
      page.locator('.code-block').filter({ hasText: title });
    const ts = block('groupByDay.ts');
    const lines = ts.locator('pre code > *');
    record(
      'tokens',
      'the code keeps its lines',
      (await lines.count()) === 8,
      String(await lines.count())
    );
    const types = async (at, type) =>
      at.locator(`.code-block-token-${type}`).count();
    record(
      'tokens',
      'TypeScript gets keywords, functions and types',
      (await types(ts, 'keyword')) >= 4 &&
        (await types(ts, 'function')) >= 1 &&
        (await types(ts, 'type')) >= 2
    );
    const commented = [];
    for (let i = 0; i < 4; i++)
      commented.push(
        await lines.nth(i).locator('.code-block-token-comment').count()
      );
    record(
      'tokens',
      'a comment over four lines is a comment on each of them',
      commented.every(count => count === 1),
      commented.join(',')
    );
    const tsx = block('StatusBadge.tsx');
    record(
      'tokens',
      'TSX gets its tags and attributes',
      (await types(tsx, 'tag')) >= 1 && (await types(tsx, 'attribute')) >= 1
    );
    record(
      'tokens',
      'SQL gets its keywords',
      (await types(block('index.sql'), 'keyword')) >= 3
    );
    const plain = block('report.cob');
    record(
      'tokens',
      "a language Prism doesn't know renders plain, its label still showing",
      (await plain.locator('[class*="code-block-token-"]').count()) === 0 &&
        (await plain.textContent()).includes('cobol')
    );
    record(
      'tokens',
      "a fence named after one of Prism's helpers is a language it doesn't know",
      (await block('helper.txt')
        .locator('[class*="code-block-token-"]')
        .count()) === 0 &&
        (await block('helper.txt').textContent()).includes('extend me')
    );
    await page.close();
  } finally {
    await browser.close();
  }
  return results;
}
