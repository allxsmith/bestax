// Casey's direct messages. To the scripted team each is a channel of two, and
// whoever is on the other end answers in their own voice.
import type { EarlierMessage, TeamReplies } from '../blocks/scripted-team';
import { corrow } from './earlier';

/** The id of the channel that holds the messages with one person. */
export const directId = (person: string) => `dm-${person}`;

/** Who a direct message's channel is with, or nothing for a channel. */
export const directWith = (channel: string) =>
  channel.startsWith('dm-') ? channel.slice(3) : undefined;

const message = (
  person: string,
  id: string,
  who: string,
  at: number,
  text: string,
  more: Partial<EarlierMessage> = {}
): EarlierMessage => ({
  id: `${person}-${id}`,
  channel: directId(person),
  who,
  at,
  text,
  ...more,
});

export const DIRECT: EarlierMessage[] = [
  message(
    'mabry',
    'tin',
    'mabry',
    corrow(12, 10, 15),
    'Is the teal still the teal? I’m about to open the big tin.'
  ),
  message(
    'mabry',
    'fourteen',
    'casey',
    corrow(12, 10, 18),
    'Still the teal. The one with 14 on the back.'
  ),
  message('mabry', 'it-is', 'mabry', corrow(12, 10, 19), 'Fourteen it is.', {
    reactions: [{ emoji: '🎨', who: ['casey'] }],
  }),
  message(
    'mabry',
    'dry',
    'mabry',
    corrow(12, 12, 56),
    'It’s dry! Bring your coat, the window’s open in here.'
  ),
  message(
    'greer',
    'drawing',
    'casey',
    corrow(8, 10, 40),
    'Could I draw the frame while it’s on the stand? For the dealer pack.'
  ),
  message(
    'greer',
    'morning',
    'greer',
    corrow(8, 10, 52),
    'Any morning before nine. The light’s good and nobody asks me anything.'
  ),
  message(
    'perrin',
    'proof',
    'perrin',
    corrow(11, 15, 45),
    'Label’s with the printer. They’ll send a proof overnight.',
    {
      attachments: [{ kind: 'file', name: 'label-as-sent.pdf', size: 640_000 }],
    }
  ),
  message(
    'perrin',
    'thanks',
    'casey',
    corrow(11, 15, 50),
    'Thank you. I’ll look at it with my coffee.'
  ),
  message(
    'yusra',
    'pages',
    'yusra',
    corrow(11, 12, 10),
    'How many pages is the dealer pack now?'
  ),
  message(
    'yusra',
    'four',
    'casey',
    corrow(11, 12, 14),
    'Four, and I’m trying for three.',
    { reactions: [{ emoji: '👏', who: ['yusra'] }] }
  ),
  message(
    'ludo',
    'socket',
    'ludo',
    corrow(7, 13, 5),
    'Can the drawing show the charging socket? People can never find it.'
  ),
  message(
    'ludo',
    'arrow',
    'casey',
    corrow(7, 13, 22),
    'Yes. I’ll put an arrow on it.'
  ),
  message(
    'joss',
    'crate',
    'joss',
    corrow(6, 12, 30),
    'How big is the label? I’m ordering crates.'
  ),
  message(
    'joss',
    'postcard',
    'casey',
    corrow(6, 12, 34),
    'A postcard, near enough.'
  ),
  message(
    'edda',
    'picture',
    'edda',
    corrow(11, 9, 20),
    'If you draw only one picture this week, make it the one with the rack full.'
  ),
];

const THANKED = ['thank*', 'thanks', 'great', 'lovely', 'perfect'];

