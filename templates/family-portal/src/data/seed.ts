// The portal's invented family, their lessons, homework, messages and forms,
// as the mock API starts with them. The school, its town, its teachers and
// its dates are Thimbleberry Elementary's, the school in the gallery's own
// template. The children are names, classes and initials, and nothing more.
// Now is Wednesday, December 16, 2026, at 10:40 in the morning.

import { addDays, mondayOf } from '../days';

export const TODAY = '2026-12-16';
export const NOW = '10:40';
/** The school year's last day. */
export const LAST_DAY = '2027-06-11';

export type Tone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export const SCHOOL = {
  office: '(555) 014-3300',
  attendance: '(555) 014-3301',
};

export const KIDS = {
  ollie: {
    name: 'Ollie',
    full: 'Ollie Novak',
    grade: 'Grade 4',
    teacher: 'Ms. Achterberg',
    room: 'Room 18',
    tone: 'link',
    bring: 'Sneakers for PE',
  },
  mila: {
    name: 'Mila',
    full: 'Mila Novak',
    grade: 'Grade 2',
    teacher: 'Mr. Lindgren',
    room: 'Room 12',
    tone: 'success',
    bring: 'A white top for tomorrow’s concert',
  },
} as const satisfies Record<string, { tone: Tone } & Record<string, string>>;
export type Kid = keyof typeof KIDS;
export const KID_IDS = Object.keys(KIDS) as Kid[];

export type Subject =
  'Reading & writing' | 'Math' | 'Science' | 'Social studies' | 'Specials';

export const SUBJECT: Record<Subject, { tone: Tone; icon: string }> = {
  'Reading & writing': { tone: 'link', icon: 'book-open' },
  Math: { tone: 'info', icon: 'calculator' },
  Science: { tone: 'success', icon: 'flask' },
  'Social studies': { tone: 'primary', icon: 'earth-americas' },
  Specials: { tone: 'warning', icon: 'palette' },
};

/* The week */

export type DayId = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

const MONDAY = mondayOf(TODAY);

/** This school week, and when a day ends early. */
export const DAYS: { id: DayId; date: string; out?: string }[] = [
  { id: 'mon', date: MONDAY },
  { id: 'tue', date: addDays(MONDAY, 1) },
  { id: 'wed', date: addDays(MONDAY, 2), out: '1:20' },
  { id: 'thu', date: addDays(MONDAY, 3) },
  { id: 'fri', date: addDays(MONDAY, 4), out: '12:20' },
];

/** When something starts, on the school's bell. Lunch is early on the 18th. */
export const TIMES = [
  '8:20',
  '8:40',
  '10:10',
  '10:25',
  '11:15',
  '11:25',
  '12:10',
  '12:50',
  '1:50',
  '2:35',
] as const;
export type Time = (typeof TIMES)[number];

/** The same every day, for every class. */
export const EVERY_DAY = [
  { at: '8:20', until: '8:40', title: 'Morning meeting', icon: 'mug-hot' },
  { at: '10:10', until: '10:25', title: 'Recess', icon: 'sun' },
] as const;

export interface Lesson {
  day: DayId;
  at: Time;
  until: string;
  title: string;
  /** Left out for a break. */
  subject?: Subject;
  icon?: string;
  where?: string;
}

type Slot = Omit<Lesson, 'day'>;

const lunch: Slot = {
  at: '12:10',
  until: '12:50',
  title: 'Lunch and recess',
  icon: 'utensils',
};
const packUp: Slot = {
  at: '2:35',
  until: '2:50',
  title: 'Pack up',
  icon: 'bag-shopping',
};

/** A full day: what's before recess, after it, then the three that change. */
const day = (
  first: Slot,
  second: Slot,
  special: Slot,
  one: Slot,
  two: Slot
): Slot[] => [first, second, special, lunch, one, two, packUp];

const lesson = (
  at: Time,
  until: string,
  title: string,
  subject: Subject,
  icon?: string,
  where?: string
): Slot => ({ at, until, title, subject, icon, where });

