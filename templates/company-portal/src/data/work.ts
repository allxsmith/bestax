/** The day's calendar, what Casey's told about, and who's new. */
export const DAY: { at: string; what: string; where: string; word?: string }[] =
  [
    {
      at: '10:30',
      what: 'Design review',
      where: 'Oxblood',
      word: 'In 10 minutes',
    },
    {
      at: '11:00',
      what: 'Kiln bread',
      where: 'Kitchen',
      word: 'While it lasts',
    },
    { at: '12:30', what: 'Esme’s first-week lunch walk', where: 'Front door' },
  ];

export const NEW_HERE = [
  {
    who: 'esme-quarrie',
    text: 'Pattern designer. Ask her about linocuts.',
    since: 'Started Monday',
  },
  {
    who: 'teun-bakkerby',
    text: 'IT help. Sits by the tile library in C4.',
    since: 'Started May 24',
  },
];

export const NOTICES = [
  {
    id: 'dock',
    icon: 'laptop',
    text: 'Your dock is on its way',
    when: 'Today at 9:05',
    to: '/requests',
  },
  {
    id: 'priya',
    icon: 'umbrella-beach',
    text: 'Priya asked for July 21 to 30 off',
    when: 'Today at 8:40',
    to: '/time-off?whose=team',
  },
  {
    id: 'slip',
    icon: 'receipt',
    text: 'Your May pay slip is ready',
    when: 'May 31',
    to: '/pay',
  },
];

/** What you can learn, because you have to or because you want to. */
export const COURSES = [
  {
    id: 'glaze',
    title: 'Glaze for people who aren’t chemists',
    who: 'ottoline-grieve',
    when: 'Thursdays at 4, in the library',
    color: 6,
    isLive: true,
  },
  {
    id: 'spreadsheets',
    title: 'Spreadsheets that don’t hurt',
    who: 'kofi-larbey',
    when: 'Watch any time. 40 minutes',
    color: 1,
  },
  {
    id: 'meetings',
    title: 'Running a good meeting',
    who: 'halina-crowther',
    when: 'June 17, in Oxblood',
    color: 2,
    isLive: true,
  },
  {
    id: 'linocut',
    title: 'Linocut, badly and happily',
    who: 'esme-quarrie',
    when: 'June 24, in the kitchen',
    color: 3,
    isLive: true,
  },
];
