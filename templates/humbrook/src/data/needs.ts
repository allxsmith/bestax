// What waits on the visitor as the day starts: the questions and the decisions
// in the messages that are theirs to answer, and what whoever asked says back.
// A real app would have these marked as they're written, or found on its
// server.
import type { EarlierMessage, TeamTopic } from '../blocks/scripted-team';
import { directId } from './direct';
import { corrow } from './earlier';

export interface Need {
  kind: 'Question' | 'Decision';
  /** The message that asks. */
  message: string;
  /** What others have said to it, in a few words. */
  said?: string;
  /** When it's needed: "by Thursday". */
  by?: string;
  /**
   * What answers it when it's written straight to whoever asked, rather than
   * as a reply. Anything else written to them is about something else.
   */
  answers?: RegExp;
  /** Answers ready to send: what the button says, and what it writes. */
  choices: { label: string; says: string }[];
}

/** The soonest needed comes first. */
export const NEEDS: Need[] = [
  {
    kind: 'Question',
    message: 'teal-sample',
    by: 'before 4:00 PM, for the light',
    choices: [
      { label: 'On my way', says: 'On my way. Hold it by the window for me.' },
      { label: 'After three', says: 'I’ll come after three, if that suits.' },
    ],
  },
  {
    kind: 'Decision',
    message: 'pack-front',
    said: 'Greer says empty. Perrin says full.',
    by: 'by 5:00 PM today',
    choices: [
      {
        label: 'Rack full',
        says: 'The rack full, with crates. Show what it’s for.',
      },
      { label: 'Rack empty', says: 'Empty. I want them to see the frame.' },
    ],
  },
  {
    kind: 'Decision',
    message: 'joss-crate-side',
    answers: /\b(?:long|short)\b.*\bside\b/i,
    by: 'by tomorrow',
    choices: [
      { label: 'Long side', says: 'The long side, please.' },
      { label: 'Short side', says: 'The short side, please.' },
    ],
  },
  {
    kind: 'Decision',
    message: 'customer-names',
    said: 'Joss says yes.',
    by: 'by Thursday',
    choices: [
      { label: 'Add their names', says: 'Add their names. I’ll make room.' },
      {
        label: 'Just the number',
        says: 'Just the number. The label’s full as it is.',
      },
    ],
  },
  {
    kind: 'Question',
    message: 'masking-tape',
    choices: [
      { label: 'It’s right', says: 'It’s right where it is.' },
      {
        label: 'A bit low',
        says: 'The badge sits a bit low. Take it up a little.',
      },
    ],
  },
];

/** The messages behind the needs that the team's own script doesn't have. */
export const ASKED: EarlierMessage[] = [
  {
    id: 'pack-front',
    channel: 'dealers',
    who: 'edda',
    at: corrow(12, 10, 20),
    text: '@Casey Miller the front of the dealer pack: the rack full of crates, or empty, so they see the frame?',
  },
  {
    id: 'pack-front-1',
    channel: 'dealers',
    thread: 'pack-front',
    who: 'greer',
    at: corrow(12, 10, 31),
    text: 'Empty. It took me two months to bend that frame.',
  },
  {
    id: 'pack-front-2',
    channel: 'dealers',
    thread: 'pack-front',
    who: 'perrin',
    at: corrow(12, 10, 44),
    text: 'Full. Nobody buys a cargo bike to carry nothing.',
  },
  {
    id: 'joss-crate-side',
    channel: directId('joss'),
    who: 'joss',
    at: corrow(12, 11, 40),
    text: 'Crates are here. Does the label go on the long side or the short one?',
  },
  {
    id: 'customer-names',
    channel: 'orders',
    who: 'perrin',
    at: corrow(12, 12, 2),
    text: '@Casey Miller the first fourteen customers could have their name by the frame number. It’s your label, so you say.',
  },
  {
    id: 'customer-names-1',
    channel: 'orders',
    thread: 'customer-names',
    who: 'joss',
    at: corrow(12, 12, 4),
    text: 'Yes. I’d want mine on there.',
  },
];

/**
 * What whoever asked says once they have their answer, by the channel. Each
 * hears only the replies to what was asked, so the same words in the channel
 * are about something else.
 */
export const ASKED_TOPICS: Record<string, TeamTopic[]> = {
  haywain: [
    {
      thread: 'teal-sample',
      hears: ['way', 'window', 'hold'],
      says: [{ who: 'mabry', text: 'Good. Mind the wet panel by the door.' }],
    },
    {
      thread: 'teal-sample',
      hears: ['after', 'three', 'suits'],
      says: [{ who: 'mabry', text: 'Three is fine. The light holds to four.' }],
    },
  ],
  dealers: [
    {
      thread: 'pack-front',
      hears: ['full', 'crates'],
      says: [
        {
          who: 'edda',
          text: 'Full it is. I’ll ask Joss for crates that match the teal.',
          react: { who: 'perrin', emoji: '🎉' },
        },
      ],
    },
    {
      thread: 'pack-front',
      hears: ['empty', 'frame', 'see'],
      says: [
        {
          who: 'edda',
          text: 'Empty it is. Greer will be unbearable about it.',
          react: { who: 'greer', emoji: '👏' },
        },
      ],
    },
  ],
  [directId('joss')]: [
    {
      thread: 'joss-crate-side',
      hears: ['long'],
      says: [{ who: 'joss', text: 'Long side. I’ll mark them all now.' }],
    },
    {
      thread: 'joss-crate-side',
      hears: ['short'],
      says: [{ who: 'joss', text: 'Short side. Easier to read on a shelf.' }],
    },
    // The same, for what is written straight to him.
    {
      hears: ['side'],
      says: [{ who: 'joss', text: 'That side it is. I’ll mark them all now.' }],
    },
  ],
  orders: [
    {
      thread: 'customer-names',
      hears: ['names', 'add'],
      says: [
        {
          who: 'perrin',
          text: 'They’ll frame it. I’ll ask all fourteen how they spell it.',
          react: { who: 'joss', emoji: '💛' },
        },
      ],
    },
    {
      thread: 'customer-names',
      hears: ['just', 'number'],
      says: [
        {
          who: 'perrin',
          text: 'Just the number. I’ll write their names in the card instead.',
        },
      ],
    },
  ],
  paint: [
    {
      thread: 'masking-tape',
      hears: ['right', 'leave', 'fine'],
      says: [
        { who: 'mabry', text: 'Then the tape stays, and I spray at two.' },
      ],
    },
  ],
};
