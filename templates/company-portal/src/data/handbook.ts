import { squash } from './words';

/** The handbook, kept by Lotte. Each page opens with its answer. */
export interface HandbookPage {
  id: string;
  part: string;
  title: string;
  /** The short answer, its first words in bold. */
  answer: [bold: string, rest: string];
  /** Paragraphs, and headings where the first character is `#`. */
  body: string[];
  checked: string;
  changed?: string;
  /** Other words people look for it by. */
  also: string;
  /** Somewhere to go from here. */
  link?: { to: string; text: string; icon: string };
  /** Who can help if the page doesn't. */
  help: 'it' | 'people' | 'dispatch' | 'pay';
  /** A page everyone has to say they've read, and by when. */
  mustRead?: { due: string; minutes: number };
}

export const HANDBOOK: HandbookPage[] = [
  {
    id: 'carrying-days-over',
    part: 'Time off',
    title: 'Carrying days over',
    answer: [
      'Yes, up to five.',
      'You have {left} left, so {lost} would be lost on December 31.',
    ],
    body: [
      'Days you carry over have to be used by the end of March. You don’t need to ask anyone. It happens by itself on January 1.',
      '#If you were ill or on leave',
      'Then the limit doesn’t apply. Tell the people team and they’ll move the rest by hand.',
    ],
    checked: 'Checked May 12',
    changed: 'Five days, up from three. From January 2027.',
    also: 'carry carried over next year lose lost unused holiday vacation days',
    link: { to: '/time-off', text: 'See my days', icon: 'umbrella-beach' },
    help: 'people',
  },
  {
    id: 'booking-days',
    part: 'Time off',
    title: 'Booking and changing days',
    answer: [
      'Ask on the calendar.',
      'Whoever leads your team answers, usually the same day.',
    ],
    body: [
      'Give two weeks’ notice for a week away and a day’s notice for a day. If your plans move, cancel the days and ask again. Nobody minds.',
      '#When two of you want the same week',
      'First to ask, first served. The calendar says who else is away before you send it.',
    ],
    checked: 'Checked April 3',
    also: 'holiday vacation leave cancel change book ask days off carry',
    link: { to: '/time-off', text: 'Book time off', icon: 'umbrella-beach' },
    help: 'people',
  },
  {
    id: 'your-first-year',
    part: 'Starting here',
    title: 'Your first year',
    answer: [
      'Everyone gets 25 days,',
      'counted from the day you start. Start in July and you get 13.',
    ],
    body: [
      'You meet the people team in week one, month one and month three. After that it’s only when either of you wants to.',
      '#What you can carry over',
      'The same as everyone: up to five days.',
    ],
    checked: 'Checked January 8',
    also: 'new starter joining induction probation carry days',
    help: 'people',
  },
  {
    id: 'days-you-dont-take',
    part: 'Pay',
    title: 'Days you don’t take',
    answer: [
      'We don’t buy days back.',
      'We’d rather you took them. If you leave, we pay you for what’s left.',
    ],
    body: [
      'Days over the five you can carry go back in the pot on December 31. The people team writes to anyone who has more than ten in October.',
    ],
    checked: 'Checked January 8',
    also: 'sell cash unused days over holiday pay carry',
    help: 'pay',
  },
  {
    id: 'kiln-safety',
    part: 'Staying safe',
    title: 'Kiln safety, 2027',
    answer: [
      'Nobody opens a kiln alone.',
      'That’s the whole page, really. Here’s the rest of it.',
    ],
    body: [
      'A kiln that says 50 degrees on the door can be 300 at the back. Wait for the green lamp, then wait another ten minutes.',
      '#What’s new this year',
      'The new kiln hall has its own alarm, two short and one long. If you hear it, leave by the yard door and meet at the bike racks. Dashiell counts heads.',
      '#Gloves, glasses, sleeves',
      'All three, every time, however quick it is. They hang by the door in every size. If yours has a hole in it, put it in the red bin and take a new pair.',
      '#If you get burned',
      'Cool water for twenty minutes. Someone else calls Sinead while you stand there. Then you go home, paid.',
    ],
    checked: 'Checked June 1',
    changed: 'A new alarm, and a new place to meet. From June 2027.',
    also: 'oven burn fire alarm gloves rules works',
    help: 'people',
    mustRead: { due: 'today', minutes: 4 },
  },
  {
    id: 'customer-details',
    part: 'Staying safe',
    title: 'Keeping customer details safe',
    answer: [
      'Only open what you need,',
      'and never send a list by email. Not even to yourself.',
    ],
    body: [
      'Names, addresses and what people paid stay in the orders system. If a customer asks what we hold on them, pass it to the people team. We have a month to answer.',
      '#If something goes astray',
      'Tell IT straight away, before you try to fix it. Nobody gets in trouble for telling us.',
    ],
    checked: 'Checked March 20',
    also: 'privacy data personal information list email',
    help: 'it',
    mustRead: { due: 'June 30', minutes: 15 },
  },
  {
    id: 'working-from-home',
    part: 'Working here',
    title: 'Working from home',
    answer: [
      'Two days a week,',
      'if your job can be done there. Agree which two with your team.',
    ],
    body: [
      'Say so on the floor, so nobody waits for you in Oxblood. Kilns can’t be fired from a kitchen, so most of Works can’t. They get the earlier finish instead.',
    ],
    checked: 'Checked February 2',
    also: 'remote home office hybrid',
    help: 'people',
  },
  {
    id: 'spending-money',
    part: 'Money',
    title: 'Spending company money',
    answer: [
      'Under $100, just do it',
      'and send Pavel the receipt. Over that, ask whoever leads your team first.',
    ],
    body: [
      'Receipts go in by the 25th to come back with that month’s pay. A photo is fine.',
      '#Travel',
      'Trains over taxis, and a room that isn’t the cheapest one in town. You’ve got to sleep.',
    ],
    checked: 'Checked April 28',
    also: 'expenses receipt claim card travel hotel',
    help: 'pay',
  },
  {
    id: 'ordering-samples',
    part: 'Working here',
    title: 'Sending a sample',
    answer: [
      'Ask Dispatch before 2',
      'and it goes the same day. Four tiles to a box.',
    ],
    body: [
      'Samples are free to anyone who asks, and the postage comes out of Sales. Write the glaze batch on the back in pencil, or nobody will ever match it.',
    ],
    checked: 'Checked May 4',
    also: 'parcel post box ship tiles customer',
    link: { to: '/requests?for=dispatch', text: 'Ask Dispatch', icon: 'truck' },
    help: 'dispatch',
  },
];