export const DIRECT_REPLIES: Record<string, TeamReplies> = {
  [directId('mabry')]: {
    topics: [
      {
        hears: ['coming', 'come', 'see', 'look', 'way', 'four', 'when', 'coat'],
        says: [
          {
            who: 'mabry',
            text: 'Come now, while there’s sun on it. I’ll hold it up by the window.',
          },
        ],
      },
      {
        hears: ['teal', 'green*', 'blue*', 'color*', 'sample*'],
        says: [
          {
            who: 'mabry',
            text: 'I can go two drops bluer and still call it 14. Nobody will know but us.',
          },
        ],
      },
      {
        hears: THANKED,
        says: [{ who: 'mabry', text: 'Thank the tin. I only stirred it.' }],
      },
    ],
    asked: [
      { who: 'mabry', text: 'Ask me with the sample in your hand.' },
      { who: 'mabry', text: 'I’ll try it on a card first and tell you.' },
    ],
    told: [
      { who: 'mabry', text: 'Good. I’ll write that on the lid.' },
      { who: 'mabry', text: 'Right, gloves back on.' },
    ],
  },
  [directId('greer')]: {
    topics: [
      {
        hears: ['draw*', 'picture*', 'sketch*', 'stand', 'morning', 'tomorrow'],
        says: [
          {
            who: 'greer',
            text: 'It’s on the stand until tomorrow noon. Bring the big paper.',
          },
        ],
      },
      {
        hears: ['label*', 'proof', 'weight', 'type'],
        says: [
          {
            who: 'greer',
            text: 'I held it on the box at arm’s length. I can read the weight now.',
          },
        ],
      },
      {
        hears: THANKED,
        says: [{ who: 'greer', text: 'Any time. Mind the sandbags.' }],
      },
    ],
    asked: [
      { who: 'greer', text: 'Let me put the ruler on it and I’ll tell you.' },
      { who: 'greer', text: 'Probably. Come and see before you draw it.' },
    ],
    told: [
      { who: 'greer', text: 'Good. That’s one less thing on the board.' },
      { who: 'greer', text: 'Heard. I’ve got my hands full, but heard.' },
    ],
  },
  [directId('perrin')]: {
    topics: [
      {
        hears: ['label*', 'print*', 'proof', 'van', 'thursday'],
        says: [
          {
            who: 'perrin',
            text: 'They print tonight, and it’s on the van Thursday. I’ll send you a photo of the first one.',
          },
        ],
      },
      {
        hears: ['order*', 'haywain*', 'many', 'customer*'],
        says: [
          {
            who: 'perrin',
            text: 'Sixteen so far, and two of them asked who draws our labels.',
          },
        ],
      },
      {
        hears: THANKED,
        says: [{ who: 'perrin', text: 'My pleasure. Back to the order book.' }],
      },
    ],
    asked: [
      { who: 'perrin', text: 'I’ll ring them and ask. Give me an hour.' },
      { who: 'perrin', text: 'It’s in the order book somewhere. One moment.' },
    ],
    told: [
      { who: 'perrin', text: 'Noted, in pen.' },
      { who: 'perrin', text: 'Good to know. I’ll pass it to the printer.' },
    ],
  },
  [directId('yusra')]: {
    topics: [
      {
        hears: ['pack', 'page*', 'three', 'friday', 'noon', 'late'],
        says: [
          {
            who: 'yusra',
            text: 'Three pages would be lovely. Four is fine. Friday at noon isn’t moving, though.',
          },
        ],
      },
      {
        hears: ['help', 'busy', 'time', 'day'],
        says: [
          {
            who: 'yusra',
            text: 'Take Thursday morning for it. I’ll keep people away from your desk.',
          },
        ],
      },
      {
        hears: THANKED,
        says: [{ who: 'yusra', text: 'Thank you. It’s going to look good.' }],
      },
    ],
    asked: [
      {
        who: 'yusra',
        text: 'Let me check the list on the wall. I’ll tell you before three.',
      },
      { who: 'yusra', text: 'I think so. I’ll make sure of it today.' },
    ],
    told: [
      { who: 'yusra', text: 'Good, I’ll cross it off.' },
      { who: 'yusra', text: 'Thanks for telling me before I had to ask.' },
    ],
  },
  [directId('ludo')]: {
    topics: [
      {
        hears: ['socket', 'charg*', 'arrow*', 'batter*', 'drawing*'],
        says: [
          {
            who: 'ludo',
            text: 'Left side, a hand’s width under the rack. An arrow is perfect.',
          },
        ],
      },
      {
        hears: ['ride*', 'test*', 'bike', 'speed*'],
        says: [
          {
            who: 'ludo',
            text: 'It goes well. It stops better, which is the part I was after.',
          },
        ],
      },
      {
        hears: THANKED,
        says: [{ who: 'ludo', text: 'No trouble. Come and ride it sometime.' }],
      },
    ],
    asked: [
      { who: 'ludo', text: 'I’ll measure it and send you a number.' },
      {
        who: 'ludo',
        text: 'Yes, I think. Let me take the cover off and look.',
      },
    ],
    told: [
      { who: 'ludo', text: 'Good. I’ll put it on the wiring drawing too.' },
      { who: 'ludo', text: 'Understood. Soldering, back soon.' },
    ],
  },
  [directId('joss')]: {
    topics: [
      {
        hears: ['crate*', 'box*', 'label*', 'postcard', 'size'],
        says: [
          {
            who: 'joss',
            text: 'Crates came with a flat side for it. Tell me which way up.',
          },
        ],
      },
      {
        hears: ['van*', 'ship*', 'send', 'deliver*', 'thursday'],
        says: [
          {
            who: 'joss',
            text: 'Van goes at eight on Thursday, with or without you.',
          },
        ],
      },
      {
        hears: THANKED,
        says: [{ who: 'joss', text: 'Biscuits are an accepted thank you.' }],
      },
    ],
    asked: [
      { who: 'joss', text: 'I’ll count and tell you. I like counting.' },
      { who: 'joss', text: 'Ask me once this van’s shut.' },
    ],
    told: [
      { who: 'joss', text: 'Got it.' },
      { who: 'joss', text: 'Right. It’s on my hand in marker.' },
    ],
  },
  [directId('edda')]: {
    topics: [
      {
        hears: ['picture*', 'rack', 'draw*', 'photo*', 'full'],
        says: [
          {
            who: 'edda',
            text: 'Yes, that one. Put a dog in the rack if you can. It sells bikes.',
          },
        ],
      },
      {
        hears: ['dealer*', 'shop*', 'pack', 'price*'],
        says: [
          {
            who: 'edda',
            text: 'Eleven are in. The other three want to see the pack first.',
          },
        ],
      },
      {
        hears: THANKED,
        says: [{ who: 'edda', text: 'You’re welcome. We’re nearly in.' }],
      },
    ],
    asked: [
      { who: 'edda', text: 'I’ll ask the next shop I walk into.' },
      { who: 'edda', text: 'Good question. I’ll have signal again in a bit.' },
    ],
    told: [
      { who: 'edda', text: 'Perfect, I’ll tell them at three.' },
      { who: 'edda', text: 'Written on the back of my ticket.' },
    ],
  },
};