const art = lesson('11:25', '12:10', 'Art', 'Specials', 'palette', 'Art room');
const music = lesson(
  '11:25',
  '12:10',
  'Music',
  'Specials',
  'music',
  'Music room'
);
const pe = lesson('11:25', '12:10', 'PE', 'Specials', 'person-running', 'Gym');
const library: Slot = lesson(
  '11:25',
  '12:10',
  'Library',
  'Specials',
  'book',
  'Library'
);

/** The last day before break, out at 12:20, with lunch at 11:15. */
const lastDay = (first: Slot, second: Slot): Slot[] => [
  first,
  { ...second, until: '11:15' },
  { ...lunch, at: '11:15', until: '12:10' },
  { ...packUp, at: '12:10', until: '12:20' },
];

const readWrite = lesson(
  '8:40',
  '10:10',
  'Reading and writing',
  'Reading & writing'
);
const math4 = lesson('10:25', '11:25', 'Math', 'Math');
const math2 = lesson('8:40', '10:10', 'Math and stations', 'Math');
const groups = lesson('10:25', '11:25', 'Reading groups', 'Reading & writing');

const WEEKS: Record<Kid, Record<DayId, Slot[]>> = {
  ollie: {
    mon: day(
      readWrite,
      math4,
      art,
      lesson('12:50', '1:50', 'Science', 'Science'),
      lesson('1:50', '2:35', 'Project time', 'Science', 'puzzle-piece')
    ),
    tue: day(
      readWrite,
      math4,
      music,
      lesson('12:50', '1:50', 'Social studies', 'Social studies'),
      lesson('1:50', '2:35', 'Spanish', 'Specials', 'language')
    ),
    wed: [
      readWrite,
      math4,
      pe,
      lunch,
      lesson(
        '12:50',
        '1:20',
        'Class read-aloud',
        'Reading & writing',
        'book-open-reader'
      ),
    ],
    thu: day(
      readWrite,
      math4,
      pe,
      lesson('12:50', '1:50', 'Science', 'Science'),
      lesson('1:50', '2:35', 'Spanish', 'Specials', 'language')
    ),
    fri: lastDay(readWrite, math4),
  },
  mila: {
    mon: day(
      math2,
      groups,
      pe,
      lesson('12:50', '1:50', 'Winter garden', 'Science', 'seedling'),
      lesson('1:50', '2:35', 'Writing', 'Reading & writing', 'pencil')
    ),
    tue: day(
      math2,
      groups,
      library,
      lesson('12:50', '1:50', 'Social studies', 'Social studies'),
      lesson('1:50', '2:35', 'Concert practice', 'Specials', 'music')
    ),
    wed: [
      math2,
      groups,
      music,
      lunch,
      lesson('12:50', '1:20', 'Concert practice', 'Specials', 'music', 'Gym'),
    ],
    thu: day(
      math2,
      groups,
      art,
      lesson('12:50', '1:50', 'Science', 'Science'),
      lesson('1:50', '2:35', 'Concert practice', 'Specials', 'music', 'Gym')
    ),
    fri: lastDay(math2, groups),
  },
};

export const lessonsOf = (kid: Kid): Lesson[] =>
  DAYS.flatMap(({ id }) => WEEKS[kid][id].map(slot => ({ ...slot, day: id })));

/** Minutes after midnight, from "1:20" on the school's 12-hour clock. */
export function minutes(time: string) {
  const [h, m] = time.split(':').map(Number);
  return (h < 7 ? h + 12 : h) * 60 + m;
}
/** "1:20 PM" */
export const clock = (time: string) =>
  `${time} ${minutes(time) >= 720 ? 'PM' : 'AM'}`;

/** "8:40 to 10:10 AM", or "11:25 AM to 12:10 PM" over noon. */
export const span = (from: string, to: string) =>
  `${clock(from).slice(-2) === clock(to).slice(-2) ? from : clock(from)} to ${clock(to)}`;

/* Homework */

export const WORK_STATES = ['To do', 'Doing', 'Handed in', 'Returned'] as const;
export type WorkState = (typeof WORK_STATES)[number];
export const STATE_TONES: Record<WorkState, Tone> = {
  'To do': 'warning',
  Doing: 'link',
  'Handed in': 'info',
  Returned: 'success',
};

