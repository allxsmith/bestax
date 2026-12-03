#!/usr/bin/env node
/**
 * Auto-close silence-approved duplicate issues (#289, PR B).
 *
 * Ported from oven-sh/bun's scripts/auto-close-duplicates.ts, with the
 * objection window widened from 3 to 14 days (deliberate owner choice).
 * bestax:provenance-ok: a credited port, MIT, named in NOTICE (#2499).
 *
 * An issue is a close candidate when its LATEST automation-authored comment
 * (bestaxbot or a Bot-type account) carries the `<!-- ai-triage:dedupe -->`
 * idempotency marker AND a machine-parseable `Duplicate of #N` line (posted
 * by the ai-triage workflow, PR A of #289).
 * The candidate is closed only if ALL of these hold:
 *   - the marker comment is at least --wait-days old (default 14), AND
 *   - no human (non-automation) user commented after the marker comment
 *     (objection) — bestaxbot is a machine User account, so isAutomationAuthor()
 *     decides this, not the account type alone, AND
 *   - the marker comment has no 👎 reaction (objection), AND
 *   - the issue was never reopened (a reopened issue is never auto-closed
 *     again — the timeline keeps its `reopened` event forever), AND
 *   - the target issue #N exists and is not the issue itself.
 *
 * Design (mirrors check-conformance.mjs / gen-component-catalog.mjs): plain
 * node, zero npm deps — node: builtins plus the global fetch against the
 * GitHub REST API, authenticated via process.env.GITHUB_TOKEN. Every action
 * and every logged skip names the issue number and the reason, because the
 * log line is what the operator acts on. Pure helpers are exported and main
 * only runs when the file is executed directly, so the parsing/veto logic is
 * unit-testable with `node -e`.
 *
 * CI consumption: .github/workflows/auto-close-duplicates.yml runs this on a
 * daily cron, passing --mode straight from the AI_TRIAGE_AUTOCLOSE repo
 * variable (`dry-run` logs the would-close list; `on` comments and closes
 * with state_reason=duplicate, falling back to not_planned on a 422).
 *
 * Usage:
 *   GITHUB_TOKEN=… node scripts/auto-close-duplicates.mjs \
 *     --repo=owner/name --mode=dry-run|on [--wait-days=14]
 *
 * Exit codes: 0 clean run (including a polite rate-limit abort),
 *             1 API or close failure, 2 bad usage.
 */
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

export const MARKER = '<!-- ai-triage:dedupe -->';
export const DUPLICATE_RE = /Duplicate of #(\d+)/;

/**
 * The objection window, in days. This file owns it because this file enforces
 * it; render-triage-comment.mjs imports it to build the notice.
 */
export const DEFAULT_WAIT_DAYS = 14;

/**
 * The exact notice a dedupe comment must carry before this cron will act on
 * it. Owned here, imported by the renderer, for the same reason as the day
 * count: the promise and its enforcement have to be one string.
 *
 * Requiring it is a safety property, not bookkeeping — NEVER close an issue
 * whose triage comment did not warn. Without this check the closer acted on
 * any aged marker naming a duplicate, so a comment written while
 * AI_TRIAGE_AUTOCLOSE was `off` or `dry-run` (no notice) became instantly
 * closeable the moment the variable was flipped to `on`, 14 days having
 * already elapsed and its readers never once told a close was coming. The age
 * gate then measures from the comment that carried the warning, so the window
 * a reader was shown is the window they actually get.
 */
export const AUTOCLOSE_SENTENCE =
  `This issue may be auto-closed in ${DEFAULT_WAIT_DAYS} days unless someone ` +
  'objects (comment or \u{1F44E}).';

const API_BASE = 'https://api.github.com';
const DAY_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_FLOOR = 20;
const FETCH_TIMEOUT_MS = 30_000;
const RETRY_AFTER_FALLBACK_MS = 30_000;
const RATE_LIMIT_RETRIES = 2;

