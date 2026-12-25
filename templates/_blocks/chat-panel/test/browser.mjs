/**
 * The chat panel in Chromium, against a build of its preview (a refactored
 * function and a drafted card beside a page), by
 * docs/scripts/part-browser-test.mjs (`browser-test block:chat-panel`): the
 * Code view marks a version's changes and counts them, the whole file
 * highlights them, the pager steps back to the file before the chat, the
 * patch copies and downloads, Files opens a file in Code, Preview shows only
 * a component the app registered, the panel closes, and on a phone it covers
 * the screen with a way back. The diff itself is checked in Node, and where
 * the focus goes as the panel closes in Firefox and WebKit too.
 *
 * The runner hands in Playwright and the build. The one module this file
 * imports is the block's own diff, which imports nothing.
 */
/* global document, getComputedStyle */

export const SCENARIOS = [
  'diff',
  'code',
  'versions',
  'patch',
  'files',
  'preview',
  'phone',
  'spacing',
  'focus',
];

export async function run({
  playwright,
  url,
  scenarios = SCENARIOS,
  log = console.log,
}) {
  const results = [];
  const record = (scenario, step, ok, detail = '') => {
    results.push({ scenario, step, ok, detail });
    log(
      `${ok ? 'PASS' : 'FAIL'} [${scenario}] ${step}${detail ? ` :: ${detail}` : ''}`
    );
  };
  const app = url.replace(/\/$/, '');
  const browser = await playwright.chromium.launch();
  const guarded = async (scenario, steps) => {
    if (!scenarios.includes(scenario)) return;
    try {
      await steps();
    } catch (error) {
      record(scenario, 'a step threw', false, String(error?.message ?? error));
    }
  };
  const desktop = async () => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      acceptDownloads: true,
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();
    await page.goto(app);
    return page;
  };
  try {
    await guarded('diff', async () => {
      const { diffLines, diffCounts, unifiedPatch } =
        await import('../src/diff.ts');
      const lines = diffLines('a\nb\nc\n', 'a\nB\nc\nd\n');
      record(
        'diff',
        'a changed line is a removal then an addition, among the kept ones',
        lines.map(l => `${l.kind[0]}${l.text}`).join(' ') === 'sa rb aB sc ad',
        lines.map(l => `${l.kind[0]}${l.text}`).join(' ')
      );
      const counts = diffCounts(lines);
      record(
        'diff',
        'the counts are the lines added and removed',
        counts.added === 2 && counts.removed === 1
      );
      const patch = unifiedPatch('src/x.ts', 'a\nb\n', 'a\nc\n');
      record(
        'diff',
        'the patch has the paths, the hunk and the marked lines',
        patch ===
          'diff --git a/src/x.ts b/src/x.ts\n--- a/src/x.ts\n+++ b/src/x.ts\n@@ -1,2 +1,2 @@\n a\n-b\n+c\n',
        JSON.stringify(patch)
      );
      const noEnd = unifiedPatch('x.ts', 'a\nb', 'a\nc');
      record(
        'diff',
        "a last line with no line break carries git's marker in the patch",
        noEnd ===
          'diff --git a/x.ts b/x.ts\n--- a/x.ts\n+++ b/x.ts\n@@ -1,2 +1,2 @@\n a\n-b\n\\ No newline at end of file\n+c\n\\ No newline at end of file\n',
        JSON.stringify(noEnd)
      );
      record(
        'diff',
        'a version that only gives the file its last line break changes that line',
        diffCounts(diffLines('a\nb', 'a\nb\n')).added === 1 &&
          diffCounts(diffLines('a\nb', 'a\nb\n')).removed === 1
      );
      const { MAX_CELLS } = await import('../src/diff.ts');
      const many = n =>
        Array.from({ length: n }, (_, i) => `line ${i}`).join('\n') + '\n';
      const size = Math.ceil(Math.sqrt(MAX_CELLS)) + 1;
      // Both middles keep one line in common, which a full diff would keep.
      // Past the limit it is removed and added with the rest, so the listing
      // tells the fallback from the full diff.
      const half = Math.floor(size / 2);
      const middle = many(size).replace(
        `line ${half}\n`,
        `line ${half}\nshared\n`
      );
      const big = diffLines(
        `head\n${middle}tail\n`,
        `head\n${middle.replaceAll('line', 'row')}tail\n`
      );
      record(
        'diff',
        'past the size limit the differing middle is removed then added, whole, between the kept ends',
        big[0].kind === 'same' &&
          big.at(-1).kind === 'same' &&
          big.filter(line => line.kind === 'same').length === 2 &&
          diffCounts(big).added === size + 1 &&
          diffCounts(big).removed === size + 1 &&
          big[size + 1].kind === 'removed' &&
          big[size + 2].kind === 'added',
        `${big.length} lines`
      );
      record(
        'diff',
        "a new file's patch comes from /dev/null",
        unifiedPatch('n.ts', '', 'x\n', true).startsWith(
          'diff --git a/n.ts b/n.ts\nnew file mode 100644\n--- /dev/null\n+++ b/n.ts\n@@ -0,0 +1,1 @@'
        )
      );
      record(
        'diff',
        'an empty file the chat made is a header that creates it, with no hunk',
        unifiedPatch('e.ts', '', '', true) ===
          'diff --git a/e.ts b/e.ts\nnew file mode 100644\n'
      );
      record(
        'diff',
        'a version that changes nothing is no patch',
        unifiedPatch('u.ts', 'a\n', 'a\n') === ''
      );
      const tabbed = unifiedPatch('dir/a\tb.ts', 'x\n', 'y\n');
      record(
        'diff',
        'a path with a tab or a quote is quoted as git quotes it',
        tabbed.startsWith(
          'diff --git "a/dir/a\\tb.ts" "b/dir/a\\tb.ts"\n--- "a/dir/a\\tb.ts"\n+++ "b/dir/a\\tb.ts"\n'
        ),
        JSON.stringify(tabbed.split('\n').slice(0, 3))
      );
      const long = Array.from({ length: 200_000 }, (_, i) => `same ${i}`).join(
        '\n'
      );
      const huge = (() => {
        try {
          return diffLines(`first\n${long}\n`, `changed\n${long}\n`).length;
        } catch (error) {
          return String(error);
        }
      })();
      record(
        'diff',
        'a change before 200,000 kept lines lists them all without overflowing a call',
        huge === 200_002,
        String(huge)
      );
      const { diffLinesCached } = await import('../src/diff.ts');
      record(
        'diff',
        'the cached diff gives the same listing again for the same two versions',
        diffLinesCached('a\n', 'b\n') === diffLinesCached('a\n', 'b\n')
      );
      const { diffCountsCached } = await import('../src/diff.ts');
      // Files counts every changed file each time it renders, more files
      // than the listings the cache keeps: each pair is still counted once.
      const pairs = Array.from({ length: 20 }, (_, i) => [
        `a${i}\n`,
        `b${i}\n`,
      ]);
      const counted = pairs.map(([before, after]) =>
        diffCountsCached(before, after)
      );
      record(
        'diff',
        'the counts of more files than the cached listings are each counted once',
        pairs.every(
          ([before, after], i) =>
            diffCountsCached(before, after) === counted[i] &&
            counted[i].added === 1 &&
            counted[i].removed === 1
        )
      );
      // Counting every file leaves the listing on show in its cache.
      const shown = diffLinesCached('shown\n', 'shown again\n');
      for (let i = 0; i < 20; i++) diffCountsCached(`c${i}\n`, `d${i}\n`);
      record(
        'diff',
        "counting every file keeps the shown file's listing cached",
        diffLinesCached('shown\n', 'shown again\n') === shown
      );
      // Pairs of the same lengths keep counts of their own.
      const same = diffCountsCached('a\nb\n', 'a\nb\n');
      const changed = diffCountsCached('a\nb\n', 'a\nc\n');
      record(
        'diff',
        'two pairs of the same lengths get their own counts',
        same.added === 0 &&
          same.removed === 0 &&
          changed.added === 1 &&
          changed.removed === 1
      );
    });

    await guarded('code', async () => {
      const page = await desktop();
      const panel = page.getByRole('complementary', { name: 'Side panel' });
      record(
        'code',
        'the panel sits beside the page, on Code',
        (await panel.count()) === 1 &&
          (await panel
            .getByRole('tab', { name: /Code/ })
            .getAttribute('aria-selected')) === 'true'
      );
      record(
        'code',
        'the changes mark each line the version added and removed',
        (await panel.locator('ins').count()) === 4 &&
          (await panel.locator('del').count()) === 7,
        `${await panel.locator('ins').count()} ins, ${await panel.locator('del').count()} del`
      );
      record(
        'code',
        'the counts say the same',
        (await panel
          .getByRole('tabpanel')
          .getByText('4 lines added')
          .count()) === 1 &&
          (await panel
            .getByRole('tabpanel')
            .getByText('7 lines removed')
            .count()) === 1
      );
      // The code is the panel's reading matter, so it takes Bulma's code
      // size, not a small block's: the same size as a pre of the page's own.
      const sizes = await panel
        .locator('.chat-panel-code pre')
        .evaluate(pre => {
          const own = document.createElement('pre');
          document.body.append(own);
          const page = getComputedStyle(own).fontSize;
          own.remove();
          return { panel: getComputedStyle(pre).fontSize, page };
        });
      record(
        'code',
        "the code reads at Bulma's code size",
        sizes.panel === sizes.page,
        `panel ${sizes.panel}, page ${sizes.page}`
      );
      await panel.getByRole('radio', { name: 'Whole file' }).click();
      record(
        'code',
        'the whole file highlights the lines the version changed',
        (await panel.locator('mark').count()) === 4 &&
          (await panel.locator('del').count()) === 0
      );
      await panel.getByRole('button', { name: 'Close the side panel' }).click();
      record(
        'code',
        'the close button takes the panel away',
        (await panel.count()) === 0
      );
      await page.close();
    });

    await guarded('versions', async () => {
      const page = await desktop();
      const panel = page.getByRole('complementary', { name: 'Side panel' });
      const view = panel.getByRole('tabpanel');
      await view.getByRole('button', { name: 'Earlier version' }).click();
      record(
        'versions',
        'the first version is the file before the chat, with no changes to show',
        (await view.getByText('Version 1 of 2').isVisible()) &&
          (await view.getByText('before this chat changed it').isVisible()) &&
          (await panel.locator('ins, del, mark').count()) === 0
      );
      await view.getByRole('button', { name: 'Later version' }).click();
      record(
        'versions',
        'the later version shows its changes again',
        (await panel.locator('ins').count()) === 4
      );
      await page.close();
    });

    await guarded('patch', async () => {
      const page = await desktop();
      const panel = page.getByRole('complementary', { name: 'Side panel' });
      await panel.getByRole('button', { name: 'Copy patch' }).click();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      record(
        'patch',
        'Copy patch copies the version as a unified patch',
        copied.startsWith(
          'diff --git a/src/orders/groupByDay.ts b/src/orders/groupByDay.ts\n--- a/src/orders/groupByDay.ts\n+++ b/src/orders/groupByDay.ts\n@@ -1,17 +1,14 @@'
        ),
        copied.slice(0, 90)
      );
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        panel.getByRole('button', { name: 'Download', exact: true }).click(),
      ]);
      record(
        'patch',
        'Download saves the patch under the file name',
        download.suggestedFilename() === 'groupByDay.ts.patch'
      );
      await page.close();
    });

    await guarded('files', async () => {
      const page = await desktop();
      const panel = page.getByRole('complementary', { name: 'Side panel' });
      await panel.getByRole('tab', { name: /Files/ }).click();
      const tree = panel.getByRole('tree', { name: 'Files' });
      record(
        'files',
        'Files lists the files in their folders',
        (await tree.getByRole('treeitem').count()) === 6
      );
      await tree.getByRole('treeitem', { name: /SeatsCard\.tsx/ }).click();
      record(
        'files',
        'picking a file opens it in Code',
        (await panel
          .getByRole('tab', { name: /Code/ })
          .getAttribute('aria-selected')) === 'true' &&
          (await panel
            .getByRole('button', { name: /SeatsCard\.tsx/ })
            .count()) === 1
      );
      await panel.getByRole('tab', { name: /Files/ }).click();
      await tree.getByRole('treeitem', { name: /SeatsCard\.tsx/ }).click();
      record(
        'files',
        'picking the open file again goes back to Code',
        (await panel
          .getByRole('tab', { name: /Code/ })
          .getAttribute('aria-selected')) === 'true'
      );
      await panel.getByRole('tab', { name: /Files/ }).click();
      await tree.getByRole('treeitem', { name: /SeatsCard\.tsx/ }).focus();
      await page.keyboard.press('Enter');
      record(
        'files',
        'Enter on the open file goes back to Code too',
        (await panel
          .getByRole('tab', { name: /Code/ })
          .getAttribute('aria-selected')) === 'true'
      );
      const onCodeTab = await page
        .waitForFunction(
          () =>
            document.activeElement?.getAttribute('role') === 'tab' &&
            /Code/.test(document.activeElement.textContent ?? ''),
          null,
          { timeout: 2000 }
        )
        .then(
          () => true,
          () => false
        );
      record(
        'files',
        'opening a file from the tree takes focus to the Code tab, not the page',
        onCodeTab
      );
      await page.close();
    });

    await guarded('preview', async () => {
      const page = await desktop();
      const panel = page.getByRole('complementary', { name: 'Side panel' });
      await panel.getByRole('tab', { name: /Preview/ }).click();
      record(
        'preview',
        'a file with no registered component previews nothing',
        await panel.getByText('Nothing to preview').isVisible()
      );
      const controls = async () => [
        await panel.getByRole('radio', { name: 'Narrow' }).count(),
        await panel.getByRole('button', { name: 'Reload the preview' }).count(),
      ];
      const without = await controls();
      record(
        'preview',
        'with nothing to preview, there is no width to pick and no Reload',
        without.every(count => count === 0),
        without.join()
      );
      await panel.getByRole('tab', { name: /Code/ }).click();
      await panel.getByRole('button', { name: /groupByDay\.ts/ }).click();
      await page
        .getByRole('button', { name: 'src/billing/SeatsCard.tsx' })
        .click();
      await panel.getByRole('tab', { name: /Preview/ }).click();
      record(
        'preview',
        "a file's registered component shows in the preview",
        await panel.getByText('18 of 20 seats used').isVisible()
      );
      const shown = await controls();
      record(
        'preview',
        'with a preview, both are there',
        shown.every(count => count === 1),
        shown.join()
      );
      await panel.getByRole('tab', { name: /Code/ }).click();
      await panel.getByRole('button', { name: /SeatsCard\.tsx/ }).click();
      await page
        .getByRole('button', { name: 'src/billing/Broken.tsx' })
        .click();
      await panel.getByRole('tab', { name: /Preview/ }).click();
      record(
        'preview',
        'a preview that throws stays inside its view',
        (await panel.getByText('The preview failed').isVisible()) &&
          (await panel.getByRole('tab', { name: /Code/ }).isVisible())
      );
      await panel.getByRole('tab', { name: /Code/ }).click();
      await panel.getByRole('button', { name: /Broken\.tsx/ }).click();
      await page
        .getByRole('button', { name: 'src/billing/SeatsCard.tsx' })
        .click();
      await panel.getByRole('tab', { name: /Preview/ }).click();
      record(
        'preview',
        "the next file's preview shows, whatever the last one did",
        await panel.getByText('18 of 20 seats used').isVisible()
      );
      await page.close();
    });

    await guarded('phone', async () => {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      await page.goto(app);
      const sheet = page.getByRole('dialog', { name: 'Side panel' });
      await sheet.waitFor();
      const box = await sheet.boundingBox();
      record(
        'phone',
        'on a phone the panel covers the screen',
        box !== null && box.width >= 389 && box.x <= 1,
        box ? `${box.x}, ${box.width}` : 'no sheet'
      );
      await sheet.getByRole('button', { name: 'Back to the chat' }).click();
      await sheet.waitFor({ state: 'hidden' });
      record('phone', 'the back button closes it', true);
      await page.close();
    });

    await guarded('spacing', async () => {
      const page = await desktop();
      for (const [name, width] of [
        ['beside the page', 1280],
        ['on a phone', 390],
        ['on a small phone', 320],
      ]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(app);
        const band = await page.locator('.chat-panel').evaluate(panel => {
          const tabs = panel.querySelector('.tabs').getBoundingClientRect();
          const bar = panel
            .querySelector('.chat-panel-toolbar')
            .getBoundingClientRect();
          const box = panel.getBoundingClientRect();
          return [bar.top - tabs.bottom, bar.left - box.left].map(Math.round);
        });
        record(
          'spacing',
          `${name}, the view starts right under the tabs and fills the panel`,
          band.every(gap => Math.abs(gap) <= 1),
          band.join(', ')
        );
        const foot = await page.locator('.chat-panel').evaluate(panel => {
          const right = panel.getBoundingClientRect().right;
          return [
            ...panel.querySelectorAll('.is-active .chat-panel-foot button'),
          ].every(button => button.getBoundingClientRect().right <= right);
        });
        record('spacing', `${name}, the foot's buttons all fit`, foot);
        await page
          .locator('.chat-panel-toolbar .popover')
          .getByRole('button')
          .click();
        const room = await page
          .getByRole('dialog', { name: 'Files' })
          .last()
          .evaluate(panel => {
            const box = panel.getBoundingClientRect();
            const list = panel
              .querySelector('.menu-list')
              .getBoundingClientRect();
            return [
              list.top - box.top,
              box.right - list.right,
              box.bottom - list.bottom,
              list.left - box.left,
            ].map(Math.round);
          });
        record(
          'spacing',
          `${name}, the file picker is padded on every side`,
          room.every(side => side >= 12),
          room.join(', ')
        );
        await page.keyboard.press('Escape');
        await page.getByRole('tab', { name: /Files/ }).click();
        const tags = await page
          .getByRole('tree', { name: 'Files' })
          .evaluate(tree =>
            [...tree.querySelectorAll('.tag')].map(tag =>
              Math.round(
                tag.closest('[role="treeitem"]').getBoundingClientRect().right -
                  tag.getBoundingClientRect().right
              )
            )
          );
        record(
          'spacing',
          `${name}, each file's tags sit inside its row`,
          tags.length > 0 && tags.every(room => room >= 0),
          tags.join(', ')
        );
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(app);
      await page.getByRole('button', { name: 'Close the panel' }).click();
      const opener = page.getByRole('button', { name: 'Open the panel' });
      await opener.click();
      await page.getByRole('tab', { name: /Files/ }).click();
      await page.getByRole('treeitem', { name: /SeatsCard\.tsx/ }).click();
      await page.getByRole('tab', { name: 'Preview' }).click();
      const widthOf = () =>
        page
          .locator('.chat-panel-canvas .box')
          .evaluate(card => card.getBoundingClientRect().width);
      const wide = await widthOf();
      await page.getByRole('radio', { name: 'Narrow' }).check({ force: true });
      const narrow = await widthOf();
      record(
        'spacing',
        'Narrow draws the preview visibly narrower than Wide',
        wide - narrow >= 40,
        `${wide} to ${narrow}`
      );
      await page
        .getByRole('complementary', { name: 'Side panel' })
        .getByRole('button', { name: 'Close' })
        .click();
      await page.waitForTimeout(200);
      record(
        'spacing',
        'closing the panel takes focus back to what opened it',
        await opener.evaluate(el => el === el.ownerDocument.activeElement)
      );
      await page.close();
    });
    // Safari gives a button no focus when it's clicked, so each engine is tried.
    await guarded('focus', async () => {
      for (const type of ['chromium', 'firefox', 'webkit']) {
        const own = await playwright[type].launch();
        try {
          const page = await own.newPage({
            viewport: { width: 1440, height: 900 },
          });
          await page.goto(app);
          await page.getByRole('button', { name: 'Close the panel' }).click();
          const opener = page.getByRole('button', { name: 'Open the panel' });
          await opener.click();
          await page
            .getByRole('complementary', { name: 'Side panel' })
            .getByRole('button', { name: 'Close' })
            .click();
          await page.waitForTimeout(200);
          record(
            'focus',
            `closing the panel goes back to the button that opened it, ${type}`,
            await opener.evaluate(el => el === el.ownerDocument.activeElement)
          );
        } finally {
          await own.close();
        }
      }
    });
  } finally {
    await browser.close();
  }
  return results;
}