export type Mark = 'Beginning' | 'Approaching' | 'Meets' | 'Exceeds';
export const MARKS: Record<Mark, Tone> = {
  Exceeds: 'success',
  Meets: 'link',
  Approaching: 'warning',
  Beginning: 'danger',
};

export interface Step {
  title: string;
  due: string;
  done?: string;
}

export interface Work {
  id: string;
  kid: Kid;
  title: string;
  subject: Subject;
  icon?: string;
  state: WorkState;
  set: string;
  due: string;
  /** When it was handed in, or came back. */
  on?: string;
  note?: string;
  about: string;
  /** What a good one has, to check off at home. */
  checks?: string[];
  steps?: Step[];
  /** Minutes read so far this week, of a goal. */
  reading?: { days: number[]; goal: number };
  mark?: Mark;
}

const WORK: Work[] = [
  {
    id: 'fractions',
    kid: 'ollie',
    title: 'Fractions practice, page 42',
    subject: 'Math',
    state: 'To do',
    set: '2026-12-15',
    due: '2026-12-17',
    about:
      'Page 42 in the math book, numbers 1 to 12. Draw a bar for each fraction before you compare them.',
    checks: [
      'A bar for each fraction',
      'The larger one circled',
      'Your name at the top',
    ],
  },
  {
    id: 'spelling',
    kid: 'ollie',
    title: 'Spelling list 14',
    subject: 'Reading & writing',
    icon: 'spell-check',
    state: 'To do',
    set: '2026-12-14',
    due: '2026-12-18',
    note: 'Quiz on Friday',
    about:
      'Learn the twelve words on list 14. Write each one in a sentence of your own.',
  },
  {
    id: 'shoebox',
    kid: 'ollie',
    title: 'Bring a shoebox for the diorama',
    subject: 'Science',
    icon: 'box-open',
    state: 'To do',
    set: '2026-12-14',
    due: '2027-01-04',
    about:
      'Any shoebox works. The office has a few spare for anyone who needs one.',
  },
  {
    id: 'diorama',
    kid: 'ollie',
    title: 'Habitat diorama',
    subject: 'Science',
    state: 'Doing',
    set: '2026-12-04',
    due: '2027-01-22',
    about:
      'Choose an animal and build its habitat in a shoebox. Show what it eats, where it shelters, and one way it suits the place it lives. You’ll present it to the class for two minutes.',
    checks: [
      'Food and water in the habitat',
      'Shelter, and why it suits the animal',
      'One adaptation, with a label',
      'A food chain card with three links',
    ],
    steps: [
      { title: 'Pick an animal', due: '2026-12-04', done: '2026-12-04' },
      { title: 'Research notes', due: '2026-12-18' },
      { title: 'Build it', due: '2027-01-15' },
      { title: 'Present it', due: '2027-01-22' },
    ],
  },
  {
    id: 'reading-log',
    kid: 'ollie',
    title: 'Reading log, week of Dec 14',
    subject: 'Reading & writing',
    icon: 'book-open-reader',
    state: 'Doing',
    set: '2026-12-14',
    due: '2026-12-18',
    reading: { days: [20, 20], goal: 100 },
    about:
      'Read for 20 minutes a day, on your own or with someone, and write down what you read.',
  },
  {
    id: 'map',
    kid: 'ollie',
    title: 'Map of Kitefield',
    subject: 'Social studies',
    state: 'Handed in',
    set: '2026-12-07',
    due: '2026-12-14',
    on: '2026-12-14',
    about:
      'Draw a map of the town with a key, a compass rose and at least six places.',
  },
  {
    id: 'review',
    kid: 'ollie',
    title: 'Review of a chapter book',
    subject: 'Reading & writing',
    state: 'Handed in',
    set: '2026-11-30',
    due: '2026-12-11',
    on: '2026-12-11',
    about:
      'A page on a chapter book you chose: what happens, and who should read it.',
  },
  {
    id: 'multiplication',
    kid: 'ollie',
    title: 'Multiplication check-in',
    subject: 'Math',
    state: 'Returned',
    set: '2026-12-09',
    due: '2026-12-11',
    on: '2026-12-15',
    mark: 'Meets',
    note: 'Careful with the 7s!',
    about: 'Twenty questions, times tables up to 12.',
  },
  {
    id: 'weather',
    kid: 'ollie',
    title: 'Weather journal',
    subject: 'Science',
    state: 'Returned',
    set: '2026-11-23',
    due: '2026-12-04',
    on: '2026-12-10',
    mark: 'Exceeds',
    note: 'Lovely drawings of the clouds.',
    about: 'Two weeks of the weather at noon, written and drawn.',
  },
  {
    id: 'poem',
    kid: 'mila',
    title: 'Learn the words to the round',
    subject: 'Specials',
    icon: 'music',
    state: 'To do',
    set: '2026-12-08',
    due: '2026-12-17',
    about: 'Sing it at home twice. The words are on the green sheet.',
  },
  {
    id: 'counting',
    kid: 'mila',
    title: 'Count the coins, page 18',
    subject: 'Math',
    state: 'To do',
    set: '2026-12-15',
    due: '2026-12-18',
    about: 'Page 18 in the workbook. Real coins help.',
  },
  {
    id: 'mila-log',
    kid: 'mila',
    title: 'Reading log, week of Dec 14',
    subject: 'Reading & writing',
    icon: 'book-open-reader',
    state: 'Doing',
    set: '2026-12-14',
    due: '2026-12-18',
    reading: { days: [25, 20], goal: 75 },
    about:
      'Read together for 15 minutes a day, and draw one thing from the story.',
  },
  {
    id: 'radish',
    kid: 'mila',
    title: 'Draw your radish',
    subject: 'Science',
    icon: 'seedling',
    state: 'Handed in',
    set: '2026-12-11',
    due: '2026-12-14',
    on: '2026-12-14',
    about: 'Draw the plant your table measured on Monday, and label its parts.',
  },
  {
    id: 'helpers',
    kid: 'mila',
    title: 'People who help in Kitefield',
    subject: 'Social studies',
    state: 'Returned',
    set: '2026-12-01',
    due: '2026-12-07',
    on: '2026-12-11',
    mark: 'Meets',
    note: 'I liked your bus driver.',
    about: 'A picture and a sentence about someone who helps in town.',
  },
];

