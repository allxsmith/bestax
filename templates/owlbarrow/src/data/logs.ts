/**
 * The made-up day the demo shows: twelve sources in steps of ten minutes, from
 * a fixed seed, with the silences cut out of them. Every line, address and
 * number is invented.
 */
import { NOW, rng } from '../blocks/skelderby-world';
import type { Alert, Count, LogSource, PastSilence, Watch } from './store';

const STEPS = 144;
const STEP = 10 * 60 * 1000;
const START = NOW.getTime() - STEPS * STEP;

/** A moment of this April. */
const at = (day: number, hours: number, minutes: number) =>
  new Date(Date.UTC(2027, 3, day, hours, minutes));

/** A bell around an hour of the day, which comes round again after midnight. */
const bell = (hour: number, center: number, width: number) =>
  Math.exp(-((((hour - center + 36) % 24) - 12) ** 2) / (2 * width * width));

const SAILINGS = [6.5, 8, 10, 12, 14, 16, 18, 20];

interface Made extends LogSource {
  /** Lines in a busy ten minutes. */
  peak: number;
  /** How busy it is at an hour of the day, from 0 to about 1. */
  shape: (hour: number) => number;
}

const MADE: Made[] = [
  {
    id: 'timetable',
    name: 'Timetable',
    service: 'timetable',
    about: 'Who looked up which sailing',
    called: 'the timetable',
    peak: 1850,
    quiet: 15,
    shape: h => 0.12 + 0.8 * bell(h, 8.3, 1.8) + 0.7 * bell(h, 18, 2.6),
  },
  {
    id: 'site',
    name: 'Booking site',
    service: 'site',
    about: 'Searches, bookings and errors',
    called: 'the booking site',
    peak: 2400,
    quiet: 5,
    shape: h => 0.08 + 0.55 * bell(h, 11, 3) + 0.95 * bell(h, 20, 2),
  },
  {
    id: 'accounts',
    name: 'Accounts',
    service: 'accounts',
    about: 'Sign-ins and changes to accounts',
    called: 'accounts',
    peak: 640,
    quiet: 15,
    shape: h => 0.06 + 0.5 * bell(h, 9, 2) + 0.85 * bell(h, 20.3, 1.8),
  },
  {
    id: 'payments',
    name: 'Payments',
    service: 'pay',
    about: 'Every payment asked for, and its answer',
    called: 'payments',
    peak: 410,
    quiet: 10,
    shape: h => 0.05 + 0.7 * bell(h, 12, 2.4) + 0.9 * bell(h, 20, 1.7),
  },
  {
    id: 'refunds',
    name: 'Refunds',
    service: 'refunds',
    about: 'Refunds sent. Not who sent them yet (F-142)',
    called: 'refunds',
    peak: 46,
    quiet: 720,
    shape: h => 0.02 + 0.9 * bell(h, 10.5, 1.5) + 0.8 * bell(h, 15, 1.3),
  },
  {
    id: 'gates',
    name: 'Boarding gates',
    service: 'gates',
    about: 'Every pass scanned',
    called: 'the gates',
    peak: 720,
    quiet: 20,
    isSteady: true,
    shape: h =>
      0.05 + 0.95 * Math.max(...SAILINGS.map(hour => bell(h, hour, 0.36))),
  },
  {
    id: 'boats',
    name: 'Boat tracker',
    service: 'boats',
    about: 'Where the six boats are',
    called: 'the boats',
    peak: 180,
    quiet: 15,
    shape: h => 0.16 + (h > 5.6 && h < 21.6 ? 0.58 : 0),
  },
  {
    id: 'screens',
    name: 'Port screens',
    service: 'screens',
    about: 'What the 31 screens show, and who changed it',
    called: 'the screens',
    peak: 124,
    quiet: 15,
    isSteady: true,
    shape: () => 0.62,
  },
  {
    id: 'sign-in',
    name: 'Staff sign-in',
    service: 'signin',
    about: 'Staff coming and going',
    called: 'staff sign-in',
    peak: 230,
    quiet: 60,
    shape: h =>
      0.05 +
      0.95 * bell(h, 7.8, 0.9) +
      0.5 * bell(h, 13, 1.1) +
      0.24 * bell(h, 21.8, 0.6),
  },
  {
    id: 'doors',
    name: 'Door badges',
    service: 'logs',
    about: 'Every door at the four harbor offices',
    called: 'the doors',
    peak: 96,
    quiet: 15,
    isSteady: true,
    tells: 'Who came in, and who left,',
    tries: [
      'Check the reader at Skelder Point is on the network.',
      'Ask it to send what it kept.',
      'Put the lines it sends in their own time, marked as late.',
    ],
    shape: h =>
      0.3 +
      0.62 * bell(h, 7.8, 1) +
      0.4 * bell(h, 13, 1.6) +
      0.42 * bell(h, 17.5, 1) +
      0.24 * bell(h, 4.6, 0.8),
  },
  {
    id: 'builds',
    name: 'Build server',
    service: 'builds',
    about: 'Builds, and who started them',
    called: 'builds',
    peak: 330,
    quiet: 720,
    shape: h =>
      0.04 +
      0.8 * bell(h, 11, 1.8) +
      0.85 * bell(h, 15.5, 1.6) +
      0.5 * bell(h, 3.2, 0.25),
  },
  {
    id: 'freight',
    name: 'Freight desk',
    service: 'freight',
    about: 'Cargo lists opened and changed',
    called: 'the freight desk',
    peak: 88,
    quiet: 720,
    shape: h => 0.04 + 0.95 * bell(h, 6.6, 1.1) + 0.6 * bell(h, 14, 2),
  },
];

