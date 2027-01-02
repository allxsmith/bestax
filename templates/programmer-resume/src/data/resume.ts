/**
 * The whole resume. Change the words here and every view of it follows: the
 * paper, the manual page, the log, the JSON and what prints.
 *
 * `for` says who a line is for, and a reader who asks for somebody else
 * doesn't get it. `spare` marks what goes first when it has to fit on a page.
 */

/** Who it can be printed for, besides everyone. Name your own, a word each. */
export const READERS = ['platform', 'tools'] as const;

export type Reader = (typeof READERS)[number];
/** A reader, or everyone, who gets every line. */
export type Who = 'everyone' | Reader;
/** A year, or the present. */
export type Year = number | 'now';

interface Cut {
  for: Reader[];
  spare?: boolean;
}

export interface Line extends Cut {
  say: string;
  /** Its name among the options of the manual page. Without one it stays out. */
  flag?: string;
}

export interface Job {
  at: string;
  role: string;
  /** What the log calls the role, if it should be another name. */
  log?: string;
  from: number;
  to: Year;
  lines: Line[];
}

export interface Project extends Cut {
  name: string;
  does: string;
  /** The same in a few words, for the log. */
  log: string;
  in: string;
  since: number;
  /** Where its code is. Without one, its name leads to it in the log. */
  url?: string;
}

export interface Language {
  name: string;
  from: number;
  to: Year;
  /** Colored in, as one of the languages of most days now. */
  mostDays?: boolean;
  /**
   * A few words beside the bar, on the side with more room. A bar that takes
   * nearly the whole width has room on neither, so there only a screen reader
   * says it.
   */
  note?: string;
}

export interface Talk extends Cut {
  title: string;
  at: string;
  year: number;
}

export interface Resume {
  name: string;
  role: Record<Who, string>;
  email: string;
  site: string;
  place: string;
  /** In a few words, for the manual page. */
  tagline: string;
  about: Record<Who, string>;
  work: Job[];
  projects: Project[];
  languages: Language[];
  school: { at: string; what: string; from: number; to: number }[];
  talks: Talk[];
  bugs: string;
  first: { what: string; year: number };
}

/** The year "now" is, which the language bars run up to. */
export const NOW = 2027;

/** The line under the paper. Take it out, or write your own. */
export const NOTICE: string | undefined =
  'A demo. Imre, his employers and his projects are made up.';

/** What the page opens on. */
export const OPENS: { who: Who; pages: 1 | 2 } = { who: 'platform', pages: 1 };

export const RESUME: Resume = {
  name: 'Imre Castellow',
  role: {
    everyone: 'Platform engineer',
    platform: 'Platform engineer',
    tools: 'Tools engineer',
  },
  email: 'imre@castellow.example',
  site: 'castellow.example',
  place: 'Tarn Hollow, or a train',
  tagline: 'keeps other people’s software standing up',
  about: {
    everyone:
      'Twelve years of keeping other people’s software standing up. I like small tools, short runbooks and deleting things.',
    platform:
      'I make builds quick, deploys dull and nights quiet. Twelve years in, still on the on-call rota by choice.',
    tools:
      'I write the small tools engineers leave open all day. Twelve years in, three of them still in use without me.',
  },
  work: [
    {
      at: 'Ferrowby Freight',
      role: 'Staff engineer, platform',
      from: 2022,
      to: 'now',
      lines: [
        {
          say: 'Moved 140 services onto one build. A typical build went from 19 minutes to 4.',
          for: ['platform', 'tools'],
          flag: 'build',
        },
        {
          say: 'Cut night pages from 31 a month to 3, mostly by deleting alerts.',
          for: ['platform'],
          flag: 'on-call',
        },
        {
          say: 'Wrote the deploy tool 60 engineers use every day.',
          for: ['platform', 'tools'],
        },
        {
          say: 'Run the on-call rota, and still take a week of it.',
          for: ['platform'],
        },
      ],
    },
    {
      at: 'Ostrel Weather',
      role: 'Senior engineer',
      from: 2018,
      to: 2022,
      lines: [
        {
          say: 'Kept 2 million readings a day flowing through two data center moves.',
          for: ['platform'],
        },
        {
          say: 'Rewrote the rain map’s tile server in Rust. Same machines, nine times the traffic.',
          for: ['platform', 'tools'],
          flag: 'tiles',
        },
        {
          say: 'Mentored five engineers. Three of them lead teams now.',
          for: ['tools'],
          flag: 'mentor',
        },
      ],
    },
    {
      at: 'Thistlebarrow Libraries',
      role: 'Engineer',
      log: 'first engineer',
      from: 2015,
      to: 2018,
      lines: [
        {
          say: 'Replaced an overdue-book job that took all night. It takes six minutes.',
          for: ['platform', 'tools'],
        },
        {
          say: 'First engineer they hired. Left behind a team of four and a runbook.',
          for: ['platform'],
        },
      ],
    },
  ],
  projects: [
    {
      name: 'hedgediff',
      does: 'Compares two JSON files by what they mean, not line by line.',
      log: 'compare JSON by meaning',
      in: 'Rust',
      since: 2020,
      for: ['platform', 'tools'],
    },
    {
      name: 'mothlight',
      does: 'Finds the one test that leaks into the others.',
      log: 'find the test that leaks',
      in: 'Go',
      since: 2021,
      for: ['platform', 'tools'],
    },
    {
      name: 'sporelog',
      does: 'A log viewer that never needs a mouse.',
      log: 'read a log without a mouse',
      in: 'Go',
      since: 2019,
      for: ['tools'],
    },
  ],
  languages: [
    { name: 'Python', from: 2012, to: 'now' },
    { name: 'SQL', from: 2015, to: 'now' },
    { name: 'TypeScript', from: 2016, to: 'now' },
    { name: 'Go', from: 2018, to: 'now', mostDays: true },
    { name: 'Rust', from: 2020, to: 'now', mostDays: true },
    { name: 'PHP', from: 2012, to: 2016, note: 'if you ask nicely' },
  ],
  school: [
    { at: 'Ansdale College', what: 'BSc Computing', from: 2012, to: 2015 },
  ],
  talks: [
    {
      title: 'Delete the alert',
      at: 'Lowbridge Systems Day',
      year: 2026,
      for: ['platform'],
      spare: true,
    },
    {
      title: 'Runbooks for the tired',
      at: 'Lowbridge Systems Day',
      year: 2023,
      for: ['platform'],
      spare: true,
    },
  ],
  bugs: 'Will rename your variables. Needs coffee before 9.',
  first: {
    what: 'First program. It printed “hello” until unplugged',
    year: 2004,
  },
};
