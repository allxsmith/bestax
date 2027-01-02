/**
 * The made-up releases the demo shows: the booking site's next one, and the
 * six before it. Every person, build and number is invented.
 */
import { ME, addDays, team, type ServiceId } from '../blocks/skelderby-world';
import type { Check, Release, Stamp, Waiver } from './store';

export const CHECKS: Check[] = [
  {
    id: 'read',
    name: 'Read by someone else',
    short: 'Reading',
    stamp: 'READ',
    asks: 'Has somebody who didn’t write it read it?',
  },
  {
    id: 'tests',
    name: 'Tests pass',
    short: 'Tests',
    stamp: 'TESTED',
    asks: 'Do all the tests pass on the copy that will go out?',
  },
  {
    id: 'parts',
    name: 'Packages looked up',
    short: 'Packages',
    stamp: 'PACKAGES',
    asks: 'Does it carry a package with a known fault?',
  },
  {
    id: 'keys',
    name: 'No keys inside',
    short: 'Keys',
    stamp: 'NO KEYS',
    asks: 'Did anybody leave a key in it?',
  },
  {
    id: 'scan',
    name: 'Scanned while running',
    short: 'Scan',
    stamp: 'SCANNED',
    asks: 'Did a scan walk the running copy?',
  },
  {
    id: 'back',
    name: 'Way back tried',
    short: 'Way back',
    stamp: 'WAY BACK',
    asks: 'Can we go back to the last version, and have we tried?',
  },
  {
    id: 'mouse',
    name: 'Works without a mouse',
    short: 'Keyboard',
    stamp: 'NO MOUSE',
    asks: 'Can somebody book with only a keyboard?',
  },
  {
    id: 'told',
    name: 'Harbors told',
    short: 'Harbors',
    stamp: 'TOLD',
    asks: 'Do the people it affects know when?',
  },
];

/** A moment of this spring. */
const at = (month: number, day: number, hours: number, minutes: number) =>
  new Date(Date.UTC(2027, month - 1, day, hours, minutes));

const day = (month: number, date: number) => at(month, date, 0, 0);

const lead = (id: Parameters<typeof team>[0]) => team(id).lead;

/** The pages of the booking site, and how many two scans walked. */
const SCAN = { pages: 66, lastNight: 26, before: 63 };

const figure = (count: number) => count.toLocaleString('en-US');

const NEXT: Release = {
  id: 'R-204',
  service: 'site',
  version: '4.18',
  replaces: '4.17',
  wanted: at(4, 12, 14, 0),
  left: null,
  sentBy: null,
  carries: [
    { text: 'Summer sailings on the front page' },
    { text: 'kelpform 4.1.7', finding: 'F-118' },
    { text: 'gullmark 3.0.1', finding: 'F-109' },
  ],
  stamps: [
    {
      check: 'read',
      by: lead('crew'),
      at: at(4, 9, 16, 10),
      says: 'Two questions asked, both answered',
      proof: 'Change 2,318',
    },
    {
      check: 'tests',
      by: 'Build server',
      isMachine: true,
      at: at(4, 11, 18, 2),
      says: '1,204 of 1,204 passed',
      proof: 'Build 4,602',
    },
    {
      check: 'parts',
      by: 'Package check',
      isMachine: true,
      at: at(4, 11, 18, 4),
      says: 'Two moved up, and none left with a known fault',
      proof: 'Build 4,602, step 7',
    },
    {
      check: 'keys',
      by: 'Key check',
      isMachine: true,
      at: at(4, 11, 18, 5),
      says: 'None found in code or output',
      proof: 'Build 4,602, step 8',
    },
    {
      check: 'scan',
      by: lead('platform'),
      at: at(4, 12, 8, 40),
      says: `Last night’s scan couldn’t sign in, so ${SCAN.pages - SCAN.lastNight} pages weren’t looked at`,
      proof: 'Scan of Apr 11',
      waiver: {
        why: `Last night’s scan couldn’t sign in. Nothing in this release touches the pages it missed, and the Apr 8 scan saw ${SCAN.before} of ${SCAN.pages}.`,
        asked: lead('booking'),
        ends: day(4, 19),
        then: 'The next release needs a full scan',
      },
    },
    {
      check: 'mouse',
      by: lead('booking'),
      at: at(4, 10, 11, 20),
      says: 'Booked a trip start to finish',
      proof: 'Note 88',
    },
    {
      check: 'told',
      by: lead('ports'),
      at: at(4, 12, 8, 15),
      says: 'All four harbors know about two minutes without sales',
      proof: 'Notice 51',
    },
  ],
  asked: [
    {
      check: 'back',
      who: ME.name,
      how: 'Put 4.17 back on the practice copy, then 4.18 again. Write down how long it took.',
      says: 'Went back to 4.17 and forward again in four minutes',
      proof: 'Practice run 112',
    },
  ],
};

