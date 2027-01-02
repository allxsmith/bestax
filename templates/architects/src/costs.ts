import { PROJECTS } from './projects.ts';

/** The size of a house, in feet. */
export interface Size {
  wide: number;
  deep: number;
  floors: number;
}

export const FIRST_SIZE: Size = { wide: 36, deep: 30, floors: 2 };
export const LEAST: Size = { wide: 10, deep: 10, floors: 1 };
export const MOST: Size = { wide: 80, deep: 60, floors: 4 };

/** How high a floor is drawn, in feet. */
export const FLOOR_HIGH = 11;

/** Our part of what a building costs. */
export const OUR_PART = 0.1;

const roundTo = (amount: number, step: number) =>
  Math.round(amount / step) * step;

const perFoot = PROJECTS.filter(
  ({ kind, isBeingBuilt }) => kind === 'home' && !isBeingBuilt
).flatMap(({ cost, area }) => (area ? [cost / area] : []));

/** What our homes have cost for each square foot, the least and the most. */
export const A_FOOT = {
  low: roundTo(Math.min(...perFoot), 10),
  high: roundTo(Math.max(...perFoot), 10),
};

/** The square feet in a house of this size, and about what it would cost. */
export function guess({ wide, deep, floors }: Size) {
  const area = wide * deep * floors;
  return {
    area,
    low: roundTo(area * A_FOOT.low, 10_000),
    high: roundTo(area * A_FOOT.high, 10_000),
  };
}

export interface Step {
  name: string;
  months: number;
  /** Its share of our part, in hundredths. */
  share: number;
  what: string;
  you: string;
}

export const STEPS: Step[] = [
  {
    name: 'Talk',
    months: 1,
    share: 10,
    what: 'We walk round the place together and ask what’s not working.',
    you: 'Say what you can spend',
  },
  {
    name: 'Draw',
    months: 3,
    share: 35,
    what: 'Three ideas, then one. You get a model you can hold.',
    you: 'Pick one',
  },
  {
    name: 'Ask permission',
    months: 3,
    share: 15,
    what: 'We send it to the town and answer their questions.',
    you: 'Nothing, mostly',
  },
  {
    name: 'Get prices',
    months: 2,
    share: 10,
    what: 'Three builders price the same drawings.',
    you: 'Choose the builder',
  },
  {
    name: 'Build',
    months: 9,
    share: 30,
    what: 'We’re there every week, and you get a page of photos and costs.',
    you: 'Come and look',
  },
];

export const ALL_MONTHS = STEPS.reduce((sum, { months }) => sum + months, 0);
export const BUILD_MONTHS = STEPS[STEPS.length - 1].months;

/** The house the steps are priced on, in dollars. */
export const A_HOUSE = 480_000;
export const OUR_FEE = A_HOUSE * OUR_PART;