/* Progress */

export interface Report {
  subject: Subject;
  overall: Mark;
  comment: string;
  /** Each standard, with its mark last term and this one so far. */
  standards: [text: string, before: Mark, now?: Mark][];
}

export const REPORTS: Record<
  Kid,
  {
    subjects: Report[];
    habits: [string, Mark][];
    /** Words read aloud in a minute, a check each month. */
    fluency: { month: string; words: number }[];
    goal: number;
    days: { in: number; of: number; excused: number; late: number };
  }
> = {
  ollie: {
    subjects: [
      {
        subject: 'Reading & writing',
        overall: 'Meets',
        comment:
          'Ollie reads with real enthusiasm and has grown as a writer this term. Next: more linking words between his reasons.',
        standards: [
          ['Reads grade-level books with understanding', 'Meets', 'Exceeds'],
          [
            'Explains the main idea and the details behind it',
            'Meets',
            'Meets',
          ],
          ['Writes opinion pieces with reasons', 'Approaching', 'Meets'],
          ['Spells grade-level words correctly', 'Meets'],
        ],
      },
      {
        subject: 'Math',
        overall: 'Meets',
        comment:
          'A strong problem solver. Fractions are our focus after break, and the practice pages will help.',
        standards: [
          ['Multiplies and divides within 100', 'Meets', 'Meets'],
          ['Compares and orders fractions', 'Approaching', 'Approaching'],
          ['Solves word problems in several steps', 'Meets', 'Exceeds'],
        ],
      },
      {
        subject: 'Science',
        overall: 'Exceeds',
        comment: 'A careful observer, and his weather journal showed it.',
        standards: [
          ['Asks questions and plans an investigation', 'Exceeds', 'Exceeds'],
          ['Explains how animals live in their habitat', 'Meets', 'Exceeds'],
        ],
      },
      {
        subject: 'Social studies',
        overall: 'Meets',
        comment:
          'His map of Kitefield has a clear key and a fine compass rose.',
        standards: [
          ['Reads and makes maps of our community', 'Meets', 'Exceeds'],
          ['Describes how Kitefield has changed', 'Meets'],
        ],
      },
    ],
    habits: [
      ['Takes care with work', 'Meets'],
      ['Listens and joins in', 'Exceeds'],
      ['Keeps things organized', 'Approaching'],
    ],
    fluency: [
      { month: 'Sep', words: 92 },
      { month: 'Oct', words: 98 },
      { month: 'Nov', words: 107 },
      { month: 'Dec', words: 112 },
    ],
    goal: 118,
    days: { in: 62, of: 63, excused: 1, late: 0 },
  },
  mila: {
    subjects: [
      {
        subject: 'Reading & writing',
        overall: 'Meets',
        comment:
          'Mila sounds out new words on her own now, and her stories have a start, a middle and an end.',
        standards: [
          ['Reads short books aloud with expression', 'Meets', 'Exceeds'],
          ['Tells a story in order', 'Approaching', 'Meets'],
          ['Spells common words correctly', 'Approaching', 'Approaching'],
        ],
      },
      {
        subject: 'Math',
        overall: 'Meets',
        comment: 'She counts by fives and tens with ease. Coins are next.',
        standards: [
          ['Adds and subtracts within 100', 'Meets', 'Meets'],
          ['Tells time to five minutes', 'Approaching', 'Meets'],
          ['Counts coins and bills', 'Beginning', 'Approaching'],
        ],
      },
      {
        subject: 'Science',
        overall: 'Exceeds',
        comment: 'Nobody watches the radishes more closely.',
        standards: [
          ['Observes and draws what changes', 'Exceeds', 'Exceeds'],
          ['Says what a plant needs to grow', 'Meets', 'Exceeds'],
        ],
      },
    ],
    habits: [
      ['Takes care with work', 'Meets'],
      ['Listens and joins in', 'Meets'],
      ['Keeps things organized', 'Meets'],
    ],
    fluency: [
      { month: 'Sep', words: 51 },
      { month: 'Oct', words: 57 },
      { month: 'Nov', words: 63 },
      { month: 'Dec', words: 70 },
    ],
    goal: 82,
    days: { in: 63, of: 63, excused: 0, late: 1 },
  },
};

