/**
 * The parts of the docs site's axe pass (`a11y-scan.mjs`) that need no
 * browser: reading its arguments and the sitemap, and matching what axe
 * reports against the exemptions in `a11y-exemptions.mjs`. Plus
 * `settleAnimations`, which the pass runs inside the page.
 */

/** The axe rules the pass runs: WCAG 2.0, 2.1 and 2.2, Level A and AA. */
export const WCAG_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
];

/** The two color modes the site has, one per run. */
export const THEMES = ['light', 'dark'];

/**
 * The run's options from its command line. `--theme=light` or
 * `--theme=dark` is required, once, so a CI leg can't silently check the
 * wrong mode. `--report=<file>` also writes every violation as JSON.
 */
export function parseArgs(argv) {
  const themes = argv.filter(a => a === '--theme' || a.startsWith('--theme='));
  const theme = themes[0]?.slice('--theme='.length);
  if (themes.length !== 1 || !THEMES.includes(theme)) {
    throw new Error(
      `Pass the color mode once, as --theme=light or --theme=dark (got ${
        themes.join(' ') || 'none'
      }).`
    );
  }
  const reports = argv.filter(a => a.startsWith('--report='));
  if (reports.length > 1) throw new Error('Pass --report=<file> at most once.');
  const report = reports[0]?.slice('--report='.length);
  if (reports.length && !report) throw new Error('--report needs a file.');
  const unknown = argv.filter(
    a =>
      a !== '--theme' && !a.startsWith('--theme=') && !a.startsWith('--report=')
  );
  if (unknown.length) throw new Error(`Unknown argument: ${unknown[0]}`);
  return { theme, report };
}

/**
 * The page paths a sitemap lists, in order and once each, without the
 * site's origin, so they can be loaded from a local server instead.
 */
export function pagesFromSitemap(xml) {
  const paths = [];
  for (const [, loc] of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
    const path = new URL(loc).pathname;
    if (!paths.includes(path)) paths.push(path);
  }
  if (paths.length === 0) throw new Error('The sitemap lists no pages.');
  return paths;
}

/**
 * Whether a page path matches an exemption's page pattern: the path itself,
 * or, for a pattern ending in `*`, any path that starts with what comes
 * before it.
 */
export function pageMatches(pattern, path) {
  return pattern.endsWith('*')
    ? path.startsWith(pattern.slice(0, -1))
    : path === pattern;
}

/** Whether an exemption applies in a color mode (both, when it names none). */
export function appliesIn(exemption, theme) {
  return !exemption.themes || exemption.themes.includes(theme);
}

/**
 * The text and background colors axe measured for one element that broke
 * `color-contrast`, as lowercase `{ fg, bg }`, or null when it reported none.
 */
export function measuredColors(node) {
  const data = node.any?.find(check => check.id === 'color-contrast')?.data;
  if (!data?.fgColor || !data?.bgColor) return null;
  return { fg: data.fgColor.toLowerCase(), bg: data.bgColor.toLowerCase() };
}

/** Whether measured colors match a `colors` pair, on each side it gives. */
export function colorsMatch(pair, colors) {
  return Boolean(
    colors &&
    (pair.fg === undefined || pair.fg === colors.fg) &&
    (pair.bg === undefined || pair.bg === colors.bg)
  );
}

/**
 * Each page pattern of each exemption that covers one element breaking one
 * rule on one page in this color mode, as `{ exemption, pattern }`. An
 * exemption that lists `targets` covers only those elements, written exactly
 * as the scan prints them, so the same rule failing anywhere else on the
 * page still fails. One that lists `colors` covers only an element whose
 * measured colors match one of its pairs, and its covers also name the
 * `pairs` that matched.
 */
export function coverFor(exemptions, { rule, page, target, colors }, theme) {
  const covers = [];
  for (const exemption of exemptions) {
    if (exemption.rule !== rule || !appliesIn(exemption, theme)) continue;
    if (exemption.targets && !exemption.targets.includes(target)) continue;
    const pairs = exemption.colors?.filter(pair => colorsMatch(pair, colors));
    if (pairs && pairs.length === 0) continue;
    for (const pattern of exemption.pages) {
      if (pageMatches(pattern, page)) {
        covers.push(
          pairs ? { exemption, pattern, pairs } : { exemption, pattern }
        );
      }
    }
  }
  return covers;
}

/**
 * What's wrong with the exemptions themselves: each needs a rule, at least
 * one page pattern, known color modes, and an issue number or a reason, and
 * only a `color-contrast` exemption may list `colors`.
 */
