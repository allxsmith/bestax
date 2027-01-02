import type {
  Agent,
  AgentService,
  Answer,
  Day,
  LogEntry,
  Setup,
  State,
} from '../agents';
import { dayOfWeek, money, moneyShort, WEEK } from '../write';
import { COLORS, LOGGED, morning, nextAt, OUTCOMES, runs } from './agents';
import { pastDays } from './history';

/**
 * An agent service with nothing behind it: one morning that stands still at
 * 10:24 and changes only as you answer. It lasts until the page is loaded
 * again. No AI service is running.
 */
export function scriptedDay(): AgentService {
  let day = morning();
  const steps = runs();
  const watchers = new Set<(day: Day) => void>();
  /** Each agent as it was before everything you told it, to take that back. */
  const before = new Map<string, Agent[]>();
  const keep = (agent: Agent) =>
    before.set(agent.id, [...(before.get(agent.id) ?? []), agent]);
  /** What each paused agent goes back to. */
  const pausedFrom = new Map<string, State>();

  const publish = (next: Day) => {
    day = next;
    for (const watcher of watchers) watcher(day);
  };
  const agentOf = (id: string) => {
    const agent = day.agents.find(each => each.id === id);
    if (!agent) throw new Error(`No agent called ${id}`);
    return agent;
  };
  /** What it asked that you've dealt with, so the day's list keeps it. */
  const askedOf = (id: string) => agentOf(id).answered?.question;
  const withAgent = (id: string, change: (agent: Agent) => Agent): Day => ({
    ...day,
    agents: day.agents.map(agent => (agent.id === id ? change(agent) : agent)),
  });
  const logged = (
    from: Day,
    agentId: string | null,
    kind: LogEntry['kind'],
    what: string,
    by: string
  ): Day => ({
    ...from,
    log: [
      {
        id: `log-${from.log.length + 1}`,
        at: from.now,
        agentId,
        what,
        by,
        kind,
      },
      ...from.log,
    ],
  });
  const you = day.you.name;

  return {
    list: async () => day,
    watch(onChange) {
      watchers.add(onChange);
      return () => watchers.delete(onChange);
    },
    run: async id => steps.find(({ agentId }) => agentId === id) ?? null,
    history: async () => pastDays(),

    async answer(id, answer: Answer) {
      const agent = agentOf(id);
      const { question } = agent;
      if (!question) throw new Error('It isn’t asking anything');
      keep(agent);
      const amount = money(answer.cents ?? question.amount ?? 0);
      const said = answer.say === 'no' ? 'no' : 'yes';
      const isPaused = agent.state === 'paused';
      const state = (isPaused && pausedFrom.get(id)) || agent.state;
      const stops = state === 'stuck' && said === 'no';
      const next = stops ? 'stopped' : 'working';
      if (isPaused) pausedFrom.set(id, next);
      const waited = day.now - question.at;
      const { question: _, ...rest } = agent;
      const words =
        OUTCOMES[id]?.[answer.say]?.(amount) ?? 'It has your answer.';
      const log = {
        fix: 'Fixes the rounding first, then carries on',
        tell: `Was told: ${answer.note ?? ''}`,
        yes: LOGGED[id]?.yes ?? question.ask,
        no: LOGGED[id]?.no ?? question.ask,
      }[answer.say].replace('{amount}', amount);
      publish(
        logged(
          withAgent(id, () => ({
            ...rest,
            state: isPaused ? 'paused' : next,
            at: stops ? agent.at : day.now,
            answered: { question, answer, at: day.now, words },
          })),
          id,
          said,
          log,
          `${you} said ${said} ${waited > 0 ? `after ${waited} min` : 'before it asked'}`
        )
      );
    },

    async undo(id) {
      const was = before.get(id)?.pop();
      if (!was) throw new Error('There’s nothing to take back');
      const now = agentOf(id);
      // Pausing it stands, whatever it was doing before.
      const isPaused = now.state === 'paused' && was.state !== 'paused';
      if (isPaused) pausedFrom.set(id, was.state);
      publish(
        logged(
          withAgent(id, () => ({
            ...was,
            setup: now.setup,
            ...(isPaused ? { state: 'paused' as const } : {}),
          })),
          id,
          'rule',
          'Went back to how it was',
          `${you} took it back`
        )
      );
    },

    async stop(id) {
      keep(agentOf(id));
      publish(
        logged(
          withAgent(id, ({ question = askedOf(id), ...rest }) => ({
            ...rest,
            state: 'stopped',
            answered: {
              ...(question ? { question } : {}),
              answer: { say: 'no' },
              at: day.now,
              words: 'You stopped it. It starts again at its next run.',
            },
          })),
          id,
          'no',
          'Stopped its run',
          `${you} stopped it`
        )
      );
    },

    async retry(id) {
      const agent = agentOf(id);
      // A question it hadn't come to when you stopped it is ahead of it again.
      const set =
        agent.state === 'stopped'
          ? before.get(id)?.at(-1)?.question
          : undefined;
      const ahead = set && set.at > day.now ? set : null;
      keep(agent);
      publish(
        logged(
          withAgent(id, ({ question = askedOf(id), answered: _, ...rest }) => ({
            ...rest,
            state: 'working',
            at: day.now,
            end: Math.max(rest.end, day.now + 30),
            ...(ahead
              ? { question: ahead }
              : {
                  answered: {
                    ...(question ? { question } : {}),
                    answer: { say: 'yes' },
                    at: day.now,
                    words: 'It’s trying again from where it stopped.',
                  },
                }),
          })),
          id,
          'yes',
          'Started trying again',
          `${you} told it to`
        )
      );
    },

    async pause(id, isPaused) {
      const agent = agentOf(id);
      if (isPaused && agent.state !== 'paused') pausedFrom.set(id, agent.state);
      publish(
        logged(
          withAgent(id, each =>
            isPaused
              ? { ...each, state: 'paused' }
              : { ...each, state: pausedFrom.get(id) ?? 'working' }
          ),
          id,
          'rule',
          isPaused ? 'Paused' : 'Let run again',
          `${you} changed it`
        )
      );
    },

    async hold(isHeld) {
      publish(
        logged(
          { ...day, isHeld },
          null,
          isHeld ? 'no' : 'yes',
          isHeld ? 'Held every agent' : 'Let every agent go on',
          `${you} ${isHeld ? 'held them' : 'let them go'}`
        )
      );
    },

    async save(id, setup: Setup) {
      if (id !== null) {
        const was = agentOf(id).setup;
        publish(
          logged(
            withAgent(id, agent => ({
              ...agent,
              setup,
              // One that hasn't set off yet goes by its new times.
              ...(agent.state === 'later' || agent.state === 'off'
                ? todayOf(setup, day, agent.end - agent.start)
                : {}),
            })),
            id,
            'rule',
            changes(was, setup),
            `${you} changed it`
          )
        );
        return id;
      }
      const made = setup.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const ids = day.agents.map(agent => agent.id);
      let next = made || 'agent';
      for (let more = 2; ids.includes(next) || next === 'new'; more += 1)
        next = `${made || 'agent'}-${more}`;
      const agent: Agent = {
        id: next,
        color: COLORS[(day.agents.length - 10) % COLORS.length]!,
        setup,
        ...todayOf(setup, day),
        steps: 0,
        cost: 0,
        ...(day.rules.newAgentsAsk ? { newRuns: 20 } : {}),
      };
      publish(
        logged(
          { ...day, agents: [...day.agents, agent] },
          next,
          'rule',
          'Was added',
          `${you} set it up`
        )
      );
      return next;
    },

    async saveRules(rules) {
      const was = day.rules;
      const what =
        rules.limit === was.limit
          ? 'Changed the house rules'
          : `Changed the limit for all agents from ${moneyShort(was.limit)} to ${moneyShort(rules.limit)} a day`;
      publish(
        logged({ ...day, rules }, null, 'rule', what, `${you} changed it`)
      );
    },
  };
}

/** Whether a setup still runs today, and when. */
function todayOf(setup: Setup, day: Day, length = 60) {
  const today = WEEK[(dayOfWeek(day.date) + 6) % 7]!;
  const isLater =
    setup.days.includes(today) &&
    setup.starts !== null &&
    setup.starts > day.now;
  const start = setup.starts ?? day.now;
  return {
    state: isLater ? ('later' as const) : ('off' as const),
    start,
    end: setup.stops ?? start + length,
    at: start,
    on: isLater ? nextAt(start) : 'Hasn’t run yet',
  };
}

const REACH = { alone: 'Does alone', ask: 'Asks first', never: 'Never' };

/** What the log says changed between two setups. */
function changes(was: Setup, now: Setup) {
  const levers = now.levers.filter(
    lever => was.levers.find(({ id }) => id === lever.id)?.reach !== lever.reach
  );
  if (levers.length === 1)
    return `${REACH[levers[0]!.reach]}: ${levers[0]!.name.toLowerCase()}`;
  if (levers.length) return `${levers.length} levers were moved`;
  if (was.limit !== now.limit)
    return `Spending limit changed from ${moneyShort(was.limit)} to ${moneyShort(now.limit)} a day`;
  return 'Its setup was changed';
}
