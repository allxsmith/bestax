/** What the feed draws, as plain data. Every time is in milliseconds since the epoch. */
import type { ReactNode } from 'react';

export interface FeedPerson {
  id: string;
  name: string;
  /** What the team calls them: "Greer is typing". */
  first: string;
  /** Under their name in the picker for people, such as "Frames, Corrow". */
  about?: string;
  /** Their picture. Left out, it's their initials. */
  picture?: ReactNode;
}

export type FeedAttachment =
  | { kind: 'file'; name: string; size: number }
  | { kind: 'picture'; picture: string; alt: string }
  | { kind: 'code'; name: string; language: string; code: string };

export interface FeedMessage {
  id: string;
  /** The id of the person who wrote it. */
  who: string;
  at: number;
  /** The words, in markdown. `@` and a person's name mentions them. */
  text: string;
  attachments?: FeedAttachment[];
  reactions?: { emoji: string; who: string[] }[];
  /** The message whose replies this one is in. Left out, it's in the channel. */
  thread?: string;
  /** The spoken line it answers, by the line's id. */
  quotes?: string;
  /** The id of the call it was typed in, where two ran at once. @defaultValue the last one open then */
  call?: string;
  /** Whether its words were changed after it was sent. */
  isEdited?: boolean;
}

/** What someone said in the call. */
export interface FeedLine {
  id: string;
  who: string;
  /** Seconds after the call opened. */
  from: number;
  /** All of it. */
  text: string;
  /** The words so far, while they're still being said. */
  heard?: string;
  /** Whether it has all been said. @defaultValue true */
  isOver?: boolean;
}

export type CallPart = 'talking' | 'listening' | 'reading';

export interface FeedCall {
  /** Tells calls in one channel apart. */
  id?: string;
  /** What it's about: "Label proof". */
  title: string;
  /** How long it said it would take, in minutes. */
  minutes: number;
  /** The channel's name, whose people can read it. */
  channel: string;
  openedBy: string;
  openedAt: number;
  isLive: boolean;
  /** How long it has run, or ran. */
  seconds: number;
  /** Who is in it, and how. The numbers it shows are counted from these. */
  people: { who: string; part: CallPart }[];
  lines: FeedLine[];
  /** Whether only the people in it can read it, now or later. */
  isPrivate?: boolean;
  /**
   * Whether you can read it. If not, the feed says who is in it and for how
   * long, and nothing of what it's about or what is said. @defaultValue true
   */
  canRead?: boolean;
  /** Everyone who was in it, for a private call, whoever is in it now. */
  members?: string[];
  /** What was shown, and how many seconds in. */
  shares?: { id: string; who: string; what: string; from: number }[];
}
