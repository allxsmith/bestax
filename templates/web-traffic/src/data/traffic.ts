// The figures, worked out from a site's paths and a moment. Everything the
// page shows is a sum over one list, what each path was asked for and how
// it was answered, so a tile, a chart and a row of the table always agree.
// A real store answers the same questions, so each function here is a query
// to replace.
import { watch, type AlertRule } from '../blocks/dashboard-panels';
import {
  percentile,
  signal,
  type Moments,
  type Spread,
} from '../blocks/dashboard-shell';
import {
  CONTENT,
  PURGE,
  REGIONS,
  type Content,
  type EdgeRegion,
  type Path,
  type Site,
} from './sites.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** When sites.ts was true: the purge is counted back from here. */
const PURGED = Date.now() - PURGE.minutesAgo * MINUTE;

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
const round = (value: number, places = 0) =>
  Math.round(value * 10 ** places) / 10 ** places;
/** To one place, or to two figures under 10, where a quiet site sits. */
const tidy = (value: number) =>
  value < 10 ? Number(value.toPrecision(2)) : round(value, 1);
/** A part of a whole in percent, and 0 of nothing. */
const percent = (part: number, whole: number) =>
  whole === 0 ? 0 : (part / whole) * 100;

/** What the page shows: a site, or one region's visitors to it, or one kind of its content. */
export interface Shown {
  site: Site;
  region: string | null;
  content: Content | null;
  regions: EdgeRegion[];
  paths: Path[];
}

export function shownOf(
  site: Site,
  region: string | null,
  content: Content | null
): Shown {
  return {
    site,
    region,
    content,
    regions: REGIONS.filter(({ id }) => region === null || id === region),
    paths: site.paths.filter(
      path => content === null || path.content === content
    ),
  };
}

// ---------------------------------------------------------------- one moment

/** What a path was asked for at a moment, in requests a second. */
export interface PathSample {
  path: Path;
  rate: number;
  /** How many the edge answered from its cache, and how many went to the origin. */
  hits: number;
  toOrigin: number;
  /** How many the origin failed. */
  failed: number;
}

/** How busy a region is at a moment, against its whole day: more by day, less by night. */
const awake = ({ peak }: EdgeRegion, time: number) =>
  1 + 0.45 * Math.cos(((time / HOUR - peak) / 24) * 2 * Math.PI);

const regionShare = (region: EdgeRegion, time: number) =>
  region.share * awake(region, time);

const cachedShare = (site: Site, path: Path, time: number) => {
  const purged =
    site.id === PURGE.site && path.content === PURGE.content && time >= PURGED;
  return purged
    ? path.cached *
        (1 - PURGE.share * Math.exp(-(time - PURGED) / (PURGE.refill * MINUTE)))
    : path.cached;
};

/** What every path on show was asked for, as a function of time. */
export function samplesOf({ site, regions, paths }: Shown) {
  const each = paths.map(path => ({
    path,
    rate: signal(path.seed, { base: path.rate, spread: path.rate * 0.3 }),
    failed: signal(path.seed + 200, {
      base: path.failed ?? 0,
      spread: (path.failed ?? 0) * 0.8,
    }),
  }));
  return (time: number): PathSample[] => {
    const visitors = sum(regions.map(region => regionShare(region, time)));
    return each.map(({ path, rate, failed }) => {
      const asked = rate(time) * visitors;
      const hits = asked * cachedShare(site, path, time);
      return {
        path,
        rate: asked,
        hits,
        toOrigin: asked - hits,
        failed: (asked - hits) * failed(time),
      };
    });
  };
}

type Samples = readonly PathSample[];

export const requestsIn = (samples: Samples) =>
  sum(samples.map(({ rate }) => rate));

/** The share answered from the cache, in percent. */
export const cachedIn = (samples: Samples) =>
  percent(sum(samples.map(({ hits }) => hits)), requestsIn(samples));

/** What's sent to visitors, in megabits a second. */
export const sentIn = (samples: Samples) =>
  sum(samples.map(({ rate, path }) => rate * path.size * 8)) / 1000;

/** The share of the origin's answers that failed, in percent. */
export const failedIn = (samples: Samples) =>
  percent(
    sum(samples.map(({ failed }) => failed)),
    sum(samples.map(({ toOrigin }) => toOrigin))
  );

/**
 * Visitors in the last five minutes, at two and a half pages each, from
 * samples that hold the site's pages.
 */
export const visitorsIn = (samples: Samples) =>
  (sum(
    samples
      .filter(({ path }) => path.content === 'pages')
      .map(({ rate }) => rate)
  ) *
    300) /
  2.5;

// ---------------------------------------------------------------- how long answers take

/** What half of the edge's own answers take at most, in the nearest region. */
const EDGE = 16;