/** When each silence starts and ends. Lines that are `late` turned up after all. */
const CUTS = [
  { source: 'doors', from: at(12, 2, 10), to: NOW, late: false },
  { source: 'boats', from: at(11, 14, 20), to: at(11, 15, 0), late: true },
];

export const SOURCES: LogSource[] = MADE;

export const COUNTS = new Map<string, Count[]>(
  MADE.map((source, place) => {
    const random = rng(700 + place);
    const counts = Array.from({ length: STEPS }, (_, step) => {
      const time = new Date(START + step * STEP);
      const hour = time.getUTCHours() + time.getUTCMinutes() / 60;
      const usual = source.peak * source.shape(hour);
      const sent = Math.max(
        source.isSteady ? 10 : 1,
        Math.round(usual * (0.84 + random() * 0.32))
      );
      const cut = CUTS.find(
        one => one.source === source.id && time >= one.from && time < one.to
      );
      return {
        time,
        usual: Math.round(usual),
        came: cut ? 0 : sent,
        late: cut?.late ? sent : 0,
      };
    });
    return [source.id, counts];
  })
);

export const WATCHES: Watch[] = [
  {
    id: 'after-hours',
    name: 'A door opens after hours',
    needs: ['doors'],
    team: 'ports',
  },
  {
    id: 'two-harbors',
    name: 'One badge in two harbors',
    needs: ['doors'],
    team: 'ports',
  },
  {
    id: 'never-came',
    name: 'Signed in, but never came in',
    needs: ['doors', 'sign-in'],
    team: 'platform',
  },
  {
    id: 'night-build',
    name: 'A build at night',
    needs: ['builds'],
    team: 'platform',
  },
  {
    id: 'staff-tries',
    name: 'Many failed sign-ins',
    needs: ['sign-in'],
    team: 'platform',
  },
  {
    id: 'customer-tries',
    name: 'Many failed customer sign-ins',
    needs: ['accounts'],
    team: 'booking',
  },
  {
    id: 'refund-limit',
    name: 'Refunds near the daily limit',
    needs: ['refunds', 'payments'],
    team: 'payments',
  },
  {
    id: 'odd-fare',
    name: 'A fare that doesn’t add up',
    needs: ['site', 'payments'],
    team: 'payments',
  },
  {
    id: 'pass-twice',
    name: 'A pass used twice',
    needs: ['gates'],
    team: 'ports',
  },
  {
    id: 'screen-change',
    name: 'A screen changed by a stranger',
    needs: ['screens', 'sign-in'],
    team: 'ports',
  },
  {
    id: 'cargo-copied',
    name: 'Cargo lists copied in bulk',
    needs: ['freight'],
    team: 'crew',
  },
  {
    id: 'off-route',
    name: 'A boat off its route',
    needs: ['boats', 'timetable'],
    team: 'ports',
  },
];

