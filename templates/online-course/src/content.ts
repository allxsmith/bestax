// What the course's own site says. Swap it for your own.
import type { Question } from './blocks/faq';
import type { Plan } from './blocks/pricing';
import type { Quote } from './blocks/testimonials';
import type { PlanKey } from './types';

export const SITE = {
  name: 'Noon Sight',
  teacher: 'Thea Varnholt',
  email: 'hello@noonsight.example',
  note: '© 2026 Noon Sight, an invented course. Don’t navigate by it.',
};

/** The scene's colors: open sea at midday, and brass. */
export const NOON = {
  field: ['#0d3449', '#14506f', '#1e6c99'],
  glow: '#8fd0f2',
  warm: '#ffc53d',
  pale: '#f4fbff',
  body: ['#4f9dcb', '#1e6c99', '#0d3449'],
  ink: '#08202e',
  dark: true,
} as const;

export const SITE_NAV = [
  { label: 'The course', to: '/' },
  { label: 'Syllabus', to: '/syllabus' },
  { label: 'Price', to: '/#price' },
  { label: 'Questions', to: '/#questions' },
];

export const HOW = [
  {
    title: 'Measure',
    text: 'Bring the sun down to the horizon and read the angle.',
  },
  {
    title: 'Take it from 90°',
    text: 'What’s left is how far the sun is from overhead.',
  },
  {
    title: 'Allow for the season',
    text: 'A table says how far the sun is from the equator today. Add that or take it away, and you have your latitude.',
  },
];

export const OUTCOMES = [
  {
    icon: 'sun',
    title: 'Find your latitude at noon',
    text: 'With a sextant, a table and four lines of arithmetic, to within five miles.',
  },
  {
    icon: 'star',
    title: 'Take a line from Polaris',
    text: 'Name seven stars by sight, and use the one that hardly moves.',
  },
  {
    icon: 'book',
    title: 'Keep a log for a passage',
    text: 'Three days across open water on paper, and an arrival you worked out yourself.',
  },
];

export const QUOTES: Quote[] = [
  {
    quote:
      'My first noon sight was 14 miles out. My eighth was 3. Seeing the line drop kept me going.',
    name: 'Marisol Quade',
    role: 'Sails out of Cape Hessary',
  },
  {
    quote:
      'I live nowhere near the sea. I practice with a tray of water in the yard, and it works.',
    name: 'Desmond Tarrow',
    role: 'Took it on his own',
  },
  {
    quote:
      'Thea found my mistake in one look: I was reading the drum backward.',
    name: 'Ila Raghunathan',
    role: 'Took it with feedback',
  },
];

export type CoursePlan = Plan & { key: PlanKey; action: string };

export const PLANS: CoursePlan[] = [
  {
    key: 'own',
    name: 'On your own',
    icon: 'book-open',
    price: 120,
    blurb: 'The whole course, at your pace.',
    features: [
      '24 lessons and every practice set',
      'Tables and a worksheet to print',
      'Yours to keep',
    ],
    action: 'Choose this',
  },
  {
    key: 'feedback',
    name: 'With feedback',
    icon: 'comments',
    price: 220,
    blurb: 'Thea checks your sights.',
    features: [
      'Everything in On your own',
      'Three real sights marked by Thea',
      'Live classes and an open hour',
      'Questions answered in two days',
    ],
    popular: true,
    action: 'Enroll with feedback',
  },
  {
    key: 'crew',
    name: 'Crew',
    icon: 'sailboat',
    price: 360,
    blurb: 'One boat, up to four people.',
    features: [
      'Everything in With feedback',
      'Four places, one shared log',
      'A call before your first passage',
    ],
    action: 'Enroll your crew',
  },
];

export const planOf = (key: string | null) =>
  PLANS.find(plan => plan.key === key) ?? PLANS[1];

export const QUESTIONS: Question[] = [
  {
    question: 'Do I need a sextant?',
    answer:
      'Not for the first three parts. The practice sets give you the angle to work from, and a cardboard one you make yourself reads to about half a degree.',
  },
  {
    question: 'Do I need to be good at math?',
    answer:
      'You need to add and subtract, with 60 minutes to a degree in place of 100. That’s all of it, and the practice sets tell you which step went wrong.',
  },
  {
    question: 'I live inland. Can I still practice?',
    answer:
      'Yes. A shallow tray of water makes a horizon: bring the sun down to its reflection and halve the angle.',
  },
  {
    question: 'Can I use this at sea?',
    answer:
      'It’s how people crossed oceans, and it’s a good backup today. Learn it on land, practice it with your electronics on, and use this year’s almanac rather than the tables here.',
  },
  {
    question: 'How long do I have?',
    answer:
      'As long as you like. You pay once, and the lessons, the tables and a new sight every Monday stay yours.',
  },
];

/** What other students asked under a lesson, and what Thea said. */
export const ANSWERED: Record<
  string,
  { name: string; on: string; text: string; answer: string }[]
> = {
  'find-your-latitude': [
    {
      name: 'Marisol Quade',
      on: 'December 16',
      text: 'What if I’m so close to the equator that the sun is north of me at noon?',
      answer:
        'Good question. Then you’re facing north to measure it, and the math changes: take the distance from overhead away from the sun’s place instead. The last of the three noons is one like that.',
    },
    {
      name: 'Desmond Tarrow',
      on: 'December 11',
      text: 'Is a mile really a minute of latitude?',
      answer:
        'It is. That’s where the nautical mile comes from, so 48.5 minutes past 41° is 48.5 miles north of the 41° line.',
    },
  ],
  'correct-the-angle': [
    {
      name: 'Ila Raghunathan',
      on: 'December 9',
      text: 'I’m on a high deck, about 25 feet up. Do I still take off three minutes?',
      answer:
        'Take off five. It’s close to the square root of your height in feet, so 25 feet gives five minutes and nine feet gives three.',
    },
  ],
};
