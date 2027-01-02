/**
 * A scanner's report, made up: the eight package findings every Skelderby
 * dashboard shares, and 160 alerts from a fixed seed. None of the package
 * names was on npm on January 1, 2027.
 */
import {
  date,
  FINDINGS,
  NOW,
  PACKAGES,
  rng,
  SERVICES,
  type ServiceId,
  type Severity,
} from '../blocks/skelderby-world';
import type { Alert, Package, Reach, Scanner } from '../scanner.ts';
import { kept, withId } from './kept.ts';

const BUILD_TOOLS =
  'wrack-bundle brine-mock samphire-mock sculling-lint gunwale-mock barnacle-lint limpet-pack eddy-pack dory-lint keel-bundle rowlock-lint luff-test mizzen-lint estuary-mock thwart-mock rowlock-bundle halyard-bundle fathom-test'.split(
    ' '
  );
const LIBRARIES =
  'halyard-queue estuary-parse mizzen-log estuary-queue lanyard-kit eddy-path brine-wire dory-zip sculling-mark sculling-date samphire-queue brine-hash tern-date barnacle-font oakum-date fathom-kit barnacle-queue wrack-parse gunwale-kit rowlock-mark gunwale-mail skiff-mail eddy-hash brine-mark samphire-zip moor-font barnacle-sort brine-sort thwart-hash limpet-zip keel-log tern-wire lanyard-wire punt-zip cleat-zip estuary-path tern-hash barnacle-cache samphire-cache limpet-cache'.split(
    ' '
  );

/** Skelderby's own packages, which bring the others in. */
const OWN = [
  { name: 'harbor-kit', next: '2.8.0' },
  { name: 'ticket-forms', next: '1.14.0' },
  { name: 'notice-board', next: '3.2.0' },
  { name: 'pier-tools', next: '0.9.0' },
  { name: 'crew-sheets', next: '2.3.1' },
];
const own = (name: string) => OWN.find(one => one.name === name);

const FAULTS = [
  'Slow on long input',
  'Follows a link too far',
  'Keeps old data',
  'Opens files by name',
  'Trusts a name it’s given',
  'Can run out of memory',
  'Writes too much to the log',
  'Skips a check on restart',
  'Guesses a date wrong',
];

/** What the scanner said of each finding, and how the fault can be reached. */
const FOUND: Record<
  string,
  { said: Severity; via?: string; usedFor: string; reach: Reach }
> = {
  'F-118': {
    said: 'High',
    via: 'ticket-forms',
    usedFor: 'the booking form',
    reach: { by: 'public' },
  },
  'F-109': {
    said: 'Medium',
    via: 'notice-board',
    usedFor: 'sailing notices',
    reach: { by: 'public' },
  },
  'F-127': {
    said: 'Urgent',
    via: 'harbor-kit',
    usedFor: 'payment notices',
    reach: { by: 'public' },
  },
  'F-133': {
    said: 'Medium',
    usedFor: 'every fare search',
    reach: { by: 'service', service: 'site' },
  },
  'F-138': {
    said: 'High',
    via: 'harbor-kit',
    usedFor: 'every pass it scans',
    reach: { by: 'finding', finding: 'F-119' },
  },
  'F-122': {
    said: 'Urgent',
    usedFor: 'every sign-in',
    reach: { by: 'public' },
  },
  'F-130': {
    said: 'High',
    via: 'crew-sheets',
    usedFor: 'cargo lists',
    reach: { by: 'finding', finding: 'F-123' },
  },
  'F-144': {
    said: 'Medium',
    via: 'pier-tools',
    usedFor: 'every build',
    reach: { by: 'finding', finding: 'F-116' },
  },
};

const next = rng(20270412);
const pick = <T>(list: T[]) => list[Math.floor(next() * list.length)]!;
const ALL = SERVICES.map(({ id }) => id);
const isPublic = (id: ServiceId) =>
  SERVICES.some(one => one.id === id && one.facing === 'public');
const daysAgo = (day: Date) =>
  Math.round((NOW.getTime() - day.getTime()) / (24 * 60 * 60 * 1000));
const reachOf = (service: ServiceId): Reach =>
  isPublic(service) ? { by: 'public' } : { by: 'service', service: 'site' };

const version = () =>
  `${1 + Math.floor(next() * 6)}.${Math.floor(next() * 9)}.${Math.floor(next() * 9)}`;

function fixedAfter(has: string) {
  const [major, minor, patch] = has.split('.').map(Number) as [
    number,
    number,
    number,
  ];
  return next() < 0.7
    ? `${major}.${minor}.${patch + 1 + Math.floor(next() * 4)}`
    : `${major}.${minor + 1}.0`;
}

function severity(): Severity {
  const roll = next();
  if (roll < 0.16) return 'Urgent';
  if (roll < 0.44) return 'High';
  return roll < 0.78 ? 'Medium' : 'Low';
}

const ALERTS: Alert[] = [];
const FIRST_ID = 401;
const nextId = () => `A-${FIRST_ID + ALERTS.length}`;