/** Newest first. */
export const ALERTS: Alert[] = [
  {
    id: 'L-88',
    title: 'A build started at 3:12 AM',
    watch: 'night-build',
    source: 'builds',
    time: at(12, 3, 12),
    severity: 'High',
    seen: 'Started by hand from the harbor office network, on a night with no release planned.',
    doubt:
      'Was anyone in the building? The door log would say, and it stopped an hour earlier.',
    lines: [
      {
        time: at(12, 2, 4),
        source: 'doors',
        text: 'Night guard badges out at Skelder Point',
      },
      {
        time: at(12, 2, 9),
        source: 'doors',
        text: 'The last hello from the door reader',
      },
      {
        time: at(12, 3, 8),
        source: 'sign-in',
        text: 'Sign-in at the harbor office, on the shared desk',
      },
      {
        time: at(12, 3, 12),
        source: 'builds',
        text: 'Build started by hand, from the same desk',
      },
      {
        time: at(12, 3, 19),
        source: 'builds',
        text: 'Build finished. Nothing was shipped',
      },
      { time: at(12, 3, 21), source: 'sign-in', text: 'Signed out' },
    ],
    settles: [
      {
        name: 'Ask the night guard',
        text: 'On until 2:04 AM at Skelder Point.',
      },
      {
        name: 'The camera over the door',
        text: 'Not connected to Owlbarrow. Ports can look.',
      },
      {
        name: 'The reader’s own memory',
        text: 'It may have kept its lines while it was off the network.',
      },
    ],
    finding: {
      id: 'F-116',
      text: 'It can be reached from outside the staff network.',
    },
    had: null,
    who: null,
    ended: null,
  },
  {
    id: 'L-86',
    title: '41 failed sign-ins on one staff account',
    watch: 'staff-tries',
    source: 'sign-in',
    time: at(11, 21, 50),
    severity: 'High',
    seen: 'All within six minutes, from one address, 203.0.113.24. None of them worked.',
    lines: [
      {
        time: at(11, 21, 44),
        source: 'sign-in',
        text: 'The first wrong password, from 203.0.113.24',
      },
      {
        time: at(11, 21, 47),
        source: 'sign-in',
        text: 'Twenty wrong passwords so far, same account',
      },
      {
        time: at(11, 21, 50),
        source: 'sign-in',
        text: 'The 41st, and the last one',
      },
      {
        time: at(11, 21, 58),
        source: 'sign-in',
        text: 'The account signs in as usual, from Skelder Point',
      },
    ],
    settles: [
      {
        name: 'Ask whose account it is',
        text: 'They were at work, and can say whether it was them.',
      },
      {
        name: 'Other accounts, same address',
        text: 'One address trying many accounts is worse than it trying one.',
      },
    ],
    finding: {
      id: 'F-122',
      text: 'It takes a staff sign-in that should have run out.',
    },
    had: 'platform',
    who: 'platform',
    ended: null,
  },
  {
    id: 'L-85',
    title: 'A pass scanned twice at Saltby',
    watch: 'pass-twice',
    source: 'gates',
    time: at(11, 18, 4),
    severity: 'Low',
    seen: 'Same pass, two gates, eleven seconds apart.',
    lines: [
      {
        time: at(11, 18, 4),
        source: 'gates',
        text: 'A pass is scanned at Saltby, gate 1',
      },
      {
        time: at(11, 18, 4),
        source: 'gates',
        text: 'The same pass at gate 2, eleven seconds later',
      },
    ],
    settles: [
      {
        name: 'How many are on the booking',
        text: 'A family often travels on one phone.',
      },
    ],
    had: 'ports',
    who: 'ports',
    ended: 'A family’s phone, scanned once for each of them.',
  },
  {
    id: 'L-87',
    title: 'Refunds reached nine tenths of the limit',
    watch: 'refund-limit',
    source: 'refunds',
    time: at(11, 15, 40),
    severity: 'Medium',
    seen: '$9,040 of $10,000 went back in one day, after the 2:00 PM sailing was canceled.',
    lines: [
      {
        time: at(11, 13, 35),
        source: 'timetable',
        text: 'People start looking for another sailing',
      },
      {
        time: at(11, 13, 41),
        source: 'refunds',
        text: 'The first refund for the 2:00 PM',
      },
      {
        time: at(11, 15, 40),
        source: 'refunds',
        text: '$9,040 sent back since midnight',
      },
      {
        time: at(11, 15, 52),
        source: 'payments',
        text: 'The last of them goes through',
      },
    ],
    settles: [
      {
        name: 'The list for the 2:00 PM sailing',
        text: 'Every refund should match a booking on it.',
      },
      {
        name: 'Who sent them',
        text: 'The log doesn’t say yet, so ask Payments.',
      },
    ],
    finding: {
      id: 'F-142',
      text: 'Its log says what was sent back, and not who sent it.',
    },
    had: 'payments',
    who: 'payments',
    ended: null,
  },
  {
    id: 'L-84',
    title: 'A screen changed from a new desk',
    watch: 'screen-change',
    source: 'screens',
    time: at(11, 11, 30),
    severity: 'Low',
    seen: 'The editor was opened on a computer it hadn’t seen before.',
    lines: [
      {
        time: at(11, 11, 22),
        source: 'sign-in',
        text: 'Sign-in at Skelder Point, on a computer not seen before',
      },
      {
        time: at(11, 11, 30),
        source: 'screens',
        text: 'The notice on one screen is changed',
      },
      { time: at(11, 11, 33), source: 'sign-in', text: 'Signed out' },
    ],
    settles: [
      {
        name: 'Ask Ports about the computer',
        text: 'They keep the list of desks.',
      },
    ],
    had: 'ports',
    who: 'ports',
    ended: 'New desk at Skelder Point. Ports knew.',
  },
];

export const PAST: PastSilence[] = [
  {
    source: 'boats',
    day: at(11, 0, 0),
    minutes: 40,
    told: 'Ports, in 15 minutes. The lines came in late.',
  },
  {
    source: 'screens',
    day: at(2, 0, 0),
    minutes: 25,
    told: 'Ports, in 15 minutes. A planned restart.',
  },
  {
    source: 'payments',
    day: new Date(Date.UTC(2027, 2, 29)),
    minutes: 12,
    told: 'Payments, in 10 minutes. Its log disk was full.',
  },
  {
    source: 'doors',
    day: new Date(Date.UTC(2027, 2, 17)),
    minutes: 190,
    told: 'Nobody. It was found by hand, and became F-134.',
    due: new Date(Date.UTC(2027, 4, 16)),
  },
];
