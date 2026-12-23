/** The Bulma colors a program or a volunteer day takes. */
export type Tone = 'primary' | 'success' | 'warning' | 'info';

export type ProgramKey = 'street' | 'creek' | 'school' | 'keepers';

export interface Program {
  icon: string;
  tone: Tone;
  name: string;
  line: string;
  /** What a volunteer day of this program is called. */
  day: string;
  /** Its figures. The first is the one the home page shows. */
  stats: { value: string; label: string }[];
  how: string[];
  /** The way in: a button, and the page it opens. */
  action: { label: string; to: string };
  quote: { words: string; who: string };
}

/** One of the days neighbors plant on. */
export interface VolunteerDay {
  id: string;
  program: ProgramKey;
  title: string;
  /** Weeks from this one, and the weekday, Sunday as 0. */
  week: number;
  weekday: number;
  time: string;
  /** When it starts, `09:00`, and how long it runs, for the calendar file. */
  start: string;
  minutes: number;
  place: string;
  note: string;
  taken: number;
  cap: number;
}

export type Year = '2025' | '2026';

/** What a share of each dollar went to, and what that was made up of. */
export interface Spending {
  label: string;
  color: Tone;
  /** What the group's own share is the sum of. */
  parts: { label: string; share: number }[];
}

/** What a year came to, for the impact page. */
export interface YearReport {
  figures: { icon: string; value: string; label: string; change: string }[];
  /** What was spent, in millions of dollars. */
  spent: string;
  /** Shares of each dollar spent, and of each dollar given, out of 100. */
  spending: Spending[];
  income: { label: string; share: number }[];
}
