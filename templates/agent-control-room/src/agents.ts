/**
 * What the control room needs from the service that runs your agents. The
 * pages know this file and nothing of what's behind it: `service.ts` picks
 * the one in use, the scripted day in `mocks/` until you write your own.
 *
 * Times are minutes after midnight, money is in cents, and days are
 * `2027-03-09`.
 */

/** Where an agent stands. */
export type State =
  /** Stopped with a question for you. */
  | 'waiting'
  /** Stopped because it can't get any further by itself. */
  | 'stuck'
  | 'working'
  | 'done'
  /** Starts later today. */
  | 'later'
  /** You paused it. */
  | 'paused'
  /** You stopped its run. */
  | 'stopped'
  /** Doesn't run today. */
  | 'off';

/** How far a lever lets an agent go with one thing. */
export type Reach = 'alone' | 'ask' | 'never';

/** One thing an agent might do, and whether it may. */
export interface Lever {
  id: string;
  name: string;
  reach: Reach;
  /** Words, money or the rest, which colors the lever. */
  kind: 'words' | 'money' | 'other';
  /** The tool it goes with. Without one it's there whatever the agent opens. */
  tool?: string;
  /** How the timetable puts it once the agent does this alone. */
  alone?: string;
  /** Times it came up last week, where no question was asked about it. */
  lastWeek?: number;
}

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

/** How an agent is set up. */
export interface Setup {
  name: string;
  job: string;
  /** What you told it to do, in full. */
  brief: string;
  tools: string[];
  levers: Lever[];
  days: Weekday[];
  /** Null for one that runs when there's a request. */
  starts: number | null;
  /** Null for one that runs until it's done. */
  stops: number | null;
  /** The most it can cost a day. */
  limit: number;
  /** The most of your money it can move a day, for one that moves any. */
  spend?: { label: string; cents: number };
  /** It stops when the same step fails three times. */
  asksAfterThree: boolean;
  /** It asks someone else when you don't answer. */
  handsOver: boolean;
}

/** What a question shows, so you can decide. */
export type Evidence =
  | { kind: 'letter'; title: string; text: string; note: string }
  | { kind: 'checks'; title: string; items: string[] }
  | {
      kind: 'sum';
      title: string;
      rows: { label: string; cents: number }[];
      total: string;
    }
  | {
      kind: 'list';
      title: string;
      rows: { label: string; value: string }[];
    }
  /** What goes out if you say yes. `{amount}` is the money you allow. */
  | { kind: 'draft'; title: string; text: string };

/** Something an agent has stopped to ask, or expects to. */
export interface Question {
  /** When it stopped, or about when it will. */
  at: number;
  /** The question in full: `Refund $86.40 to Orla Finnerty?` */
  ask: string;
  /** The same on a few words' room. */
  short: string;
  /** Before it has stopped: `Pay three bills, $2,318.40`. */
  ahead?: string;
  /** A line for the card. */
  why: string;
  /** A line for its own page. */
  lead: string;
  left: Evidence[];
  right: Evidence[];
  yes: { full: string; short: string };
  no: { full: string; short: string };
  /** The money a yes moves, where you can allow less of it. */
  amount?: number;
  /** More ways on than yes and no, for one that's stuck. The first is its own pick. */
  ways?: Way[];
}

/** One way on for an agent that's stuck. */
export interface Way {
  say: Answer['say'];
  title: string;
  about: string;
  /** What the button says once it's picked. */
  button: string;
}

/** What you say to a question. */
export interface Answer {
  say: 'yes' | 'no' | 'fix' | 'tell';
  /** The amount you allow, when it isn't the one asked for. */
  cents?: number;
  /** What you tell it. */
  note?: string;
  /** The words that go out, when you changed them. */
  draft?: string;
}

/** What you told an agent today, while you can still take it back. */
export interface Answered {
  /** Left out when you stopped or started it and it hadn't asked. */
  question?: Question;
  answer: Answer;
  at: number;
  /** What happens now: `$86.40 goes back to her card.` */
  words: string;
}

