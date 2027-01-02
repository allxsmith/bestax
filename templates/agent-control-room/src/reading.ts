import type {
  Agent,
  AskKind,
  Day,
  History,
  Lever,
  PastAsk,
  PastRun,
} from './agents';
import { capital, clockAm, count, dayOfWeek } from './write';

/** What the pages work out from the day and the days before it. */

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

export const isHalted = ({ state }: Agent) =>
  state === 'waiting' || state === 'stuck';

const byTime = (a: Agent, b: Agent) => a.at - b.at;

/** Agents that need you now, the longest wait first. */
export const needsYou = (day: Day) => day.agents.filter(isHalted).sort(byTime);

/** Agents that expect to stop and ask, the soonest first. */
export const aheadOf = (day: Day) =>
  day.agents
    .filter(({ state, question }) => state === 'working' && question)
    .sort((a, b) => a.question!.at - b.question!.at);

export const workingOf = (day: Day) =>
  day.agents.filter(({ state }) => state === 'working');

/** About when something new needs you, or null when nothing should. */
export const clearUntil = (day: Day) => aheadOf(day)[0]?.question?.at ?? null;

export const spentToday = (day: Day) => sum(day.agents.map(({ cost }) => cost));

export const limitsOf = (day: Day) =>
  sum(day.agents.map(({ setup }) => setup.limit));

/** The page's headline, a sentence a line. */
export function headline(day: Day): string[] {
  if (day.isHeld) return ['Every agent is held.'];
  const halted = needsYou(day);
  const waiting = halted.filter(({ state }) => state === 'waiting').length;
  const stuck = halted.length - waiting;
  const lines = [
    waiting
      ? `${capital(count(waiting))} ${waiting === 1 ? 'agent needs' : 'agents need'} an answer.`
      : '',
    stuck
      ? waiting
        ? `${capital(count(stuck))} ${stuck === 1 ? 'is' : 'are'} stuck.`
        : `${capital(count(stuck))} ${stuck === 1 ? 'agent is' : 'agents are'} stuck.`
      : '',
  ].filter(Boolean);
  return lines.length ? lines : ['Nobody needs you.'];
}

/** The line under it, before and after the time it gives. */
export function outlook(day: Day): {
  before: string;
  time?: string;
  after: string;
} {
  if (day.isHeld)
    return {
      before:
        'Each one finishes the step it’s on and stops. Nothing starts again until you say so.',
      after: '',
    };
  const until = clearUntil(day);
  const halted = needsYou(day).length;
  const first =
    halted === 0
      ? 'The line is clear'
      : halted === 1
        ? 'Sort that out and nothing else should need you'
        : `Sort out those ${count(halted)} and nothing else should need you`;
  return until === null
    ? { before: `${first} today.`, after: '' }
    : { before: `${first} until about `, time: clockAm(until), after: '.' };
}

/**
 * The order of the line: who needs you, who will, who won't, then the rest.
 * An agent you've answered keeps the place it had.
 */
export const lineOrder = (day: Day) => {
  const rank = ({ state, question, answered }: Agent) => {
    const asked = question ?? answered?.question;
    if (asked)
      return asked.at > day.now || (state === 'working' && !answered) ? 1 : 0;
    return state === 'working'
      ? 2
      : state === 'done'
        ? 4
        : state === 'later'
          ? 5
          : 3;
  };
  const when = (agent: Agent) =>
    (agent.question ?? agent.answered?.question)?.at ?? 0;
  return day.agents
    .filter(({ state }) => state !== 'off')
    .sort((a, b) => rank(a) - rank(b) || when(a) - when(b));
};

/** The questions of this morning, answered ones too, in the order they came. */
export const askedToday = (day: Day) =>
  day.agents
    .filter(
      agent =>
        isHalted(agent) ||
        (agent.state !== 'paused' &&
          agent.answered?.question &&
          agent.answered.question.at <= day.now)
    )
    .sort(
      (a, b) =>
        (a.question ?? a.answered!.question!).at -
        (b.question ?? b.answered!.question!).at
    );

/* Looking back. */

/** The last `days` days of a history. */
export function lastDays(history: History, days: number): History {
  const kept = history.days.slice(-days);
  return {
    ...history,
    days: kept,
    runs: history.runs.filter(({ date }) => kept.includes(date)),
    asks: history.asks.filter(({ date }) => kept.includes(date)),
  };
}

const mean = (values: number[]) =>
  values.length ? Math.round(sum(values) / values.length) : 0;

export interface AskRow extends AskKind {
  yes: number;
  no: number;
  /** The average wait, in minutes. */
  waited: number;
  /** All of its waiting, in minutes. */
  held: number;
}

