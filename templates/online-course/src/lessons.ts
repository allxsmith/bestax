// The course: six parts and their lessons. Swap it for your own, or for your
// API. A video here has no file: its player draws a figure against a clock,
// and each chapter's words are its captions and its transcript.
import { inWords, latitude, MARCH } from './sun';
import type { Lesson, Part } from './types';

export const PARTS: Part[] = [
  {
    title: 'The sky as a map',
    line: 'Why an angle to the sun can tell you where you stand.',
    lessons: [
      {
        slug: 'why-the-sun-knows',
        title: 'Why the sun knows where you are',
        minutes: 9,
        kind: 'video',
        free: true,
        lead: 'The sun is straight over one spot on the earth at any moment. How high you see it tells you how far away that spot is.',
        figure: 'noon',
        chapters: [
          {
            title: 'The sun is over somewhere',
            says: 'Right now the sun is straight overhead for somebody. Stand on that spot and it’s at 90 degrees.',
          },
          {
            title: 'Step away and it drops',
            says: 'Walk away from that spot and the sun sinks. Every degree it sinks is 60 nautical miles walked.',
          },
          {
            title: 'An angle is a distance',
            says: 'So measure how high the sun stands, and you know how far you are from the spot underneath it.',
          },
        ],
        rule: {
          title: 'A minute is a mile.',
          text: 'There are 60 minutes in a degree, and a minute of latitude is one nautical mile. An angle read to a tenth of a minute is a place read to a tenth of a mile.',
        },
      },
      {
        slug: 'latitude-from-an-angle',
        title: 'Latitude from an angle',
        minutes: 14,
        kind: 'video',
        free: true,
        lead: 'One angle, taken at the right moment, gives you the line you’re standing on.',
        figure: 'noon',
        chapters: [
          {
            title: 'Look south at noon',
            says: 'From most of the north, the noon sun is due south of you. Nothing else has to be worked out about its direction.',
          },
          {
            title: 'Measure up from the horizon',
            says: 'Your sextant gives you the angle between the horizon and the sun.',
          },
          {
            title: 'Count from overhead instead',
            says: 'Take that angle from 90 degrees and you have the sun’s distance from overhead.',
          },
          {
            title: 'Allow for the season',
            says: 'The sun is only over the equator twice a year. A table says how far it has moved, and that finishes the job.',
          },
        ],
      },
      {
        slug: 'time-and-the-sun',
        title: 'Time, and where the sun is',
        minutes: 12,
        kind: 'video',
        lead: 'The sun moves all day and all year. Two numbers from a table pin it down.',
        figure: 'globe',
        chapters: [
          {
            title: 'Around once a day',
            says: 'The earth turns 15 degrees every hour, so the spot under the sun runs west at the same rate.',
          },
          {
            title: 'Up and down once a year',
            says: 'It also climbs to 23 and a half degrees north in June, and drops as far south in December.',
          },
          {
            title: 'Read it from the table',
            says: 'Look up the date for how far north or south it is, and for when it crosses Greenwich.',
          },
        ],
      },
      {
        slug: 'words-you-will-meet',
        title: 'Words you’ll meet',
        minutes: 8,
        kind: 'read',
        lead: 'Navigators have old names for plain things. Here are the ones other books use, with what we call them.',
        terms: [
          {
            term: 'Altitude',
            means:
              'How high the sun or a star stands over the horizon, as an angle. We say height.',
          },
          {
            term: 'Zenith',
            means: 'The point straight over your head.',
          },
          {
            term: 'Zenith distance',
            means: 'How far the sun is from overhead: 90° less its height.',
          },
          {
            term: 'Declination',
            means:
              'How far north or south of the equator the sun is overhead. We say the sun’s place.',
          },
          {
            term: 'Meridian passage',
            means:
              'The moment the sun is due south or due north of you, and at its highest. We say noon.',
          },
          {
            term: 'Index error',
            means: 'What the sextant reads when it ought to read zero.',
          },
          {
            term: 'Dip',
            means:
              'How far the horizon looks lower than level, because your eye is above the water.',
          },
          {
            term: 'Nautical mile',
            means: 'One minute of latitude, a little over 6,000 feet.',
          },
        ],
      },
    ],
  },
  {
    title: 'The sextant',
    line: 'Hold it, set it and read it to a tenth of a minute.',
    lessons: [
      {
        slug: 'how-a-sextant-works',
        title: 'How a sextant works',
        minutes: 16,
        kind: 'video',
        lead: 'Two mirrors and an arm, and the sun seems to sit on the sea.',
        figure: 'sextant',
        chapters: [
          {
            title: 'Two mirrors',
            says: 'The top mirror catches the sun and throws it to the second one, which sends it down the telescope to your eye.',
          },
          {
            title: 'Swing the arm',
            says: 'Move the arm and the sun slides down until it touches the horizon you see beside it.',
          },
          {
            title: 'Why the scale runs double',
            says: 'Turning a mirror one degree moves what you see in it by two, so an arc of 60 degrees can measure 120.',
          },
        ],
      },
      {
        slug: 'bring-the-sun-down',
        title: 'Bring the sun to the horizon',
        minutes: 18,
        kind: 'video',
        lead: 'The part that feels like a trick the first time it works.',
        figure: 'horizon',
        chapters: [
          {
            title: 'Shades first',
            says: 'Swing the dark shades down before you look anywhere near the sun. Always, every time.',
          },
          {
            title: 'Find it, then follow it',
            says: 'Set the arm to zero, find the sun, and lower it as you lower the sextant to the horizon.',
          },
          {
            title: 'Rock to find the bottom',
            says: 'Tip the sextant gently from side to side. The sun swings in a curve, and its lowest point is the true one.',
          },
        ],
        rule: {
          title: 'Never look at the sun without the shades down.',
          text: 'Not through the telescope, and not for a moment. It can blind you.',
        },
      },
      {
        slug: 'index-error',
        title: 'Index error',
        minutes: 12,
        kind: 'video',
        lead: 'No sextant reads zero at zero. Find out what yours says, and allow for it.',
        figure: 'arc',
        chapters: [
          {
            title: 'Look at the horizon',
            says: 'Set the arm near zero and turn the drum until the two halves of the horizon make one line.',
          },
          {
            title: 'Read what it says',
            says: 'It ought to read zero. If it reads two minutes, it reads two minutes too much all day.',
          },
          {
            title: 'On the arc, take it off',
            says: 'An error on the arc comes off every sight. One off the arc goes on.',
          },
        ],
        rule: {
          title: 'On the arc, off. Off the arc, on.',
          text: 'If the sextant reads above zero, take the error off your sight. If it reads below, add it on.',
        },
      },
      {
        slug: 'read-the-arc',
        title: 'Read the arc',
        minutes: 20,
        kind: 'practice',
        lead: 'Eight settings of the arm. Read the whole degrees from the arc and the minutes from the drum.',
      },
    ],
  },
  {
    title: 'The noon sight',
    line: 'One angle, a little math, one latitude.',
    lessons: [
      {
        slug: 'what-happens-at-noon',
        title: 'What happens at noon',
        minutes: 15,
        kind: 'video',
        lead: 'The sun climbs, stands still for a minute or two, and starts down. That stop is your noon.',
        figure: 'noon',
        chapters: [
          {
            title: 'It climbs all morning',
            says: 'Every sight you take in the morning is a little higher than the one before.',
          },
          {
            title: 'It stops',
            says: 'Around noon the drum hardly needs turning. The sun is due south and as high as it will get.',
          },
          {
            title: 'It starts down',
            says: 'When it dips, noon is over. The highest angle you read is the one you want, so you don’t need to know the time.',
          },
        ],
      },
      {
        slug: 'take-the-sight',
        title: 'Take the sight',
        minutes: 18,
        kind: 'video',
        lead: 'Be on deck ten minutes early, with a pencil you can find.',
        figure: 'horizon',
        chapters: [
          {
            title: 'Start before noon',
            says: 'Bring the sun down ten minutes early and keep it on the horizon as it climbs.',
          },
          {
            title: 'Write each one down',
            says: 'A sight every two minutes, with its time. A wild one shows up at once when you draw them.',
          },
          {
            title: 'Keep the highest',
            says: 'When the sun starts to dip, stop. Your highest steady reading is the noon sight.',
          },
        ],
      },
      {
        slug: 'correct-the-angle',
        title: 'Correct the angle',
        minutes: 22,
        kind: 'video',
        lead: 'What the sextant says isn’t quite the angle you want. Three small corrections put it right.',
        figure: 'horizon',
        chapters: [
          {
            title: 'Index error',
            says: 'First, what the sextant reads when it should read zero. On the arc, take it off.',
          },
          {
            title: 'Your height above the water',
            says: 'From nine feet up the horizon looks about three minutes low, so take three minutes off.',
          },
          {
            title: 'The middle of the sun',
            says: 'You touched the sun’s lower edge to the sea, but the tables use its middle. Add about 16 minutes, less a little for the bend of the air.',
          },
        ],
      },
      {
        slug: 'find-your-latitude',
        title: 'Find your latitude',
        minutes: 17,
        kind: 'video',
        lead: 'You have the corrected angle from the last lesson. Two short steps turn it into a line on the chart.',
        figure: 'noon',
        chapters: [
          {
            title: 'What you have',
            says: `It’s March 4. The sun stands ${inWords(MARCH.height)} over the southern horizon, corrected.`,
          },
          {
            title: 'How far from overhead',
            says: `Take that from 90 degrees. The sun is ${inWords(MARCH.fromOverhead)} from the point over your head.`,
          },
          {
            title: 'Allow for the sun’s place',
            says: `Now take the sun’s ${inWords(MARCH.sun)} away, because it’s south of the equator and we’re north.`,
          },
          {
            title: 'Draw the line',
            says: `That leaves ${latitude(MARCH.place)}. Draw it across the chart: you’re somewhere on it.`,
          },
        ],
        rule: {
          title: 'Same side, add. Different sides, take away.',
          text: 'When you and the sun are on the same side of the equator, add its distance. When you’re on different sides, take it away.',
        },
      },
      {
        slug: 'three-noons',
        title: 'Three noons',
        minutes: 30,
        kind: 'practice',
        lead: 'Three noon sights to work, one of them looking north.',
      },
    ],
  },
  {
    title: 'Longitude and time',
    line: 'Turn a good watch into a line on the chart.',
    lessons: [
      {
        slug: 'longitude-is-time',
        title: 'Longitude is time',
        minutes: 18,
        kind: 'video',
        lead: 'Your noon comes later the farther west you are. How much later is how far west.',
        figure: 'globe',
        chapters: [
          {
            title: 'Noon travels west',
            says: 'Noon reaches Greenwich, then keeps going. It takes four minutes to cross each degree.',
          },
          {
            title: 'Your noon and theirs',
            says: 'Keep a watch on Greenwich time and write down what it says at your noon.',
          },
          {
            title: 'Turn hours into degrees',
            says: 'Fifteen degrees for every hour between the two, and a quarter of a degree for every minute.',
          },
        ],
        rule: {
          title: 'Later is west. Earlier is east.',
          text: 'If the sun reached Greenwich before it reached you, you’re west of Greenwich. If it reached you first, you’re east.',
        },
      },
      {
        slug: 'equal-altitudes',
        title: 'Equal altitudes',
        minutes: 21,
        kind: 'video',
        lead: 'The sun hangs at noon, so its exact moment is hard to see. Two easy sights find it for you.',
        figure: 'globe',
        chapters: [
          {
            title: 'One before',
            says: 'Half an hour before noon, take a sight and write down the time and the angle.',
          },
          {
            title: 'The same one after',
            says: 'Leave the sextant set. When the sun comes down to the same angle, write down the time again.',
          },
          {
            title: 'Noon is halfway',
            says: 'Halfway between the two times is your noon, to within a few seconds if you’re standing still.',
          },
        ],
      },
      {
        slug: 'check-your-watch',
        title: 'Check your watch',
        minutes: 13,
        kind: 'video',
        lead: 'Four seconds of error is a mile at the equator. Know what your watch is doing.',
        figure: 'globe',
        chapters: [
          {
            title: 'Set it, then leave it',
            says: 'Check your watch against a time signal before you leave, and write down how far out it is.',
          },
          {
            title: 'Find its rate',
            says: 'Check it again a week later. If it gained seven seconds, it gains one a day.',
          },
          {
            title: 'Allow for it',
            says: 'A watch that’s wrong by the same amount every day is as good as one that’s right.',
          },
        ],
      },
      {
        slug: 'noon-by-the-clock',
        title: 'Noon by the clock',
        minutes: 25,
        kind: 'practice',
        lead: 'Four noons timed on a Greenwich watch, on both sides of the line.',
      },
    ],
  },
  {
    title: 'The stars',
    line: 'Polaris, and six more worth knowing by name.',
    lessons: [
      {
        slug: 'polaris-and-your-latitude',
        title: 'Polaris and your latitude',
        minutes: 17,
        kind: 'video',
        lead: 'One star hardly moves all night. Its height is very nearly your latitude.',
        figure: 'polaris',
        chapters: [
          {
            title: 'Follow the pointers',
            says: 'The two stars at the end of the Big Dipper’s bowl point to it, about five times their own distance on.',
          },
          {
            title: 'Measure its height',
            says: 'Stand at the pole and it’s overhead. Stand at the equator and it’s on the horizon.',
          },
          {
            title: 'Allow for its circle',
            says: 'Polaris sits a little off the pole and circles it once a day. A table says how far above or below it is.',
          },
        ],
      },
      {
        slug: 'find-seven-stars',
        title: 'Find seven stars',
        minutes: 22,
        kind: 'video',
        lead: 'You don’t need all 57 in the almanac. Seven will take you a long way.',
        figure: 'polaris',
        chapters: [
          {
            title: 'Start at the Dipper',
            says: 'The pointers give you Polaris. Follow the curve of the handle the other way and you arc to Arcturus.',
          },
          {
            title: 'Keep going to Spica',
            says: 'The same curve runs on to Spica, blue and alone in its part of the sky.',
          },
          {
            title: 'The winter four',
            says: 'Orion’s belt points down to Sirius and up to Aldebaran, with Rigel and Betelgeuse at his foot and shoulder.',
          },
        ],
      },
      {
        slug: 'star-sights-at-dusk',
        title: 'Star sights at dusk',
        minutes: 24,
        kind: 'video',
        lead: 'There are about twenty minutes when you can see the stars and the horizon together.',
        figure: 'polaris',
        chapters: [
          {
            title: 'Know where to look',
            says: 'Work out the angles before dusk. Set the sextant and the star will be waiting near the horizon.',
          },
          {
            title: 'East first',
            says: 'The eastern horizon goes dark first, so start there and work around to the west.',
          },
          {
            title: 'Three stars, one place',
            says: 'Each star gives you a line. Three lines that cross give you a place, and a small triangle shows how well you did.',
          },
        ],
      },
      {
        slug: 'a-line-from-polaris',
        title: 'A line from Polaris',
        minutes: 28,
        kind: 'practice',
        lead: 'Three heights of one star, and three latitudes.',
      },
    ],
  },
  {
    title: 'A passage',
    line: 'Keep the log for three days, with nothing but the sky.',
    lessons: [
      {
        slug: 'keep-a-days-log',
        title: 'Keep a day’s log',
        minutes: 19,
        kind: 'read',
        lead: 'A log is what you knew and when you knew it. Write these down every hour, and you can always find where you went wrong.',
        terms: [
          {
            term: 'The time',
            means:
              'By the same watch each time, with a note of its error at the top of the page.',
          },
          {
            term: 'The course you steered',
            means: 'What you steered, not what you meant to steer.',
          },
          {
            term: 'How far you’ve gone',
            means:
              'From the log over the stern, or your best guess at the speed.',
          },
          {
            term: 'The wind and the sea',
            means:
              'They push you sideways, and tomorrow you’ll want to know how hard.',
          },
          {
            term: 'Every sight, good or bad',
            means:
              'With its time and its angle. Never rub one out: draw a line through it.',
          },
          {
            term: 'Where you think you are',
            means:
              'A cross on the chart at noon, with a circle round it as big as your doubt.',
          },
        ],
      },
      {
        slug: 'put-it-together',
        title: 'Put it together',
        minutes: 26,
        kind: 'video',
        lead: 'A line at noon, a line at dusk, and the miles between them.',
        figure: 'chart',
        chapters: [
          {
            title: 'A line at noon',
            says: 'Your noon sight gives you a line across the chart. You’re on it, but not yet where.',
          },
          {
            title: 'A line up and down',
            says: 'The time of noon gives you a second line, from north to south.',
          },
          {
            title: 'Where they cross',
            says: 'That’s your place at noon. From there, the log carries you on to the next one.',
          },
        ],
      },
      {
        slug: 'the-corvane-passage',
        title: 'The Corvane Islands passage',
        minutes: 45,
        kind: 'practice',
        lead: 'Three noons on the way to the Corvane Islands, in the week the sun crosses the equator.',
      },
    ],
  },
];

