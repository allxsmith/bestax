// Tidewell's mock API: the sales figures, worked out in the browser from the
// deals and the reps' calls, beside the auth kit's handlers. Every figure
// follows the scope in the address: a period and a territory. A real
// backend answers the same paths, and checks the session on each, which
// this mock leaves to the routes' guards.
import { http, HttpResponse } from 'msw/http';
import {
  EARLIER_QUARTERS,
  HISTORY,
  INDUSTRIES,
  MONTH_START,
  OPEN_STAGES,
  QUARTER_END,
  QUARTER_START,
  REPS,
  SKILLS,
  SOURCES,
  STAGE_ODDS,
  TERRITORIES,
  TODAY,
  YEAR_START,
  addDays,
  daysBetween,
  seeded,
  type Deal,
  type Period,
  type Rep,
  type Stage,
} from '../data/seed';
import type {
  Activity,
  Bucket,
  CallRow,
  Layout,
  Overview,
  Pipeline,
  Range,
  RepDetail,
  RepStat,
  RepsData,
  TerritoriesData,
  Totals,
  Win,
  ForecastData,
} from '../api';
import { scopeOf } from '../api';
import { store, type Call } from './store';

const json = (body: unknown, status = 200) =>
  HttpResponse.json(body as object, { status });
const fail = (status: number, message: string) =>
  json({ error: { code: 'invalid', message } }, status);

async function body<T>(request: Request): Promise<Partial<T>> {
  return ((await request.json().catch(() => ({}))) ?? {}) as Partial<T>;
}

const known = (values: (number | null)[]) =>
  values.filter((v): v is number => v !== null);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const total = (deals: Deal[]) => sum(deals.map(d => d.amount));
const mean = (values: number[]) =>
  values.length ? sum(values) / values.length : 0;
const territoryName = (id: string) =>
  TERRITORIES.find(t => t.id === id)?.name ?? id;
const repName = (id: string) => REPS.find(r => r.id === id)?.name ?? id;

/** Whether a rep was on the team before this year. */
const veteran = (rep: Rep) => !rep.since.endsWith('2026');

/** A rep's share of what the team booked earlier in the year, by quota among those there then. */
function earlierShare(rep: Rep) {
  if (!veteran(rep)) return 0;
  return rep.quota / sum(REPS.filter(veteran).map(r => r.quota));
}

const START: Record<Period, string> = {
  month: MONTH_START,
  quarter: QUARTER_START,
  year: YEAR_START,
};

function rangeOf(period: Period): Range {
  if (period === 'month') {
    return { label: 'December 2026 · Dec 1 – 31', tag: 'Day 16 of 31' };
  }
  if (period === 'year') {
    return { label: '2026 · Jan 1 – Dec 31', tag: 'Q4 of 4' };
  }
  return { label: 'Q4 2026 · Oct 1 – Dec 31', tag: 'Week 11 of 13' };
}

/** What a rep is held to over a period: the quarter's quota, a month's third of it, or the year's. */
function quotaFor(rep: Rep, period: Period) {
  if (period === 'month') return rep.quota / 3;
  if (period === 'year') {
    return (
      rep.quota + earlierShare(rep) * sum(EARLIER_QUARTERS.map(q => q.target))
    );
  }
  return rep.quota;
}

/** What a rep booked over a period: their wins in it, and for the year their share of earlier quarters. */
function bookedFor(rep: Rep, period: Period, deals: Deal[]) {
  const won = deals.filter(
    d => d.owner === rep.id && d.stage === 'Won' && d.close >= START[period]
  );
  const earlier =
    period === 'year'
      ? earlierShare(rep) * sum(EARLIER_QUARTERS.map(q => q.booked))
      : 0;
  return total(won) + earlier;
}