/* Messages */

export type ThreadKind = 'Teachers' | 'School' | 'PTA';

export interface Message {
  /** Who wrote it, or `me` for the parent. */
  from: string;
  day: string;
  time: string;
  text: string[];
  list?: string[];
}

export interface Thread {
  id: string;
  with: string;
  role: string;
  kind: ThreadKind;
  tone: Tone;
  icon?: string;
  kid?: Kid;
  subject: string;
  unread?: boolean;
  messages: Message[];
}

const message = (
  from: string,
  day: string,
  time: string,
  ...text: string[]
): Message => ({ from, day, time, text });

const THREADS: Thread[] = [
  {
    id: 'concert',
    with: 'Mr. Lindgren',
    role: 'Grade 2 teacher',
    kind: 'Teachers',
    tone: 'success',
    kid: 'mila',
    subject: 'Concert tomorrow: what to wear',
    unread: true,
    messages: [
      {
        ...message(
          'Mr. Lindgren',
          '2026-12-16',
          '9:12 AM',
          'Hello, grade 2 families! A few things for tomorrow’s winter concert, and thank you for all the practice at home.'
        ),
        list: [
          'A white top and dark pants or a skirt, please.',
          'Doors open at 5:30 PM. Bring singers straight to Room 12.',
          'We sing third, after kindergarten and grade 1.',
        ],
      },
      message(
        'me',
        '2026-12-16',
        '9:30 AM',
        'Thank you! Is there anywhere to leave coats?'
      ),
      message(
        'Mr. Lindgren',
        '2026-12-16',
        '9:41 AM',
        'Coats can stay on the hooks in Room 12. Pick your singer up from there after the last song.'
      ),
    ],
  },
  {
    id: 'shoebox',
    with: 'Ms. Achterberg',
    role: 'Grade 4 teacher',
    kind: 'Teachers',
    tone: 'link',
    kid: 'ollie',
    subject: 'Habitat diorama: shoebox size',
    unread: true,
    messages: [
      message(
        'Ms. Achterberg',
        '2026-12-16',
        '8:40 AM',
        'Any shoebox works for the diorama. If you need one, the office has a few spare.'
      ),
    ],
  },
  {
    id: 'book-fair',
    with: 'Thimbleberry PTA',
    role: 'Parents and teachers',
    kind: 'PTA',
    tone: 'danger',
    icon: 'people-group',
    subject: 'The book fair ends Friday, and cocoa at the concert',
    messages: [
      message(
        'Thimbleberry PTA',
        '2026-12-15',
        '4:05 PM',
        'The winter book fair is open in the library from 8 AM to 3:30 PM through Friday, and it stays open late on Thursday for the concert.',
        'Find us in the lobby from 5:30 PM that night for cocoa and cookies.'
      ),
    ],
  },
  {
    id: 'early',
    with: 'Main office',
    role: 'Thimbleberry Elementary',
    kind: 'School',
    tone: 'primary',
    icon: 'school',
    subject: 'Two early releases this week',
    messages: [
      message(
        'Main office',
        '2026-12-14',
        '8:15 AM',
        'Pickup is at 1:20 PM on Wednesday, as it is every week, and at 12:20 PM on Friday, the last day before winter break. School starts again on Monday, January 4.'
      ),
    ],
  },
  {
    id: 'sneakers',
    with: 'Coach Whitlock',
    role: 'Physical education',
    kind: 'Teachers',
    tone: 'warning',
    kid: 'ollie',
    subject: 'Sneakers on PE days',
    messages: [
      message(
        'Coach Whitlock',
        '2026-12-09',
        '2:20 PM',
        'Grade 4 has PE on Wednesdays and Thursdays this term. Sneakers with laces they can tie, please.'
      ),
    ],
  },
  {
    id: 'newsletter',
    with: 'Ms. Fairbanks',
    role: 'Principal',
    kind: 'School',
    tone: 'info',
    subject: 'Winter newsletter',
    messages: [
      message(
        'Ms. Fairbanks',
        '2026-12-07',
        '3:30 PM',
        'Thank you for a wonderful fall. The concert, the book fair and a very determined pea vine are all in this month’s newsletter.'
      ),
    ],
  },
];

