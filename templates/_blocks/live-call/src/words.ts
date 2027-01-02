import type { Call, Part } from './types';

/** The three ways to be in a call, from the quietest. */
export const WAYS: {
  part: Part;
  icon: string;
  name: string;
  about: string;
  join: string;
}[] = [
  {
    part: 'reading',
    icon: 'book-open',
    name: 'Read',
    about: 'The words, in the channel. No tile.',
    join: 'Read along',
  },
  {
    part: 'listening',
    icon: 'headphones',
    name: 'Listen',
    about: 'You see the call, and your name is in it.',
    join: 'Join and listen',
  },
  {
    part: 'talking',
    icon: 'microphone',
    name: 'Talk',
    about: 'You get a tile, and what you type is said.',
    join: 'Join and talk',
  },
];

/** Seconds as a call counts them: 1:15. */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** How many are in a call each way. */
export const countOf = (call: Call, part: Part) =>
  call.people.filter(person => person.part === part).length;

/** Names in a row: "Greer, Perrin and Yusra". */
export const listed = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
    : names.join();

export const minutesText = (minutes: number) =>
  `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