export const LESSONS: Lesson[] = PARTS.flatMap(part => part.lessons);

export const totalOf = (lessons: Lesson[]) =>
  lessons.reduce((sum, { minutes }) => sum + minutes, 0);

/** Where a lesson is: its part and its place in it, both counted from 0. */
export function whereIs(slug: string) {
  const part = PARTS.findIndex(({ lessons }) =>
    lessons.some(lesson => lesson.slug === slug)
  );
  return {
    part,
    place: PARTS[part]?.lessons.findIndex(lesson => lesson.slug === slug) ?? -1,
  };
}

/** `17 min`, or `1 h 42 min`. */
export const inHours = (minutes: number) =>
  minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

export const KINDS = {
  video: { icon: 'play', label: 'Video' },
  read: { icon: 'book-open', label: 'Reading' },
  practice: { icon: 'pencil', label: 'Practice' },
} as const;

/** A lesson's page: a practice lesson opens its set. */
export const pageOf = ({ kind, slug }: Lesson) =>
  kind === 'practice' ? `/practice/${slug}` : `/lessons/${slug}`;

/** When each chapter of a video starts, in seconds. */
export const chapterTimes = ({ chapters = [], minutes }: Lesson) =>
  chapters.map((chapter, i) => ({
    at: Math.round((minutes * 60 * i) / chapters.length),
    title: chapter.title,
  }));
