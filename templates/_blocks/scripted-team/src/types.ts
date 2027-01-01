/**
 * What a team's script says, and what a page reads from it. A script is plain
 * data: the people, the channels, what was said before the visit, what happens
 * during it, how each channel answers a visitor, and one call. Times in a
 * script are seconds from the visit's start, or from the call's opening where
 * they say so. Times a page reads are milliseconds since the epoch.
 */

/** Which mark a person's avatar carries. */
export type PresenceState = 'here' | 'call' | 'quiet' | 'away';

/** Someone on the team, or a visitor. */
export interface TeamPerson {
  id: string;
  name: string;
  /** What the team calls them: "Greer is typing". */
  first: string;
  role: string;
  /** The id of the place they work in, whose clock they keep. A guest has none. */
  place?: string;
  /** Their own room, which picks the drawing behind them. */
  room?: string;
  /** What they're doing as the visit starts, when they're in no call. */
  state: PresenceState;
  now: string;
  /** Seconds they take before they start on an answer, beyond the usual. */
  slow?: number;
  /** A visitor from outside, on the page only while a window of theirs is open. */
  isGuest?: boolean;
}

/** One of the team's places, with its own clock. */
export interface TeamPlace {
  id: string;
  name: string;
  timeZone: string;
}

export interface TeamChannel {
  id: string;
  name: string;
  /** A Font Awesome icon's name. */
  icon: string;
  /** One line under the name. */
  about: string;
  /** The ids of the people in it. */
  members: string[];
}

/** A channel a visitor made, and when, in milliseconds into the visit. */
export interface MadeChannel extends TeamChannel {
  at: number;
  /** The window it was made in. */
  by: string;
}

/** Something sent with a message, for the feed to draw. */
export type TeamAttachment =
  | { kind: 'file'; name: string; size: number }
  | { kind: 'picture'; picture: string; alt: string }
  | { kind: 'code'; name: string; language: string; code: string };

export interface TeamReaction {
  emoji: string;
  /** The ids of the people who chose it, first to last. */
  who: string[];
}

/** A message someone typed, as a page shows it. */
export interface TeamMessage {
  id: string;
  channel: string;
  /** The id of the person who wrote it. */
  who: string;
  /** When it was posted, in milliseconds since the epoch. */
  at: number;
  /** The words, in markdown. */
  text: string;
  attachments?: TeamAttachment[];
  reactions: TeamReaction[];
  /** The message whose thread this one is in. Left out, it's in the channel. */
  thread?: string;
  /** The spoken line it answers, by the line's id. */
  quotes?: string;
  /** Whether it was typed in the call's channel while the call was live. */
  duringCall?: boolean;
  /** Whether its writer has changed the words since. */
  isEdited?: boolean;
}

/** A message from before the visit, which is there as it starts. */
export interface EarlierMessage {
  id: string;
  channel: string;
  who: string;
  at: number;
  text: string;
  attachments?: TeamAttachment[];
  reactions?: TeamReaction[];
  thread?: string;
  quotes?: string;
}

/** Something that happens during the visit, `at` seconds in. */
export type TeamBeat =
  | {
      kind: 'post';
      at: number;
      id: string;
      channel: string;
      who: string;
      text: string;
      /** Seconds they're seen typing it. */
      typing?: number;
      thread?: string;
      quotes?: string;
    }
  | { kind: 'react'; at: number; message: string; who: string; emoji: string }
  | {
      kind: 'presence';
      at: number;
      who: string;
      state: PresenceState;
      now: string;
    };

/** What one person says back. */
export interface TeamAnswer {
  who: string;
  text: string;
  /** Someone who reacts to it a moment later. */
  react?: { who: string; emoji: string };
}

/** How a channel answers a post that mentions something it knows. */
export interface TeamTopic {
  /**
   * The words it listens for, in lower case. A `*` at the end takes any
   * ending, so `paint*` hears "painting" too.
   */
  hears: string[];
  /** What it says: the first the first time, and the next one after that. */
  says: TeamAnswer[];
}

