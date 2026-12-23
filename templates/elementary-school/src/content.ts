import type { SchoolStoryKind } from './scenes/school-story';
import type { CalendarEvent, CalendarKind } from './blocks/month-calendar';
import type { EventItem } from './blocks/event-list';

// The school's content in one place. The school, its town, its staff and
// its phone numbers are all invented, and "today" is fixed, so the site
// reads the same whenever you open it.

/** Wednesday, December 16, 2026. */
export const TODAY = '2026-12-16';

export const SCHOOL = {
  name: 'Thimbleberry Elementary',
  line: 'Kitefield, grades K to 5',
  district: 'Kitefield Public Schools',
  about:
    'A neighborhood school for kindergarten through fifth grade, on the hill above Orchard Hill Road.',
  street: '600 Orchard Hill Road',
  address: '600 Orchard Hill Road, Kitefield',
  phone: '(555) 014-3300',
  phoneHref: 'tel:+15550143300',
  attendance: '(555) 014-3301',
  attendanceHref: 'tel:+15550143301',
  care: '(555) 014-3310',
  careHref: 'tel:+15550143310',
  email: 'office@thimbleberry.example',
  open: '7:45 AM to 3:30 PM',
};

export const NAV = [
  { label: 'News', to: '/news', within: '/news/*' },
  { label: 'Calendar', to: '/calendar' },
  { label: 'Lunch', to: '/lunch' },
  { label: 'Care', to: '/care' },
  { label: 'Families', to: '/families' },
  { label: 'Staff', to: '/staff' },
];

/** `2026-12-14` as a date at noon, so no time zone moves it a day. */
export const toDate = (day: string) => new Date(`${day}T12:00:00`);

export const sayDay = (
  day: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
) => toDate(day).toLocaleDateString('en-US', options);

/* News */

export type Category =
  'Announcements' | 'Classrooms' | 'Events' | 'From the PTA';

export const CATEGORIES = {
  Announcements: { color: 'primary', icon: 'bullhorn' },
  Classrooms: { color: 'success', icon: 'chalkboard-user' },
  Events: { color: 'warning', icon: 'calendar-day' },
  'From the PTA': { color: 'danger', icon: 'people-group' },
} as const;

export interface Story {
  slug: string;
  title: string;
  category: Category;
  date: string;
  by: string;
  role: string;
  /** Which of the school-story scene's pictures sits over it. */
  picture: SchoolStoryKind;
  text: string;
  /** The story, a paragraph each. A list or a note comes after them. */
  body: string[];
  list?: { title: string; items: string[] };
  note?: { title: string; text: string; icon: string };
  end?: string;
}

