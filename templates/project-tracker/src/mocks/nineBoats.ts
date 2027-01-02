import type { Board, Comment, Story, Thing } from '../board';

/**
 * Nine Boats, an exhibition at the Garrow Quay Museum, on the morning of
 * Monday, May 17, 2027. The museum, its boats and its people are made up.
 */

const YEAR = '2027-';

const thing = (
  n: number,
  title: string,
  days: number,
  who: string,
  area: string,
  due: string | null,
  more: Partial<Thing> = {}
): Thing => ({
  n,
  title,
  days,
  did: 0,
  who,
  area,
  stage: 'todo',
  due: due && YEAR + due,
  after: [],
  shelf: 1,
  ...more,
});

export const nineBoats = (): Board => ({
  revision: 1,
  project: 'Nine Boats',
  now: { date: '2027-05-17', time: 9 * 60 + 40 },
  you: 'casey',
  people: [
    {
      id: 'casey',
      name: 'Casey Miller',
      initials: 'CM',
      job: 'Runs the project',
      color: '#6b3a5b',
      days: 6,
    },
    {
      id: 'tobiah',
      name: 'Tobiah Renn',
      initials: 'TR',
      job: 'Workshop',
      color: '#2f4fa3',
      days: 10,
    },
    {
      id: 'saoirse',
      name: 'Saoirse Lunt',
      initials: 'SL',
      job: 'Curator',
      color: '#a33526',
      days: 6,
    },
    {
      id: 'winnie',
      name: 'Winnie Abara',
      initials: 'WA',
      job: 'Design',
      color: '#a3520f',
      days: 7,
    },
    {
      id: 'dov',
      name: 'Dov Pellerin',
      initials: 'DP',
      job: 'Light and sound',
      color: '#7a5c00',
      days: 8,
    },
    {
      id: 'mina',
      name: 'Mina Trask',
      initials: 'MT',
      job: 'Schools',
      color: '#2c7355',
      days: 5,
    },
  ],
  areas: [
    { id: 'hall', name: 'The hall', color: '#2f4fa3' },
    { id: 'words', name: 'Words and pictures', color: '#c8402f' },
    { id: 'light', name: 'Light and sound', color: '#e5a823' },
    { id: 'school', name: 'Schools and visitors', color: '#2c7355' },
  ],
  shelves: [
    { id: 1, name: 'First shelf', starts: '2027-05-10', ends: '2027-05-21' },
    { id: 2, name: 'Next shelf', starts: '2027-05-24', ends: '2027-06-04' },
    { id: 3, name: 'Last shelf', starts: '2027-06-07', ends: '2027-06-11' },
  ],
  goals: [
    { name: 'Boats in the building', short: 'Boats in', date: '2027-05-21' },
    { name: 'Cases locked', short: 'Cases locked', date: '2027-06-04' },
    { name: 'Opening', short: 'Opening', date: '2027-06-12' },
  ],
  things: [
    thing(12, 'Measure the hall doors', 1, 'tobiah', 'hall', '05-10', {
      stage: 'done',
      did: 1,
    }),
    thing(14, 'Book the crane', 2, 'tobiah', 'hall', '05-12', {
      stage: 'done',
      did: 2,
    }),
    thing(9, 'Put the nine boats in order', 2, 'saoirse', 'words', '05-11', {
      stage: 'done',
      did: 2,
    }),
    thing(10, 'Write the wall text', 4, 'saoirse', 'words', '05-14', {
      stage: 'done',
      did: 4,
    }),
    thing(21, 'Boat labels in English', 3, 'winnie', 'words', '05-18', {
      stage: 'check',
      did: 2,
    }),
    thing(15, 'Build nine cradles', 6, 'tobiah', 'hall', '05-19', {
      stage: 'doing',
      did: 3,
    }),
    thing(24, 'Plan the lighting', 3, 'dov', 'light', '05-18', {
      stage: 'doing',
      did: 2,
    }),
    thing(25, 'Record the boat builders', 4, 'dov', 'light', '05-20', {
      stage: 'doing',
      did: 1,
    }),
    thing(30, 'Make the school pack', 4, 'mina', 'school', '05-19', {
      stage: 'doing',
      did: 2,
    }),
    thing(17, 'Order the case glass', 1, 'casey', 'hall', '05-14', {
      why: 'The cases can’t be fitted until it comes.',
    }),
    thing(6, 'Get the budget signed', 1, 'casey', 'school', '05-17', {
      why: 'The trustees meet at four.',
    }),
    thing(18, 'Fit the nine cases', 4, 'casey', 'hall', '05-21', {
      after: [17],
    }),
    thing(16, 'Paint the hall floor', 2, 'casey', 'hall', '05-18', {
      why: 'The boats can’t come in until it’s dry.',
    }),
    thing(19, 'Bring the boats in', 3, 'tobiah', 'hall', '05-21', {
      after: [15, 16],
    }),
    thing(22, 'Labels in large print', 2, 'winnie', 'words', '05-20', {
      after: [21],
    }),
    thing(26, 'Hang the lamps', 3, 'dov', 'light', '05-21', { after: [24] }),
    thing(31, 'Book school visits', 2, 'mina', 'school', '05-21', {
      after: [30],
    }),
    thing(23, 'Draw the poster', 2, 'winnie', 'words', '05-21'),

    thing(40, 'Print and hang the labels', 3, 'winnie', 'words', '05-26', {
      shelf: 2,
      after: [22],
    }),
    thing(41, 'Hang the oars and sails', 4, 'tobiah', 'hall', '05-27', {
      shelf: 2,
      after: [19],
    }),
    thing(42, 'Set up six listening posts', 4, 'dov', 'light', '06-01', {
      shelf: 2,
      after: [25],
    }),
    thing(43, 'Try the school route', 2, 'mina', 'school', '05-27', {
      shelf: 2,
    }),
    thing(44, 'Finish the loan papers', 3, 'saoirse', 'words', '05-27', {
      shelf: 2,
    }),
    thing(45, 'Invite the members', 2, 'casey', 'school', '05-27', {
      shelf: 2,
    }),
    thing(46, 'Cut the launch film', 3, 'dov', 'light', '06-04', { shelf: 2 }),
    thing(47, 'Lock the cases', 1, 'tobiah', 'hall', '06-03', {
      shelf: 2,
      after: [18],
    }),

    thing(50, 'Walk round with the fire officer', 1, 'casey', 'hall', '06-07', {
      shelf: 3,
    }),
    thing(51, 'Work through the snag list', 3, 'tobiah', 'hall', '06-10', {
      shelf: 3,
      after: [50],
    }),
    thing(52, 'Train the stewards', 2, 'mina', 'school', '06-09', { shelf: 3 }),
    thing(53, 'Show the press round', 1, 'saoirse', 'words', '06-10', {
      shelf: 3,
    }),

    thing(60, 'Rope-tying table', 3, 'tobiah', 'school', null, { shelf: null }),
    thing(61, 'Postcards for the shop', 2, 'winnie', 'words', null, {
      shelf: null,
    }),
    thing(62, 'Map of the nine slipways', 4, 'saoirse', 'words', null, {
      shelf: null,
    }),
    thing(63, 'A bench by the last boat', 2, 'tobiah', 'hall', null, {
      shelf: null,
    }),
    thing(64, 'A quiet hour each week', 1, 'mina', 'school', null, {
      shelf: null,
    }),
  ],
  worked: [
    { date: '2027-05-10', days: 1 },
    { date: '2027-05-11', days: 3 },
    { date: '2027-05-12', days: 3 },
    { date: '2027-05-13', days: 5 },
    { date: '2027-05-14', days: 7 },
  ],
  finished: [
    { n: 2, title: 'Pick the wall color', guess: 1, took: 3 },
    { n: 3, title: 'Draw the floor plan', guess: 2, took: 2 },
    { n: 1, title: 'Agree the nine loans', guess: 5, took: 8 },
    { n: 5, title: 'Clear the hall', guess: 3, took: 5 },
    { n: 12, title: 'Measure the hall doors', guess: 1, took: 1 },
    { n: 9, title: 'Put the nine boats in order', guess: 2, took: 1 },
    { n: 14, title: 'Book the crane', guess: 2, took: 2 },
    { n: 10, title: 'Write the wall text', guess: 4, took: 5 },
  ],
});