export function invalidExemptions(exemptions) {
  const problems = [];
  exemptions.forEach((e, i) => {
    const label = `Exemption ${i + 1} (${e.rule ?? 'no rule'})`;
    if (typeof e.rule !== 'string' || !e.rule) {
      problems.push(`${label} names no rule.`);
    }
    if (!Array.isArray(e.pages) || e.pages.length === 0) {
      problems.push(`${label} names no pages.`);
    }
    if (
      e.targets !== undefined &&
      (!Array.isArray(e.targets) || e.targets.length === 0)
    ) {
      problems.push(`${label} lists no targets.`);
    }
    if (e.themes && !e.themes.every(t => THEMES.includes(t))) {
      problems.push(`${label} names a color mode other than light or dark.`);
    }
    if (e.colors !== undefined) {
      const hex = value => value === undefined || /^#[\da-f]{6}$/.test(value);
      if (e.rule !== 'color-contrast') {
        problems.push(`${label} lists colors, which only color-contrast has.`);
      } else if (
        !Array.isArray(e.colors) ||
        e.colors.length === 0 ||
        !e.colors.every(
          pair =>
            (pair?.fg !== undefined || pair?.bg !== undefined) &&
            Object.keys(pair).every(key => key === 'fg' || key === 'bg') &&
            hex(pair.fg) &&
            hex(pair.bg)
        )
      ) {
        problems.push(
          `${label} needs each of its colors to give an fg, a bg or both, as lowercase #rrggbb, and nothing else.`
        );
      }
    }
    const hasIssue = Number.isInteger(e.issue) && e.issue > 0;
    const hasReason = typeof e.reason === 'string' && e.reason.trim() !== '';
    if (!hasIssue && !hasReason) {
      problems.push(`${label} needs an issue number or a reason.`);
    }
  });
  return problems;
}

/**
 * Sorts a run's violations into what the exemptions cover and what fails the
 * run, element by element, and finds each page pattern of an exemption for
 * this color mode that covered nothing, and each of its `colors` pairs that
 * matched nothing: the problem it was for may be gone there. When none of an
 * entry's pairs matched, its pairs are what's reported, not its page
 * patterns, since the fix is to its colors. A run where pages failed to load
 * can't tell a fixed page from an unread one, so it calls no exemption
 * stale.
 *
 * @param violations `{ page, rule, help, targets, colors? }` for each rule a
 *   page broke, `colors` holding each target's measured colors in order
 * @param pagesFailed whether any page failed to load in this run
 * @returns the violations left with only their uncovered elements, the
 *   stale `{ exemption, pattern }` pairs, and the stale colors as
 *   `{ exemption, pair }`
 */
export function judge(violations, exemptions, theme, pagesFailed = false) {
  const used = new Map(exemptions.map(e => [e, new Set()]));
  const usedPairs = new Map(exemptions.map(e => [e, new Set()]));
  const failing = [];
  for (const v of violations) {
    const uncovered = v.targets
      .map((target, i) => ({ target, colors: v.colors?.[i] }))
      .filter(({ target, colors }) => {
        const covers = coverFor(exemptions, { ...v, target, colors }, theme);
        for (const { exemption, pattern, pairs = [] } of covers) {
          used.get(exemption).add(pattern);
          for (const pair of pairs) usedPairs.get(exemption).add(pair);
        }
        return covers.length === 0;
      });
    if (uncovered.length) {
      failing.push({
        ...v,
        targets: uncovered.map(({ target }) => target),
        ...(v.colors && { colors: uncovered.map(({ colors }) => colors) }),
      });
    }
  }
  const stale = pagesFailed
    ? []
    : exemptions
        .filter(
          e => appliesIn(e, theme) && (!e.colors || usedPairs.get(e).size > 0)
        )
        .flatMap(e =>
          e.pages
            .filter(pattern => !used.get(e).has(pattern))
            .map(pattern => ({ exemption: e, pattern }))
        );
  const staleColors = pagesFailed
    ? []
    : exemptions
        .filter(e => e.colors && appliesIn(e, theme))
        .flatMap(e =>
          e.colors
            .filter(pair => !usedPairs.get(e).has(pair))
            .map(pair => ({ exemption: e, pair }))
        );
  return { failing, stale, staleColors };
}

/**
 * Waits, in the page, until no animation that changes opacity and will end is
 * still running, or until `timeoutMs` has passed, and says whether it ran out
 * of time. axe takes text at zero opacity for hidden, and blends a partial
 * opacity into color contrast, so a check while an element is still fading in
 * skips it or measures it wrong (#2249). One that only moves or recolors an
 * element (the homepage flips a tile every few seconds) hides nothing, and
 * one that loops forever never ends, so neither is waited for.
 *
 * It looks again after each wait, since one animation can start another, and
 * in open shadow roots too, where the live examples render: a document's
 * `getAnimations()` leaves those out. A paused animation is left alone. It
 * won't move while the page sits, and the scan has scrolled every part of
 * the page into view once already.
 *
 * The scan runs it in the browser through `page.evaluate`, which sends it as
 * source text, so it uses nothing from this module's scope. A test runs it
 * from its source alone.
 */
