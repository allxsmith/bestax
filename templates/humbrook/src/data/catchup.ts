// What Jot, the team's AI helper, says of each channel since the visitor last
// worked. Each note was written in advance, as the page says, and names the
// message it came from, so nobody has to take Jot's word for it.
import { directWith } from './direct';
import { corrow } from './earlier';

/** When the visitor left the evening before, which the notes start from. */
export const LEFT = corrow(11, 17, 0);

/** The channels Jot is kept out of. */
const UNREAD_BY_JOT = ['dealers'];

/**
 * Whether Jot reads a channel. The notes and what the page says of them both
 * go by this. It reads nobody's direct messages.
 */
export const jotReads = (channel: string) =>
  !directWith(channel) && !UNREAD_BY_JOT.includes(channel);

export interface CatchUp {
  channel: string;
  notes: { text: string; message: string }[];
}

export const CATCH_UPS: CatchUp[] = [
  {
    channel: 'haywain',
    notes: [
      {
        text: 'The first frame with the longer rack is out. It twists 4 mm, where the last one twisted 7.',
        message: 'first-frame',
      },
      {
        text: 'The lights run off the main battery now, so there’s one switch.',
        message: 'wiring',
      },
    ],
  },
  {
    channel: 'front-desk',
    notes: [
      {
        text: 'Two people from the city’s bike library come to Corrow at three.',
        message: 'desk-visitors',
      },
    ],
  },
  {
    channel: 'frames',
    notes: [{ text: 'The long jig is free until four.', message: 'jig-free' }],
  },
  {
    channel: 'wheels',
    notes: [
      {
        text: 'Forty rims came in, and two bent ones went back.',
        message: 'rims-in',
      },
    ],
  },
  {
    channel: 'orders',
    notes: [
      {
        text: 'Two more Haywains, both with the long rack.',
        message: 'morning-orders',
      },
    ],
  },
  {
    channel: 'tea-break',
    notes: [{ text: 'There were ginger biscuits.', message: 'biscuit-tin' }],
  },
];