const said = (who: string, date: string, text: string): Comment => ({
  who,
  date: YEAR + date,
  text,
});

interface Written {
  about: string;
  by: string;
  on: string;
  steps?: string[];
  ticked?: number;
  talk?: Comment[];
  /** What happened between it being written and now, newest first. */
  since?: [date: string, what: string][];
}

const WRITTEN: Record<number, Written> = {
  6: {
    about:
      'The trustees have to sign off the last part of the budget before the school visits can be paid for. One page, with the three figures they asked about.',
    by: 'casey',
    on: '05-03',
    steps: ['Check the three figures', 'Print two copies', 'Get it signed'],
    since: [['05-12', 'Moved from Friday to today, by Casey']],
  },
  9: {
    about:
      'Pick the order a visitor meets the boats in, from the oldest rowing boat to the last one built on the quay.',
    by: 'saoirse',
    on: '04-26',
    since: [['05-11', 'Done a day early, by Saoirse']],
  },
  10: {
    about:
      'One short panel for each boat and a longer one by the door. Nobody reads past a hundred words standing up.',
    by: 'saoirse',
    on: '04-26',
    talk: [
      said(
        'winnie',
        '05-13',
        'The panel by the door is twenty words too long for the wall. Could you lose the bit about the tides?'
      ),
      said('saoirse', '05-14', 'Gone. It reads better without it.'),
    ],
    since: [['05-14', 'Finished, by Saoirse']],
  },
  12: {
    about:
      'The widest boat has to come through the north doors with a hand’s width to spare on each side.',
    by: 'tobiah',
    on: '04-28',
    since: [['05-10', 'Finished, by Tobiah']],
  },
  14: {
    about:
      'A small crane for one day, to lift the two heaviest boats off the trailer. It needs the quay side clear.',
    by: 'tobiah',
    on: '04-28',
    since: [['05-12', 'Finished, by Tobiah']],
  },
  15: {
    about:
      'A wooden cradle for each boat, padded where the hull rests and low enough to see in from a wheelchair.',
    by: 'tobiah',
    on: '04-28',
    steps: [
      'Cut the ribs',
      'Join the first five',
      'Join the last four',
      'Pad and paint them',
    ],
    ticked: 2,
    talk: [
      said(
        'saoirse',
        '05-13',
        'The ferry tender is heavier than its papers say. Could its cradle have a fifth rib?'
      ),
      said('tobiah', '05-13', 'It can. I have the timber.'),
    ],
    since: [['05-12', 'Started, by Tobiah']],
  },
  16: {
    about:
      'Two coats of dark blue from wall to wall, then a day to dry before anything with wheels goes on it.',
    by: 'casey',
    on: '04-28',
    steps: ['Tape the edges', 'First coat', 'Second coat'],
  },
  17: {
    about:
      'Nine sheets of glass, cut to the sizes on the drawing. The glazier wants the order by noon to cut it the same day.',
    by: 'casey',
    on: '04-28',
    steps: ['Check the sizes with Tobiah', 'Send the order', 'Pay the deposit'],
    ticked: 1,
    talk: [
      said(
        'tobiah',
        '05-13',
        'The sizes are right. I measured the frames twice.'
      ),
    ],
    since: [['05-14', 'Missed its date']],
  },
  18: {
    about:
      'Nine glass cases along the north wall, one for each model. They can’t go in until the glass comes, and the bolts need a day to set. Leave 36 inches all round for wheelchairs.',
    by: 'saoirse',
    on: '04-28',
    steps: [
      'Mark the floor',
      'Drill and set the bolts',
      'Stand the nine frames',
      'Glaze and seal',
    ],
    talk: [
      said(
        'tobiah',
        '05-13',
        'The bolts need a day to set before any weight goes on. Can you leave me Friday morning clear?'
      ),
      said(
        'saoirse',
        '05-14',
        'My things are done. I can stand the frames with you if the glass turns up.'
      ),
    ],
    since: [
      ['05-14', 'The case glass missed its date'],
      ['05-13', 'Tied to the case glass, by Casey'],
      ['05-11', 'Size went from 3 days to 4, by Tobiah'],
    ],
  },
  19: {
    about:
      'All nine come up the quay on the trailer and through the north doors, heaviest first. The crane is booked for the morning.',
    by: 'tobiah',
    on: '04-28',
    steps: [
      'Clear the quay side',
      'Lift the two heaviest',
      'Wheel in the other seven',
    ],
    since: [['05-12', 'Tied to the cradles and the floor, by Tobiah']],
  },
  21: {
    about:
      'A label for each boat: what it’s called, who built it and what it carried. Saoirse is checking the names.',
    by: 'winnie',
    on: '04-30',
    steps: ['Write the nine labels', 'Set them in type', 'Check every name'],
    ticked: 2,
    talk: [
      said(
        'saoirse',
        '05-14',
        'Six are right. The other three I have to look up in the yard books.'
      ),
    ],
    since: [['05-14', 'Sent to be checked, by Winnie']],
  },
  22: {
    about:
      'The same labels at three times the size, in a folder by the door and on a stand at each end of the hall.',
    by: 'winnie',
    on: '04-30',
  },
  23: {
    about:
      'One poster for the town, with the red sail on it. The printer needs it a week before it goes up.',
    by: 'winnie',
    on: '05-04',
  },
  24: {
    about:
      'Where each lamp hangs and what it points at, so that no light falls in anybody’s eyes and the models stay under 50 lux.',
    by: 'dov',
    on: '04-29',
    steps: [
      'Walk the hall at night',
      'Draw the lamps in',
      'Check it with Saoirse',
    ],
    ticked: 2,
    since: [['05-13', 'Started, by Dov']],
  },
  25: {
    about:
      'Six people who built boats on the quay, or whose parents did, ten minutes each. It’s what the listening posts will play.',
    by: 'dov',
    on: '04-29',
    steps: [
      'Ask all six',
      'Record the first three',
      'Record the rest',
      'Cut them to ten minutes',
    ],
    ticked: 1,
    talk: [
      said(
        'mina',
        '05-14',
        'One of them taught my mother to row. Could I come to that one?'
      ),
    ],
    since: [['05-14', 'Started, by Dov']],
  },
  26: {
    about:
      'Twenty-two lamps on the two long rails, from a tower. Nobody can work under them while they go up.',
    by: 'dov',
    on: '04-29',
    since: [['05-13', 'Tied to the lighting plan, by Dov']],
  },
  30: {
    about:
      'Eight pages for a class to do on the way round, and two for the teacher. Every task can be done sitting down.',
    by: 'mina',
    on: '04-30',
    steps: [
      'Write the eight pages',
      'Draw the nine boats',
      'Try it on one class',
    ],
    ticked: 1,
    since: [['05-13', 'Started, by Mina']],
  },
  31: {
    about:
      'Twelve schools have asked. Offer each one a morning in the first month, two classes at the most.',
    by: 'mina',
    on: '04-30',
  },
  40: {
    about:
      'Both sets of labels, printed and up, with every one at the same height from the floor.',
    by: 'winnie',
    on: '04-30',
  },
  41: {
    about:
      'Nine pairs of oars and four sails, on wires from the roof. The red sail goes over the door.',
    by: 'tobiah',
    on: '05-03',
  },
  42: {
    about:
      'Six posts with two sets of headphones each, and a stool at every one. They play what the boat builders said.',
    by: 'dov',
    on: '05-03',
  },
  43: {
    about:
      'Walk a class of thirty round at the pace of the slowest, and see where they bunch up.',
    by: 'mina',
    on: '05-03',
  },
  44: {
    about:
      'Four of the nine boats are on loan. Each needs a signed paper that says who pays if something breaks.',
    by: 'saoirse',
    on: '05-03',
  },
  45: {
    about:
      'A card to every member, with the evening they can come before it opens to everyone.',
    by: 'casey',
    on: '05-03',
  },
  46: {
    about:
      'Ninety seconds for the door, from what was filmed on the day the boats came in.',
    by: 'dov',
    on: '05-03',
  },
  47: {
    about:
      'Every case shut, locked and alarmed, and the keys signed over to the desk.',
    by: 'tobiah',
    on: '05-03',
  },
  50: {
    about:
      'The fire officer walks the whole route and signs the hall off. Nobody gets in without it.',
    by: 'casey',
    on: '05-05',
  },
  51: {
    about: 'Everything anybody has written on the list by the kettle.',
    by: 'tobiah',
    on: '05-05',
  },
  52: {
    about:
      'Fourteen stewards in two groups: the route, the alarm, and what to say about each boat.',
    by: 'mina',
    on: '05-05',
  },
  53: {
    about:
      'Two hours with the papers and the radio, the day before the members come.',
    by: 'saoirse',
    on: '05-05',
  },
  60: {
    about:
      'A table with six ropes and six pictures. It needs somebody beside it.',
    by: 'tobiah',
    on: '05-06',
  },
  61: {
    about: 'Nine postcards, one for each boat, to sell at the desk.',
    by: 'winnie',
    on: '05-06',
  },
  62: {
    about:
      'Where each boat was launched, drawn on one long map of the shore. Three of the slipways are gone.',
    by: 'saoirse',
    on: '05-06',
  },
  63: {
    about: 'Somewhere to sit at the end, made from what’s left of the cradles.',
    by: 'tobiah',
    on: '05-06',
  },
  64: {
    about:
      'One morning with the sound off and the lamps low, for anybody who’d rather have it that way.',
    by: 'mina',
    on: '05-06',
  },
};

/** What's inside each book as the day starts. */
export const stories = (board: Board): Map<number, Story> =>
  new Map(
    board.things.map(({ n, shelf }) => {
      const was = WRITTEN[n]!;
      const by = board.people.find(({ id }) => id === was.by)!;
      const on = board.shelves.find(({ id }) => id === shelf);
      return [
        n,
        {
          about: was.about,
          steps: (was.steps ?? []).map((text, index) => ({
            text,
            isDone: index < (was.ticked ?? 0),
          })),
          talk: was.talk ?? [],
          history: [
            ...(was.since ?? []),
            ...(on
              ? ([['05-10', `Put on the ${on.name.toLowerCase()}`]] satisfies [
                  string,
                  string,
                ][])
              : []),
            [was.on, `Written by ${by.name.split(' ')[0]}`] satisfies [
              string,
              string,
            ],
          ].map(([date, what]) => ({ date: YEAR + date, what })),
        },
      ];
    })
  );