/** The origin's answers, one spread for each path. */
const originSpreads = (samples: Samples): Spread[] =>
  samples
    .filter(({ toOrigin }) => toOrigin > 0)
    .map(({ path, toOrigin }) => ({
      rate: toOrigin,
      median: path.origin,
      tail: 0.5,
    }));

/** The time a share of visitors wait at most for the first byte at a moment, in milliseconds. */
export function firstByte(
  { regions }: Shown,
  samples: Samples,
  time: number,
  share: number
) {
  const shares = sum(regions.map(region => regionShare(region, time)));
  return percentile(
    regions.flatMap(region => {
      const part = regionShare(region, time) / shares;
      return [
        ...samples.map(({ hits }) => ({
          rate: hits * part,
          median: EDGE * region.slower,
          tail: 0.55,
        })),
        ...originSpreads(samples).map(spread => ({
          ...spread,
          rate: spread.rate * part,
          median: (EDGE + spread.median) * region.slower,
        })),
      ];
    }),
    share
  );
}

export const originTime = (samples: Samples, share: number) =>
  percentile(originSpreads(samples), share);

/** What each path on show was asked for in the hour up to a moment, from a sample every five minutes. */
export const hourly = (sampleAt: (time: number) => Samples, at: number) => {
  const hour = Array.from({ length: 12 }, (_, k) =>
    sampleAt(at - k * 5 * MINUTE)
  );
  return hour[0].map(
    (_, k) => (sum(hour.map(samples => samples[k].rate)) / 12) * 3600
  );
};

// ---------------------------------------------------------------- charts

/** A chart's rows: `figures` of the samples at each moment, under its time. */
const chart = <Figures extends Record<string, number>>(
  samples: readonly Samples[],
  { labels }: Moments,
  figures: (samples: Samples) => Figures
) => samples.map((at, k) => ({ time: labels[k], ...figures(at) }));

export const STATUSES = [
  { name: 'ok', label: '2xx' },
  { name: 'redirected', label: '3xx' },
  { name: 'mistaken', label: '4xx' },
  { name: 'failed', label: '5xx' },
] as const;

/** Requests a second by the status they were answered with. */
export const statusRows = (samples: readonly Samples[], moments: Moments) =>
  chart(samples, moments, at => {
    const redirected = sum(
      at.map(({ path, rate }) => rate * (path.redirected ?? 0))
    );
    const mistaken = sum(
      at.map(({ path, rate }) => rate * (path.mistaken ?? 0))
    );
    const failed = sum(at.map(sample => sample.failed));
    return {
      ok: tidy(requestsIn(at) - redirected - mistaken - failed),
      redirected: tidy(redirected),
      mistaken: tidy(mistaken),
      failed: tidy(failed),
    };
  });

/** The kinds of content among the paths on show. */
export const contentOf = ({ paths }: Shown) =>
  CONTENT.filter(({ id }) => paths.some(path => path.content === id));

/** Those of them the cache keeps any of. */
export const cachedContentOf = (shown: Shown) =>
  contentOf({ ...shown, paths: shown.paths.filter(path => path.cached > 0) });

const byContent = (
  kinds: ReturnType<typeof contentOf>,
  figure: (samples: Samples) => number
) => {
  return (at: Samples) =>
    Object.fromEntries(
      kinds.map(({ id }) => [
        id,
        tidy(figure(at.filter(({ path }) => path.content === id))),
      ])
    );
};

/** The share of each kind of content answered from the cache, in percent. */
export const cacheRows = (
  shown: Shown,
  samples: readonly Samples[],
  moments: Moments
) => chart(samples, moments, byContent(cachedContentOf(shown), cachedIn));

/** Requests a second for each kind of content that reach the origin. */
export const originRows = (
  shown: Shown,
  samples: readonly Samples[],
  moments: Moments
) =>
  chart(
    samples,
    moments,
    byContent(contentOf(shown), at => sum(at.map(({ toOrigin }) => toOrigin)))
  );

export const ANSWERS = [
  { name: 'hit', label: 'From cache' },
  { name: 'miss', label: 'Missed, from the origin' },
  { name: 'never', label: 'Never cached' },
] as const;

/** Requests a second by what the cache did with them. */
export const answerRows = (samples: readonly Samples[], moments: Moments) =>
  chart(samples, moments, at => {
    const past = (kept: boolean) =>
      sum(
        at
          .filter(({ path }) => path.cached > 0 === kept)
          .map(({ toOrigin }) => toOrigin)
      );
    return {
      hit: tidy(sum(at.map(({ hits }) => hits))),
      miss: tidy(past(true)),
      never: tidy(past(false)),
    };
  });

