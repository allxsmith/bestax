/**
 * Everything the demo vault opens with. Every login, person, card and address
 * is invented, and every address ends in `.example`, which no site can have.
 */
import type { Device, Emergency, ItemSummary, Person, Share } from './store';

/** The demo's today, a Monday. */
export const TODAY = '2027-03-08';

/** What opens the demo, which its lock screen shows and fills in. */
export const DEMO_PASSPHRASE = 'orchard lantern seven boats';

/** A distributive `Omit`, so each kind of item keeps its own fields. */
type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A seeded item, secrets and all. The store works out its key. */
export type Seed = Without<ItemSummary, 'key'> & {
  secrets: Partial<Record<'password' | 'number' | 'code' | 'text', string>>;
  past?: { version: string; from: string; to: string; password: string }[];
};

const MINE = 'casey@miller.example';

type LoginExtra = {
  user?: string;
  tags?: string[];
  note?: string;
  isFavorite?: boolean;
  isHousehold?: boolean;
  past?: Seed['past'];
};

const login = (
  id: string,
  name: string,
  site: string,
  folder: string,
  password: string,
  set: string,
  { user = MINE, tags = [], note = '', past, ...flags }: LoginExtra = {}
): Seed => ({
  kind: 'login',
  id,
  name,
  site,
  user,
  folder,
  tags,
  note,
  isFavorite: false,
  isHousehold: false,
  ...flags,
  set,
  changed: set,
  secrets: { password },
  past,
});

const other = { tags: [], isFavorite: false, isHousehold: false };

/** One password on four logins, and another on two. */
const SHARED_BY_FOUR = 'marmalade-88';
const SHARED_BY_TWO = 'Otterpond2023';

export const ITEMS: Seed[] = [
  login(
    'thistlebrook',
    'Thistlebrook',
    'thistlebrook.example',
    'Money',
    'copper-Lantern-drift-7-acorn-quay',
    '2027-01-18',
    {
      user: 'casey.miller',
      tags: ['bank'],
      note: 'The card’s PIN isn’t the same as this.',
      isFavorite: true,
      past: [
        {
          version: 'thistlebrook-2',
          from: '2025-06-02',
          to: '2027-01-18',
          password: 'hollow-Ferry-4-mint-oar',
        },
        {
          version: 'thistlebrook-1',
          from: '2023-09-14',
          to: '2025-06-02',
          password: 'Brook!thistle23',
        },
      ],
    }
  ),
  login(
    'tallypost',
    'Tallypost',
    'tallypost.example',
    'Work',
    'x4Rm&dYq9Zt!bKw6',
    '2026-12-02',
    { user: 'casey@loonwater.example', isFavorite: true }
  ),
  login(
    'humbrook',
    'Humbrook',
    'humbrook.example',
    'Work',
    'H2s%jLpv8Ne$Qa5u',
    '2026-12-02',
    { user: 'casey@marrowby.example', isFavorite: true }
  ),
  login(
    'skyfern',
    'Skyfern Air',
    'skyfern.example',
    'Time off',
    'Pebble-glider-9-oatmeal-Crest',
    '2027-01-24',
    { tags: ['travel'], isFavorite: true }
  ),
  login(
    'oakfurrow',
    'Oakfurrow',
    'oakfurrow.example',
    'Money',
    'Tq7#vanmorrow',
    '2021-05-03',
    { tags: ['bank'] }
  ),
  login(
    'comettrail',
    'Comettrail',
    'comettrail.example',
    'Money',
    'V9!rkuq2Lw&8sTze',
    '2023-11-09'
  ),
  login(
    'pipit',
    'Pipit Fiber',
    'pipitfiber.example',
    'Home',
    SHARED_BY_TWO,
    '2023-04-22',
    { tags: ['bills'], isHousehold: true }
  ),
  login(
    'dunmarrow',
    'Dunmarrow Water',
    'dunmarrow.example',
    'Home',
    SHARED_BY_TWO,
    '2023-04-22',
    { tags: ['bills'], isHousehold: true }
  ),
  login(
    'northwick',
    'Northwick Power & Light',
    'northwick.example',
    'Home',
    'sable-Pinwheel-orbit-3-thaw',
    '2026-10-01',
    { tags: ['bills'], isHousehold: true }
  ),
  login(
    'kitefield',
    'Kitefield Schools',
    'kitefield.example',
    'Home',
    'Jigsaw-plume-41-harbor-tin',
    '2024-08-28',
    { tags: ['school'], isHousehold: true }
  ),
  login(
    'rolestead',
    'Rolestead',
    'rolestead.example',
    'Work',
    'casey1990',
    '2026-02-20'
  ),
  login(
    'hemlark',
    'Hemlark',
    'hemlark.example',
    'Shopping',
    SHARED_BY_FOUR,
    '2024-07-07',
    { tags: ['clothes'] }
  ),
  login(
    'settlewood',
    'Settlewood',
    'settlewood.example',
    'Shopping',
    'tundra-Cobbler-inch-6-vesper',
    '2025-09-19'
  ),
  login(
    'switchyard',
    'Switchyard Athletic Club',
    'switchyard.example',
    'Time off',
    SHARED_BY_FOUR,
    '2024-07-07'
  ),
  login(
    'halfleaf',
    'Halfleaf Book Club',
    'halfleaf.example',
    'Time off',
    SHARED_BY_FOUR,
    '2024-08-01'
  ),
  login(
    'inkhollow',
    'Inkhollow',
    'inkhollow.example',
    'Time off',
    SHARED_BY_FOUR,
    '2025-03-12',
    { tags: ['reading'] }
  ),
  login(
    'ribbonfern',
    'Ribbonfern',
    'ribbonfern.example',
    'Time off',
    'petunia7',
    '2026-01-05'
  ),
  login(
    'noonsight',
    'Noon Sight',
    'noonsight.example',
    'Time off',
    'Sextant_lower-limb4',
    '2020-02-02',
    { tags: ['reading'] }
  ),
  {
    ...other,
    kind: 'card',
    id: 'everyday-card',
    name: 'Everyday card',
    folder: 'Money',
    isFavorite: true,
    bank: 'Thistlebrook',
    ending: '0001',
    holder: 'Casey Miller',
    hasCode: true,
    expires: '2029-08',
    changed: '2026-08-11',
    secrets: { number: '0000 1200 3400 0001', code: '018' },
  },
  {
    ...other,
    kind: 'card',
    id: 'reward-card',
    name: 'Reward card',
    folder: 'Money',
    bank: 'Oakfurrow',
    ending: '0002',
    holder: 'Casey Miller',
    hasCode: true,
    expires: '2028-02',
    changed: '2025-02-20',
    secrets: { number: '0000 5600 7800 0002', code: '042' },
  },
  {
    ...other,
    kind: 'note',
    id: 'home-wifi',
    name: 'Home Wi-Fi',
    folder: 'Home',
    isHousehold: true,
    about: 'The network and its password',
    changed: '2026-10-11',
    secrets: {
      text: 'Network: Millers upstairs\nPassword: kettle-garden-nine-owls\n\nThe box is behind the coats. Turn it off at the wall, count to twenty, turn it on.',
    },
  },
  {
    ...other,
    kind: 'note',
    id: 'boiler-service',
    name: 'Boiler service',
    folder: 'Home',
    about: 'The engineer and the plan number',
    changed: '2026-09-02',
    secrets: {
      text: 'Ask for Wilma. The plan is MILLER-0417.\nDue every September.',
    },
  },
  {
    ...other,
    kind: 'note',
    id: 'gym-locker',
    name: 'Gym locker',
    folder: 'Time off',
    about: 'Which one, and its code',
    changed: '2027-01-07',
    secrets: { text: 'Number 61, by the window.\n4 right, 29 left, 12 right.' },
  },
  {
    ...other,
    kind: 'passkey',
    id: 'humbrook-passkey',
    name: 'Humbrook',
    folder: 'Work',
    site: 'humbrook.example',
    user: 'casey@marrowby.example',
    madeOn: 'Casey’s laptop',
    changed: '2026-12-02',
    secrets: {},
  },
  {
    ...other,
    kind: 'passkey',
    id: 'thistlebrook-passkey',
    name: 'Thistlebrook',
    folder: 'Money',
    site: 'thistlebrook.example',
    user: 'casey.miller',
    madeOn: 'Casey’s phone',
    changed: '2027-01-18',
    secrets: {},
  },
  {
    ...other,
    kind: 'passkey',
    id: 'skyfern-passkey',
    name: 'Skyfern Air',
    folder: 'Time off',
    site: 'skyfern.example',
    user: MINE,
    madeOn: 'Casey’s phone',
    changed: '2027-01-24',
    secrets: {},
  },
];

