// The figures, worked out from the services and a moment. A latency is
// spread as a log-normal, so the heat map's buckets, each service's 95th
// percentile and the page's own are the same requests counted three ways. A
// real store answers the same questions, so each function here is a query to
// replace.
import { watch, type AlertRule } from '../blocks/dashboard-panels';
import {
  percentile,
  quickerThan,
  signal,
  type Moments,
} from '../blocks/dashboard-shell';
import {
  REGIONS,
  RELEASE,
  SERVICES,
  type Environment,
  type Region,
  type Service,
} from './services.ts';

const MINUTE = 60_000;

/** When services.ts was true: the release is counted back from here. */
const RELEASED = Date.now() - RELEASE.minutesAgo * MINUTE;

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
const round = (value: number, places = 0) =>
  Math.round(value * 10 ** places) / 10 ** places;
/** Whole, or to two figures under 10, where a quiet service's sit. */
const tidy = (value: number) =>
  value < 10 ? Number(value.toPrecision(2)) : Math.round(value);

/** What the page shows: an environment's services, or one, in one region or all of them. */
export interface Shown {
  environment: Environment;
  service: string | null;
  region: string | null;
  services: Service[];
  regions: Region[];
}

export function shownOf(
  environment: Environment,
  service: string | null,
  region: string | null
): Shown {
  return {
    environment,
    service,
    region,
    services: SERVICES.filter(
      ({ name }) => service === null || name === service
    ),
    regions: REGIONS.filter(({ id }) => region === null || id === region),
  };
}

/** Whether a service runs the release that broke it at a moment. */
const isBroken = ({ environment }: Shown, service: Service, time: number) =>
  service.name === RELEASE.service &&
  environment === RELEASE.environment &&
  time >= RELEASED;

/** Requests a second. */
export function rateOf(shown: Shown, service: Service) {
  const scale = shown.environment === 'production' ? 1 : 0.03;
  const base =
    service.rate * scale * sum(shown.regions.map(region => region.share));
  return signal(service.seed, {
    base,
    spread: base * 0.16,
    day: base * 0.22,
  });
}

/** The share of requests that fail, in percent. */
export function errorsOf(shown: Shown, service: Service) {
  const usual = signal(service.seed + 100, {
    base: service.errors,
    spread: service.errors * 0.7,
  });
  const sway = signal(service.seed + 101, {
    base: RELEASE.errors,
    spread: RELEASE.errors * 0.12,
  });
  return (time: number) =>
    usual(time) + (isBroken(shown, service, time) ? sway(time) : 0);
}

/** The requests of some services that fail, in percent of all of them. */
export function errorShare(shown: Shown) {
  const each = shown.services.map(service => ({
    rate: rateOf(shown, service),
    errors: errorsOf(shown, service),
  }));
  return (time: number) => {
    const rates = each.map(({ rate }) => rate(time));
    return (
      sum(each.map(({ errors }, k) => errors(time) * rates[k])) / sum(rates)
    );
  };
}

export const requests = (shown: Shown) => {
  const rates = shown.services.map(service => rateOf(shown, service));
  return (time: number) => sum(rates.map(rate => rate(time)));
};

/** A time in milliseconds, as `1,268`. */
export const formatMs = (value: number) => value.toLocaleString('en-US');

/** Requests a second in the unit that suits them: `3.5k` or `86`. */
export const formatRate = (value: number) =>
  value >= 1000
    ? `${(value / 1000).toFixed(2)}k`
    : String(Math.round(value * 10) / 10);

// ---------------------------------------------------------------- latency

/** How a service's requests were spread at a moment, one part for each region. */
function spreads(shown: Shown, service: Service) {
  const rate = rateOf(shown, service);
  const sway = signal(service.seed + 200, { base: 1, spread: 0.14 });
  const shares = sum(shown.regions.map(region => region.share));
  return (time: number) => {
    const median =
      service.median *
      sway(time) *
      (isBroken(shown, service, time) ? RELEASE.slower : 1);
    return shown.regions.map(region => ({
      rate: (rate(time) * region.share) / shares,
      median: median * region.slower,
      tail: service.tail,
    }));
  };
}

/** The time that 95% of the requests of some services take at most, in milliseconds. */
export function p95(shown: Shown, services: readonly Service[]) {
  const each = services.map(service => spreads(shown, service));
  return (time: number) =>
    percentile(
      each.flatMap(spread => spread(time)),
      0.95
    );
}

/** The heat map's buckets, slowest first: what each is called and where it ends, in milliseconds. */
export const BUCKETS = [
  { label: 'over 2 s', to: Infinity },
  { label: '2 s', to: 2000 },
  { label: '1 s', to: 1000 },
  { label: '500 ms', to: 500 },
  { label: '250 ms', to: 250 },
  { label: '100 ms', to: 100 },
  { label: '50 ms', to: 50 },
  { label: '25 ms', to: 25 },
];

/** Requests a second in each bucket, over time. */
export function latencyCells(shown: Shown, { times, labels }: Moments) {
  const each = shown.services.map(service => spreads(shown, service));
  return times.flatMap((time, k) => {
    const parts = each.flatMap(spread => spread(time));
    const all = sum(parts.map(part => part.rate));
    const upTo = BUCKETS.map(({ to }) =>
      to === Infinity ? all : quickerThan(parts, to)
    );
    return BUCKETS.map(({ label }, b) => ({
      x: labels[k],
      y: label,
      value: tidy(Math.max(0, upTo[b] - (upTo[b + 1] ?? 0))),
    }));
  });
}