/** The scope an address asks for: the period, and the reps and deals in the territory. */
async function scoped(url: string) {
  const scope = scopeOf(url);
  const all = await store.deals();
  const inTerritory = (territory: string) =>
    scope.territory === 'all' || territory === scope.territory;
  const reps = REPS.filter(r => inTerritory(r.territory));
  const deals = all.filter(d => inTerritory(d.territory));
  return { ...scope, reps, deals, all };
}

type Scoped = Awaited<ReturnType<typeof scoped>>;

/** The team's growth on last year in a scope, weighted by quota. */
function growthOf(s: Scoped) {
  const quota = sum(s.reps.map(r => r.quota)) || 1;
  return (
    sum(
      s.reps.map(
        r =>
          (TERRITORIES.find(t => t.id === r.territory)?.growth ?? 0) * r.quota
      )
    ) / quota
  );
}

async function totalsFor(s: Scoped): Promise<Totals> {
  const calls = await store.calls();
  const target = sum(s.reps.map(r => quotaFor(r, s.period)));
  const closed = sum(s.reps.map(r => bookedFor(r, s.period, s.deals)));
  const quarterClosed = sum(s.reps.map(r => bookedFor(r, 'quarter', s.deals)));
  const commitQ = sum(s.reps.map(r => calls[r.id]?.commit ?? r.commit));
  const bestQ = sum(s.reps.map(r => calls[r.id]?.best ?? r.best));
  // Every period here ends with the quarter, so the calls' upside lands in each.
  const commit = closed + Math.max(commitQ - quarterClosed, 0);
  const best = closed + Math.max(bestQ - quarterClosed, 0);
  const span = daysBetween(START[s.period], QUARTER_END) + 1;
  const gone = daysBetween(START[s.period], TODAY) + 1;
  return {
    target,
    closed,
    commit,
    best,
    lastYear: closed / (1 + growthOf(s)),
    pace: (target * gone) / span,
  };
}

/** The periods' slices of time: weeks of the quarter or the month, months of the year. */
function slicesOf(
  period: Period
): { label: string; from: string; to: string }[] {
  if (period === 'year') {
    return [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ].map((label, k) => {
      const from = `2026-${String(k + 1).padStart(2, '0')}-01`;
      const to =
        k === 11
          ? '2026-12-31'
          : addDays(`2026-${String(k + 2).padStart(2, '0')}-01`, -1);
      return { label, from, to };
    });
  }
  const start = START[period];
  const count = period === 'month' ? 5 : 13;
  return Array.from({ length: count }, (_, k) => {
    const from = addDays(start, k * 7);
    const to = k === count - 1 ? QUARTER_END : addDays(from, 6);
    return {
      label: period === 'month' ? `Dec ${1 + k * 7}` : `W${k + 1}`,
      from,
      to,
    };
  });
}

/** Booked to date, slice by slice and adding up, with last year's line and the forecast's range after today. */
function bucketsFor(s: Scoped, totals: Totals): Bucket[] {
  const slices = slicesOf(s.period);
  const now = slices.findIndex(
    slice => slice.from <= TODAY && TODAY <= slice.to
  );
  const won = s.deals.filter(d => d.stage === 'Won');
  const earlierMonth = (k: number) => {
    // A quarter of earlier bookings spread over its three months.
    const q = EARLIER_QUARTERS[Math.floor(k / 3)];
    const share = sum(s.reps.map(earlierShare));
    return q.booked * share * [0.3, 0.33, 0.37][k % 3];
  };
  let running = 0;
  const lastYearScale = totals.lastYear / Math.max(totals.closed, 1);
  const rows = slices.map((slice, k): Bucket => {
    running +=
      s.period === 'year' && k < 9
        ? earlierMonth(k)
        : total(won.filter(d => d.close >= slice.from && d.close <= slice.to));
    return {
      label: slice.label,
      booked: k <= now ? running : null,
      lastYear: 0,
      forecast: null,
      low: null,
      high: null,
    };
  });
  // Last year's line runs the whole period, its shape this year's and its
  // level what last year had booked by now.
  const steps = rows.length;
  rows.forEach((row, k) => {
    const sofar = rows[Math.min(k, now)].booked ?? 0;
    const ahead =
      k > now ? (totals.closed * (k - now)) / Math.max(now + 1, 1) : 0;
    row.lastYear = Math.round((sofar + ahead) * lastYearScale);
  });
  // The forecast runs from today's figure to the calls at the period's end.
  const left = steps - 1 - now;
  rows.forEach((row, k) => {
    if (k < now) return;
    const t = left === 0 ? 1 : (k - now) / left;
    row.forecast = Math.round(
      totals.closed + (totals.commit - totals.closed) * t
    );
    row.low = Math.round(
      totals.closed + (totals.commit - totals.closed) * 0.58 * t
    );
    row.high = Math.round(totals.closed + (totals.best - totals.closed) * t);
  });
  return rows;
}

