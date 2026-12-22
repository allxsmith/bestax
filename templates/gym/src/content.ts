/**
 * Everything Switchyard says: the class types, the formats, the coaches, the
 * week's classes, the memberships and the rest. The gym, its town, its people
 * and its prices are invented. Swap this file for your own gym, or your API.
 */
import type { CompareGroup, Plan } from './blocks/pricing';
import type { BusyHour, ColorName, TypeKey } from './types';

export const CLUB = {
  name: 'Switchyard',
  kind: 'Athletic Club',
  since: 2019,
  address: '400 Depot Street',
  phone: '(555) 018-4420',
  phoneHref: 'tel:+15550184420',
  email: 'hi@switchyard.example',
};

export const NAV = [
  { label: 'Timetable', to: '/timetable' },
  { label: 'Classes', to: '/classes' },
  { label: 'Memberships', to: '/memberships' },
  { label: 'Coaches', to: '/coaches' },
  { label: 'Visit', to: '/visit' },
];

/** The kinds of class. Each takes one of Bulma's colors, which the timetable keys on. */
export const TYPES: Record<
  TypeKey,
  {
    name: string;
    icon: string;
    color: ColorName;
    line: string;
    good: string;
    intensity: 1 | 2 | 3;
  }
> = {
  strength: {
    name: 'Strength',
    icon: 'dumbbell',
    color: 'primary',
    line: 'Barbells, kettlebells and dumbbells, coached rep by rep, with weights picked for you.',
    good: 'Getting stronger, steadier and harder to injure',
    intensity: 2,
  },
  conditioning: {
    name: 'Conditioning',
    icon: 'heart-pulse',
    color: 'danger',
    line: 'Short, hard rounds on the rower, the sled and the floor. You leave empty and happy.',
    good: 'Fitness you can feel on the stairs',
    intensity: 3,
  },
  cycle: {
    name: 'Cycle',
    icon: 'bicycle',
    color: 'warning',
    line: 'Lights down, music up: climbs and sprints on the bikes in the loft, at your own resistance.',
    good: 'A big sweat that is easy on the joints',
    intensity: 2,
  },
  boxing: {
    name: 'Boxing',
    icon: 'hand-fist',
    color: 'link',
    line: 'Footwork, combinations and bag rounds. No sparring, gloves and wraps lent at the desk.',
    good: 'Coordination, power and blowing off steam',
    intensity: 3,
  },
  yoga: {
    name: 'Yoga and mobility',
    icon: 'spa',
    color: 'success',
    line: 'Slow, strong flows and mobility work that keeps the rest of your training moving.',
    good: 'Range of motion, balance and recovery',
    intensity: 1,
  },
  run: {
    name: 'Run club',
    icon: 'person-running',
    color: 'info',
    line: 'Treadmill intervals midweek and a coached track session on Saturday mornings.',
    good: 'Your first 5K, or your fastest one',
    intensity: 2,
  },
};

export const TYPE_KEYS = Object.keys(TYPES) as TypeKey[];

export interface Format {
  type: TypeKey;
  minutes: number;
  level: string;
  blurb: string;
}