/** An earlier release, in the few facts that differ from one to the next. */
interface Before {
  id: string;
  service: ServiceId;
  version: string;
  replaces: string;
  /** The day it left, or was turned back. */
  on: Date;
  reader: string;
  tester: string;
  teller: string;
  change: number;
  build: number;
  run: number;
  note: number;
  tests: number;
  failed?: number;
  /** Pages scanned. */
  pages: number;
  /** Minutes to go back and forward again. */
  minutes: string;
  tried: string;
  told: string;
  carries: Release['carries'];
  waiver?: Waiver & { check: string; by: string; at: Date; says: string };
}

/** That many days before, or the Friday before a weekend. */
function workday(from: Date, days: number) {
  const then = addDays(from, -days);
  const over = { 6: 1, 0: 2 }[then.getUTCDay()] ?? 0;
  return addDays(then, -over);
}

const clockOn = (date: Date, hours: number, minutes: number) =>
  new Date(date.getTime() + (hours * 60 + minutes) * 60 * 1000);

function released(one: Before): Release {
  const built = workday(one.on, 1);
  // One that's turned back was built, and failed, the day it was wanted.
  const ran = one.failed ? clockOn(one.on, 12, 0) : clockOn(built, 18, 0);
  const passed = one.tests - (one.failed ?? 0);
  const { waiver } = one;
  const stamps: Stamp[] = [
    {
      check: 'read',
      by: one.reader,
      at: clockOn(workday(one.on, 2), 15, 30),
      says: 'Read line by line, and nothing left open',
      proof: `Change ${figure(one.change)}`,
    },
    {
      check: 'tests',
      by: 'Build server',
      isMachine: true,
      at: clockOn(ran, 0, 2),
      says: one.failed
        ? `${one.failed === 2 ? 'Two' : one.failed} tests failed`
        : `${figure(passed)} of ${figure(one.tests)} passed`,
      proof: `Build ${figure(one.build)}`,
      hasFailed: Boolean(one.failed),
    },
    {
      check: 'parts',
      by: 'Package check',
      isMachine: true,
      at: clockOn(ran, 0, 4),
      says: 'None with a fault known that day',
      proof: `Build ${figure(one.build)}, step 7`,
    },
    {
      check: 'keys',
      by: 'Key check',
      isMachine: true,
      at: clockOn(ran, 0, 5),
      says: 'None found in code or output',
      proof: `Build ${figure(one.build)}, step 8`,
    },
    {
      check: 'scan',
      by: 'Scanner',
      isMachine: true,
      at: clockOn(built, 23, 10),
      says: `Walked all ${one.pages} pages`,
      proof: 'That night’s scan',
    },
    {
      check: 'back',
      by: ME.name,
      at: clockOn(one.on, 9, 20),
      says: `Went back to ${one.replaces} and forward again in ${one.minutes} minutes`,
      proof: `Practice run ${one.run}`,
    },
    {
      check: 'mouse',
      by: one.tester,
      at: clockOn(built, 11, 15),
      says: one.tried,
      proof: `Note ${one.note}`,
    },
    {
      check: 'told',
      by: one.teller,
      at: clockOn(one.on, 8, 30),
      says: one.told,
      proof: `Notice ${one.note - 37}`,
    },
  ];
  return {
    id: one.id,
    service: one.service,
    version: one.version,
    replaces: one.replaces,
    wanted: clockOn(one.on, 14, 0),
    left: one.failed ? null : clockOn(one.on, 14, 0),
    sentBy: one.failed ? null : ME.name,
    carries: one.carries,
    stamps: stamps.map(stamp =>
      waiver?.check === stamp.check
        ? {
            check: stamp.check,
            by: waiver.by,
            at: waiver.at,
            says: waiver.says,
            proof: stamp.proof,
            waiver,
          }
        : stamp
    ),
    asked: [],
  };
}

