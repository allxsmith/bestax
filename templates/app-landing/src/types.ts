import type { ReactNode } from 'react';

/** The app's four tools, each with a screen of its own. */
export type ToolKey = 'reminders' | 'log' | 'light' | 'calendar';

/** The Bulma colors a tool's panel and a plant's dot take. */
export type Tone = 'success' | 'info' | 'warning' | 'link';

export interface Tool {
  key: ToolKey;
  icon: string;
  /** Its name in the tour, and a shorter one for a phone. */
  name: string;
  short: string;
  title: string;
  text: string;
  points: string[];
  /** What its screen shows, for a screen reader. */
  screen: string;
  tone: Tone;
}

/** A small feature: an icon, a name and a line. */
export interface Detail {
  icon: string;
  title: string;
  text: string;
}

export type TopicKey =
  'start' | 'reminders' | 'plants' | 'billing' | 'sharing' | 'fixes';

/** One of the help center's answers. */
export interface HelpAnswer {
  topic: TopicKey;
  question: string;
  answer: string;
  /** One of the few the page opens with. */
  isPopular?: boolean;
}

/** A section of the privacy policy. */
export interface PolicySection {
  id: string;
  title: string;
  body: ReactNode;
}
