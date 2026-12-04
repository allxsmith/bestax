#!/usr/bin/env node
/**
 * The charts gallery's page-weight check (#2507). It loads each page it is
 * given, and the reference page `REFERENCE` in `page-weight-lib.mjs`, from a
 * served production build, in headless Chromium with the CPU slowed four
 * times, and prints two numbers for each, the median of several loads:
 *
 * - the JavaScript the page loads, counted as the gzip size of each script
 *   file it fetched from the build, since `docusaurus serve` sends them
 *   uncompressed and the live site does not;
 * - its total blocking time: each long task's time past 50 ms, from first
 *   contentful paint until the live examples near the top have drawn and the
 *   main thread has gone five seconds without one.
 *
 * A page over the reference's numbers fails the run. docs/CLAUDE.md ("The
 * charts gallery") has the budget and what to do about a page over it. It
 * also prints how many of a page's live examples mounted on load, since only
 * those cost anything before the reader scrolls.
 *
 * Usage:
 *   pnpm exec turbo run build --filter=@allxsmith/bestax-docs
 *   pnpm --filter @allxsmith/bestax-docs run serve --port 3005 --no-open
 *   pnpm --filter @allxsmith/bestax-docs run page-weight /docs/guides/library/charts/gallery/personal-finance-saving
 *
 * `--base=<origin>` names another server and `--runs=<n>` sets the loads per
 * page. If Chromium is missing, install it once:
 * pnpm --filter @allxsmith/bestax-docs exec playwright install chromium
 */
/* global document, window -- page callbacks execute in the browser, where they also read
   performance and PerformanceObserver: Node has both too, so naming them here fails no-redeclare */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import {
  REFERENCE,
  blockingLimit,
  blockingTime,
  kb,
  median,
  overBudget,
  parseArgs,
} from './page-weight-lib.mjs';

const BUILD = join(dirname(dirname(fileURLToPath(import.meta.url))), 'build');
/** How much the CPU is slowed, as Lighthouse slows it for a mobile run. */
const CPU_SLOWDOWN = 4;
/** How long the main thread goes without a long task before a load is done. */
const QUIET_MS = 5_000;
/**
 * How near the viewport a live example mounts, as `useInView` in
 * `src/theme/CodeBlock/index.js` sets its `rootMargin`. A load is not done
 * until every example this near has drawn.
 */
const MOUNT_MARGIN_PX = 600;
/** The longest a load gets to go quiet. */
const LOAD_TIMEOUT_MS = 60_000;

/** A failure the message explains, so it prints without a stack. */
class Failure extends Error {}

/** The gzip size of a build file, by the path the server served it at. */
const gzipSizes = new Map();
function gzipSize(pathname) {
  if (!gzipSizes.has(pathname)) {
    const file = join(BUILD, decodeURIComponent(pathname));
    if (!existsSync(file)) {
      throw new Failure(
        `${pathname} is not in ${BUILD}: serve the build this script reads.`
      );
    }
    gzipSizes.set(pathname, gzipSync(readFileSync(file)).length);
  }
  return gzipSizes.get(pathname);
}