/** What a class is called, how long it runs and who it suits. */
export const FORMATS: Record<string, Format> = {
  'Strong 45': {
    type: 'strength',
    minutes: 45,
    level: 'All levels',
    blurb: 'A full-body strength session: a main lift, then supersets.',
  },
  'Barbell Basics': {
    type: 'strength',
    minutes: 60,
    level: 'Beginners',
    blurb: 'Learn the squat, the hinge and the press with an empty bar first.',
  },
  'Lift Club': {
    type: 'strength',
    minutes: 60,
    level: 'Intermediate',
    blurb: 'A twelve-week program, one heavy lift a night.',
  },
  'Engine 30': {
    type: 'conditioning',
    minutes: 30,
    level: 'All levels',
    blurb: 'Thirty minutes of rower, bike and sled intervals.',
  },
  'Sweat 45': {
    type: 'conditioning',
    minutes: 45,
    level: 'All levels',
    blurb: 'A circuit of eight stations, three rounds, no waiting.',
  },
  'Rhythm Ride': {
    type: 'cycle',
    minutes: 45,
    level: 'All levels',
    blurb: 'Ride to the beat, with sprints on the chorus.',
  },
  'Climb Ride': {
    type: 'cycle',
    minutes: 45,
    level: 'All levels',
    blurb: 'Long, heavy climbs and a fast flat finish.',
  },
  'Bag Work': {
    type: 'boxing',
    minutes: 45,
    level: 'All levels',
    blurb: 'Six rounds on the heavy bags, with a coach calling combinations.',
  },
  'Boxing Basics': {
    type: 'boxing',
    minutes: 60,
    level: 'Beginners',
    blurb:
      'Stance, guard, the jab and the cross, then a few rounds on the bags.',
  },
  'Flow Yoga': {
    type: 'yoga',
    minutes: 60,
    level: 'All levels',
    blurb: 'A strong, steady vinyasa flow.',
  },
  'Slow Flow': {
    type: 'yoga',
    minutes: 60,
    level: 'All levels',
    blurb: 'Long holds and slow breathing to finish the day.',
  },
  'Mobility Reset': {
    type: 'yoga',
    minutes: 30,
    level: 'All levels',
    blurb: 'Hips, ankles and shoulders, with bands and a foam roller.',
  },
  'Track Club': {
    type: 'run',
    minutes: 60,
    level: 'All levels',
    blurb: 'Coached intervals on the track at Depot Park.',
  },
  'Treadmill Intervals': {
    type: 'run',
    minutes: 30,
    level: 'All levels',
    blurb: 'Six hard efforts and easy jogs between them.',
  },
};

export interface Coach {
  /** How the timetable names them in its address, `/timetable?coach=rafa`. */
  id: string;
  name: string;
  short: string;
  role: string;
  type: TypeKey;
  bio: string;
  since: number;
  teaches: string[];
}

export const COACHES: Coach[] = [
  {
    id: 'rafa',
    name: 'Rafa Quintero',
    short: 'Rafa',
    role: 'Head coach',
    type: 'strength',
    bio: 'Rafa opened Switchyard in 2019 with six barbells and a borrowed rower. He still coaches the 6 AM Strong 45 and has never once skipped warm-up.',
    since: 2019,
    teaches: ['Strong 45', 'Barbell Basics', 'Lift Club'],
  },
  {
    id: 'imogen',
    name: 'Imogen Hale',
    short: 'Imogen',
    role: 'Conditioning lead',
    type: 'conditioning',
    bio: 'A former rower who writes every Engine 30. Imogen will find the round that makes you laugh and groan at once.',
    since: 2020,
    teaches: ['Engine 30', 'Sweat 45'],
  },
  {
    id: 'tariq',
    name: 'Tariq Nassar',
    short: 'Tariq',
    role: 'Boxing coach',
    type: 'boxing',
    bio: 'Tariq boxed for twelve years before he coached. His Boxing Basics class is where half our members started.',
    since: 2021,
    teaches: ['Bag Work', 'Boxing Basics'],
  },
  {
    id: 'sofie',
    name: 'Sofie Lindgren',
    short: 'Sofie',
    role: 'Yoga and mobility',
    type: 'yoga',
    bio: 'Sofie teaches yoga for people who lift and lifting for people who do yoga, and thinks everyone should do both.',
    since: 2020,
    teaches: ['Flow Yoga', 'Slow Flow', 'Mobility Reset'],
  },
  {
    id: 'marcus',
    name: 'Marcus Bell',
    short: 'Marcus',
    role: 'Cycle coach',
    type: 'cycle',
    bio: 'Marcus builds every Rhythm Ride playlist by hand and will take requests if you ask before the warm-up ends.',
    since: 2022,
    teaches: ['Rhythm Ride', 'Climb Ride'],
  },
  {
    id: 'june',
    name: 'June Ostrowski',
    short: 'June',
    role: 'Run club coach',
    type: 'run',
    bio: 'June has coached more than three hundred members to their first 5K, and a few to their first marathon.',
    since: 2023,
    teaches: ['Track Club', 'Treadmill Intervals', 'Strong 45'],
  },
];

/** When classes start, each a row of the timetable. */
export const SLOTS = [
  '06:00',
  '07:15',
  '09:30',
  '12:15',
  '17:30',
  '18:30',
  '19:30',
];

