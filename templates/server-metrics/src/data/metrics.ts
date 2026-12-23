// Every figure on the dashboard, worked out from a host and a moment. There
// is no store behind it: a real one answers the same questions, so each
// function here is a query to replace.
import { pick, seeded } from '../blocks/live-data';
import { signal, type Moments } from '../blocks/dashboard-shell';
import type { AlertRule, LogLevel, LogLine } from '../blocks/dashboard-panels';
import { HOSTS, type Host, type Mount } from './hosts.ts';

const one = (value: number) => Math.round(value * 10) / 10;

const MINUTE = 60_000;
const DAY = 86_400_000;

/** The percent a root disk's alert rule allows. */
const FULL = 90;

/** When hosts.ts was true: its disks and days up are counted from here. */
const OPENED = Date.now();

/** Every host restarts for its updates about this often. */
const RESTART_EVERY = 90 * DAY;

export interface HostThen extends Host {
  /** When it last started, in milliseconds. */
  startedAt: number;
}

/** A host as it stood at a moment: how full its disks were and how long it had been up. */
export function hostAt(host: Host, at: number): HostThen {
  const last = OPENED - host.upDays * DAY;
  const startedAt =
    last - Math.max(0, Math.ceil((last - at) / RESTART_EVERY)) * RESTART_EVERY;
  return {
    ...host,
    startedAt,
    upDays: Math.floor((at - startedAt) / DAY),
    mounts: host.mounts.map(mount => ({
      ...mount,
      used: one(
        Math.min(
          mount.size,
          Math.max(
            mount.size * 0.05,
            mount.used + ((at - OPENED) / DAY) * mount.perDay
          )
        )
      ),
    })),
  };
}

// ---------------------------------------------------------------- CPU

/** Where the processors' time goes, in percent. */
export function cpuModes({ seed, cpu, steal }: Host) {
  return {
    user: signal(seed, { base: cpu * 0.62, spread: cpu * 0.26, day: cpu / 14 }),
    system: signal(seed + 1, { base: cpu * 0.24, spread: cpu * 0.09 }),
    iowait: signal(seed + 2, { base: 3, spread: 2.4 }),
    steal: signal(seed + 3, { base: steal, spread: steal * 0.35 }),
  };
}

export function cpuRows(host: Host, { times, labels }: Moments) {
  const { user, system, iowait, steal } = cpuModes(host);
  return times.map((time, k) => ({
    time: labels[k],
    user: one(user(time)),
    system: one(system(time)),
    iowait: one(iowait(time)),
    steal: one(steal(time)),
  }));
}

/** How busy the processors are: every mode together. */
export function cpuBusy(host: Host) {
  const modes = Object.values(cpuModes(host));
  return (time: number) =>
    one(
      Math.min(
        100,
        modes.reduce((sum, mode) => sum + mode(time), 0)
      )
    );
}

/** How busy each core is, to either side of the host's own figure. */
export function coreCells(host: Host, { times, labels }: Moments) {
  const busy = times.map(cpuBusy(host));
  return Array.from({ length: host.cores }, (_, core) => {
    const apart = signal(host.seed * 31 + core, {
      base: 0,
      spread: 22,
      min: -100,
    });
    return times.map((time, k) => ({
      x: labels[k],
      y: `cpu${core}`,
      value: Math.round(Math.min(100, Math.max(0, busy[k] + apart(time)))),
    }));
  }).flat();
}

/** The queue for the processors, averaged over 1, 5 and 15 minutes. */
export function loadAverages(host: Host) {
  const busy = cpuBusy(host);
  const over = (minutes: number) => (time: number) => {
    const samples = [0, 0.25, 0.5, 0.75, 1].map(part =>
      busy(time - part * minutes * 60000)
    );
    const mean = samples.reduce((sum, value) => sum + value, 0) / 5;
    return Math.round(mean * host.cores) / 100;
  };
  return { one: over(1), five: over(5), fifteen: over(15) };
}

export function loadRows(host: Host, { times, labels }: Moments) {
  const load = loadAverages(host);
  return times.map((time, k) => ({
    time: labels[k],
    one: load.one(time),
    five: load.five(time),
    fifteen: load.fifteen(time),
  }));
}

// ---------------------------------------------------------------- memory

