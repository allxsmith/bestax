/** Who a request can go to. */
export type AskId = 'it' | 'people' | 'dispatch' | 'pay';
export const ASKS: {
  id: AskId;
  name: string;
  icon: string;
  who: string;
  /** What they do first, which a new request says once it's sent. */
  first: string;
  /** What to put in the box. */
  example: string;
}[] = [
  {
    id: 'it',
    name: 'IT',
    icon: 'laptop',
    who: 'teun-bakkerby',
    first: 'Teun reads new ones at 11 and at 3.',
    example: 'When it started, what you tried',
  },
  {
    id: 'people',
    name: 'People team',
    icon: 'heart',
    who: 'sinead-kilbourn',
    first: 'Sinead answers within a day.',
    example: 'Who it’s for, and when you need it',
  },
  {
    id: 'dispatch',
    name: 'Dispatch',
    icon: 'truck',
    who: 'ines-corrigan',
    first: 'Ines packs until 2 for the same day.',
    example: 'Which tiles, how many, and where to',
  },
  {
    id: 'pay',
    name: 'Pay',
    icon: 'wallet',
    who: 'kofi-larbey',
    first: 'Kofi is in until 3.',
    example: 'Which month, and what looks wrong',
  },
];
export const askOf = (id?: string | null) => ASKS.find(ask => ask.id === id);

/** Something they already know about, which might save the asking. */
export const KNOWN: {
  ask: AskId;
  word: RegExp;
  text: string;
  good: string;
}[] = [
  {
    ask: 'it',
    word: /\bbadges?\b/i,
    text: 'Badges are being reset this morning.',
    good: 'It may work again by noon.',
  },
  {
    ask: 'it',
    word: /\bprinters?\b/i,
    text: 'The Studio printer is waiting for a new drum.',
    good: 'The one in the Office works.',
  },
  {
    ask: 'dispatch',
    word: /\bbay\b/i,
    text: 'Bay two is shut on Thursday.',
    good: 'Bay one is open all day.',
  },
];

export const STAGES = ['Sent', 'Picked up', 'Being done', 'Done'];

export interface Request {
  id: string;
  title: string;
  ask: AskId;
  icon: string;
  /** How many stages are behind it. */
  stage: number;
  word: string;
  sent: string;
  more?: string;
  notes: string[];
}

export const REQUESTS: Request[] = [
  {
    id: 'dock',
    title: 'A dock for my second screen',
    ask: 'it',
    icon: 'laptop',
    stage: 2,
    word: 'Teun has ordered it. It should be here Thursday.',
    sent: 'Sent Friday',
    notes: [],
  },
  {
    id: 'letter',
    title: 'Letter for my landlord',
    ask: 'people',
    icon: 'file-lines',
    stage: 1,
    word: 'Sinead has it. Letters take two working days.',
    sent: 'Sent this morning',
    notes: [],
  },
];

export const DONE: { title: string; ask: AskId; when: string }[] = [
  { title: 'Change of address', ask: 'people', when: 'Done May 28' },
  { title: 'The projector in Cobalt hums', ask: 'it', when: 'Done May 20' },
  {
    title: 'Two boxes of Celadon samples',
    ask: 'dispatch',
    when: 'Done May 11',
  },
];