/** Who a parent can write to. */
export const TEACHERS: Pick<
  Thread,
  'with' | 'role' | 'kind' | 'tone' | 'kid' | 'icon'
>[] = [
  {
    with: 'Ms. Achterberg',
    role: 'Grade 4 teacher',
    kind: 'Teachers',
    tone: 'link',
    kid: 'ollie',
  },
  {
    with: 'Mr. Lindgren',
    role: 'Grade 2 teacher',
    kind: 'Teachers',
    tone: 'success',
    kid: 'mila',
  },
  {
    with: 'Main office',
    role: 'Thimbleberry Elementary',
    kind: 'School',
    tone: 'primary',
    icon: 'school',
  },
];

/* The calendar */

export interface PortalEvent {
  id: string;
  date: string;
  end?: string;
  title: string;
  kind: 'school' | 'pta' | 'off' | 'early' | Kid;
  time?: string;
  place?: string;
}

const early = (date: string, time = 'Out at 1:20 PM'): PortalEvent => ({
  id: `early-${date}`,
  date,
  title: 'Early release',
  kind: 'early',
  time,
});

export const EVENTS: PortalEvent[] = [
  ...[
    '2026-12-02',
    '2026-12-09',
    '2026-12-16',
    '2027-01-06',
    '2027-01-13',
    '2027-01-20',
    '2027-01-27',
  ].map(date => early(date)),
  early('2026-12-18', 'Out at 12:20 PM'),
  {
    id: 'science',
    date: '2026-12-03',
    title: 'Family science night',
    kind: 'school',
    time: '5:30 PM',
    place: 'Cafeteria',
  },
  {
    id: 'pta-dec',
    date: '2026-12-08',
    title: 'PTA meeting',
    kind: 'pta',
    time: '6:30 PM',
    place: 'Library',
  },
  {
    id: 'spirit',
    date: '2026-12-11',
    title: 'Spirit day: wear berry',
    kind: 'school',
  },
  {
    id: 'book-fair',
    date: '2026-12-14',
    end: '2026-12-18',
    title: 'Book fair',
    kind: 'pta',
    time: '8 AM to 3:30 PM',
    place: 'Library',
  },
  {
    id: 'library',
    date: '2026-12-15',
    title: 'Library books back',
    kind: 'mila',
  },
  {
    id: 'concert',
    date: '2026-12-17',
    title: 'Winter concert',
    kind: 'school',
    time: '6 PM',
    place: 'Gym',
  },
  {
    id: 'fractions',
    date: '2026-12-17',
    title: 'Fractions page due',
    kind: 'ollie',
  },
  { id: 'spelling', date: '2026-12-18', title: 'Spelling quiz', kind: 'ollie' },
  {
    id: 'break',
    date: '2026-12-21',
    end: '2027-01-01',
    title: 'Winter break',
    kind: 'off',
  },
  {
    id: 'back',
    date: '2027-01-04',
    title: 'School starts again',
    kind: 'school',
    time: 'Bell at 8:20 AM',
  },
  {
    id: 'pta-jan',
    date: '2027-01-12',
    title: 'PTA general meeting',
    kind: 'pta',
    time: '6:30 PM',
    place: 'Library',
  },
  {
    id: 'trip',
    date: '2027-01-14',
    title: 'Science center trip',
    kind: 'ollie',
    time: '9 AM to 2:15 PM',
  },
  { id: 'staff-day', date: '2027-01-18', title: 'Staff day', kind: 'off' },
  {
    id: 'present',
    date: '2027-01-22',
    title: 'Diorama presentations',
    kind: 'ollie',
  },
];