/** What fills the memory, in gigabytes. */
export function memoryParts({ seed, memory, memoryUsed }: Host) {
  return {
    used: signal(seed + 10, {
      base: (memory * memoryUsed) / 100,
      spread: memory * 0.05,
    }),
    buffers: signal(seed + 11, { base: memory * 0.03, spread: memory * 0.008 }),
    cache: signal(seed + 12, { base: memory * 0.18, spread: memory * 0.025 }),
    swap: signal(seed + 13, { base: 0.4, spread: 0.15 }),
  };
}

export function memoryRows(host: Host, { times, labels }: Moments) {
  const { used, buffers, cache } = memoryParts(host);
  return times.map((time, k) => ({
    time: labels[k],
    used: one(used(time)),
    buffers: one(buffers(time)),
    cache: one(cache(time)),
  }));
}

/** The memory programs hold, in percent of what's installed. */
export function memoryPercent(host: Host) {
  const { used } = memoryParts(host);
  return (time: number) => one((used(time) / host.memory) * 100);
}

// ---------------------------------------------------------------- disk

export const mountPercent = (mount: Mount) =>
  one((mount.used / mount.size) * 100);

/** Whether a mount is over the limit its host's alert rule watches. */
const isAlmostFull = (mount: Mount) => mountPercent(mount) > FULL;

/** Days until the mount is full, at the pace it fills now. */
export const daysLeft = (mount: Mount) =>
  one((mount.size - mount.used) / mount.perDay);

const dayName = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/**
 * The space used on a mount over the last two weeks, and where its pace takes
 * it in the next one, stopping when it's full. Today is in both, so the two
 * lines meet.
 */
export function spaceRows(mount: Mount, at: number) {
  return Array.from({ length: 22 }, (_, k) => {
    const days = k - 14;
    const pace = one(
      Math.min(
        mount.size,
        Math.max(mount.size * 0.05, mount.used + days * mount.perDay)
      )
    );
    const row: Record<string, string | number> = {
      time: dayName.format(at + days * DAY),
    };
    if (days <= 0) row.used = pace;
    if (days >= 0) row.forecast = pace;
    return row;
  });
}

/** Reads and writes, in megabytes a second. */
export function diskRates(host: Host, mount: Mount) {
  const index = host.mounts.findIndex(other => other.path === mount.path);
  const seed = host.seed + index * 2;
  const share = mount.path === '/' ? 1 : 0.55;
  return {
    read: signal(seed + 30, { base: 62 * share, spread: 48 * share }),
    write: signal(seed + 31, { base: 34 * share, spread: 26 * share }),
  };
}

export function diskRows(host: Host, mount: Mount, { times, labels }: Moments) {
  const { read, write } = diskRates(host, mount);
  return times.map((time, k) => ({
    time: labels[k],
    read: one(read(time)),
    write: one(write(time)),
  }));
}

// ---------------------------------------------------------------- network

/** What an interface carries, in megabits a second, and what it loses, in packets a minute. */
export function networkRates(host: Host, name: string) {
  const index = Math.max(
    0,
    host.interfaces.findIndex(card => card.name === name)
  );
  const { inbound, outbound } = host.interfaces[index];
  const seed = host.seed + 40 + index * 10;
  return {
    inbound: signal(seed, {
      base: inbound,
      spread: inbound * 0.45,
      day: inbound * 0.15,
    }),
    outbound: signal(seed + 1, {
      base: outbound,
      spread: outbound * 0.4,
      day: outbound * 0.15,
    }),
    errors: signal(seed + 2, { base: -2, spread: 6 }),
    dropped: signal(seed + 3, { base: -1, spread: 5 }),
  };
}

export function networkRows(
  host: Host,
  name: string,
  { times, labels }: Moments
) {
  const rates = networkRates(host, name);
  return times.map((time, k) => ({
    time: labels[k],
    inbound: one(rates.inbound(time)),
    outbound: one(rates.outbound(time)),
    errors: Math.round(rates.errors(time)),
    dropped: Math.round(rates.dropped(time)),
  }));
}

/** Connections by the state they're in. */
export function connectionRows({ seed }: Host, { times, labels }: Moments) {
  const open = signal(seed + 60, { base: 840, spread: 300, day: 160 });
  const closing = signal(seed + 61, { base: 210, spread: 120, day: 30 });
  return times.map((time, k) => ({
    time: labels[k],
    open: Math.round(open(time)),
    closing: Math.round(closing(time)),
  }));
}

// ---------------------------------------------------------------- processes

export interface Process {
  pid: number;
  name: string;
  user: string;
  /** Percent of the host's processors. */
  cpu: number;
  /** Gigabytes. */
  memory: number;
  state: 'Running' | 'Sleeping';
  /** Minutes since it started. */
  age: number;
}