/** What half and 95% of the origin's answers take at most, in milliseconds. */
export const originTimeRows = (samples: readonly Samples[], moments: Moments) =>
  chart(samples, moments, at => ({
    half: originTime(at, 0.5),
    most: originTime(at, 0.95),
  }));

/**
 * Each region's share of the requests at a moment, in percent, the busiest
 * first, and how it compares with the busiest region's, on show or not.
 */
export function regionRows({ regions }: Shown, at: number) {
  const shares = REGIONS.map(region => regionShare(region, at));
  const most = Math.max(...shares);
  return regions
    .map(region => ({
      ...region,
      percent: round(percent(regionShare(region, at), sum(shares))),
      ofMost: percent(regionShare(region, at), most),
    }))
    .sort((a, b) => b.ofMost - a.ofMost);
}

/** The purge, at the charts' nearest moment, when the range and what's on show hold it. */
export function purgeMark(shown: Shown, { times, labels }: Moments) {
  const inRange = PURGED >= times[0] && PURGED <= times[times.length - 1];
  if (
    !inRange ||
    shown.site.id !== PURGE.site ||
    !contentOf(shown).some(({ id }) => id === PURGE.content)
  )
    return [];
  const apart = times.map(time => Math.abs(time - PURGED));
  return [
    {
      time: labels[apart.indexOf(Math.min(...apart))],
      label: PURGE.label,
    },
  ];
}

// ---------------------------------------------------------------- paths

export interface PathRow {
  path: string;
  /** Requests in the last hour. */
  requests: number;
  /** The share answered from the cache in percent, or null for a path that's never cached. */
  cached: number | null;
  /** What 95% of visitors wait for the first byte at most, in milliseconds. */
  firstByte: number;
  /** Megabytes sent in the last hour. */
  sent: number;
}

export function pathRows(shown: Shown, at: number): PathRow[] {
  const sample = samplesOf(shown);
  const now = sample(at);
  const hour = hourly(sample, at);
  return now.map((own, k) => {
    const requests = hour[k];
    return {
      path: own.path.path,
      requests: round(requests),
      cached: own.path.cached === 0 ? null : cachedIn([own]),
      firstByte: firstByte(shown, [own], at, 0.95),
      sent: (requests * own.path.size) / 1000,
    };
  });
}

// ---------------------------------------------------------------- how figures are written

/** `1.28M`, `48.2K` or `86`. */
const COMPACT = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
});
export const formatCount = (value: number) => COMPACT.format(value);

/** A time in whole milliseconds, as `1,268 ms`, kept on one line. */
export const formatMs = (value: number) =>
  `${Math.round(value).toLocaleString('en-US')}\u00a0ms`;

/** Requests a second, as `389.1 /s`, or `0.023 /s` for a quiet site, kept on one line. */
export const formatRate = (value: number) =>
  `${tidy(value).toLocaleString('en-US', { maximumFractionDigits: 6 })}\u00a0/s`;

/** Megabits a second in the unit that suits them, apart from the figure. */
export const bandwidth = (value: number): [string, string] =>
  value >= 1000
    ? [(value / 1000).toFixed(2), 'Gb/s']
    : value >= 1
      ? [String(tidy(value)), 'Mb/s']
      : [String(Math.round(value * 1000)), 'kb/s'];

export const formatSent = (megabytes: number) =>
  megabytes >= 1000
    ? `${round(megabytes / 1000, 1)} GB`
    : megabytes >= 1
      ? `${Math.round(megabytes)} MB`
      : `${Math.round(megabytes * 1000)} KB`;

// ---------------------------------------------------------------- alerts

/** The rules that watch what's on show. One that has nothing to watch there is left out. */
export function alertRules(
  shown: Shown,
  at: number
): (AlertRule & { row: 'cache' | 'origin' })[] {
  const all = samplesOf(shown);
  const kept = shown.paths.filter(({ cached }) => cached > 0);
  const cacheable = samplesOf({ ...shown, paths: kept });
  return [
    ...(kept.length > 0
      ? [
          {
            id: 'misses',
            row: 'cache' as const,
            name: 'Cache missing too much',
            summary: 'Over 20% of what it can keep, for 10 minutes',
            ...watch(time => 100 - cachedIn(cacheable(time)), {
              limit: 20,
              hold: 10,
              at,
            }),
          },
        ]
      : []),
    {
      id: 'origin-errors',
      row: 'origin',
      name: 'Origin failing',
      summary: 'Over 2% of its answers for 5 minutes',
      ...watch(time => failedIn(all(time)), { limit: 2, hold: 5, at }),
    },
    {
      id: 'origin-slow',
      row: 'origin',
      name: 'Origin slow',
      summary: 'p95 over 900 ms for 15 minutes',
      ...watch(time => originTime(all(time), 0.95), {
        limit: 900,
        hold: 15,
        at,
        format: formatMs,
      }),
    },
  ];
}