export const pageOf = (id?: string | null) =>
  HANDBOOK.find(page => page.id === id);

const LITTLE = new Set(
  'a an and are be can do for from get got how i if in is it me my of on or our the to we what when where who with you your'.split(
    ' '
  )
);
const wordsIn = (text: string) =>
  squash(text)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** The words worth looking for in what someone typed. */
export const searchWords = (text: string) => {
  const words = wordsIn(text);
  const big = words.filter(word => !LITTLE.has(word));
  return big.length > 0 ? big : words;
};

/** Pages that say something about it, the best first. */
export function searchHandbook(query: string): HandbookPage[] {
  const words = searchWords(query);
  if (words.length === 0) return [];
  return HANDBOOK.map((page, order) => {
    const title = wordsIn(page.title);
    const also = wordsIn(`${page.also} ${page.part}`);
    const body = wordsIn(`${page.answer.join(' ')} ${page.body.join(' ')}`);
    const has = (list: string[], word: string) =>
      list.some(each => each.startsWith(word));
    const score = words.reduce(
      (sum, word) =>
        sum +
        (has(title, word) ? 4 : 0) +
        (has(also, word) ? 2 : 0) +
        (has(body, word) ? 1 : 0),
      0
    );
    return { page, score, order };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ page }) => page);
}
