import type { Team } from './people';

export type NewsArt = 'building-site' | 'fair-tent' | 'creek-grove';

export interface Reply {
  id: string;
  who: string;
  text: string;
}

export interface Post {
  id: string;
  title: string;
  /** One line under the headline. */
  dek: string;
  /** In the few marks the editor writes: `**bold**`, `_italic_`, `- ` lists. */
  body: string;
  who: string;
  when: string;
  /** The teams it went to, or nobody named for everyone. */
  teams: Team[];
  art?: NewsArt;
  /** Whether it asks people to say they've read it. */
  asksRead?: boolean;
  /** Left out where it takes no replies. */
  replies?: Reply[];
}

export const NEWS: Post[] = [
  {
    id: 'kiln-hall',
    title: 'The new kiln hall has walls. Come and see it Friday',
    dek: 'Dashiell Pook is taking groups of ten round the site from nine. Boots are by the front door.',
    body: 'The roof goes on in August and the first kiln goes in after that, if the crane behaves. Until then it’s the best view in town.\n\nTours run on the hour from nine until three. There’s no need to book, but the tenth person is the last one in.\n\n- Flat shoes, or borrow a pair of boots\n- Hard hats are on the pegs\n- No dogs, **not even Biscuit**',
    who: 'dashiell-pook',
    when: 'Yesterday',
    teams: [],
    art: 'building-site',
    replies: [
      {
        id: 'k1',
        who: 'ottoline-grieve',
        text: 'Where does the test kiln go? I have opinions.',
      },
      { id: 'k2', who: 'marnie-stroud', text: 'I’ll be on the ten o’clock.' },
    ],
  },
  {
    id: 'summer-party',
    title: 'Summer party: July 3, in the yard',
    dek: 'Bring whoever you like.',
    body: 'Food from three, music from six, and the tile-smashing stall is back by request.\n\nIf you can lend a gazebo, a guitar or a hand with the washing up, tell Sinead.',
    who: 'sinead-kilbourn',
    when: 'Friday',
    teams: [],
    art: 'fair-tent',
    replies: [
      { id: 'p1', who: 'esme-quarrie', text: 'I can letter the signs.' },
    ],
  },
  {
    id: 'creek-clean',
    title: 'Saturday’s creek clean needs six more',
    dek: 'Lunch is on us.',
    body: 'We meet at the yard gate at nine and we’re done by one. Gloves, bags and waders are in the van, and so is lunch.\n\nLast year we found a bicycle, a kettle and somebody’s wedding shoe.',
    who: 'wilf-tansley',
    when: 'Thursday',
    teams: [],
    art: 'creek-grove',
    replies: [],
  },
  {
    id: 'studio-printer',
    title: 'The Studio printer is resting',
    dek: 'Use the one in the Office until the new drum comes.',
    body: 'It printed 41,000 pages and then it printed one very long black one. The drum should be here by the end of the week.',
    who: 'teun-bakkerby',
    when: 'June 2',
    teams: ['Studio'],
  },
  {
    id: 'celadon-range',
    title: 'The Celadon range has its first big order',
    dek: 'Four thousand tiles for a swimming pool.',
    body: 'Noor’s team shook hands on it on Tuesday. Firing starts in the second week of July, and Marnie has the plan.\n\n_Thank you_ to everyone who glazed a sample twice because the first one was nearly right.',
    who: 'noor-hadley',
    when: 'May 26',
    teams: [],
    replies: [],
  },
];