export const NEWS: Story[] = [
  {
    slug: 'winter-concert',
    title: 'Winter concert moves to the gym',
    category: 'Events',
    date: '2026-12-14',
    by: 'Ms. Ines Valdivia',
    role: 'Music teacher',
    picture: 'concert',
    text: 'Every grade sings Thursday at 6 PM. Doors open at 5:30 PM, and the gym has room for the whole family this year.',
    body: [
      'Our winter concert is Thursday, December 17, at 6 PM, and this year it moves from the cafeteria to the gym. That means more seats, a real stage and no more standing along the back wall.',
      'Every grade sings two songs, in order from kindergarten to fifth, and the fourth-grade recorders close the night. The whole concert runs about an hour.',
    ],
    list: {
      title: 'Before you come',
      items: [
        'Doors open at 5:30 PM. Singers go straight to their classrooms with their teachers.',
        'Park in the lower lot and walk up the path. The front loop stays clear.',
        'Pick your singer up from their classroom after the last song.',
      ],
    },
    note: {
      title: 'Cocoa from the PTA',
      text: 'The PTA sells cocoa and cookies in the lobby from 5:30 PM, and every dollar goes to the spring field trips.',
      icon: 'mug-hot',
    },
    end: 'Thank you to the families who sewed, painted and practiced at home. We can’t wait to hear them.',
  },
  {
    slug: 'kindergarten-registration',
    title: 'Kindergarten registration opens January 11',
    category: 'Announcements',
    date: '2026-12-10',
    by: 'Ms. Odile Fairbanks',
    role: 'Principal',
    picture: 'hooks',
    text: 'Children turning five by the fall can start next year. The form, the open house and what to bring are all on one page.',
    body: [
      'If your child turns five by September 1, they can start kindergarten with us next fall. Registration opens Monday, January 11, and stays open all spring.',
      'The form takes a few minutes and needs no account. Once it’s in, the office writes back with a time to visit, meet the teachers and see the classrooms.',
    ],
    list: {
      title: 'What to bring to your visit',
      items: [
        'Your child’s birth certificate.',
        'Something with your address on it, such as a bill.',
        'Their shot records.',
      ],
    },
    end: 'Not sure yet? Come to the open house on Thursday, February 4, at 5:30 PM, and bring your questions.',
  },
  {
    slug: 'winter-garden',
    title: 'Second grade’s winter garden sprouts',
    category: 'Classrooms',
    date: '2026-12-08',
    by: 'Mr. Teodor Lindgren',
    role: 'Grade 2 teacher',
    picture: 'garden',
    text: 'Lettuce, radishes and a stubborn pea vine are coming up under the grow lights in room 12.',
    body: [
      'Three weeks ago second grade planted lettuce, radishes and one row of peas under the grow lights in room 12. The radishes came up first, in four days, which nobody had guessed.',
      'Each table measures its plants on Mondays and draws them on Fridays. The peas have found the window blinds, and the class is voting on whether to let them stay.',
    ],
    end: 'The lettuce should be ready for the salad bar in January. We’ll put a sign on it.',
  },
  {
    slug: 'book-fair',
    title: 'The book fair is open all week',
    category: 'From the PTA',
    date: '2026-12-14',
    by: 'Thimbleberry PTA',
    role: 'Parents and teachers',
    picture: 'books',
    text: 'Come by the library before or after school through Friday. Every book sold puts one on a classroom shelf.',
    body: [
      'The winter book fair is in the library from Monday through Friday, 8 AM to 3:30 PM, and it stays open late on Thursday for the concert.',
      'Every class visits once during the day, so your child has had a look already. Send them with a list, or come and pick one together.',
    ],
    end: 'For every book you buy, one goes to a classroom shelf. Each teacher has a wish list by the register.',
  },
  {
    slug: 'early-library',
    title: 'The library opens early on Tuesdays',
    category: 'Announcements',
    date: '2026-12-03',
    by: 'Mr. Desmond Pellew',
    role: 'Librarian',
    picture: 'library',
    text: 'From 7:45 AM on Tuesdays, readers can return books, pick a new one or sit with a puzzle before the bell.',
    body: [
      'Starting this month the library opens at 7:45 AM on Tuesdays. Come in by the side door, which is closer to the bus loop.',
      'Readers can return books, find a new one or sit with a puzzle until the first bell. Grown-ups are welcome to stay and read along.',
    ],
  },
  {
    slug: 'kite-week',
    title: 'Fourth grade’s kite-building week',
    category: 'Classrooms',
    date: '2026-12-01',
    by: 'Ms. Priya Achterberg',
    role: 'Grade 4 teacher',
    picture: 'kites',
    text: 'Paper, string and a lot of testing on the field: what makes a kite climb, and why some of ours would rather not.',
    body: [
      'Fourth grade spent the week finding out what makes a kite climb. We started with paper, string and two sticks, and one rule: change one thing at a time, and write down what happened.',
      'Tails turned out to matter most. A short one spins, a long one drags, and the one that flew highest had six bows on it.',
    ],
    end: 'The kites hang in the front hall until break. Look for the one shaped like a radish.',
  },
];

export const storyPath = (story: Story) => `/news/${story.slug}`;

/* The calendar */

export const KINDS: Record<string, CalendarKind> = {
  school: { label: 'School', color: 'primary' },
  pta: { label: 'PTA', color: 'danger' },
  off: { label: 'No school', color: 'info' },
  early: { label: 'Early release', color: 'warning' },
};

export interface SchoolEvent extends CalendarEvent {
  /** A line about it, on the home page and in the list. */
  text?: string;
}

const EARLY_WEDNESDAYS = [
  '2026-12-02',
  '2026-12-09',
  '2026-12-16',
  '2027-01-06',
  '2027-01-13',
  '2027-01-20',
  '2027-01-27',
  '2027-02-03',
  '2027-02-10',
];