// ---------------------------------------------------------------------------
// Pure helpers (exported for tests).
// ---------------------------------------------------------------------------

/** Parse argv into { repo, mode, waitDays }; throws Error(message) on misuse. */
export function parseArgs(argv) {
  let repo, mode;
  let waitDays = DEFAULT_WAIT_DAYS;
  for (const arg of argv) {
    if (arg.startsWith('--repo=')) repo = arg.slice('--repo='.length);
    else if (arg.startsWith('--mode=')) mode = arg.slice('--mode='.length);
    else if (arg.startsWith('--wait-days='))
      waitDays = Number(arg.slice('--wait-days='.length));
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!repo || !/^[^/\s]+\/[^/\s]+$/.test(repo))
    throw new Error('--repo=owner/name is required');
  if (mode !== 'dry-run' && mode !== 'on')
    throw new Error('--mode=dry-run|on is required');
  // The floor is the PROMISE, not 1. The notice is written at triage time and
  // always says DEFAULT_WAIT_DAYS, so a shorter window closes an issue before
  // the date its own comment gave the reporter — `--wait-days=1` would close
  // after a day against a 14-day promise. Longer is fine: closing later than
  // promised breaks nothing.
  if (!Number.isInteger(waitDays) || waitDays < DEFAULT_WAIT_DAYS)
    throw new Error(
      `--wait-days must be an integer >= ${DEFAULT_WAIT_DAYS} (the window the ` +
        'triage comment promises); a shorter window would close issues early'
    );
  return { repo, mode, waitDays };
}

/** True for bot accounts: user.type === 'Bot' or a `[bot]` login suffix. */
export function isBot(user) {
  if (!user) return false;
  return user.type === 'Bot' || /\[bot\]$/.test(user.login ?? '');
}

/**
 * Machine USER accounts that act as repo automation. A PAT-driven machine
 * account is a regular User to the API — type-based `isBot` can never
 * identify it, so the logins are named here.
 */
const MACHINE_USERS = new Set(['bestaxbot']);

/** True for any automation author: Bot-type, `[bot]` suffix, or a machine user. */
export function isAutomationAuthor(user) {
  if (!user) return false;
  // Lowercased: GitHub logins are case-insensitive, so `BestaxBot` is the same
  // account and must not read as a human objection.
  return isBot(user) || MACHINE_USERS.has((user.login ?? '').toLowerCase());
}

/**
 * Read the CURRENT triage verdict: find the LATEST automation-authored comment
 * carrying the dedupe marker, and return its `Duplicate of #N` — or null when
 * that comment names none.
 *
 * Note the shape, because it is not "search back for the newest comment that
 * has a target". The latest marker comment is authoritative and the scan stops
 * there either way: a retraction ("No duplicates found.") therefore returns
 * null rather than falling through to an older comment that still names one.
 * Do not reintroduce that fall-through — it let a retraction resurrect the
 * target it retracted, with no possible veto, since the retraction is itself
 * automation-authored. See the test sibling for the case.
 *
 * Matched by marker + author class, never one specific login: the triage
 * workflow posts as the bestaxbot machine account today, posted as
 * github-actions[bot] while it used GITHUB_TOKEN (#312 → this change), and as
 * claude[bot] before #312. Returns { comment, target } or null. `comments`
 * must be in ascending created order (the REST API default for issue
 * comments).
 */