/** The programs on every host, each with its share of the busy time and of the used memory. */
const PROGRAMS = [
  { pid: 4120, name: 'api-server', user: 'app', cpu: 0.42, memory: 0.15 },
  { pid: 4388, name: 'image-worker', user: 'app', cpu: 0.27, memory: 0.07 },
  { pid: 981, name: 'web-proxy', user: 'www', cpu: 0.11, memory: 0.02 },
  { pid: 1022, name: 'cache', user: 'cache', cpu: 0.08, memory: 0.36 },
  { pid: 702, name: 'signal-agent', user: 'root', cpu: 0.03, memory: 0.005 },
  { pid: 5510, name: 'cron', user: 'root', cpu: 0.01, memory: 0.001 },
];

export function processes(host: Host, at: number): Process[] {
  const busy = cpuBusy(host)(at);
  const used = memoryParts(host).used(at);
  const rootFull = isAlmostFull(host.mounts[0]);
  return PROGRAMS.map((program, k) => {
    const sway = signal(host.seed + 70 + k, { base: 1, spread: 0.2 })(at);
    const cpu = one(busy * program.cpu * sway);
    return {
      pid: program.pid + host.seed,
      name: program.name,
      user: program.user,
      cpu,
      memory: Math.round(used * program.memory * 100) / 100,
      state: cpu >= 1 ? 'Running' : 'Sleeping',
      // The image worker keeps restarting while the disk it writes to is full.
      age:
        rootFull && program.name === 'image-worker'
          ? Math.floor(at / MINUTE) % 47
          : host.upDays * 1440 + 60 - k,
    };
  });
}

/** Minutes as an age: `14 min`, `5 h` or `41 d`. */
export const formatAge = (minutes: number) =>
  minutes < 60
    ? `${minutes} min`
    : minutes < 1440
      ? `${Math.floor(minutes / 60)} h`
      : `${Math.floor(minutes / 1440)} d`;

/** Gigabytes in the unit that suits them: `1.2 TB`, `6.8 GB`, `410 MB`. */
export const formatSize = (gigabytes: number) =>
  gigabytes >= 1000
    ? `${one(gigabytes / 1000)} TB`
    : gigabytes >= 1
      ? `${one(gigabytes)} GB`
      : `${Math.round(gigabytes * 1000)} MB`;

// ---------------------------------------------------------------- the log

type Message = Pick<LogLine, 'message'> & { level: LogLevel; source: string };

const MESSAGES: Message[] = [
  {
    level: 'info',
    source: 'api-server',
    message: 'GET /v2/orders 200 in 38 ms',
  },
  {
    level: 'info',
    source: 'api-server',
    message: 'POST /v2/checkout 201 in 112 ms',
  },
  {
    level: 'debug',
    source: 'signal-agent',
    message: 'Sent 1,284 samples in 41 ms',
  },
  { level: 'info', source: 'cron', message: 'logrotate finished: 12 files' },
  {
    level: 'warn',
    source: 'web-proxy',
    message: 'api-server is slow: 1.2 s on /v2/search',
  },
  {
    level: 'info',
    source: 'image-worker',
    message: 'Resized 48 images in 2.1 s',
  },
  {
    level: 'warn',
    source: 'cache',
    message: 'Evicted 3,102 keys to stay under its limit',
  },
];

/** What a host whose root disk is almost full writes too. */
const DISK_MESSAGES: Message[] = [
  { level: 'warn', source: 'kernel', message: 'Free space on / is low' },
  {
    level: 'error',
    source: 'image-worker',
    message: 'Write to /var/tmp failed: no space left on device',
  },
];

const stamp = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

/** Milliseconds between one line and the next. */
const LINE_EVERY = 17_000;

/** The system log's lines up to a moment, newest first. */
export function logLines(host: Host, at: number, count: number): LogLine[] {
  const base = HOSTS.find(({ id }) => id === host.id) ?? host;
  const newest = Math.floor(at / LINE_EVERY);
  return Array.from({ length: count }, (_, k) => {
    const index = newest - k;
    const draw = seeded(Math.imul(host.seed, 7919) + index);
    // The disk as it stood when the line was written, so a line stays the
    // same whichever range shows it.
    const [root] = hostAt(base, index * LINE_EVERY).mounts;
    const line = pick(
      draw,
      isAlmostFull(root) ? [...MESSAGES, ...DISK_MESSAGES] : MESSAGES
    );
    return {
      ...line,
      id: String(index),
      time: stamp.format(index * LINE_EVERY),
      fields: {
        host: host.id,
        unit: line.source,
        pid: String(700 + Math.floor(draw() * 4800)),
        request: Math.floor(draw() * 0xffffff)
          .toString(16)
          .padStart(6, '0'),
      },
    };
  });
}