export const EVENTS: SchoolEvent[] = [
  ...EARLY_WEDNESDAYS.map(date => ({
    id: `early-${date}`,
    date,
    title: 'Early release',
    kind: 'early',
    time: 'Out at 1:20 PM',
  })),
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
    to: '/news/book-fair',
  },
  {
    id: 'concert',
    date: '2026-12-17',
    title: 'Winter concert',
    kind: 'school',
    time: '6 PM',
    place: 'Gym',
    to: '/news/winter-concert',
  },
  {
    id: 'early-break',
    date: '2026-12-18',
    title: 'Early release',
    kind: 'early',
    time: 'Out at 12:20 PM',
  },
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
    id: 'registration',
    date: '2027-01-11',
    title: 'Kindergarten registration opens',
    kind: 'school',
    to: '/news/kindergarten-registration',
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
    id: 'staff-day',
    date: '2027-01-18',
    title: 'Staff day',
    kind: 'off',
    text: 'No school for students',
  },
  {
    id: 'open-house',
    date: '2027-02-04',
    title: 'Kindergarten open house',
    kind: 'school',
    time: '5:30 to 7 PM',
    place: 'Library',
    to: '/enroll',
  },
];

export const OPEN_HOUSE = EVENTS.find(event => event.id === 'open-house')!;

/** What's still ahead of today, soonest first. */
export const AHEAD = EVENTS.filter(event => (event.end ?? event.date) >= TODAY)
  .slice()
  .sort((a, b) => a.date.localeCompare(b.date));

const colorOf = (color: CalendarKind['color']) =>
  color === 'grey' ? undefined : color;

/** A calendar event as the event-list block takes it. */
export const asItem = (event: SchoolEvent): EventItem => ({
  id: event.id,
  title: event.title,
  date: event.date,
  end: event.end,
  time: event.time,
  place: event.place,
  text: event.text,
  to: event.to,
  // A day off is grey on the calendar, and a date tile is grey on its own.
  color: colorOf(KINDS[event.kind].color),
});

/* Lunch */

export interface LunchDay {
  date: string;
  main: string;
  veg?: string;
  sides: string;
  fruit: string;
  tags?: string[];
  note?: string;
  breakfast: string;
}

/** A week of school days from its Monday. */
export const WEEKS: LunchDay[][] = [
  [
    {
      date: '2026-12-07',
      main: 'Chicken noodle soup',
      veg: 'Vegetable noodle soup',
      sides: 'Dinner roll, green beans',
      fruit: 'Apple slices',
      breakfast: 'Oatmeal with raisins',
    },
    {
      date: '2026-12-08',
      main: 'Beef tacos',
      veg: 'Black bean tacos',
      sides: 'Corn, shredded lettuce',
      fruit: 'Oranges',
      breakfast: 'Yogurt and granola',
    },
    {
      date: '2026-12-09',
      main: 'Macaroni and cheese',
      sides: 'Peas, cucumber sticks',
      fruit: 'Grapes',
      tags: ['Vegetarian'],
      breakfast: 'Banana muffin',
    },
    {
      date: '2026-12-10',
      main: 'Roast turkey',
      veg: 'Baked squash',
      sides: 'Mashed potatoes, carrots',
      fruit: 'Baked apples',
      breakfast: 'Scrambled eggs and toast',
    },
    {
      date: '2026-12-11',
      main: 'Cheese pizza',
      sides: 'Garden salad',
      fruit: 'Berry cup',
      tags: ['Vegetarian', 'Whole grain'],
      breakfast: 'Waffles with berries',
    },
  ],
  [
    {
      date: '2026-12-14',
      main: 'Turkey and cheese melt',
      veg: 'Grilled cheese',
      sides: 'Tomato soup, carrot sticks',
      fruit: 'Apple slices',
      tags: ['Whole grain'],
      breakfast: 'Oatmeal with apples',
    },
    {
      date: '2026-12-15',
      main: 'Teriyaki chicken and rice',
      veg: 'Teriyaki tofu',
      sides: 'Steamed broccoli',
      fruit: 'Mandarin oranges',
      breakfast: 'Yogurt and granola',
    },
    {
      date: '2026-12-16',
      main: 'Bean and cheese burrito',
      sides: 'Spanish rice, corn salsa',
      fruit: 'Pineapple',
      tags: ['Vegetarian'],
      breakfast: 'Blueberry muffin',
    },
    {
      date: '2026-12-17',
      main: 'Spaghetti with meat sauce',
      veg: 'Spaghetti marinara',
      sides: 'Garden salad, garlic bread',
      fruit: 'Pears',
      tags: ['Whole grain'],
      breakfast: 'Egg and cheese wrap',
    },
    {
      date: '2026-12-18',
      main: 'Breakfast for lunch',
      sides: 'Pancakes, scrambled eggs, hash brown',
      fruit: 'Mixed berries',
      tags: ['Vegetarian'],
      note: 'Lunch at 11:15 AM',
      breakfast: 'Toast and jam',
    },
  ],
  [
    {
      date: '2027-01-04',
      main: 'Chicken and rice bowl',
      veg: 'Tofu and rice bowl',
      sides: 'Edamame, carrots',
      fruit: 'Apple slices',
      breakfast: 'Oatmeal with raisins',
    },
    {
      date: '2027-01-05',
      main: 'Vegetable chili',
      sides: 'Cornbread, celery sticks',
      fruit: 'Oranges',
      tags: ['Vegetarian'],
      breakfast: 'Yogurt and granola',
    },
    {
      date: '2027-01-06',
      main: 'Turkey sandwich',
      veg: 'Hummus sandwich',
      sides: 'Snap peas, pretzels',
      fruit: 'Grapes',
      tags: ['Whole grain'],
      breakfast: 'Banana muffin',
    },
    {
      date: '2027-01-07',
      main: 'Baked ziti',
      sides: 'Garden salad, garlic bread',
      fruit: 'Pears',
      tags: ['Vegetarian'],
      breakfast: 'Scrambled eggs and toast',
    },
    {
      date: '2027-01-08',
      main: 'Cheese pizza',
      sides: 'Cucumber salad',
      fruit: 'Berry cup',
      tags: ['Vegetarian', 'Whole grain'],
      breakfast: 'Waffles with berries',
    },
  ],
];