export function findMarkerComment(comments) {
  for (let i = comments.length - 1; i >= 0; i--) {
    const c = comments[i];
    if (!isAutomationAuthor(c.user)) continue;
    // The marker must be the LAST non-empty line, not merely present. A bare
    // `includes` matched any automation comment that QUOTED a triage comment —
    // and bestaxbot-reply.yml hands a session `gh issue comment` under the same
    // PAT with no deterministic sanitizer, so a reply explaining a verdict
    // carries the marker verbatim. That reply would then become the verdict
    // here: its created_at restarts the 14-day clock, and objections made
    // after the REAL marker comment stop counting. render-triage-comment.mjs
    // selects on this same property, and every marker comment in this repo
    // (including the pre-bestaxbot ones) already satisfies it, because the
    // renderer emits the marker last by construction.
    if (lastNonEmptyLine(c.body) !== MARKER) continue;
    // The LATEST marker comment IS the current verdict — if it names no
    // duplicate, there is no duplicate. Skipping past it to an older comment
    // that does name one made a retraction resurrect the target it retracted:
    // triage says "Duplicate of #100", a re-run later publishes "No duplicates
    // found." as a NEW comment (which is what happens whenever the older
    // comment belongs to a different automation identity — 29 of the marker
    // comments in this repo predate the move to bestaxbot), and this loop then
    // read straight past the retraction and closed the issue against #100.
    // `humanCommentAfter` cannot veto it either, because the retraction is
    // itself automation-authored.
    const m = c.body.match(DUPLICATE_RE);
    if (!m) return null;
    // A verdict that never warned is not actionable. See AUTOCLOSE_SENTENCE.
    //
    // Matched as its OWN line, never as a substring. Every model-supplied field
    // is embedded mid-line inside a `- #N — ` bullet, so it can never form one —
    // whereas `includes` was satisfied by a title that merely quoted the notice,
    // which made a comment written with auto-close OFF (no renderer-emitted
    // notice at all) actionable the moment the variable was turned on. That is
    // precisely the no-warning-window path this guard exists to close, reopened
    // by anyone who can write an issue title.
    if (!hasNoticeLine(c.body)) return null;
    return { comment: c, target: Number(m[1]) };
  }
  return null;
}

/**
 * True when the objection notice appears as its own line. See findMarkerComment
 * for why a substring will not do. Exported because render-triage-comment.mjs
 * needs the identical predicate: the notice APPEARING is the moment the promise
 * is made, so the publisher has to detect the same transition this file acts on.
 */
export function hasNoticeLine(body) {
  return String(body ?? '')
    .split('\n')
    .some(line => line.trim() === AUTOCLOSE_SENTENCE);
}

/**
 * Last non-empty line of a comment body. Local rather than imported: this
 * cron deliberately depends on nothing but node: builtins.
 */
function lastNonEmptyLine(body) {
  const lines = String(body ?? '')
    .split('\n')
    .map(line => line.trimEnd())
    .filter(line => line.length > 0);
  return lines.at(-1) ?? '';
}

/** Whole days elapsed since the ISO timestamp. */
export function ageInDays(createdAt, now = Date.now()) {
  return Math.floor((now - Date.parse(createdAt)) / DAY_MS);
}

/**
 * First human (non-automation) comment posted after the marker comment (an
 * objection), or null. Compares by created_at, with id as the tiebreaker
 * for same-second posts.
 */
export function humanCommentAfter(comments, marker) {
  const markerTime = Date.parse(marker.created_at);
  return (
    comments.find(c => {
      const t = Date.parse(c.created_at);
      const after = t > markerTime || (t === markerTime && c.id > marker.id);
      return after && !isAutomationAuthor(c.user);
    }) ?? null
  );
}

// ---------------------------------------------------------------------------
// GitHub REST client (global fetch, Link-header pagination, rate-limit floor).
// ---------------------------------------------------------------------------

let rateLimitRemaining = Infinity;

