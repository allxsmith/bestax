/**
 * The price list. Every figure on the site is worked out from here: the pipe,
 * the booking's total and the emergency page. Change a price once.
 */

/** Coming out, once for a visit, however many jobs there are. */
export const COMING_OUT = 45;
/** Coming out between 6 in the evening and 8 in the morning. */
export const AT_NIGHT = 110;
export const AN_HOUR = 80;

export interface Job {
  id: string;
  name: string;
  hours: number;
  part?: { name: string; price: number };
  /** What to do before the plumber comes. */
  before: string;
}

export const JOBS: Job[] = [
  {
    id: 'tap',
    name: 'A dripping faucet',
    hours: 0.5,
    part: { name: 'Cartridge', price: 18 },
    before: 'Clear the cabinet under the sink',
  },
  {
    id: 'radiator',
    name: 'A cold radiator',
    hours: 0.5,
    before: 'Leave the heating on',
  },
  {
    id: 'toilet',
    name: 'A toilet that won’t stop',
    hours: 0.5,
    part: { name: 'Fill valve', price: 26 },
    before: 'Take everything off the top of the tank',
  },
  {
    id: 'sink',
    name: 'A blocked sink',
    hours: 1,
    before: 'Clear the cabinet under the sink',
  },
  {
    id: 'hot-water',
    name: 'No hot water',
    hours: 1,
    part: { name: 'Thermostat', price: 62 },
    before: 'Clear a way to the water heater',
  },
  {
    id: 'outside',
    name: 'A faucet outside',
    hours: 1.5,
    part: { name: 'Faucet and pipe', price: 48 },
    before: 'Pick the spot on the wall',
  },
];

/** What the page starts with, so there is a pipe to see. */
export const FIRST_PICK = ['tap', 'radiator'];

/** One length of the pipe, and one line of the bill. */
export interface Length {
  id: string;
  name: string;
  price: number;
  /** The job it's for, or what there is to say about it. */
  about: string;
}

const LONG: Record<number, string> = {
  0.5: 'Half an hour',
  1: 'One hour',
  1.5: 'An hour and a half',
};
const howLong = (hours: number) => LONG[hours] ?? `${hours} hours`;

export const jobsOf = (ids: string[]) =>
  JOBS.filter(({ id }) => ids.includes(id));

const ofJob = ({ id, name, hours, part }: Job): Length[] => [
  {
    id: `${id}-time`,
    name: howLong(hours),
    price: hours * AN_HOUR,
    about: name,
  },
  ...(part
    ? [{ id: `${id}-part`, name: part.name, price: part.price, about: name }]
    : []),
];

const sum = (lengths: Length[]) =>
  lengths.reduce((total, { price }) => total + price, 0);

/** What a job adds to a visit. */
export const priceOf = (job: Job) => sum(ofJob(job));

/** The bill for a visit: coming out, then each job's time and part. */
export function billFor(ids: string[]) {
  const lengths: Length[] = [
    {
      id: 'coming-out',
      name: 'Coming out',
      price: COMING_OUT,
      about: 'Once, however many jobs',
    },
    ...jobsOf(ids).flatMap(ofJob),
  ];
  return { lengths, total: sum(lengths) };
}