/* Forms */

export interface Slip {
  going: boolean;
  lunch: string;
  chaperone: boolean;
  phone: string;
  name: string;
  on: string;
}

export interface SignedForm {
  id: string;
  title: string;
  kid?: Kid;
  on: string;
  /** Who signed it, once someone has here. */
  by?: string;
}

const SIGNED: SignedForm[] = [
  {
    id: 'contacts',
    title: 'Emergency contacts, 2026 to 2027',
    on: '2026-08-28',
  },
  { id: 'handbook', title: 'Family handbook', on: '2026-08-28' },
  {
    id: 'internet',
    title: 'Using the internet at school',
    kid: 'ollie',
    on: '2026-09-02',
  },
  { id: 'pumpkin', title: 'Pumpkin patch trip', kid: 'mila', on: '2026-10-09' },
];

export const SIGN_UPS = [
  {
    id: 'care',
    title: 'After care in January',
    text: 'Both children, until 6 PM',
    by: 'Sign up by January 4',
    icon: 'sun',
    tone: 'info',
  },
  {
    id: 'cocoa',
    title: 'Help at the concert cocoa table',
    text: 'With the PTA, tomorrow at 5:30 PM',
    by: '3 of 6 places left',
    icon: 'mug-hot',
    tone: 'danger',
  },
] as const;

export interface Absence {
  id: string;
  kids: Kid[];
  day: string;
  span: string;
}

/** What the form sends: an absence on each of its days. */
export interface AbsenceReport {
  kids: Kid[];
  days: string[];
  span: string;
}

export interface Portal {
  work: Work[];
  threads: Thread[];
  signed: SignedForm[];
  slip?: Slip;
  signUps: string[];
  absences: Absence[];
  /** The research notes' files, by name, once they're handed in. */
  notes?: string[];
  /** Checks ticked at home, as `work:index`. */
  checks: string[];
}

export const makePortal = (): Portal =>
  structuredClone({
    work: WORK,
    threads: THREADS,
    signed: SIGNED,
    signUps: [],
    absences: [],
    checks: ['diorama:0'],
  });