// ---------------------------------------------------------------- the goal

/** The share of requests that has to succeed over 30 days, in percent. */
export const AVAILABILITY_GOAL = 99.9;

/** The share that did, in percent: the usual failures, and the release's for as long as it has run. */
export function availability(shown: Shown, at: number) {
  const weights = shown.services.map(service => service.rate);
  const failed = shown.services.map(service => {
    const minutes = isBroken(shown, service, at) ? (at - RELEASED) / MINUTE : 0;
    return service.errors + (RELEASE.errors * minutes) / (30 * 24 * 60);
  });
  return round(
    100 - sum(failed.map((share, k) => share * weights[k])) / sum(weights),
    3
  );
}

// ---------------------------------------------------------------- rows

export interface ServiceRow {
  name: string;
  rate: number;
  /** Its requests over the range, for the trend. */
  trend: number[];
  errors: number;
  p95: number;
  goal: number;
}

export function serviceRows(shown: Shown, { times }: Moments): ServiceRow[] {
  const at = times[times.length - 1];
  return shown.services.map(service => {
    const rate = rateOf(shown, service);
    return {
      name: service.name,
      rate: round(rate(at), 1),
      trend: times.filter((_, k) => k % 3 === 0).map(time => tidy(rate(time))),
      errors: round(errorsOf(shown, service)(at), 2),
      p95: p95(shown, [service])(at),
      goal: service.goal,
    };
  });
}

/** Each service's error rate over time, in percent. */
export function errorRows(shown: Shown, { times, labels }: Moments) {
  const each = shown.services.map(service => ({
    name: service.name,
    errors: errorsOf(shown, service),
  }));
  return times.map((time, k) => ({
    time: labels[k],
    ...Object.fromEntries(
      each.map(({ name, errors }) => [name, round(errors(time), 2)])
    ),
  }));
}

/** What a failed request was answered with, and its usual share of them. */
export const STATUSES = [
  { name: 's500', label: '500 Internal error', share: 0.4 },
  { name: 's502', label: '502 Bad gateway', share: 0.25 },
  { name: 's503', label: '503 Unavailable', share: 0.2 },
  { name: 's504', label: '504 Timed out', share: 0.15 },
];

/** Failed requests a minute, by what they were answered with. */
export function failureRows(shown: Shown, { times, labels }: Moments) {
  const all = requests(shown);
  const share = errorShare(shown);
  return times.map((time, k) => {
    const failed = all(time) * 60 * (share(time) / 100);
    return {
      time: labels[k],
      ...Object.fromEntries(
        STATUSES.map(({ name, share: part }) => [name, tidy(failed * part)])
      ),
    };
  });
}

export interface CallRow {
  id: string;
  from: string;
  to: string;
  rate: number;
  errors: number;
  p95: number;
}

/** What calls what: the calls the services on show make, and the ones made to them. */
export function callRows(shown: Shown, at: number): CallRow[] {
  return SERVICES.flatMap(from =>
    from.calls
      .filter(
        ({ to }) =>
          shown.service === null ||
          from.name === shown.service ||
          to === shown.service
      )
      .flatMap(({ to, times }) => {
        const target = SERVICES.find(({ name }) => name === to);
        if (!target) return [];
        return [
          {
            id: `${from.name} ${to}`,
            from: from.name,
            to,
            rate: round(rateOf(shown, from)(at) * times, 1),
            errors: round(errorsOf(shown, target)(at), 2),
            p95: p95(shown, [target])(at),
          },
        ];
      })
  );
}

/** The release, at the chart's nearest moment, when the range and what's on show hold it. */
export function releaseMark(shown: Shown, { times, labels }: Moments) {
  const inRange = RELEASED >= times[0] && RELEASED <= times[times.length - 1];
  if (
    !inRange ||
    shown.environment !== RELEASE.environment ||
    !shown.services.some(({ name }) => name === RELEASE.service)
  )
    return [];
  const apart = times.map(time => Math.abs(time - RELEASED));
  return [
    {
      time: labels[apart.indexOf(Math.min(...apart))],
      label: `${RELEASE.service} ${RELEASE.version}`,
    },
  ];
}

// ---------------------------------------------------------------- alerts

const ERROR_LIMIT = 1;

/** The rules for each service on show: its error rate, and its latency against its goal. */
export function alertRules(
  shown: Shown,
  at: number
): (AlertRule & { row: 'services' })[] {
  return shown.services.flatMap(service => [
    {
      id: `${service.name}-errors`,
      row: 'services' as const,
      name: `${service.name} is failing`,
      summary: `Over ${ERROR_LIMIT}% of requests for 10 minutes`,
      ...watch(errorsOf(shown, service), { limit: ERROR_LIMIT, hold: 10, at }),
    },
    {
      id: `${service.name}-slow`,
      row: 'services' as const,
      name: `${service.name} is slow`,
      summary: `p95 over ${formatMs(service.goal)} ms for 2 hours`,
      ...watch(p95(shown, [service]), {
        limit: service.goal,
        hold: 120,
        at,
        format: value => `${formatMs(value)} ms`,
      }),
    },
  ]);
}
