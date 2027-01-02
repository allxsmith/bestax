// Every figure the planner starts from, all of them invented. No page holds a
// figure of its own: swap these for your household's, and the sentences, the
// cards, the tables and the charts follow.

/** The first month planned, and the day the figures were taken. */
export const START_YEAR = 2027;
export const TODAY = 'January 4, 2027';

/** Whose age the plan goes by. */
export const PERSON = { name: 'Casey', born: 1988 };
/** Whose college it is, and the year it starts in, in September. */
export const STUDENT = { name: 'Nora', starts: 2036, years: 4 };

/** What the household owns. The plan starts from three of them by id. */
export const OWNED = [
  { id: 'retirement', name: 'Retirement accounts', amount: 168_400 },
  { id: 'house', name: 'House fund', amount: 41_200 },
  { id: 'cash', name: 'Cash', amount: 24_600 },
  { id: 'car', name: 'The car', amount: 11_500 },
  { id: 'college', name: 'College fund', amount: 9_800 },
] as const;

export interface Debt {
  id: 'card' | 'car' | 'student';
  name: string;
  owed: number;
  /** A year, as a share: 0.19 is 19%. */
  rate: number;
  /** What's paid on it each month. */
  pays: number;
}

/** The dearest first: paying them off in order leans on that. */
export const DEBTS: readonly Debt[] = [
  { id: 'card', name: 'Credit card', owed: 2_300, rate: 0.19, pays: 180 },
  { id: 'car', name: 'Car loan', owed: 6_900, rate: 0.06, pays: 290 },
  { id: 'student', name: 'Student loan', owed: 18_700, rate: 0.045, pays: 310 },
];

/** What comes in each month, after tax. */
export const INCOME = [
  { name: 'Casey’s pay', amount: 4_700 },
  { name: 'Jules’s pay', amount: 3_750 },
] as const;

/** What goes into cash each month, which no goal is waiting on. */
export const TO_CASH = 100;

export interface Line {
  id: string;
  name: string;
  /** What it may come to in a month, until somebody changes it. */
  limit: number;
  /** What it came to in each month of 2026. */
  spent: readonly number[];
}

/** What a year of living came to, line by line. */
export const LINES: readonly Line[] = [
  {
    id: 'rent',
    name: 'Rent',
    limit: 2_050,
    spent: Array.from({ length: 12 }, () => 2_050),
  },
  {
    id: 'groceries',
    name: 'Groceries',
    limit: 900,
    spent: [927, 841, 870, 877, 874, 902, 916, 901, 836, 855, 919, 962],
  },
  {
    id: 'school',
    name: 'Nora’s after-school',
    limit: 640,
    spent: [640, 640, 640, 640, 640, 600, 860, 740, 600, 600, 600, 480],
  },
  {
    id: 'around',
    name: 'Getting around',
    limit: 450,
    spent: [418, 400, 405, 430, 415, 450, 465, 458, 393, 402, 403, 401],
  },
  {
    id: 'trips',
    name: 'Trips and fun',
    limit: 400,
    spent: [229, 312, 287, 537, 369, 445, 685, 590, 235, 272, 304, 655],
  },
  {
    id: 'eating',
    name: 'Eating out',
    limit: 350,
    spent: [356, 389, 346, 378, 399, 393, 410, 392, 335, 369, 365, 428],
  },
  {
    id: 'bills',
    name: 'Bills',
    limit: 380,
    spent: [470, 428, 379, 341, 297, 310, 335, 336, 300, 332, 401, 391],
  },
  {
    id: 'else',
    name: 'Everything else',
    limit: 300,
    spent: [241, 291, 234, 298, 264, 289, 240, 280, 306, 264, 261, 512],
  },
  {
    id: 'health',
    name: 'Health',
    limit: 250,
    spent: [149, 259, 324, 169, 282, 221, 119, 143, 355, 376, 245, 118],
  },
];
/** The year the lines above are of. */
export const SPENT_YEAR = 2026;