export interface Agent {
  id: string;
  color: string;
  state: State;
  setup: Setup;
  /** When today's run started and about when it ends. */
  start: number;
  end: number;
  /** How far it has got: now, or when it stopped. */
  at: number;
  /** What it's on: `Bill 9 of 12`. */
  on: string;
  /** The same as a share, where it has one. */
  progress?: { done: number; of: number };
  /** Finished steps of today's run. */
  steps: number;
  /** What today has cost. */
  cost: number;
  /** What it asks now, or where it expects to stop next. */
  question?: Question;
  answered?: Answered;
  /** Runs it still asks about everything for, when it's new. */
  newRuns?: number;
}

/** A line of a step's output. */
export interface Line {
  text: string;
  tone?: 'good' | 'bad';
}

export interface Step {
  from: number;
  to: number;
  what: string;
  tool: string;
  note: string;
  cost: number;
  failed?: boolean;
  /** What the tool gave back. */
  output: { title: string; lines: Line[]; isCode?: boolean };
}

/** An agent's run, step by step. */
export interface Run {
  agentId: string;
  title: string;
  lead: string;
  steps: Step[];
  /** What the agent makes of it. */
  thinks?: string;
}

/** What happened, and whose say-so it had. */
export interface LogEntry {
  id: string;
  at: number;
  agentId: string | null;
  what: string;
  by: string;
  kind: 'asked' | 'stuck' | 'yes' | 'no' | 'alone' | 'rule';
}

/** Limits over every agent. */
export interface HouseRules {
  limit: number;
  twoForBig: boolean;
  tenMinutes: boolean;
  newAgentsAsk: boolean;
}

/** Someone who answers when you can't. */
export interface Standby {
  name: string;
  initials: string;
  takes: string;
}

/** Everything as it stands now. */
export interface Day {
  date: string;
  now: number;
  you: { name: string; initials: string };
  agents: Agent[];
  /** You've held every agent. */
  isHeld: boolean;
  log: LogEntry[];
  rules: HouseRules;
  standby: Standby[];
  /** Every tool an agent can be given, with the levers each brings. */
  tools: { name: string; levers: Lever[] }[];
}

/** One run of one agent on one day. */
export interface PastRun {
  agentId: string;
  date: string;
  cost: number;
  ended: 'ok' | 'help' | 'failed';
}

/** One question an agent asked, and what you said. */
export interface PastAsk {
  id: string;
  agentId: string;
  leverId: string;
  date: string;
  at: number;
  what: string;
  said: 'yes' | 'no';
  /** Minutes it waited for you. */
  waited: number;
}

/** What a kind of question is called when looking back. */
export interface AskKind {
  agentId: string;
  leverId: string;
  name: string;
  /** After "You've never said no to": `a refund of $50 to $80`. */
  one: string;
}

export interface History {
  /** The working days it covers, oldest first. */
  days: string[];
  runs: PastRun[];
  asks: PastAsk[];
  kinds: AskKind[];
}

/** Write one of these over your own service, and the pages run on it. */
export interface AgentService {
  /** Everything as it stands. */
  list(): Promise<Day>;
  /** Calls back with the day each time something changes, until you call what it returns. */
  watch(onChange: (day: Day) => void): () => void;
  /** One agent's run today, or null when it hasn't run. */
  run(agentId: string): Promise<Run | null>;
  history(): Promise<History>;

  answer(agentId: string, answer: Answer): Promise<void>;
  /** Takes back the last answer, or a stop, while that's still possible. */
  undo(agentId: string): Promise<void>;
  stop(agentId: string): Promise<void>;
  retry(agentId: string): Promise<void>;
  pause(agentId: string, isPaused: boolean): Promise<void>;
  /** Holds every agent after the step it's on, or lets them all go. */
  hold(isHeld: boolean): Promise<void>;
  /** Saves an agent's setup. Without an id it's a new agent. Gives back its id. */
  save(agentId: string | null, setup: Setup): Promise<string>;
  saveRules(rules: HouseRules): Promise<void>;
}