export const PEOPLE: Person[] = [
  {
    id: 'casey',
    name: 'Casey Miller',
    email: MINE,
    access: 'owner',
    isInvited: false,
  },
  {
    id: 'jules',
    name: 'Jules Miller',
    email: 'jules@miller.example',
    access: 'change',
    isInvited: false,
  },
  {
    id: 'nora',
    name: 'Nora Miller',
    email: 'nora@miller.example',
    access: 'use',
    isInvited: false,
  },
];

export const SHARES: Share[] = [
  {
    id: 'share-1',
    itemId: 'thistlebrook',
    to: { personId: 'jules' },
    access: 'use',
    since: '2027-01-18',
  },
  {
    id: 'share-2',
    itemId: 'home-wifi',
    to: { link: 'once' },
    access: 'use',
    since: TODAY,
    ends: 'tonight, 9:00 PM',
  },
];

export const EMERGENCY: Emergency = {
  person: { name: 'Hester Brandreth', email: 'hester@brandreth.example' },
  days: 7,
};

export const DEVICES: Device[] = [
  {
    id: 'laptop',
    name: 'Casey’s laptop',
    kind: 'laptop',
    place: 'Ashcombe Ford',
    used: TODAY,
    usedWords: 'now',
    isThisOne: true,
  },
  {
    id: 'phone',
    name: 'Casey’s phone',
    kind: 'phone',
    place: 'Ashcombe Ford',
    used: TODAY,
    usedWords: '20 minutes ago',
    isThisOne: false,
  },
  {
    id: 'tablet',
    name: 'Kitchen tablet',
    kind: 'tablet',
    place: 'Ashcombe Ford',
    used: '2027-03-07',
    usedWords: 'yesterday',
    isThisOne: false,
  },
  {
    id: 'old-laptop',
    name: 'Old work laptop',
    kind: 'laptop',
    place: 'Northvale',
    used: '2026-11-03',
    usedWords: 'Nov 3, 2026',
    isThisOne: false,
  },
];