/** A class in the week, before it has a date. */
export interface Planned {
  /** 0 for Monday to 6 for Sunday. */
  day: number;
  time: string;
  name: string;
  coach: string;
  booked: number;
  cap: number;
  /** How many wait for a spot in a full class. */
  waiting: number;
}

const plan = (
  day: number,
  slot: number,
  name: string,
  coach: string,
  booked: number,
  cap = 16,
  waiting = 0
): Planned => ({ day, time: SLOTS[slot], name, coach, booked, cap, waiting });

/** The week, the same every week: one line for each class. */
export const WEEK: Planned[] = [
  plan(0, 0, 'Strong 45', 'rafa', 16),
  plan(1, 0, 'Engine 30', 'imogen', 14),
  plan(2, 0, 'Strong 45', 'rafa', 16),
  plan(3, 0, 'Rhythm Ride', 'marcus', 9, 20),
  plan(4, 0, 'Strong 45', 'june', 11),
  plan(0, 1, 'Rhythm Ride', 'marcus', 18, 20),
  plan(1, 1, 'Mobility Reset', 'sofie', 8, 14),
  plan(2, 1, 'Sweat 45', 'imogen', 15),
  plan(3, 1, 'Bag Work', 'tariq', 7, 12),
  plan(4, 1, 'Engine 30', 'marcus', 6),
  plan(5, 1, 'Track Club', 'june', 12, 24),
  plan(0, 2, 'Flow Yoga', 'sofie', 13, 14),
  plan(1, 2, 'Barbell Basics', 'rafa', 8, 10),
  plan(2, 2, 'Slow Flow', 'sofie', 11, 14),
  plan(3, 2, 'Barbell Basics', 'rafa', 6, 10),
  plan(4, 2, 'Flow Yoga', 'sofie', 9, 14),
  plan(5, 2, 'Strong 45', 'rafa', 16, 16, 2),
  plan(5, 2, 'Climb Ride', 'marcus', 14, 20),
  plan(6, 2, 'Slow Flow', 'sofie', 10, 14),
  plan(0, 3, 'Engine 30', 'imogen', 12),
  plan(1, 3, 'Strong 45', 'june', 10),
  plan(2, 3, 'Engine 30', 'imogen', 13),
  plan(3, 3, 'Mobility Reset', 'sofie', 5, 14),
  plan(4, 3, 'Sweat 45', 'imogen', 9),
  plan(5, 3, 'Bag Work', 'tariq', 8, 12),
  plan(6, 3, 'Strong 45', 'june', 12),
  plan(0, 4, 'Lift Club', 'rafa', 12, 12),
  plan(1, 4, 'Climb Ride', 'marcus', 17, 20),
  plan(2, 4, 'Boxing Basics', 'tariq', 8, 12),
  plan(3, 4, 'Sweat 45', 'imogen', 13),
  plan(4, 4, 'Lift Club', 'rafa', 10, 12),
  plan(0, 5, 'Bag Work', 'tariq', 12, 12),
  plan(0, 5, 'Rhythm Ride', 'marcus', 19, 20),
  plan(1, 5, 'Sweat 45', 'imogen', 16),
  plan(2, 5, 'Strong 45', 'rafa', 16, 16, 3),
  plan(2, 5, 'Rhythm Ride', 'marcus', 16, 20),
  plan(3, 5, 'Flow Yoga', 'sofie', 12, 14),
  plan(4, 5, 'Bag Work', 'tariq', 10, 12),
  plan(0, 6, 'Slow Flow', 'sofie', 9, 14),
  plan(1, 6, 'Treadmill Intervals', 'june', 6, 10),
  plan(2, 6, 'Mobility Reset', 'sofie', 7, 14),
  plan(3, 6, 'Climb Ride', 'marcus', 11, 20),
];