const RANK: Record<Stage, number> = {
  Qualified: 0,
  Demo: 1,
  Proposal: 2,
  Negotiation: 3,
  Won: 4,
  Lost: -1,
};

/** The deals a period saw: created in it, or closed in it. */
const touched = (s: Scoped) =>
  s.deals.filter(
    d => d.created >= START[s.period] || d.close >= START[s.period]
  );

const reachedRank = (d: Deal) => (d.stage === 'Won' ? 4 : RANK[d.reached]);

/**
 * The win rate, the average deal and the days a won deal took, or null for
 * each where there's nothing to take it from, so a page writes a dash
 * rather than a zero that reads as a figure.
 */
function rates(won: Deal[], lost: Deal[]) {
  const closed = won.length + lost.length;
  return {
    winRate: closed ? won.length / closed : null,
    avgDeal: won.length ? total(won) / won.length : null,
    cycle: won.length
      ? Math.round(mean(won.map(d => daysBetween(d.created, d.close))))
      : null,
  };
}

function repStat(rep: Rep, s: Scoped): RepStat {
  const mine = s.deals.filter(d => d.owner === rep.id);
  const won = mine.filter(d => d.stage === 'Won' && d.close >= START[s.period]);
  const lost = mine.filter(
    d => d.stage === 'Lost' && d.close >= START[s.period]
  );
  const booked = bookedFor(rep, s.period, s.deals);
  const quota = quotaFor(rep, s.period);
  // The last twelve weeks, whatever the period, from every win.
  const everWon = mine.filter(d => d.stage === 'Won');
  const trend = Array.from({ length: 12 }, (_, k) => {
    const from = addDays(TODAY, -7 * (12 - k));
    const to = addDays(from, 6);
    return total(everWon.filter(d => d.close >= from && d.close <= to));
  });
  return {
    id: rep.id,
    name: rep.name,
    title: rep.title,
    territory: territoryName(rep.territory),
    booked,
    quota,
    attainment: Math.round((booked / quota) * 100),
    ...rates(won, lost),
    won: won.length,
    pipeline: total(mine.filter(d => OPEN_STAGES.includes(d.stage))),
    trend,
  };
}