export interface TeamReplies {
  topics: TeamTopic[];
  /** For a question none of the topics hears. */
  asked: TeamAnswer[];
  /** For anything else. */
  told: TeamAnswer[];
}

/** One line someone says in the call, in seconds from the call's opening. */
export interface SpokenLine {
  id: string;
  who: string;
  from: number;
  to: number;
  text: string;
  /** How loud the voice is, from 0 to 1. Left out, it's 1. */
  loud?: number;
}

/** How someone is in the call. */
export type CallPart = 'talking' | 'listening' | 'reading';

/** Someone's place in the call, from `at` seconds in until they change it. */
export interface CallMove {
  at: number;
  who: string;
  /** Left out, they leave. */
  part?: CallPart;
}

/** A call written in advance. Every time in it is in seconds from its opening. */
export interface CallScript {
  id: string;
  /** The reason it was opened with, "Label proof". */
  title: string;
  /** How long it said it would take, in minutes. */
  minutes: number;
  channel: string;
  openedBy: string;
  /** When it opened, in milliseconds since the epoch. */
  openedAt: number;
  /** When it ends. */
  ends: number;
  lines: SpokenLine[];
  moves: CallMove[];
  shares: { who: string; what: string; from: number; to: number }[];
  hands: { who: string; from: number; to: number }[];
  /** While someone's connection carries their voice and not their picture. */
  soundOnly: { who: string; from: number; to: number }[];
}

export interface TeamScript {
  /** Names the visit's channel between windows and its saved pause. */
  id: string;
  /** The team's name. */
  name: string;
  /** The moment every visit starts at, in milliseconds since the epoch. */
  start: number;
  places: TeamPlace[];
  people: TeamPerson[];
  channels: TeamChannel[];
  earlier: EarlierMessage[];
  beats: TeamBeat[];
  /** How each channel answers, by the channel's id. */
  replies: Record<string, TeamReplies>;
  /**
   * How each person answers in a channel a visitor makes, by the person's id.
   * Left out, nobody answers there.
   */
  anywhere?: Record<string, Pick<TeamReplies, 'asked' | 'told'>>;
  call: CallScript;
}

/** Someone as a page shows them now. */
export interface TeamPresence extends TeamPerson {
  /** How they're in the call, while they're in it. */
  callPart?: CallPart;
}

/** Someone with a hand up. */
export interface RaisedHand {
  who: string;
  /** When it went up, in milliseconds since the epoch. */
  at: number;
}

/** What a page shows, apart from the call and the time of day. */
export interface TeamView {
  isPaused: boolean;
  /** Whether other windows of this browser can share the visit. */
  isShared: boolean;
  /** The script's channels, then those visitors made, in the order they came. */
  channels: TeamChannel[];
  /** Every message so far, thread replies included, oldest first. */
  messages: TeamMessage[];
  /** Who is typing in which channel. Someone writing in a thread isn't listed. */
  typing: { who: string; channel: string }[];
  /** The team, and a guest while a window of theirs is open. */
  people: TeamPresence[];
}

/** Someone in the call, as a page shows them now. */
export interface CallPerson {
  who: string;
  part: CallPart;
  /** Whether only their voice is getting through. */
  isSoundOnly: boolean;
}

/** A line as far as it has been said. */
export interface HeardLine extends SpokenLine {
  /** The words said so far, which is all of them once the line is over. */
  heard: string;
  isOver: boolean;
}

/** The call at one moment. */
export interface CallNow {
  isLive: boolean;
  /** Whole seconds since it opened, up to its end. */
  seconds: number;
  /** The lines so far, oldest first. */
  lines: HeardLine[];
  /** Who is speaking, with how loud they are this instant, from 0 to 1. */
  speaking?: { who: string; line: string; level: number };
  sharing?: { who: string; what: string };
  hands: RaisedHand[];
  people: CallPerson[];
  /** How many are in it each way, counted from `people`. */
  counts: Record<CallPart, number>;
}