export const LUNCH_TODAY = WEEKS.flat().find(day => day.date === TODAY)!;

/* Staff */

export interface StaffMember {
  name: string;
  role: string;
  group: 'Leadership' | 'Office' | 'Support' | 'Specials' | 'Classrooms';
  room: string;
}

const person = (
  name: string,
  role: string,
  group: StaffMember['group'],
  room: string
): StaffMember => ({ name, role, group, room });

export const STAFF = [
  person('Ms. Odile Fairbanks', 'Principal', 'Leadership', 'Office'),
  person(
    'Mr. Marcus Delacroix-Hale',
    'Assistant principal',
    'Leadership',
    'Office'
  ),
  person('Ms. Junie Halvorsen', 'Office manager', 'Office', 'Front desk'),
  person('Mr. Ansel Brightwater', 'School nurse', 'Support', 'Health office'),
  person('Ms. Rosalind Quayle', 'Counselor', 'Support', 'Room 4'),
  person('Mr. Desmond Pellew', 'Librarian', 'Specials', 'Library'),
  person('Ms. Wren Castellano', 'Kindergarten', 'Classrooms', 'Room 1'),
  person('Mr. Felix Amari', 'Kindergarten', 'Classrooms', 'Room 2'),
  person('Ms. Hattie Moreau', 'Grade 1', 'Classrooms', 'Room 8'),
  person('Mr. Teodor Lindgren', 'Grade 2', 'Classrooms', 'Room 12'),
  person('Ms. Noor Haddad', 'Grade 3', 'Classrooms', 'Room 14'),
  person('Ms. Priya Achterberg', 'Grade 4', 'Classrooms', 'Room 18'),
  person('Mr. Callum Ferreira', 'Grade 5', 'Classrooms', 'Room 21'),
  person('Ms. Ines Valdivia', 'Music', 'Specials', 'Music room'),
  person('Coach Dara Whitlock', 'Physical education', 'Specials', 'Gym'),
  person('Mr. Oren Blackwood', 'Art', 'Specials', 'Art room'),
  person('Ms. Lucia Brennan', 'Care program director', 'Support', 'Care room'),
  person('Mr. Samuel Tran', 'Cafeteria manager', 'Support', 'Kitchen'),
];

/** A name without its title, for an avatar's initials and an address. */
export const bareName = (name: string) =>
  name.replace(/^(Ms|Mr|Mrs|Dr)\. |^Coach /, '');

export const emailOf = (name: string) =>
  `${bareName(name)
    .toLowerCase()
    .replace(/[^a-z]+/g, '.')}@thimbleberry.example`;