/** Each kind of question with what you said, leaving out any nobody asked. */
export const askRows = ({ asks, kinds }: History): AskRow[] =>
  kinds.flatMap(kind => {
    const mine = asks.filter(
      ask => ask.agentId === kind.agentId && ask.leverId === kind.leverId
    );
    if (!mine.length) return [];
    const yes = mine.filter(({ said }) => said === 'yes').length;
    const waits = mine.map(({ waited }) => waited);
    return [
      {
        ...kind,
        yes,
        no: mine.length - yes,
        waited: mean(waits),
        held: sum(waits),
      },
    ];
  });

export const askTotals = ({ asks }: History) => ({
  asked: asks.length,
  yes: asks.filter(({ said }) => said === 'yes').length,
  waited: mean(asks.map(({ waited }) => waited)),
});

/** Hours spent waiting for you, by the hour the question was asked. */
export const waitsByHour = ({ asks }: History) =>
  Array.from({ length: 8 }, (_, index) => {
    const hour = index + 9;
    const minutes = sum(
      asks
        .filter(ask => Math.floor(ask.at / 60) === hour)
        .map(({ waited }) => waited)
    );
    return { hour, hours: Math.round(minutes / 6) / 10 };
  });

export const costByDay = ({ days, runs }: History) =>
  days.map(date => ({
    date,
    cost: sum(runs.filter(run => run.date === date).map(({ cost }) => cost)),
  }));

const DAY_NAMES = ['Sun', 'Mon', 'Tues', 'Wednes', 'Thurs', 'Fri', 'Satur'];

/** What stands out in what the days cost, in a sentence. */
export function costNote(history: History) {
  const byDay = new Map<number, number[]>();
  for (const { date, cost } of costByDay(history)) {
    const day = dayOfWeek(date);
    byDay.set(day, [...(byDay.get(day) ?? []), cost]);
  }
  const [top] = [...byDay].sort((a, b) => mean(b[1]) - mean(a[1]));
  if (!top) return '';
  const days = (runs: PastRun[]) =>
    new Set(runs.map(({ date }) => dayOfWeek(date)));
  const only = [...new Set(history.runs.map(({ agentId }) => agentId))].filter(
    id => {
      const on = days(history.runs.filter(({ agentId }) => agentId === id));
      return on.size === 1 && on.has(top[0]);
    }
  ).length;
  const most = `${DAY_NAMES[top[0]]}days cost the most`;
  return only
    ? `${most}, since ${count(only)} ${only === 1 ? 'agent only runs' : 'agents only run'} then.`
    : `${most}.`;
}

export type Ended = PastRun['ended'];

/** How many runs ended each way. */
export function endings(runs: PastRun[]) {
  const of = (ended: Ended) => runs.filter(run => run.ended === ended).length;
  return {
    all: runs.length,
    ok: of('ok'),
    help: of('help'),
    failed: of('failed'),
  };
}

/** The agents whose runs got there least often, the worst first. */
export function leastSure({ runs }: History, most: number) {
  const ids = [...new Set(runs.map(({ agentId }) => agentId))];
  return ids
    .map(agentId => ({
      agentId,
      ...endings(runs.filter(run => run.agentId === agentId)),
    }))
    .sort((a, b) => a.ok / a.all - b.ok / b.all)
    .slice(0, most);
}

/** Enough yeses in a row to say you always say it. */
const ALWAYS = 10;

const reachOf = (day: Day, { agentId, leverId }: AskKind) =>
  day.agents
    .find(({ id }) => id === agentId)
    ?.setup.levers.find(({ id }) => id === leverId)?.reach;

/** The question you've most often said yes to and never no, if it still asks. */
export const neverRefused = (day: Day, history: History) =>
  askRows(history)
    .filter(
      row => row.no === 0 && row.yes >= ALWAYS && reachOf(day, row) === 'ask'
    )
    .sort((a, b) => b.yes - a.yes)[0];

/** What a set of levers would have meant over the last five days. */
export function tryOut(agentId: string, levers: Lever[], history: History) {
  const week = lastDays(history, 5).asks.filter(ask => ask.agentId === agentId);
  const asksOf = (lever: Lever): PastAsk[] =>
    week.filter(({ leverId }) => leverId === lever.id);
  const times = (lever: Lever) => asksOf(lever).length || (lever.lastWeek ?? 0);
  const asking = levers.filter(({ reach }) => reach === 'ask');
  const stops = sum(asking.map(times));
  // The lever to pull next: the one asked about most that always got a yes.
  const best = asking
    .filter(
      lever =>
        asksOf(lever).length > 0 &&
        asksOf(lever).every(({ said }) => said === 'yes')
    )
    .sort((a, b) => times(b) - times(a))[0];
  return {
    stops,
    asks: asking
      .flatMap(asksOf)
      .sort((a, b) =>
        a.date === b.date ? a.at - b.at : a.date.localeCompare(b.date)
      ),
    /** Things it did alone last week and would now ask about. */
    others: asking
      .filter(lever => asksOf(lever).length === 0 && lever.lastWeek)
      .map(lever => ({ name: lever.name, times: lever.lastWeek! })),
    best: best && {
      number: levers.indexOf(best) + 1,
      left: stops - times(best),
    },
  };
}