/** Loads a page once and measures it. */
async function load(browser, url) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
    await cdp.send('Network.enable');
    // The site's own script files, by the path each was served at.
    const { origin } = new URL(url);
    const scripts = new Set();
    cdp.on('Network.responseReceived', ({ type, response }) => {
      const served = new URL(response.url);
      if (type === 'Script' && served.origin === origin) {
        scripts.add(served.pathname);
      }
    });
    await page.addInitScript(() => {
      window.__longTasks = [];
      window.__lastLongTaskEnd = 0;
      new PerformanceObserver(list => {
        for (const task of list.getEntries()) {
          window.__longTasks.push([task.startTime, task.duration]);
          window.__lastLongTaskEnd = task.startTime + task.duration;
        }
      }).observe({ type: 'longtask', buffered: true });
    });

    const response = await page.goto(url, { waitUntil: 'load' });
    if (!response?.ok()) {
      throw new Failure(
        `${url} answered ${response?.status() ?? 'nothing'}: is the build served there?`
      );
    }
    // Done once the examples near the viewport have drawn, which a quiet
    // spell alone doesn't show: on a fast machine a preview's chunk can still
    // be loading with no long task running. The ones further down mount only
    // as the reader scrolls, which is not the load.
    await page
      .waitForFunction(
        ({ quietMs, marginPx }) =>
          performance.now() - window.__lastLongTaskEnd > quietMs &&
          [...document.querySelectorAll('.live-preview-slot')]
            .filter(slot => {
              const { top, bottom } = slot.getBoundingClientRect();
              return top < window.innerHeight + marginPx && bottom > -marginPx;
            })
            .every(
              slot =>
                slot.querySelector('.live-preview')?.shadowRoot
                  ?.childElementCount > 0
            ),
        { quietMs: QUIET_MS, marginPx: MOUNT_MARGIN_PX },
        { timeout: LOAD_TIMEOUT_MS, polling: 250 }
      )
      .catch(error => {
        // Anything else, such as the page crashing, keeps its own message.
        if (error?.name !== 'TimeoutError') throw error;
        throw new Failure(
          `${url} never drew the live examples near its top and then went ${
            QUIET_MS / 1000
          } s without a long task, in ${
            LOAD_TIMEOUT_MS / 1000
          } s, so its load has no end to measure to.`
        );
      });

    const measured = await page.evaluate(() => {
      const slots = [...document.querySelectorAll('.live-preview-slot')];
      return {
        longTasks: window.__longTasks,
        firstContentfulPaint:
          performance.getEntriesByName('first-contentful-paint')[0]
            ?.startTime ?? 0,
        examples: slots.length,
        mounted: slots.filter(slot => slot.querySelector('.live-preview'))
          .length,
      };
    });
    return {
      blockingMs: blockingTime(
        measured.longTasks,
        measured.firstContentfulPaint
      ),
      scriptBytes: [...scripts].reduce((sum, path) => sum + gzipSize(path), 0),
      examples: measured.examples,
      mounted: measured.mounted,
    };
  } finally {
    await context.close();
  }
}

/**
 * Loads every page `runs` times, a round at a time with the reference first
 * in each, so a machine that slows down partway slows the reference and the
 * pages alike, and takes the median of each number.
 */
async function measure(browser, base, paths, runs) {
  const loads = new Map(paths.map(path => [path, []]));
  for (let round = 0; round < runs; round++) {
    for (const path of paths) {
      loads.get(path).push(await load(browser, base + path));
    }
  }
  return paths.map(path => {
    const runsOf = loads.get(path);
    return {
      path,
      blockingMs: median(runsOf.map(l => l.blockingMs)),
      scriptBytes: median(runsOf.map(l => l.scriptBytes)),
      examples: runsOf[0].examples,
      mounted: runsOf.map(l => l.mounted),
    };
  });
}

function describe({ path, blockingMs, scriptBytes, examples, mounted }) {
  const fewest = Math.min(...mounted);
  const most = Math.max(...mounted);
  return `${path}\n  JavaScript ${kb(scriptBytes)} (gzip), blocking ${Math.round(
    blockingMs
  )} ms, ${fewest === most ? fewest : `${fewest} to ${most}`} of ${examples} live examples mounted on load`;
}

async function main() {
  const { base, runs, paths } = parseArgs(process.argv.slice(2));
  const browser = await chromium.launch();
  try {
    const [reference, ...pages] = await measure(
      browser,
      base,
      // Each page once, however often it was named.
      [...new Set([REFERENCE, ...paths])],
      runs
    );
    console.log(`Reference: ${describe(reference)}`);
    console.log(
      `  Budget: ${kb(reference.scriptBytes)} of JavaScript, ${Math.round(
        blockingLimit(reference.blockingMs)
      )} ms blocking\n`
    );
    let over = 0;
    for (const page of pages) {
      const reasons = overBudget(page, reference);
      console.log(describe(page));
      for (const reason of reasons) console.log(`  Over budget: ${reason}`);
      if (reasons.length) over++;
    }
    if (over) {
      console.log(
        `\n${over} page(s) over budget. A page over it splits in two (docs/CLAUDE.md).`
      );
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error instanceof Failure ? error.message : error);
  process.exitCode = 2;
});