async function api(pathOrUrl, { method = 'GET', body, okStatuses } = {}) {
  const url = pathOrUrl.startsWith('https://')
    ? pathOrUrl
    : `${API_BASE}${pathOrUrl}`;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'bestax-auto-close-duplicates',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      // A hung request must not stall the whole cron run.
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const remaining = res.headers.get('x-ratelimit-remaining');
    if (remaining !== null) rateLimitRemaining = Number(remaining);
    // 403/429 is (usually) a primary/secondary rate limit: honor Retry-After
    // (falling back to a fixed pause when absent) and retry before failing.
    if (
      (res.status === 403 || res.status === 429) &&
      !okStatuses?.includes(res.status) &&
      attempt < RATE_LIMIT_RETRIES
    ) {
      const retryAfterSec = Number(res.headers.get('retry-after'));
      const delayMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? retryAfterSec * 1000
          : RETRY_AFTER_FALLBACK_MS;
      console.log(
        `${method} ${url}: HTTP ${res.status} (rate limited?), retrying in ` +
          `${delayMs / 1000}s (attempt ${attempt + 1}/${RATE_LIMIT_RETRIES})`
      );
      await res.text().catch(() => ''); // drain the body before retrying
      await sleep(delayMs);
      continue;
    }
    if (!res.ok && !okStatuses?.includes(res.status)) {
      const text = await res.text().catch(() => '');
      const err = new Error(
        `${method} ${url} failed: ${res.status} ${res.statusText} ${text.slice(0, 300)}`
      );
      err.status = res.status;
      throw err;
    }
    return res;
  }
}

/** Paginate a GET endpoint by following Link rel="next" headers. */
async function getAllPages(path) {
  const items = [];
  let url = path;
  while (url) {
    const res = await api(url);
    items.push(...(await res.json()));
    const link = res.headers.get('link') ?? '';
    url = link.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? null;
  }
  return items;
}

// ---------------------------------------------------------------------------
// Main.
// ---------------------------------------------------------------------------

class RateLimitAbort extends Error {}

