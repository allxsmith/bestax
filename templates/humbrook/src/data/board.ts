// The noticeboard: pictures and news for the whole team. To the scripted team
// it's a channel like any other, whose every post is answered in its own
// replies, but it isn't one of the channels in the list.
import type {
  EarlierMessage,
  TeamBeat,
  TeamReplies,
} from '../blocks/scripted-team';
import { corrow } from './earlier';

/** The id of the channel that holds the noticeboard's posts. */
export const BOARD = 'board';

export const BOARD_POSTS: EarlierMessage[] = [
  {
    id: 'board-vans',
    channel: BOARD,
    who: 'joss',
    at: corrow(5, 11, 15),
    text: 'Van two passed its inspection. It has a new left mirror and the same old radio.',
    reactions: [{ emoji: '🚚', who: ['yusra', 'perrin'] }],
  },
  {
    id: 'board-shed',
    channel: BOARD,
    who: 'ludo',
    at: corrow(8, 13, 10),
    text: 'The shed has lights. I can find my own screwdrivers.',
    attachments: [
      {
        kind: 'picture',
        picture: 'shed-lights',
        alt: 'A garden shed in the evening, its workbench lit by new lamps',
      },
    ],
    reactions: [{ emoji: '💡', who: ['yusra', 'perrin', 'greer', 'casey'] }],
  },
  {
    id: 'board-shed-1',
    channel: BOARD,
    thread: 'board-shed',
    who: 'perrin',
    at: corrow(8, 13, 32),
    text: 'So that’s where my tape measure went. Top shelf, left.',
  },
  {
    id: 'board-cake',
    channel: BOARD,
    who: 'yusra',
    at: corrow(11, 10, 0),
    text: 'Both workshops stop at three on launch day, Friday, January 22. There’s cake at each end.',
    reactions: [
      {
        emoji: '🎂',
        who: ['greer', 'mabry', 'joss', 'ludo', 'edda', 'perrin'],
      },
    ],
  },
  {
    id: 'board-cake-1',
    channel: BOARD,
    thread: 'board-cake',
    who: 'joss',
    at: corrow(11, 10, 12),
    text: 'The last van leaves at two that day, then.',
  },
  {
    id: 'board-number-one',
    channel: BOARD,
    who: 'greer',
    at: corrow(12, 11, 20),
    text: 'Haywain number one is on the stand in Corrow. Come and lift the back wheel before it’s painted.',
    attachments: [
      {
        kind: 'picture',
        picture: 'haywain-frame',
        alt: 'The first Haywain on its stand in Corrow, still gray, with the long rack',
      },
    ],
    reactions: [
      { emoji: '🎉', who: ['perrin', 'ludo', 'mabry', 'yusra'] },
      { emoji: '🔧', who: ['joss', 'ludo'] },
    ],
  },
  {
    id: 'board-number-one-1',
    channel: BOARD,
    thread: 'board-number-one',
    who: 'mabry',
    at: corrow(12, 11, 26),
    text: 'It goes teal on Thursday. Say goodbye to the gray.',
  },
];

/** What turns up under the posts during a visit. */
export const BOARD_BEATS: TeamBeat[] = [
  {
    kind: 'post',
    at: 14,
    id: 'board-number-one-2',
    channel: BOARD,
    thread: 'board-number-one',
    who: 'edda',
    text: 'Can I show this one to the dealers?',
  },
  {
    kind: 'post',
    at: 41,
    id: 'board-number-one-3',
    channel: BOARD,
    thread: 'board-number-one',
    who: 'greer',
    text: 'After Friday, yes. Let them wait for it.',
  },
  {
    kind: 'react',
    at: 46,
    message: 'board-number-one-3',
    who: 'edda',
    emoji: '👍',
  },
  {
    kind: 'post',
    at: 262,
    id: 'board-cake-2',
    channel: BOARD,
    thread: 'board-cake',
    who: 'ludo',
    text: 'Which end has the bigger cake? I can travel.',
  },
];

export const BOARD_REPLIES: TeamReplies = {
  inReplies: true,
  topics: [
    {
      hears: ['label*', 'pack', 'page*', 'draw*', 'sketch*'],
      says: [
        {
          who: 'edda',
          text: 'That’s the one the dealers will keep. Can you bring a printed one on Thursday?',
          react: { who: 'yusra', emoji: '👏' },
        },
        {
          who: 'perrin',
          text: 'I’d buy the bike for that alone.',
        },
      ],
    },
    {
      hears: ['cake*', 'lunch', 'party', 'biscuit*', 'birthday*'],
      says: [
        {
          who: 'joss',
          text: 'I’ll be there early, to check that it’s safe to eat.',
          react: { who: 'mabry', emoji: '🍰' },
        },
      ],
    },
    {
      hears: ['bike*', 'haywain*', 'frame*', 'rack*', 'wheel*', 'paint*'],
      says: [
        {
          who: 'greer',
          text: 'She’s a good one. Print that for the wall by the jig.',
          react: { who: 'ludo', emoji: '🚲' },
        },
      ],
    },
    {
      hears: ['thank*', 'thanks', 'well', 'great'],
      says: [
        {
          who: 'yusra',
          text: 'Seconded, from the meeting room.',
          react: { who: 'perrin', emoji: '💛' },
        },
      ],
    },
  ],
  asked: [
    { who: 'yusra', text: 'I’ll ask round this end and answer here.' },
    { who: 'greer', text: 'Yes from Corrow, I think. I’ll ask at lunch.' },
  ],
  told: [
    {
      who: 'mabry',
      text: 'I’ve printed this one for the board by the kettle too.',
      react: { who: 'greer', emoji: '👍' },
    },
    { who: 'perrin', text: 'Read out loud in the kitchen. It went down well.' },
    { who: 'joss', text: 'Seen in the van bay. Good news.' },
  ],
};
