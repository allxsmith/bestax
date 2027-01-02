import { SEVERITIES } from './blocks/skelderby-world';
import type { Alert } from './scanner.ts';
import { SIEVES, type Sieve } from './sieves/index.ts';

/** Whether it's in the bowl because you said so. */
export const isYours = ({ back }: Alert) => back !== undefined && !back.team;

/** The first of these sieves an alert can't pass. */
export const stopOf = (alert: Alert, sieves = SIEVES) =>
  sieves.find(sieve => !sieve.passes(alert));

export interface Sifted {
  /** What each sieve caught, and how many went on below it. */
  layers: {
    sieve: Sieve;
    isIn: boolean;
    caught: Alert[];
    /** What you put back out of it. */
    yours: Alert[];
    through: number;
  }[];
  left: Alert[];
}

/** Drops every alert through the sieves that aren't lifted out. One put back by hand isn't stopped. */
export function sift(alerts: Alert[], lifted: string[] = []): Sifted {
  const used = SIEVES.filter(({ id }) => !lifted.includes(id));
  let through = alerts.length;
  const layers = SIEVES.map(sieve => {
    const stopped = alerts.filter(alert => stopOf(alert, used) === sieve);
    const caught = stopped.filter(({ back }) => !back);
    through -= caught.length;
    return {
      sieve,
      isIn: used.includes(sieve),
      caught,
      yours: stopped.filter(isYours),
      through,
    };
  });
  return {
    layers,
    left: alerts.filter(alert => alert.back || !stopOf(alert, used)),
  };
}

/** Worst first, as the scanner said it, and then the oldest. Ties go by id, so an alert keeps its place. */
export const worstFirst = (alerts: Alert[]) =>
  [...alerts].sort(
    (one, two) =>
      SEVERITIES.indexOf(one.said) - SEVERITIES.indexOf(two.said) ||
      two.age - one.age ||
      one.id.localeCompare(two.id, 'en', { numeric: true })
  );

/** A phrase as a sentence starts with it. */
export const capital = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Things in a row, as a sentence lists them. */
export const listed = (things: string[]) =>
  things.length < 2
    ? things.join('')
    : `${things.slice(0, -1).join(', ')} and ${things.at(-1)}`;