// ---------------------------------------------------------------- events and alerts

/** What happens on every host at the same time each day, in minutes from midnight UTC. */
const DAILY = [
  { minutes: 2 * 60, label: 'Backup' },
  { minutes: 9 * 60 + 10, label: 'Deploy' },
  { minutes: 14 * 60 + 40, label: 'Deploy' },
  { minutes: 20 * 60 + 30, label: 'Deploy' },
];

/**
 * The deploys and backups inside the range, each at the chart's nearest
 * moment. A range longer than a day has none, since they'd crowd it.
 */
export function eventMarks({ times, labels }: Moments) {
  const from = times[0];
  const to = times[times.length - 1];
  if (to - from > DAY + 60_000) return [];
  const midnight = Math.floor(from / DAY) * DAY;
  return [midnight, midnight + DAY]
    .flatMap(day =>
      DAILY.map(({ label, minutes }) => ({
        label,
        at: day + minutes * 60_000,
      }))
    )
    .filter(({ at }) => at >= from && at <= to)
    .map(({ label, at }) => {
      const apart = times.map(time => Math.abs(time - at));
      return { label, time: labels[apart.indexOf(Math.min(...apart))] };
    });
}

/** How far back a rule looks for when its state began, in minutes. */
const LOOK_BACK = 180;

/**
 * A rule's state from the figure it watches: pending once the figure is over
 * its limit, and firing once it has stayed there for `hold` minutes.
 */
function watch(
  figure: (time: number) => number,
  limit: number,
  hold: number,
  at: number
): Pick<AlertRule, 'state' | 'since' | 'value'> {
  const over = figure(at) > limit;
  // The whole minutes it has been as it is now.
  let held = 0;
  while (held < LOOK_BACK && figure(at - (held + 1) * MINUTE) > limit === over)
    held += 1;
  return {
    state: !over ? 'ok' : held >= hold ? 'firing' : 'pending',
    value: `${one(figure(at))}%`,
    since:
      held === LOOK_BACK
        ? `over ${formatAge(LOOK_BACK)}`
        : formatAge(Math.max(1, held)),
  };
}

/** The rows of the dashboard whose figures the rules watch. */
export type Watched = 'cpu' | 'memory' | 'disk' | 'host';

/** Every alert rule that watches the host, with its state. */
export function alertRules(
  host: Host,
  at: number
): (AlertRule & { row: Watched })[] {
  if (host.silentFor !== undefined)
    return [
      {
        id: 'reporting',
        row: 'host',
        name: `${host.id} stopped reporting`,
        state: 'firing',
        summary: 'No figures for more than 5 minutes',
        since: `${host.silentFor} min`,
      },
    ];
  const root = host.mounts[0];
  return [
    {
      id: 'disk',
      row: 'disk',
      name: 'Root disk almost full',
      summary: `/ above ${FULL}% for 10 minutes`,
      ...watch(
        time =>
          mountPercent({
            ...root,
            used: root.used + ((time - at) / DAY) * root.perDay,
          }),
        FULL,
        10,
        at
      ),
    },
    {
      id: 'steal',
      row: 'cpu',
      name: 'CPU steal above 6%',
      summary: 'Has to hold for 2 hours',
      ...watch(cpuModes(host).steal, 6, 120, at),
    },
    {
      id: 'busy',
      row: 'cpu',
      name: 'CPU above 75%',
      summary: 'Has to hold for 15 minutes',
      ...watch(cpuBusy(host), 75, 15, at),
    },
    {
      id: 'memory',
      row: 'memory',
      name: 'Memory above 90%',
      summary: 'What programs hold, not the cache',
      ...watch(memoryPercent(host), 90, 15, at),
    },
    {
      id: 'clock',
      row: 'host',
      name: 'Clock drift over 100 ms',
      state: 'silenced',
      summary: 'Silenced by Rosa Iqbal until 18:00',
      since: '41 min',
    },
  ];
}

/** How many of a row's alerts are firing. */
export const firingIn = (
  rules: { row: string; state: string }[],
  row: string
) => rules.filter(rule => rule.row === row && rule.state === 'firing').length;