function checkRateBudget() {
  if (rateLimitRemaining < RATE_LIMIT_FLOOR) {
    throw new RateLimitAbort(
      `rate limit nearly exhausted (${rateLimitRemaining} requests remaining ` +
        `< floor of ${RATE_LIMIT_FLOOR})`
    );
  }
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Usage error: ${err.message}`);
    console.error(
      'Usage: node scripts/auto-close-duplicates.mjs --repo=owner/name ' +
        '--mode=dry-run|on [--wait-days=14]'
    );
    process.exit(2);
  }
  const { repo, mode, waitDays } = opts;
  if (!process.env.GITHUB_TOKEN) {
    console.error('Usage error: GITHUB_TOKEN environment variable is required');
    process.exit(2);
  }

  const now = Date.now();
  const counts = { scanned: 0, closed: 0, deferred: 0, vetoed: 0, failed: 0 };

  console.log(
    `auto-close-duplicates: repo=${repo} mode=${mode} wait-days=${waitDays}`
  );

  try {
    const issues = await getAllPages(
      `/repos/${repo}/issues?state=open&per_page=100`
    );
    for (const issue of issues) {
      // The issues list endpoint also returns PRs; and automation-authored
      // issues (Bot-type or the bestaxbot machine user — the latter was
      // silently missed while this checked isBot alone) are out of scope.
      if (issue.pull_request || isAutomationAuthor(issue.user)) continue;
      counts.scanned++;

      // Isolate per-issue failures: one bad issue (transferred target, a
      // stray 5xx, …) must not abort the scan of every remaining issue.
      // Only the polite rate-limit abort escapes to the outer catch.
      try {
        checkRateBudget();

        const comments = await getAllPages(
          `/repos/${repo}/issues/${issue.number}/comments?per_page=100`
        );
        const marker = findMarkerComment(comments);
        if (!marker) continue; // no dedupe verdict on this issue — skip silently

        const { comment, target } = marker;
        const age = ageInDays(comment.created_at, now);

        // Age gate: the objection window must have fully elapsed.
        if (age < waitDays) {
          console.log(
            `#${issue.number}: deferred (age ${age}d < ${waitDays}d)`
          );
          counts.deferred++;
          continue;
        }

        // Veto (a): any non-bot comment after the marker is an objection.
        const objection = humanCommentAfter(comments, comment);
        if (objection) {
          console.log(
            `#${issue.number}: vetoed (comment by @${objection.user?.login} ` +
              `after the dedupe marker)`
          );
          counts.vetoed++;
          continue;
        }

        // Veto (b): a 👎 on the marker comment is an objection.
        checkRateBudget();
        const reactions = await getAllPages(
          `/repos/${repo}/issues/comments/${comment.id}/reactions?per_page=100`
        );
        if (reactions.some(r => r.content === '-1')) {
          console.log(
            `#${issue.number}: vetoed (👎 reaction on the dedupe marker comment)`
          );
          counts.vetoed++;
          continue;
        }

        // Veto (c): a previously reopened issue is never auto-closed again.
        checkRateBudget();
        const timeline = await getAllPages(
          `/repos/${repo}/issues/${issue.number}/timeline?per_page=100`
        );
        if (timeline.some(e => e.event === 'reopened')) {
          console.log(
            `#${issue.number}: vetoed (issue was reopened at some point)`
          );
          counts.vetoed++;
          continue;
        }

        // Sanity: the duplicate target must be a real, different issue.
        if (target === issue.number) {
          console.log(
            `#${issue.number}: vetoed (marker points at the issue itself)`
          );
          counts.vetoed++;
          continue;
        }
        checkRateBudget();
        const targetRes = await api(`/repos/${repo}/issues/${target}`, {
          okStatuses: [404, 410],
        });
        if (!targetRes.ok) {
          console.log(
            `#${issue.number}: vetoed (duplicate target #${target} does not ` +
              `exist: HTTP ${targetRes.status})`
          );
          counts.vetoed++;
          continue;
        }

        if (mode === 'dry-run') {
          console.log(
            `WOULD CLOSE #${issue.number} as duplicate of #${target} ` +
              `(marker age ${age}d)`
          );
          counts.closed++;
          continue;
        }

        // mode === 'on': comment, then close.
        checkRateBudget();
        await api(`/repos/${repo}/issues/${issue.number}/comments`, {
          method: 'POST',
          body: {
            body:
              `Duplicate of #${target} — automatically closed after ` +
              `${waitDays} days with no objection. If this is wrong, comment ` +
              `here or reopen and it will never be auto-closed again.`,
          },
        });
        try {
          await api(`/repos/${repo}/issues/${issue.number}`, {
            method: 'PATCH',
            body: { state: 'closed', state_reason: 'duplicate' },
          });
        } catch (err) {
          if (err.status !== 422) throw err;
          // Older/limited APIs reject state_reason=duplicate; fall back.
          console.log(
            `#${issue.number}: state_reason=duplicate rejected (422), ` +
              `falling back to not_planned`
          );
          await api(`/repos/${repo}/issues/${issue.number}`, {
            method: 'PATCH',
            body: { state: 'closed', state_reason: 'not_planned' },
          });
        }
        console.log(`CLOSED #${issue.number} as duplicate of #${target}`);
        counts.closed++;
      } catch (err) {
        if (err instanceof RateLimitAbort) throw err;
        console.error(`#${issue.number}: skipped after error: ${err.message}`);
        counts.failed++;
      }
    }
  } catch (err) {
    if (err instanceof RateLimitAbort) {
      console.log(`Aborting politely: ${err.message}. Try again later.`);
    } else {
      console.error(`API failure: ${err.message}`);
      printSummary(mode, counts);
      process.exit(1);
    }
  }

  printSummary(mode, counts);
}

function printSummary(mode, counts) {
  const closedLabel = mode === 'on' ? 'closed' : 'would-close';
  console.log(
    `Summary: scanned=${counts.scanned} ${closedLabel}=${counts.closed} ` +
      `deferred=${counts.deferred} vetoed=${counts.vetoed} ` +
      `failed=${counts.failed}`
  );
}

// Run only when executed directly (keeps the pure helpers importable).
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