/** What the household was worth at the start of each month, to this one. */
export const WORTH_FROM = 2025;
export const WORTH = [
  140_500, 148_900, 150_600, 152_700, 158_900, 161_300, 158_800, 161_000,
  168_000, 171_300, 173_200, 181_200, 189_700, 191_200, 192_000, 197_400,
  200_200, 198_000, 200_200, 208_000, 212_400, 214_500, 221_800, 230_100,
  227_600,
];

/** What's decided: a version of the plan holds one of these. */
export interface Choices {
  /** Put away for later life each month. */
  save: number;
  /** The age work stops at. */
  stopAt: number;
  /** Spent each month once it has. */
  spend: number;
  /** Put in the house fund each month. */
  house: number;
  /** Put in the college fund each month. */
  college: number;
  /** The average return on investments, in percent a year after prices rise. */
  returns: number;
}

/** What went into each fund in a usual month, as the demo opens. */
export const PUT_AWAY = [
  { name: 'Later life', amount: 1_100 },
  { name: 'House', amount: 600 },
  { name: 'College', amount: 200 },
  { name: 'Cash', amount: TO_CASH },
] as const;

/** What every version shares: what's aimed for, and what has to be guessed. */
export interface Givens {
  /** What the deposit on the house comes to. */
  deposit: number;
  /** A year of college. */
  tuition: number;
  /** Paid on the debts each month over what they ask for, the dearest first. */
  extra: number;
  /** Whether a debt that's gone hands its payment to the next dearest. */
  dearestFirst: boolean;
  /** How far a year's return swings, in percent. */
  swing: number;
  /** The average return and the swing of the house and the college funds. */
  calmReturns: number;
  calmSwing: number;
  /** A month, and the age it starts at. */
  pension: number;
  pensionAt: number;
  /** The age the money has to last to. */
  lastTo: number;
}

export const FIRST_CHOICES: Choices = {
  save: PUT_AWAY[0].amount,
  stopAt: 63,
  spend: 5_600,
  house: PUT_AWAY[1].amount,
  college: PUT_AWAY[2].amount,
  returns: 4,
};

export const FIRST_GIVENS: Givens = {
  deposit: 70_000,
  tuition: 12_000,
  extra: 0,
  dearestFirst: false,
  swing: 12,
  calmReturns: 1,
  calmSwing: 3,
  pension: 2_300,
  pensionAt: 67,
  lastTo: 95,
};

/** What each may be, in a form and in what's read back from the browser. */
export const RANGES: Record<
  keyof Choices | Exclude<keyof Givens, 'dearestFirst'>,
  { min: number; max: number; step: number }
> = {
  save: { min: 0, max: 3_000, step: 50 },
  stopAt: { min: 55, max: 75, step: 1 },
  spend: { min: 3_000, max: 9_000, step: 100 },
  house: { min: 0, max: 2_000, step: 50 },
  deposit: { min: 45_000, max: 200_000, step: 1_000 },
  college: { min: 0, max: 800, step: 25 },
  returns: { min: 0, max: 8, step: 0.5 },
  extra: { min: 0, max: 500, step: 25 },
  swing: { min: 0, max: 25, step: 1 },
  calmReturns: { min: 0, max: 5, step: 0.5 },
  calmSwing: { min: 0, max: 10, step: 1 },
  pension: { min: 0, max: 6_000, step: 100 },
  pensionAt: { min: 60, max: 75, step: 1 },
  tuition: { min: 1_000, max: 60_000, step: 1_000 },
  lastTo: { min: 80, max: 100, step: 1 },
};

/** One way the plan could go, kept under a name. */
export interface Version {
  id: string;
  name: string;
  choices: Choices;
}

/** The versions the demo opens with. The first is the plan in use. */
export const FIRST_VERSIONS: readonly Version[] = [
  { id: 'plan', name: 'The plan', choices: FIRST_CHOICES },
  {
    id: 'early',
    name: 'Out early',
    choices: { ...FIRST_CHOICES, stopAt: 60, save: 1_600 },
  },
  {
    id: 'lean',
    name: 'A leaner life',
    choices: { ...FIRST_CHOICES, spend: 4_900 },
  },
];