const winOf = (d: Deal): Win => {
  const days = daysBetween(d.close, TODAY);
  return {
    id: d.id,
    company: d.company,
    product: d.product,
    owner: repName(d.owner),
    amount: d.amount,
    when: days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`,
  };
};

async function overview(url: string): Promise<Overview> {
  const s = await scoped(url);
  const totals = await totalsFor(s);
  const seen = touched(s);
  const won = seen.filter(d => d.stage === 'Won');
  const lost = seen.filter(d => d.stage === 'Lost');
  const open = s.deals.filter(d => OPEN_STAGES.includes(d.stage));
  // Coverage counts the open deals due to close before the period ends.
  const due = open.filter(d => d.close <= QUARTER_END);
  const left = totals.target - totals.closed;
  const everywhere = { ...s, territory: 'all', reps: REPS, deals: s.all };
  return {
    range: rangeOf(s.period),
    totals,
    buckets: bucketsFor(s, totals),
    kpis: {
      ...rates(won, lost),
      winRateChange: 0.021,
      avgDealChange: 0.065,
      cycleChange: -4,
      coverage: left > 0 ? total(due) / left : null,
      coverageChange: 0.4,
    },
    funnel: (
      ['Qualified', 'Demo', 'Proposal', 'Negotiation', 'Won'] as Stage[]
    ).map(stage => ({
      stage,
      count: seen.filter(d => reachedRank(d) >= RANK[stage]).length,
    })),
    // The map shows every territory, so a filtered page still has its place.
    territories: TERRITORIES.map(t => {
      const reps = REPS.filter(r => r.territory === t.id);
      const booked = sum(
        reps.map(r => bookedFor(r, s.period, everywhere.deals))
      );
      const target = sum(reps.map(r => quotaFor(r, s.period)));
      return {
        id: t.id,
        name: t.name,
        attainment: Math.round((booked / target) * 100),
      };
    }),
    leaders: s.reps
      .map(rep => repStat(rep, s))
      .sort((a, b) => b.booked - a.booked),
    wins: s.deals
      .filter(d => d.stage === 'Won' && d.close >= START[s.period])
      .sort((a, b) => b.close.localeCompare(a.close) || b.amount - a.amount)
      .slice(0, 5)
      .map(winOf),
    upcoming: open
      .filter(d => d.stage === 'Negotiation')
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8)
      .map(d => ({ ...winOf(d), when: 'Just now' })),
  };
}

const AGES: [string, number, number][] = [
  ['0–7 days', 0, 7],
  ['8–14 days', 8, 14],
  ['15–30 days', 15, 30],
  ['31–60 days', 31, 60],
  ['Over 60', 61, Infinity],
];

async function pipeline(url: string): Promise<Pipeline> {
  const s = await scoped(url);
  const open = s.deals.filter(d => OPEN_STAGES.includes(d.stage));
  const created = s.deals.filter(d => d.created >= START[s.period]);
  const seen = touched(s);
  // Each deal flows from Qualified up to the furthest stage it reached, then
  // out: won from Negotiation, lost from where it stopped, or still open
  // where it stands.
  const NODES = [
    'Qualified',
    'Demo',
    'Proposal',
    'Negotiation',
    'Won',
    'Still open',
    'Lost',
  ];
  const counts = new Map<string, number>();
  const add = (from: number, to: number) =>
    counts.set(`${from}>${to}`, (counts.get(`${from}>${to}`) ?? 0) + 1);
  for (const d of seen) {
    const top = d.stage === 'Won' ? 3 : RANK[d.reached];
    for (let k = 0; k < top; k++) add(k, k + 1);
    if (d.stage === 'Won') add(3, 4);
    else if (d.stage === 'Lost') add(top, 6);
    else add(top, 5);
  }
  const slices = slicesOf(s.period).filter(slice => slice.from <= TODAY);
  const sources = slices
    .map(slice => ({
      label: slice.label,
      ...(Object.fromEntries(
        SOURCES.map(source => [
          source,
          total(
            created.filter(
              d =>
                d.source === source &&
                d.created >= slice.from &&
                d.created <= slice.to
            )
          ),
        ])
      ) as Record<(typeof SOURCES)[number], number>),
    }))
    // A year's months before any deal here was made are left off.
    .filter((_row, k, rows) =>
      rows.slice(0, k + 1).some(r => SOURCES.some(x => r[x] > 0))
    );
  const late = open.filter(d => d.daysInStage > 30);
  return {
    range: rangeOf(s.period),
    kpis: {
      open: total(open),
      openCount: open.length,
      weighted: sum(open.map(d => (d.amount * STAGE_ODDS[d.stage]) / 100)),
      created: total(created),
      createdCount: created.length,
      avgAge: Math.round(mean(open.map(d => daysBetween(d.created, TODAY)))),
    },
    flow: {
      nodes: NODES.map(name => ({ name })),
      links: [...counts].map(([key, value]) => {
        const [source, target] = key.split('>').map(Number);
        return { source, target, value };
      }),
    },
    sources,
    aging: OPEN_STAGES.flatMap(stage =>
      AGES.map(([bucket, low, high]) => ({
        stage,
        bucket,
        count: open.filter(
          d =>
            d.stage === stage && d.daysInStage >= low && d.daysInStage <= high
        ).length,
      }))
    ),
    ages: AGES.map(([bucket]) => bucket),
    late: { count: late.length, amount: total(late) },
    stalled: [...late].sort((a, b) => b.amount - a.amount).slice(0, 6),
  };
}

async function reps(url: string): Promise<RepsData> {
  const s = await scoped(url);
  const stats = s.reps
    .map(rep => repStat(rep, s))
    .sort((a, b) => b.booked - a.booked);
  return {
    range: rangeOf(s.period),
    team: {
      booked: sum(stats.map(r => r.booked)),
      quota: sum(stats.map(r => r.quota)),
      atQuota: stats.filter(r => r.attainment >= 100).length,
      ramping: s.reps.filter(r => !veteran(r)).length,
    },
    reps: stats,
  };
}

async function repDetail(id: string, url: string): Promise<RepDetail | null> {
  const rep = REPS.find(r => r.id === id);
  if (!rep) return null;
  // A rep's page shows the rep wherever the heading's territory points.
  const s = { ...(await scoped(url)), territory: 'all', reps: REPS };
  s.deals = s.all;
  const stat = repStat(rep, s);
  const everyone = REPS.map(r => repStat(r, s));
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const next = seeded(rep.quota);
  const mine = s.deals.filter(d => d.owner === rep.id);
  // An earlier quarter's months vary, and add up to the rep's share of it,
  // as the Year view's figures count it.
  const spread = EARLIER_QUARTERS.map(q => {
    const weights = [0, 1, 2].map(() => 0.82 + next() * 0.36);
    const whole = sum(weights);
    const share = earlierShare(rep) * q.booked;
    const months = weights.map(w => Math.round((share * w) / whole));
    months[2] += Math.round(share) - sum(months);
    return months;
  });
  const monthly = months.map((month, k) => {
    const quota =
      k < 9
        ? (earlierShare(rep) * EARLIER_QUARTERS[Math.floor(k / 3)].target) / 3
        : rep.quota / 3;
    if (k < 9) {
      return { month, quota, booked: spread[Math.floor(k / 3)][k % 3] };
    }
    const from = `2026-${String(k + 1).padStart(2, '0')}-01`;
    const to =
      k === 11
        ? QUARTER_END
        : addDays(`2026-${String(k + 2).padStart(2, '0')}-01`, -1);
    return {
      month,
      quota,
      booked: total(
        mine.filter(d => d.stage === 'Won' && d.close >= from && d.close <= to)
      ),
    };
  });
  const recentWins = mine
    .filter(d => d.stage === 'Won')
    .sort((a, b) => b.close.localeCompare(a.close))
    .slice(0, 2);
  const moves = mine
    .filter(d => OPEN_STAGES.includes(d.stage))
    .sort((a, b) => a.daysInStage - b.daysInStage)
    .slice(0, 3);
  const verbs: Record<string, [string, Activity['color'], string]> = {
    Qualified: ['user-check', 'info', 'Qualified'],
    Demo: ['calendar-check', 'primary', 'Booked a demo with'],
    Proposal: ['file-signature', 'link', 'Sent a proposal to'],
    Negotiation: ['arrow-right', 'warning', 'Moved to negotiation with'],
  };
  const when = (days: number) =>
    days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
  const activity: (Activity & { days: number })[] = [
    ...recentWins.map(d => ({
      id: `w-${d.id}`,
      icon: 'trophy',
      color: 'success' as const,
      text: `Won ${d.company}`,
      detail: `${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(d.amount)} · ${d.product}`,
      days: daysBetween(d.close, TODAY),
      when: '',
    })),
    ...moves.map(d => {
      const [icon, color, verb] = verbs[d.stage];
      return {
        id: `m-${d.id}`,
        icon,
        color,
        text: `${verb} ${d.company}`,
        detail: d.next,
        days: d.daysInStage,
        when: '',
      };
    }),
  ];
  const teamSkills = SKILLS.map((_, k) =>
    Math.round(mean(REPS.map(r => r.skills[k])))
  );
  return {
    range: rangeOf(s.period),
    rep: {
      ...stat,
      email: rep.email,
      since: rep.since,
      ramping: !veteran(rep),
    },
    team: {
      winRate: mean(known(everyone.map(r => r.winRate))),
      avgDeal: mean(known(everyone.map(r => r.avgDeal))),
      cycle: Math.round(mean(known(everyone.map(r => r.cycle)))),
    },
    skills: SKILLS.map((skill, k) => ({
      skill,
      rep: rep.skills[k],
      team: teamSkills[k],
    })),
    monthly,
    deals: mine
      .filter(d => OPEN_STAGES.includes(d.stage))
      .sort((a, b) => a.close.localeCompare(b.close))
      .slice(0, 5),
    activity: activity
      .sort((a, b) => a.days - b.days)
      .slice(0, 5)
      .map(({ days, ...a }) => ({ ...a, when: when(days) })),
  };
}

async function territories(url: string): Promise<TerritoriesData> {
  const s = await scoped(url);
  const wonIn = s.all.filter(
    d => d.stage === 'Won' && d.close >= START[s.period]
  );
  // The Year view carries the earlier quarters too, which have no deals here:
  // each territory's are spread over its industries as its wins this quarter
  // are, so the blocks add up to what the territories booked.
  const yearScale = (territory: string) => {
    if (s.period !== 'year') return 1;
    const reps = REPS.filter(r => r.territory === territory);
    const quarter = sum(reps.map(r => bookedFor(r, 'quarter', s.all)));
    const year = sum(reps.map(r => bookedFor(r, 'year', s.all)));
    return quarter ? year / quarter : 1;
  };
  return {
    range: rangeOf(s.period),
    territories: TERRITORIES.map(t => {
      const reps = REPS.filter(r => r.territory === t.id);
      const booked = sum(reps.map(r => bookedFor(r, s.period, s.all)));
      const target = sum(reps.map(r => quotaFor(r, s.period)));
      return {
        id: t.id,
        name: t.name,
        accounts: t.accounts,
        growth: t.growth,
        booked,
        target,
        attainment: Math.round((booked / target) * 100),
        reps: reps.map(r => ({ id: r.id, name: r.name })),
      };
    }),
    industries: INDUSTRIES.map(name => {
      const children = TERRITORIES.map(t => ({
        name: t.name,
        value: Math.round(
          total(
            wonIn.filter(d => d.industry === name && d.territory === t.id)
          ) * yearScale(t.id)
        ),
      })).filter(c => c.value > 0);
      return { name, value: sum(children.map(c => c.value)), children };
    })
      .filter(i => i.value > 0)
      .sort((a, b) => b.value - a.value),
  };
}

async function forecast(url: string): Promise<ForecastData> {
  // The forecast is the quarter's, whatever period the other pages show.
  const s = { ...(await scoped(url)), period: 'quarter' as Period };
  const totals = await totalsFor(s);
  const calls = await store.calls();
  // Past quarters belong to the reps who were there then, as the Year
  // view's figures count them.
  const share = sum(s.reps.map(earlierShare));
  const next = seeded(11);
  const weeks = 11;
  const history = Array.from({ length: weeks }, (_, k) => {
    const t = k / (weeks - 1);
    const wiggle = k === weeks - 1 ? 0 : (next() - 0.5) * 0.02;
    return {
      week: `W${k + 1}`,
      commit: Math.round(totals.commit * (0.875 + 0.125 * t + wiggle)),
      best: Math.round(totals.best * (0.9 + 0.1 * t + wiggle)),
    };
  });
  const ahead: [string, number, number, number][] = [
    ['Q1 27', 0.945, 0.045, 0.1],
    ['Q2 27', 1.04, 0.06, 0.13],
    ['Q3 27', 1.09, 0.07, 0.16],
    ['Q4 27', 1.19, 0.08, 0.18],
  ];
  const outlook: ForecastData['outlook'] = [
    ...HISTORY.map(h => ({
      quarter: h.quarter,
      booked: Math.round(h.booked * share),
    })),
    {
      quarter: 'Q4 26',
      booked: totals.commit,
      forecast: totals.commit,
      low50: totals.commit,
      high50: totals.commit,
      low90: totals.commit,
      high90: totals.commit,
    },
    ...ahead.map(([quarter, f, b50, b90]) => {
      const forecast = totals.commit * f;
      return {
        quarter,
        forecast: Math.round(forecast),
        low50: Math.round(forecast * (1 - b50)),
        high50: Math.round(forecast * (1 + b50)),
        low90: Math.round(forecast * (1 - b90)),
        high90: Math.round(forecast * (1 + b90)),
      };
    }),
  ];
  const rows: CallRow[] = s.reps.map(rep => ({
    id: rep.id,
    name: rep.name,
    quota: rep.quota,
    closed: bookedFor(rep, 'quarter', s.deals),
    commit: calls[rep.id]?.commit ?? rep.commit,
    best: calls[rep.id]?.best ?? rep.best,
    sent: calls[rep.id]?.sent ?? null,
  }));
  return {
    range: rangeOf('quarter'),
    totals,
    history,
    outlook,
    calls: rows,
    submitted: await store.submitted(),
    waiting: REPS.filter(rep => !calls[rep.id]?.sent).map(rep => rep.name),
  };
}

async function layout(): Promise<Layout> {
  const deals = await store.deals();
  const calls = await store.calls();
  const open = deals.filter(d => OPEN_STAGES.includes(d.stage));
  const newest = deals
    .filter(d => d.stage === 'Won')
    .sort((a, b) => b.close.localeCompare(a.close))[0];
  const missing = REPS.filter(r => !calls[r.id]?.sent);
  const stalled = open.filter(d => d.daysInStage > 45);
  return {
    counts: {
      open: open.length,
      reps: REPS.length,
      territories: TERRITORIES.length,
    },
    territories: TERRITORIES.map(t => ({ id: t.id, name: t.name })),
    reps: REPS.map(r => ({ id: r.id, name: r.name })),
    deals: open.map(d => ({ id: d.id, company: d.company, stage: d.stage })),
    notices: [
      ...(newest
        ? [
            {
              id: 'n-win',
              icon: 'trophy',
              color: 'success' as const,
              text: `${repName(newest.owner)} won ${newest.company}.`,
              minutes: 42,
              unread: true,
            },
          ]
        : []),
      ...missing.map(r => ({
        id: `n-call-${r.id}`,
        icon: 'hourglass-half',
        color: 'warning' as const,
        text: `${r.name}'s forecast call isn't in yet. Calls lock Friday.`,
        minutes: 180,
        unread: true,
      })),
      {
        id: 'n-stalled',
        icon: 'triangle-exclamation',
        color: 'danger' as const,
        text: `${stalled.length} deals have sat at one stage for over 45 days.`,
        minutes: 60 * 26,
      },
    ],
  };
}

const PRODUCTS = [
  'Growth plan',
  'Scale plan',
  'Enterprise plan',
  'Invoicing',
  'Terminals',
  'Payroll add-on',
];

export const salesHandlers = [
  http.get('/api/sales/layout', async () => json(await layout())),
  http.get('/api/sales/overview', async ({ request }) =>
    json(await overview(request.url))
  ),
  http.get('/api/sales/pipeline', async ({ request }) =>
    json(await pipeline(request.url))
  ),
  http.get('/api/sales/reps', async ({ request }) =>
    json(await reps(request.url))
  ),
  http.get('/api/sales/reps/:id', async ({ params, request }) => {
    const detail = await repDetail(String(params.id), request.url);
    return detail ? json(detail) : fail(404, 'No rep has that id.');
  }),
  http.get('/api/sales/territories', async ({ request }) =>
    json(await territories(request.url))
  ),
  http.get('/api/sales/forecast', async ({ request }) =>
    json(await forecast(request.url))
  ),

  http.get('/api/sales/deals', async () =>
    json({ deals: await store.deals() })
  ),

  http.post('/api/sales/deals', async ({ request }) => {
    const deal = await body<{
      company: string;
      product: string;
      owner: string;
      stage: Stage;
      amount: number;
      close: string;
    }>(request);
    const rep = REPS.find(r => r.id === deal.owner);
    const amount = Number(deal.amount);
    if (!deal.company?.trim())
      return fail(400, 'A deal needs the company it’s with.');
    if (!rep) return fail(400, 'Pick the rep who owns the deal.');
    if (!deal.stage || !OPEN_STAGES.includes(deal.stage)) {
      return fail(400, 'A new deal starts at an open stage.');
    }
    if (!PRODUCTS.includes(deal.product ?? ''))
      return fail(400, 'Pick what the deal is for.');
    if (!Number.isFinite(amount) || amount <= 0) {
      return fail(400, 'The amount has to be more than nothing.');
    }
    if (
      !deal.close ||
      !/^\d{4}-\d{2}-\d{2}$/.test(deal.close) ||
      deal.close < TODAY
    ) {
      return fail(400, 'The close date has to be today or later.');
    }
    const added: Deal = {
      id: `d${Date.now()}`,
      company: deal.company.trim(),
      industry: 'Services',
      product: deal.product!,
      owner: rep.id,
      territory: rep.territory,
      stage: deal.stage,
      reached: deal.stage,
      amount: Math.round(amount),
      source: 'Inbound',
      created: TODAY,
      close: deal.close,
      daysInStage: 0,
      next: 'Just added',
    };
    await store.addDeal(added);
    return json({ deal: added }, 201);
  }),

  http.post('/api/sales/forecast/calls', async ({ request }) => {
    const {
      rep: id,
      commit,
      best,
    } = await body<{ rep: string; commit: number; best: number }>(request);
    const rep = REPS.find(r => r.id === id);
    if (!rep) return fail(404, 'No rep has that id.');
    if (await store.submitted()) {
      return fail(409, 'The team’s call is sent, so the calls are locked.');
    }
    const deals = await store.deals();
    const closed = bookedFor(rep, 'quarter', deals);
    if (!Number.isFinite(commit) || !Number.isFinite(best)) {
      return fail(400, 'A call needs a commit and a best case.');
    }
    if (commit! < closed) {
      return fail(
        400,
        `Commit can't be less than the ${Math.round(closed / 1000)}K already won.`
      );
    }
    if (best! < commit!)
      return fail(400, 'Best case has to be at least the commit.');
    const call: Call = {
      commit: Math.round(commit!),
      best: Math.round(best!),
      sent: 'Wed',
    };
    await store.saveCall(rep.id, call);
    return json({ ok: true });
  }),

  http.post('/api/sales/forecast/submit', async () => {
    const calls = await store.calls();
    const missing = REPS.filter(r => !calls[r.id]?.sent);
    if (missing.length) {
      return fail(
        409,
        `${missing.map(r => r.name).join(', ')} ${missing.length === 1 ? 'hasn’t' : 'haven’t'} sent a call yet.`
      );
    }
    await store.saveSubmitted(TODAY);
    return json({ submitted: TODAY });
  }),

  // Puts the deals and calls back as the seed made them. The accounts are the
  // auth kit's, and stay.
  http.post('/api/demo-data/reset', async () => {
    await store.reset();
    return json({ ok: true });
  }),
];
