import { clock } from './format.ts';

export type Yard = 'North yard' | 'Quay yard';
export const YARDS: readonly Yard[] = ['North yard', 'Quay yard'];

/** Something that cost a van time between two times of day, or won some back. */
export interface Delay {
  why: string;
  from: number;
  to: number;
  /** Minutes lost, or won back when it's below zero. */
  minutes: number;
}

export interface Van {
  id: string;
  round: string;
  driver: string;
  yard: Yard;
  power: 'Electric' | 'Diesel';
  /** How many stops the round was planned with. */
  size: number;
  /** When its last stop was planned for. */
  last: number;
  /** Stops an hour, and miles between stops, over the last four weeks. */
  pace: number;
  spread: number;
  delays: readonly Delay[];
}

/** When every van is at its first stop. */
export const FIRST_STOP = clock(8, 10);

const N: Yard = 'North yard';
const Q: Yard = 'Quay yard';

/** From and to are `[hour, minute]`. */
const lost = (
  why: string,
  from: [number, number],
  to: [number, number],
  minutes: number
): Delay => ({ why, from: clock(...from), to: clock(...to), minutes });

/** The day's sixteen vans. Every one of them, and every driver, is made up. */
export const VANS: readonly Van[] = [
  {
    id: 'W01',
    round: 'Tanners Cross',
    driver: 'Hal Pettifer',
    yard: N,
    power: 'Electric',
    size: 27,
    last: clock(16, 5),
    pace: 3.4,
    spread: 1.1,
    delays: [
      lost('Traffic', [8, 40], [9, 30], 6),
      lost('Quick stops', [11, 0], [13, 0], -5),
    ],
  },
  {
    id: 'W02',
    round: 'Lowfold',
    driver: 'Nerys Caddick',
    yard: N,
    power: 'Electric',
    size: 25,
    last: clock(16, 20),
    pace: 3.1,
    spread: 1.6,
    delays: [
      lost('Late loading', [8, 0], [8, 30], 9),
      lost('Quick stops', [10, 0], [12, 0], -8),
    ],
  },
  {
    id: 'W03',
    round: 'Highgarth',
    driver: 'Bodhi Lasker',
    yard: N,
    power: 'Diesel',
    size: 19,
    last: clock(16, 30),
    pace: 2.2,
    spread: 4.3,
    delays: [
      lost('Traffic', [9, 0], [10, 0], 7),
      lost('Long stops', [13, 0], [14, 0], 4),
    ],
  },
  {
    id: 'W04',
    round: 'Orrin Hill',
    driver: 'Marta Skelding',
    yard: N,
    power: 'Electric',
    size: 24,
    last: clock(16),
    pace: 3.0,
    spread: 1.9,
    delays: [lost('Quick stops', [8, 30], [11, 0], -9)],
  },
  {
    id: 'W05',
    round: 'Coopers Row',
    driver: 'Issa Farrant',
    yard: N,
    power: 'Electric',
    size: 29,
    last: clock(16, 10),
    pace: 3.7,
    spread: 0.8,
    delays: [
      lost('Long stops', [10, 0], [11, 0], 6),
      lost('Quick stops', [12, 0], [14, 0], -10),
    ],
  },
  {
    id: 'W06',
    round: 'Easterholt',
    driver: 'Gwen Ostler',
    yard: N,
    power: 'Diesel',
    size: 18,
    last: clock(16, 40),
    pace: 2.0,
    spread: 5.1,
    delays: [
      lost('Traffic', [8, 30], [10, 0], 11),
      lost('Quick stops', [12, 0], [13, 30], -4),
    ],
  },
  {
    id: 'W07',
    round: 'Brackwater',
    driver: 'Teo Marchetti',
    yard: N,
    power: 'Electric',
    size: 26,
    last: clock(16, 50),
    pace: 2.5,
    spread: 2.2,
    delays: [
      lost('Late loading', [8, 0], [8, 30], 6),
      lost('Bridge closed', [9, 50], [11, 20], 24),
      lost('Long stops', [12, 10], [13, 20], 13),
      lost('Short break', [13, 20], [13, 50], -5),
      lost('Long stops', [15, 0], [16, 30], 6),
    ],
  },
  {
    id: 'W08',
    round: 'Kilnfield',
    driver: 'Dorrie Vance',
    yard: N,
    power: 'Diesel',
    size: 20,
    last: clock(16, 15),
    pace: 2.4,
    spread: 3.6,
    delays: [
      lost('Quick stops', [9, 0], [12, 0], -7),
      lost('Traffic', [12, 30], [13, 30], 8),
    ],
  },
  {
    id: 'W09',
    round: 'Marlpit',
    driver: 'Kwesi Haldon',
    yard: N,
    power: 'Electric',
    size: 23,
    last: clock(15, 50),
    pace: 2.8,
    spread: 2.4,
    delays: [lost('Long stops', [9, 0], [10, 0], 5)],
  },
  {
    id: 'W10',
    round: 'Ferrygate',
    driver: 'Ottie Branscombe',
    yard: Q,
    power: 'Electric',
    size: 28,
    last: clock(16),
    pace: 3.6,
    spread: 0.9,
    delays: [
      lost('Quick stops', [9, 0], [11, 0], -6),
      lost('Long stops', [12, 0], [13, 0], 5),
    ],
  },
  {
    id: 'W11',
    round: 'Old Wharf',
    driver: 'Rafe Tolland',
    yard: Q,
    power: 'Electric',
    size: 27,
    last: clock(16, 35),
    pace: 3.3,
    spread: 1.0,
    delays: [
      lost('Quick stops', [8, 30], [10, 0], -4),
      lost('Loading bay full', [11, 0], [12, 30], 21),
      lost('Long stops', [13, 0], [14, 0], 8),
      lost('Long stops', [15, 0], [16, 0], 4),
    ],
  },
  {
    id: 'W12',
    round: 'Withy Marsh',
    driver: 'Sunniva Creel',
    yard: Q,
    power: 'Electric',
    size: 21,
    last: clock(15, 15),
    pace: 2.9,
    spread: 2.1,
    delays: [lost('Quick stops', [9, 0], [13, 0], -14)],
  },
  {
    id: 'W13',
    round: 'Gantry Street',
    driver: 'Emlyn Rusk',
    yard: Q,
    power: 'Electric',
    size: 30,
    last: clock(16, 20),
    pace: 3.9,
    spread: 0.7,
    delays: [
      lost('Traffic', [9, 0], [9, 30], 4),
      lost('Quick stops', [10, 0], [12, 0], -6),
    ],
  },
  {
    id: 'W14',
    round: 'Sallow End',
    driver: 'Petra Lomond',
    yard: Q,
    power: 'Diesel',
    size: 19,
    last: clock(16, 45),
    pace: 2.1,
    spread: 4.7,
    delays: [
      lost('Traffic', [8, 30], [9, 30], 8),
      lost('Flat tire', [13, 0], [13, 45], 31),
      lost('Quick stops', [14, 30], [16, 30], -8),
    ],
  },
  {
    id: 'W15',
    round: 'Saddlers Green',
    driver: 'Cai Winslade',
    yard: Q,
    power: 'Diesel',
    size: 20,
    last: clock(16, 25),
    pace: 2.3,
    spread: 3.9,
    delays: [
      lost('Quick stops', [9, 0], [11, 0], -4),
      lost('Traffic', [11, 30], [12, 30], 6),
    ],
  },
  {
    id: 'W16',
    round: 'Millrace',
    driver: 'Agnes Thorley',
    yard: Q,
    power: 'Electric',
    size: 25,
    last: clock(16, 10),
    pace: 3.2,
    spread: 1.5,
    delays: [
      lost('Long stops', [10, 0], [11, 0], 7),
      lost('Quick stops', [12, 0], [13, 0], -5),
    ],
  },
];

/** The rounds next to each other, whose vans can meet: who can take whose stops. */
export const NEXT_ROUND: Readonly<Record<string, string>> = { W07: 'W12' };