export const PLANS: Plan[] = [
  {
    name: 'Off-peak',
    icon: 'sun',
    price: 39,
    blurb: 'Classes and open gym until 4 PM on weekdays, and all weekend.',
    features: [
      'Every class before 4 PM on weekdays',
      'All weekend classes',
      'Open gym in off-peak hours',
      'A coached intro session',
    ],
  },
  {
    name: 'Unlimited',
    icon: 'bolt',
    price: 69,
    popular: true,
    blurb: 'Every class, any time, and the open gym from 5 AM to 10 PM.',
    features: [
      'Every class, any time',
      'Open gym from 5 AM to 10 PM',
      'A guest pass every month',
      'A key fob for the 24/7 floor',
      'A coached intro session',
    ],
  },
  {
    name: 'Coached',
    icon: 'clipboard-list',
    price: 149,
    blurb:
      'Unlimited, plus a coach who writes your program and checks in each week.',
    features: [
      'Everything in Unlimited',
      'A program written for you',
      'Two one-to-one sessions a month',
      'A weekly check-in with your coach',
    ],
  },
];

/** The other way to join: a first class, and decide after. */
export const FREE_CLASS = {
  name: 'Just the free class',
  icon: 'gift',
  blurb: 'One class, then decide. No card needed.',
};

export const PASSES = [
  {
    name: 'Free first class',
    icon: 'gift',
    price: 'Free',
    to: '/timetable?first=1',
    action: 'Pick a class',
    unit: 'once',
    line: 'Any class on the timetable, with a coach who knows it’s your first.',
  },
  {
    name: 'Class pack',
    icon: 'ticket',
    price: '$120',
    to: '/visit',
    action: 'Buy it at the desk',
    unit: 'for 10 classes',
    line: 'Ten classes to use within three months. No commitment.',
  },
  {
    name: 'Day pass',
    icon: 'door-open',
    price: '$15',
    to: '/visit',
    action: 'Buy it at the desk',
    unit: 'a day',
    line: 'Open gym and any class with room in it, for one day.',
  },
];

export const COMPARE: CompareGroup[] = [
  {
    title: 'Training',
    icon: 'dumbbell',
    rows: [
      {
        label: 'Classes',
        values: [
          'Before 4 PM on weekdays, all weekend',
          'Every class',
          'Every class',
        ],
      },
      {
        label: 'Open gym',
        values: ['Off-peak hours', '5 AM to 10 PM', '5 AM to 10 PM'],
      },
      { label: '24/7 key fob', values: [false, true, true] },
      { label: 'Program written for you', values: [false, false, true] },
      { label: 'One-to-one sessions', values: [false, false, 'Two a month'] },
    ],
  },
  {
    title: 'Extras',
    icon: 'star',
    rows: [
      { label: 'Guest passes', values: [false, 'One a month', 'Two a month'] },
      { label: 'Towel service', values: [false, true, true] },
      {
        label: 'Freeze your membership',
        values: [
          'Up to 2 months a year',
          'Up to 3 months a year',
          'Up to 3 months a year',
        ],
      },
    ],
  },
];

export const INCLUDED: Array<[icon: string, title: string, text: string]> = [
  [
    'handshake',
    'A coached intro',
    'Thirty minutes with a coach before your first class',
  ],
  [
    'shower',
    'Showers and lockers',
    'Hot showers, day lockers and a hair dryer bar',
  ],
  ['mug-hot', 'Coffee on the house', 'Before 9 AM, from the bar by the desk'],
  [
    'snowflake',
    'Freeze any time',
    'Pause for travel or injury, up to three months',
  ],
];

export const QUESTIONS = [
  {
    question: 'Is my first class really free?',
    answer:
      'Yes. Book any class on the timetable, tell us it’s your first, and your coach will meet you ten minutes early to show you around. No card needed.',
  },
  {
    question: 'Do I need to be fit to start?',
    answer:
      'No. Every class has an easier and a harder version of each move, and Barbell Basics and Boxing Basics are built for day one.',
  },
  {
    question: 'Can I freeze my membership?',
    answer:
      'Yes, for up to three months a year, for travel, injury or anything else. Ask at the desk or reply to any email from us.',
  },
  {
    question: 'How do I cancel?',
    answer:
      'Give us 30 days notice at the desk or by email. There is no cancellation fee and no contract.',
  },
  {
    question: 'Is there a joining fee?',
    answer:
      'No. You pay your first month when you start, at the desk on your first visit.',
  },
];