export async function settleAnimations(timeoutMs, doc = globalThis.document) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const roots = [doc];
    for (let i = 0; i < roots.length; i++) {
      for (const element of roots[i].querySelectorAll('*')) {
        if (element.shadowRoot) roots.push(element.shadowRoot);
      }
    }
    const running = roots
      .flatMap(root => root.getAnimations())
      .filter(
        animation =>
          animation.playState === 'running' &&
          animation.effect &&
          animation.effect.getComputedTiming().endTime !== Infinity &&
          animation.effect.getKeyframes().some(frame => 'opacity' in frame)
      );
    if (!running.length) return { timedOut: false };
    const left = deadline - Date.now();
    if (left <= 0) return { timedOut: true };
    let timer;
    await Promise.race([
      Promise.all(running.map(animation => animation.finished.catch(() => {}))),
      new Promise(resolve => {
        timer = setTimeout(resolve, left);
      }),
    ]);
    clearTimeout(timer);
  }
}

/**
 * How the scan writes the element axe names: its selector, with the shadow
 * roots it sits in joined by ` >>> ` and the frames by ` >> `.
 */
export function formatTarget(target) {
  return target
    .map(part => (Array.isArray(part) ? part.join(' >>> ') : part))
    .join(' >> ');
}

/** The failing violations, one rule at a time, as the run prints them. */
export function describeFailures(failing) {
  const byRule = new Map();
  for (const v of failing) {
    if (!byRule.has(v.rule)) byRule.set(v.rule, []);
    byRule.get(v.rule).push(v);
  }
  const lines = [];
  for (const [rule, list] of [...byRule].sort(([a], [b]) =>
    a.localeCompare(b)
  )) {
    lines.push(`${rule}: ${list[0].help} (${list.length} pages)`);
    for (const v of list) {
      lines.push(`  ${v.page}`);
      v.targets.slice(0, 3).forEach((target, i) => {
        const colors = v.colors?.[i];
        lines.push(
          `    ${target}${colors ? ` (${colors.fg} on ${colors.bg})` : ''}`
        );
      });
      if (v.targets.length > 3) {
        lines.push(`    and ${v.targets.length - 3} more`);
      }
    }
  }
  return lines;
}

/** A page check that ran out of time, as opposed to one that failed. */
export class StallError extends Error {}

/**
 * Races `promise` against a timer so a stalled page check fails with a clear
 * message and lets the scan move on (#3248). `message` is called when the
 * timer fires, so it can say what the promise was doing (#3404).
 */
export function withTimeout(promise, timeoutMs, message) {
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new StallError(message())), timeoutMs);
  });
  // If the deadline wins and the tab is then closed, the original promise
  // rejects afterward; swallow it here so Node never treats it as unhandled.
  promise.catch(() => {});
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

/**
 * Keeps which step a page check is on, so one that times out can name the
 * step that stalled and how long it had been there (#3404).
 */
export function trackSteps(now = Date.now) {
  let current;
  let startedAt;
  return {
    start(name) {
      current = name;
      startedAt = now();
    },
    describe() {
      return `${current} (${Math.round((now() - startedAt) / 1000)}s on that step)`;
    },
  };
}

/**
 * Opens a tab, runs `visit(page, steps)` in it and closes it. The time limit
 * covers opening the tab too, and closing it has a limit of its own, so a
 * browser that answers neither can't hold up the scan. A tab that opens after
 * its check was given up on is closed without a visit.
 */
export async function checkInTab(
  context,
  visit,
  { timeoutMs, closeTimeoutMs = 10_000 }
) {
  const steps = trackSteps();
  let page;
  let over = false;
  const run = async () => {
    steps.start('opening a tab');
    page = await context.newPage();
    if (over) return page.close();
    return visit(page, steps);
  };
  try {
    return await withTimeout(
      run(),
      timeoutMs,
      () => `Timed out after ${timeoutMs / 1000}s ${steps.describe()}.`
    );
  } finally {
    over = true;
    if (page) {
      await withTimeout(
        page.close(),
        closeTimeoutMs,
        () => 'Not closed.'
      ).catch(() => {});
    }
  }
}

/**
 * Runs a page check, and once more, in a new tab, if it stalled. On GitHub's
 * Linux runner, headless Chromium now and then gets stuck while the scan
 * scrolls a page, whichever page it is, and never comes back (#3404).
 *
 * `onStall` gets the first stall, to print it. A second one fails the page,
 * and so does any other error the first time: a page that's missing or whose
 * examples don't render says the same thing twice.
 */
export async function retryStall(attempt, onStall) {
  try {
    return await attempt();
  } catch (error) {
    if (!(error instanceof StallError)) throw error;
    onStall(error);
    return attempt();
  }
}