/** The findings, each with the copies other services' scans reported. */
function addFindings() {
  for (const found of FINDINGS) {
    const pkg = PACKAGES.find(({ name }) => name === found.pkg);
    if (!pkg) continue;
    const { said, via, usedFor, reach } = FOUND[found.id]!;
    const isBuild = found.service === 'builds';
    const same = {
      pkg: pkg.name,
      has: pkg.has,
      fixed: pkg.fixed,
      fault: found.title,
      said,
      age: daysAgo(date(found.found)),
      isCalled: true,
    };
    ALERTS.push({
      ...same,
      id: nextId(),
      service: found.service,
      via: via ? own(via) : undefined,
      isShipped: !isBuild,
      usedFor,
      reach,
      finding: found.id,
      back: isBuild
        ? {
            team: 'Platform',
            on: '2027-04-07',
            why: 'the build server can be reached from outside',
          }
        : undefined,
    });
    if (isBuild) continue;
    for (let copy = 0; copy < 1 + Math.floor(next() * 3); copy += 1) {
      const service = pick(ALL.filter(id => id !== found.service));
      ALERTS.push({
        ...same,
        id: nextId(),
        service,
        via: pick(OWN),
        isShipped: true,
        sameAs: found.id,
        reach: reachOf(service),
      });
    }
  }
}

/** A few alerts for one package, some of them found again in a second service. */
function addPackage(pkg: string, isBuild: boolean) {
  const has = version();
  const count = isBuild
    ? 2 + Math.floor(next() * 4)
    : 1 + Math.floor(next() * 2);
  for (let one = 0; one < count; one += 1) {
    const fixed = fixedAfter(has);
    const fault =
      FAULTS[((FIRST_ID + ALERTS.length) * 5 + one) % FAULTS.length]!;
    const said = severity();
    const via = next() < 0.3 ? undefined : pick(OWN);
    const first = nextId();
    const age = 1 + Math.floor(next() * next() * 400);
    const isCalled = next() < 0.17;
    const service = isCalled
      ? pick(ALL.filter(id => !isPublic(id)))
      : pick(ALL);
    const same = { pkg, has, fixed, fault, said, via, age };
    const isInside = isBuild || isCalled || next() < 0.55;
    ALERTS.push({
      ...same,
      id: first,
      service: isBuild ? 'builds' : service,
      isShipped: !isBuild,
      isCalled: !isBuild && isCalled,
      reach: isInside ? undefined : reachOf(service),
    });
    if (isBuild || next() >= 0.34) continue;
    const second = pick(ALL.filter(id => id !== service));
    ALERTS.push({
      ...same,
      id: nextId(),
      service: second,
      isShipped: true,
      isCalled,
      sameAs: first,
      reach: isCalled ? undefined : reachOf(second),
    });
  }
}

addFindings();
for (const name of BUILD_TOOLS) addPackage(name, true);
for (const name of LIBRARIES) addPackage(name, false);

const LICENSES = ['MIT', 'MIT', 'MIT', 'Apache 2.0', 'ISC', 'BSD'];
const nextForPackages = rng(99);

const PACKAGE_LIST: Package[] = [...new Set(ALERTS.map(({ pkg }) => pkg))].map(
  name => {
    const its = ALERTS.filter(({ pkg }) => pkg === name);
    return {
      name,
      has: its[0]!.has,
      latest: its.at(-1)!.fixed,
      behind: 1 + Math.floor(nextForPackages() * nextForPackages() * 46),
      license:
        name === 'wrack-parse'
          ? undefined
          : LICENSES[Math.floor(nextForPackages() * LICENSES.length)],
      usedBy: [...new Set(its.map(({ service }) => service))],
      isBuildOnly: BUILD_TOOLS.includes(name),
    };
  }
);

const yours = kept('siftmere-put-back');
const sent = kept('siftmere-sent');

/** `down` or `slow` under this key in the browser's storage shows how the app copes. */
const MOOD = 'siftmere-scanner';
const SLOW = 700;

function mood() {
  try {
    return localStorage.getItem(MOOD);
  } catch {
    return null;
  }
}

/** Answers as a scanner over a network would: in its own time, or not at all. */
async function answer<T>(give: () => T): Promise<T> {
  const now = mood();
  if (now === 'slow') await new Promise(resolve => setTimeout(resolve, SLOW));
  if (now === 'down') throw new Error('The scanner is down');
  return give();
}

/** What you put back and send stays in this browser. Everything else is fixed. */
export const mockScanner: Scanner = {
  alerts: () =>
    answer(() =>
      ALERTS.map(alert =>
        !alert.back && yours.read().includes(alert.id)
          ? { ...alert, back: { on: NOW.toISOString().slice(0, 10) } }
          : alert
      )
    ),
  packages: () => answer(() => PACKAGE_LIST),
  putBack: (id, isBack) =>
    answer(() => yours.write(withId(yours.read(), id, isBack))),
  sent: () => answer(() => sent.read()),
  send: (finding, isSent) =>
    answer(() => sent.write(withId(sent.read(), finding, isSent))),
};
