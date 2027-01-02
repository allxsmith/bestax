import { clock, TODAY } from './paper';
import {
  BRIDGE,
  STORIES,
  VERSIONS,
  storiesOf,
  type Story,
  type Version,
} from './stories';
import { UPDATES } from './live';

/** One of the hours the front page can be read at. */
export interface Edition {
  /** As the address has it: `1220`. Nothing for now. */
  id: string;
  time: string;
  /** What the page led with, in a few words, under its dot. */
  news: string;
  version: Version;
  weather: { when: string; icon: string; temp: string; sky: string }[];
  outlook: string;
  /** The three stories under the lead, by slug. */
  next: string[];
  mostRead: string[];
  opinion: string[];
}

const hour = (when: string, icon: string, temp: string, sky: string) => ({
  when,
  icon,
  temp,
  sky,
});
const FRIDAY = hour('Fri', 'cloud-rain', '55°', 'rain');
const SATURDAY = hour('Sat', 'sun', '64°', 'sun');

export const EDITIONS: Edition[] = [
  {
    id: '0600',
    time: '06:00',
    news: 'Bridge opens at noon',
    version: VERSIONS[0]!,
    weather: [
      hour('6 am', 'cloud-sun', '47°', 'sun and cloud'),
      hour('9 am', 'sun', '52°', 'sun'),
      hour('Noon', 'sun', '59°', 'sun'),
      FRIDAY,
      SATURDAY,
    ],
    outlook: 'Mist on the water until seven, then sun for the bridge.',
    next: ['ropewalk-lane-limes', 'cafe-at-four', 'mill-creek-alders'],
    mostRead: [
      'new-bus-times',
      'a-letter-about-the-weathervane',
      'how-a-swing-bridge-turns',
      'two-years-without-a-bridge',
      'seedlings-from-room-6',
    ],
    opinion: ['keep-the-ferry', 'nine-hours-of-library-talk', 'fair-parking'],
  },
  {
    id: '0930',
    time: '09:30',
    news: 'Library vote passes',
    version: VERSIONS[1]!,
    weather: [
      hour('9 am', 'sun', '53°', 'sun'),
      hour('Noon', 'sun', '59°', 'sun'),
      hour('3 pm', 'sun', '62°', 'sun'),
      FRIDAY,
      SATURDAY,
    ],
    outlook: 'Dry all day. Bring a hat if you’re on the quay.',
    next: ['library-sundays', 'ropewalk-lane-limes', 'cafe-at-four'],
    mostRead: [
      'new-bus-times',
      'how-a-swing-bridge-turns',
      'library-sundays',
      'a-letter-about-the-weathervane',
      'two-years-without-a-bridge',
    ],
    opinion: ['keep-the-ferry', 'nine-hours-of-library-talk', 'fair-parking'],
  },
  {
    id: '1220',
    time: '12:20',
    news: 'Bridge sticks halfway',
    version: VERSIONS[2]!,
    weather: [
      hour('Noon', 'sun', '60°', 'sun'),
      hour('3 pm', 'sun', '62°', 'sun'),
      hour('6 pm', 'sun', '61°', 'sun'),
      FRIDAY,
      SATURDAY,
    ],
    outlook: 'Still dry, which is as well. Wind light from the southwest.',
    next: ['library-sundays', 'who-won-the-seats', 'cafe-at-four'],
    mostRead: [
      'how-a-swing-bridge-turns',
      'who-won-the-seats',
      'new-bus-times',
      'library-sundays',
      'a-letter-about-the-weathervane',
    ],
    opinion: ['keep-the-ferry', 'nine-hours-of-library-talk', 'fair-parking'],
  },
  {
    id: '1445',
    time: '14:45',
    news: 'The cause is a teaspoon',
    version: VERSIONS[3]!,
    weather: [
      hour('3 pm', 'sun', '62°', 'sun'),
      hour('6 pm', 'sun', '61°', 'sun'),
      hour('9 pm', 'cloud', '55°', 'cloud'),
      FRIDAY,
      SATURDAY,
    ],
    outlook: 'Good light until eight for anyone coming back at five.',
    next: ['library-sundays', 'who-won-the-seats', 'cafe-at-four'],
    mostRead: [
      BRIDGE,
      'how-a-swing-bridge-turns',
      'who-won-the-seats',
      'new-bus-times',
      'a-letter-about-the-weathervane',
    ],
    opinion: [
      'keep-the-ferry',
      'a-noon-opening-was-brave',
      'nine-hours-of-library-talk',
    ],
  },
  {
    id: '',
    time: '17:40',
    news: 'The 24 bus is across',
    version: VERSIONS[4]!,
    weather: [
      hour('Now', 'sun', '61°', 'sun'),
      hour('7 pm', 'cloud-sun', '58°', 'sun and cloud'),
      hour('10 pm', 'cloud', '53°', 'cloud'),
      FRIDAY,
      SATURDAY,
    ],
    outlook: 'Wind drops after eight. Good drying weather on Saturday.',
    next: ['the-ferryman-ties-up', 'library-sundays', 'cafe-at-four'],
    mostRead: [
      BRIDGE,
      'who-won-the-seats',
      'new-bus-times',
      'a-letter-about-the-weathervane',
      'how-a-swing-bridge-turns',
    ],
    opinion: [
      'keep-the-ferry',
      'nobody-should-lose-a-job-over-a-spoon',
      'a-noon-opening-was-brave',
    ],
  },
];

export const NOW = EDITIONS.length - 1;

/** What a story was called at the hour of an edition. */
function asItStood(story: Story, edition: Edition): Story {
  if (story.slug !== BRIDGE) return story;
  const { title, dek, art } = edition.version;
  return { ...story, title, dek, art };
}

/** Nothing on an old front page ran after its hour. */
const hadRun = (edition: Edition) => (story: Story) =>
  story.slug === BRIDGE || story.posted <= `${TODAY}T${edition.time}`;

const listed = (edition: Edition, slugs: string[]) =>
  storiesOf(slugs)
    .filter(hadRun(edition))
    .map(story => asItStood(story, edition));

/** Everything the front page shows at an hour. */
export function frontAt(edition: Edition) {
  const next = listed(edition, edition.next);
  const shown = new Set([BRIDGE, ...edition.next]);
  return {
    next,
    mostRead: listed(edition, edition.mostRead),
    opinion: listed(edition, edition.opinion),
    around: STORIES.filter(
      story =>
        hadRun(edition)(story) &&
        !shown.has(story.slug) &&
        ['town', 'schools', 'culture'].includes(story.section) &&
        story.slug !== 'a-letter-about-the-weathervane'
    ).slice(0, 4),
    updates: UPDATES.filter(update => update.time <= edition.time),
    clock: clock(edition.time),
  };
}
