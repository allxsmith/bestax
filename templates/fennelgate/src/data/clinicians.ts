import { clock } from './format.ts';

export interface Clinician {
  /** The end of the clinician's page's address. */
  id: string;
  name: string;
  /** As the pages speak of them: `Dr. Sorrell`. */
  short: string;
  role: 'Physician' | 'Nurse practitioner';
  /** `with her`, `Her visits` and `she was called away`. */
  words: { them: string; their: string; they: string };
  /** How long a visit takes, on the whole, in minutes. */
  visit: number;
  /** How many of the last visits are counted for how long they take. */
  counted: number;
  from: number;
  to: number;
  /** Called away today, from and to. */
  away?: readonly [number, number];
}

const SHE = { them: 'her', their: 'Her', they: 'She' };
const HE = { them: 'him', their: 'His', they: 'He' };

/** The clinic's five clinicians. Every one of them is made up. */
export const CLINICIANS: readonly Clinician[] = [
  {
    id: 'sorrell',
    name: 'Dr. Imke Sorrell',
    short: 'Dr. Sorrell',
    role: 'Physician',
    words: SHE,
    visit: 21,
    counted: 412,
    from: clock(8),
    to: clock(17),
    away: [clock(13, 20), clock(14, 5)],
  },
  {
    id: 'marchetto',
    name: 'Dr. Tunde Marchetto',
    short: 'Dr. Marchetto',
    role: 'Physician',
    words: HE,
    visit: 19.5,
    counted: 396,
    from: clock(8),
    to: clock(17),
  },
  {
    id: 'lindgate',
    name: 'Dr. Rhian Lindgate',
    short: 'Dr. Lindgate',
    role: 'Physician',
    words: SHE,
    visit: 19.5,
    counted: 401,
    from: clock(8),
    to: clock(17),
  },
  {
    id: 'ruskin',
    name: 'Bettina Ruskin',
    short: 'Bettina Ruskin',
    role: 'Nurse practitioner',
    words: SHE,
    visit: 18.5,
    counted: 388,
    from: clock(8),
    to: clock(17),
  },
  {
    id: 'pellworth',
    name: 'Jory Pellworth',
    short: 'Jory Pellworth',
    role: 'Nurse practitioner',
    words: HE,
    visit: 18.5,
    counted: 305,
    from: clock(10),
    to: clock(17),
  },
];

/** Nobody is booked over lunch, from and to. */
export const LUNCH = [clock(12, 20), clock(13, 20)] as const;
/** How long a visit is booked for, in minutes. */
export const SLOT = 20;
export const ROOMS = 8;
/** Minutes to clean a room once a visit ends. */
export const CLEANING = 5;