export const QUOTES = [
  {
    quote:
      'I walked in having never touched a barbell. Rafa had me squatting my bodyweight by spring, and I still haven’t missed a Wednesday.',
    name: 'Hana Brooks',
    role: 'Member since 2023',
  },
  {
    quote:
      'The 6 AM crowd is the best part of my day. Nobody cares how much you lift, only that you showed up, and they notice when you don’t.',
    name: 'Leo Marsh',
    role: 'Unlimited member',
  },
  {
    quote:
      'Boxing Basics was the first class I booked and I was terrified. Tariq made it feel like the easiest hour of my week. It isn’t. I love it.',
    name: 'Dee Ramirez',
    role: 'Member since 2024',
  },
];

export const FIGURES = [
  { icon: 'calendar-week', value: `${WEEK.length}`, label: 'classes a week' },
  {
    icon: 'user-group',
    value: `${COACHES.length}`,
    label: 'full-time coaches',
  },
  { icon: 'ruler-combined', value: '15,000', label: 'square feet of floor' },
  { icon: 'clock', value: '5 AM', label: 'doors open, every weekday' },
];

export const FIRST_WEEK = [
  {
    icon: 'ticket',
    title: 'Book a free class',
    text: 'Pick anything on the timetable and check the box for a first class. Barbell Basics and Boxing Basics are built for day one.',
  },
  {
    icon: 'handshake',
    title: 'Meet your coach early',
    text: 'Arrive ten minutes before. Your coach shows you around, asks about old injuries and picks your weights.',
  },
  {
    icon: 'id-card',
    title: 'Then choose, or not',
    text: 'Like it? Pick a membership at the desk and pay your first month there. Not for you? No hard sell, promise.',
  },
];

/** The opening hours, in 24-hour time. `days` are 0 for Sunday to 6 for Saturday. */
export const HOURS = [
  {
    label: 'Monday to Friday',
    days: [1, 2, 3, 4, 5],
    open: '05:00',
    close: '22:00',
    note: 'Desk staffed 6:00 AM to 9:00 PM',
  },
  {
    label: 'Saturday',
    days: [6],
    open: '07:00',
    close: '20:00',
    note: 'Desk staffed 8:00 AM to 6:00 PM',
  },
  {
    label: 'Sunday',
    days: [0],
    open: '07:00',
    close: '20:00',
    note: 'Desk staffed 8:00 AM to 6:00 PM',
  },
];

/** The days the club is closed, as month and day. */
export const CLOSED = ['12-25', '01-01'];

export const GETTING_HERE: Array<[icon: string, title: string, text: string]> =
  [
    [
      'location-dot',
      'Address',
      '400 Depot Street, the red brick shed with the clock',
    ],
    [
      'train-tram',
      'By tram',
      'Line 4 to Depot Street, then two minutes on foot',
    ],
    ['square-parking', 'Parking', 'Free lot behind the shed, 40 spaces'],
    ['bicycle', 'By bike', 'Covered racks by the front door'],
  ];

export const AMENITIES: Array<[icon: string, text: string]> = [
  ['shower', 'Hot showers'],
  ['lock', 'Day lockers'],
  ['soap', 'Towels'],
  ['temperature-high', 'Sauna'],
  ['bottle-water', 'Water refills'],
  ['baby', 'Kids corner, Saturday mornings'],
];

const hours = (from: number, full: number[]): BusyHour[] =>
  full.map((share, i) => {
    const hour = from + i;
    return {
      hour: `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`,
      full: share,
    };
  });

/** How full the open gym floor usually is, hour by hour, as a share of its room. */
export const BUSY = {
  weekday: hours(
    5,
    [34, 62, 71, 48, 35, 28, 31, 46, 39, 26, 33, 58, 88, 92, 74, 47, 22]
  ),
  weekend: hours(7, [22, 41, 66, 72, 61, 48, 36, 30, 27, 25, 21, 16, 10]),
};

/** What the message form can be about. */
export const TOPICS = [
  { value: 'memberships', title: 'Memberships' },
  { value: 'one-to-one', title: 'One-to-one coaching' },
  { value: 'classes', title: 'Classes and the timetable' },
  { value: 'other', title: 'Something else' },
];