export const RELEASES: Release[] = [
  NEXT,
  released({
    id: 'R-203',
    service: 'pay',
    version: '2.9',
    replaces: '2.8',
    on: day(4, 8),
    reader: lead('platform'),
    tester: lead('booking'),
    teller: lead('payments'),
    change: 2309,
    build: 4588,
    run: 111,
    note: 87,
    tests: 862,
    pages: 9,
    minutes: 'three',
    tried: 'Paid for a trip and took it back',
    told: 'The harbor offices know cards stop for a minute',
    carries: [{ text: 'Receipts that fit on one page' }],
  }),
  released({
    id: 'R-202',
    service: 'fares',
    version: '7.3',
    replaces: '7.2',
    on: day(4, 6),
    reader: lead('booking'),
    tester: lead('payments'),
    teller: lead('payments'),
    change: 2301,
    build: 4571,
    run: 110,
    note: 86,
    tests: 418,
    failed: 2,
    pages: 12,
    minutes: 'two',
    tried: 'Changed a fare and changed it back',
    told: 'The harbor offices know the summer fares start May 1',
    carries: [{ text: 'Summer fares' }],
  }),
  released({
    id: 'R-201',
    service: 'screens',
    version: '3.12',
    replaces: '3.11',
    on: day(4, 1),
    reader: lead('booking'),
    tester: lead('ports'),
    teller: lead('ports'),
    change: 2290,
    build: 4549,
    run: 109,
    note: 85,
    tests: 377,
    pages: 7,
    minutes: 'five',
    tried: 'Changed a screen and put it back',
    told: 'All four harbors know the screens blink once',
    carries: [{ text: 'Bigger gate numbers' }],
    waiver: {
      check: 'back',
      by: lead('platform'),
      at: at(4, 1, 9, 45),
      says: 'The practice copy was down, so going back wasn’t tried',
      why: 'The practice copy was down for the week. The old screens stayed plugged in beside the new ones.',
      asked: lead('ports'),
      ends: day(4, 8),
      then: 'The way back is tried on the practice copy',
      settled: day(4, 7),
    },
  }),
  released({
    id: 'R-200',
    service: 'site',
    version: '4.17',
    replaces: '4.16',
    on: day(3, 30),
    reader: lead('crew'),
    tester: lead('booking'),
    teller: lead('ports'),
    change: 2284,
    build: 4531,
    run: 108,
    note: 84,
    tests: 1187,
    pages: SCAN.pages,
    minutes: 'four',
    tried: 'Booked a trip start to finish',
    told: 'All four harbors know about two minutes without sales',
    carries: [{ text: 'A shorter way to book for a car' }],
  }),
  released({
    id: 'R-199',
    service: 'rota',
    version: '1.20',
    replaces: '1.19',
    on: day(3, 26),
    reader: lead('platform'),
    tester: lead('crew'),
    teller: lead('crew'),
    change: 2277,
    build: 4515,
    run: 107,
    note: 83,
    tests: 290,
    pages: 11,
    minutes: 'two',
    tried: 'Read a week and asked for a day off',
    told: 'The crew know the rota is away for five minutes',
    carries: [{ text: 'Shifts that can be swapped' }],
    waiver: {
      check: 'mouse',
      by: lead('booking'),
      at: at(3, 26, 9, 30),
      says: 'Moving a shift still needs a mouse',
      why: 'Moving a shift still takes a mouse. Until that’s fixed, crew can ask the rota desk to move it for them.',
      asked: lead('crew'),
      ends: day(4, 23),
      then: 'Rota can’t release until a shift can be moved from the keyboard',
    },
  }),
  released({
    id: 'R-198',
    service: 'timetable',
    version: '5.6',
    replaces: '5.5',
    on: day(3, 24),
    reader: lead('crew'),
    tester: lead('booking'),
    teller: lead('ports'),
    change: 2269,
    build: 4502,
    run: 106,
    note: 82,
    tests: 654,
    pages: 14,
    minutes: 'three',
    tried: 'Found a sailing and its next three days',
    told: 'All four harbors have the new timetable on paper',
    carries: [{ text: 'The summer timetable' }],
  }),
];
