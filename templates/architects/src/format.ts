import type { Size } from './costs.ts';

export const dollars = (amount: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);

/** "$2.9 million", or "$414,000" under a million. */
export const roughly = (amount: number) =>
  amount < 1_000_000 ? dollars(amount) : `$${amount / 1_000_000} million`;

export const figure = (amount: number) => amount.toLocaleString('en-US');

export const count = (many: number, one: string) =>
  `${many} ${one}${many === 1 ? '' : 's'}`;

const WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
];
export const inWords = (many: number) => WORDS[many] ?? String(many);

export const capital = (words: string) =>
  words.charAt(0).toUpperCase() + words.slice(1);

/** "36 by 30 feet, on two floors" */
export const inFeet = ({ wide, deep, floors }: Size) =>
  `${wide} by ${deep} feet, on ${inWords(floors)} floor${floors === 1 ? '' : 's'}`;

/** "one room" or "five rooms" */
export const listed = (many: number, one: string, more: string) =>
  `${inWords(many)} ${many === 1 ? one : more}`;
