/**
 * Everything Settlewood sells and says about it. The maker, its sofa, its
 * reviews and the people in them are invented. Prices are in whole cents.
 */
import type { Question } from './blocks/faq';
import { spreadAverage, type Review } from './blocks/reviews';
import type { FurnishingsKind } from './scenes/furnishings';

export const STORE = {
  name: 'Settlewood',
  email: 'help@settlewood.example',
  hours: 'Weekdays, 8 AM to 6 PM',
};

export type Size = 'armchair' | 'loveseat' | 'sofa' | 'corner';
export type Weave = 'boucle' | 'linen' | 'velvet';
export type Legs = 'oak' | 'walnut' | 'black';

export interface Fabric {
  id: string;
  name: string;
  weave: Weave;
  color: string;
  /** The color in words, since a small swatch says little. */
  looks: string;
}

export const FABRICS: Fabric[] = [
  {
    id: 'snow',
    name: 'Snow',
    weave: 'boucle',
    color: '#ebe6dc',
    looks: 'A warm off-white',
  },
  {
    id: 'oat',
    name: 'Oat',
    weave: 'boucle',
    color: '#d8ccb6',
    looks: 'A pale, creamy beige',
  },
  {
    id: 'sand',
    name: 'Sand',
    weave: 'linen',
    color: '#cbb79a',
    looks: 'A golden beige',
  },
  {
    id: 'sage',
    name: 'Sage',
    weave: 'linen',
    color: '#9fae95',
    looks: 'A soft gray green',
  },
  {
    id: 'slate',
    name: 'Slate',
    weave: 'linen',
    color: '#6c7785',
    looks: 'A blue gray',
  },
  {
    id: 'forest',
    name: 'Forest',
    weave: 'velvet',
    color: '#3f5a46',
    looks: 'A deep green, near black at night',
  },
  {
    id: 'rust',
    name: 'Rust',
    weave: 'velvet',
    color: '#9c4f2f',
    looks: 'A burnt orange',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    weave: 'velvet',
    color: '#2c3550',
    looks: 'A dark navy',
  },
];

export interface WeaveFacts {
  id: Weave;
  label: string;
  /** What it adds to the price. */
  extra: number;
  /** What it looks and feels like, in words, since every fabric is drawn alike. */
  feel: string;
  short: string;
  madeOf: string;
  wear: string;
  care: string;
}

export const WEAVES: WeaveFacts[] = [
  {
    id: 'boucle',
    label: 'Boucle',
    extra: 0,
    feel: 'A looped yarn with small, uneven curls you can see from across the room. It feels soft and nubbly, and it hides wear well.',
    short: 'Looped wool, soft and nubbly.',
    madeOf: '72% wool, 28% recycled polyester',
    wear: '60,000 rubs, for heavy family use',
    care: 'Covers off, cold wash, line dry',
  },
  {
    id: 'linen',
    label: 'Linen',
    extra: 0,
    feel: 'A flat, open weave with thicker threads running through it. It feels cool and dry, and it creases a little, which is how linen looks lived in.',
    short: 'Washed flax, cool and flat, with a slight crease.',
    madeOf: '100% washed flax linen',
    wear: '30,000 rubs, for everyday use',
    care: 'Covers off, warm wash, line dry',
  },
  {
    id: 'velvet',
    label: 'Velvet',
    extra: 20000,
    feel: 'A short, dense pile with a sheen. It feels smooth one way and darker the other, so a hand leaves a mark you can brush out, and the color shifts with the light.',
    short: 'Cotton velvet with a short, dense pile and a sheen.',
    madeOf: '100% cotton pile on a cotton back',
    wear: '45,000 rubs, for everyday family use',
    care: 'Covers off, dry clean, brush with the pile',
  },
];

export interface LegOption {
  id: Legs;
  label: string;
  color: string;
  extra: number;
}

export const LEGS: LegOption[] = [
  { id: 'oak', label: 'Oak', color: '#c99a63', extra: 0 },
  { id: 'walnut', label: 'Walnut', color: '#6e4a33', extra: 8000 },
  { id: 'black', label: 'Black ash', color: '#2d2b2a', extra: 0 },
];

/** The legs' shape, which the pictures only hint at. */
export const LEG_SHAPE =
  'Round, turned legs, 5 inches tall, that taper from 2 inches at the top to 1 at the floor. They screw in by hand, with a felt pad under each.';

export interface SizeOption {
  id: Size;
  label: string;
  price: number;
  /** Inches, and pounds for the weight. */
  width: number;
  depth: number;
  seatWidth: number;
  weight: number;
  legs: number;
  seats: string;
}

export const SIZES: SizeOption[] = [
  {
    id: 'armchair',
    label: 'Armchair',
    price: 119000,
    width: 35,
    depth: 38,
    seatWidth: 21,
    weight: 70,
    legs: 4,
    seats: 'One seat',
  },
  {
    id: 'loveseat',
    label: 'Loveseat',
    price: 189000,
    width: 66,
    depth: 38,
    seatWidth: 52,
    weight: 110,
    legs: 4,
    seats: 'Two seats',
  },
  {
    id: 'sofa',
    label: 'Sofa',
    price: 239000,
    width: 86,
    depth: 38,
    seatWidth: 72,
    weight: 140,
    legs: 6,
    seats: 'Three seats',
  },
  {
    id: 'corner',
    label: 'Corner',
    price: 319000,
    width: 106,
    depth: 66,
    seatWidth: 92,
    weight: 200,
    legs: 8,
    seats: 'Three seats and a chaise',
  },
];

/** The measurements every size shares, in inches. */
export const SHARED = {
  height: 32,
  seatDepth: 23,
  seatHeight: 17,
  armHeight: 24,
  legHeight: 5,
  doorway: 30,
};

export interface Extra {
  id: string;
  kind: FurnishingsKind;
  name: string;
  price: number;
  note: string;
  /** Its own color. Left out, it's made in the sofa's fabric. */
  color?: string;
}

export const EXTRAS: Extra[] = [
  {
    id: 'ottoman',
    kind: 'ottoman',
    name: 'Settlewood Ottoman',
    price: 59000,
    note: 'Made in your fabric, 28 by 20 inches',
  },
  {
    id: 'cushion',
    kind: 'cushion',
    name: 'Lumbar Cushion',
    price: 8500,
    note: 'Rust velvet, feather filled',
    color: '#9c4f2f',
  },
  {
    id: 'throw',
    kind: 'throw',
    name: 'Wool Throw',
    price: 14000,
    note: 'Slate wool, 50 by 70 inches',
    color: '#6c7785',
  },
  {
    id: 'table',
    kind: 'side-table',
    name: 'Round Side Table',
    price: 26000,
    note: 'Solid oak, 18 inches across',
    color: '#9fae95',
  },
];

/** Taking the old sofa away, a line of its own in the cart. */
export const TAKE_AWAY = {
  id: 'take-away',
  name: 'Take my old sofa',
  price: 9900,
};

/** How many reviews gave five stars, then four, down to one. */
const SPREAD = [512, 72, 16, 7, 5];

/** The spread and the scores of every review, which the pages show a few of. */
export const RATING = {
  average: spreadAverage(SPREAD),
  spread: SPREAD,
  again: 97,
  scores: [
    { label: 'Comfort', value: 4.9 },
    { label: 'Quality', value: 4.8 },
    { label: 'Delivery', value: 4.7 },
  ],
};
export const REVIEW_COUNT = RATING.spread.reduce((sum, each) => sum + each, 0);

export const REVIEWS: Review[] = [
  {
    id: 'marguerite',
    name: 'Marguerite D.',
    stars: 5,
    title: 'Deep enough to nap on',
    text: 'We sat on six sofas in showrooms before taking a chance on this one. The seat is deep without swallowing you, and the boucle has not pilled after four months with a cat.',
    date: '2026-12-02',
    details: 'Sofa · Boucle, Oat · Oak legs',
    verified: true,
    helpful: 41,
  },
  {
    id: 'theo',
    name: 'Theo B.',
    stars: 5,
    title: 'The delivery crew were careful',
    text: 'Two people carried it up three flights, unwrapped it, screwed the legs on and took every bit of packaging. Booked a morning window and they came at nine.',
    date: '2026-11-21',
    details: 'Loveseat · Linen, Sage · Walnut legs',
    verified: true,
    helpful: 28,
  },
  {
    id: 'ana',
    name: 'Ana S.',
    stars: 4,
    title: 'Velvet is darker than the swatch',
    text: 'Forest reads almost black in the evening. I like it, but order the free swatch first if you want a true green. Comfort is excellent.',
    date: '2026-11-09',
    details: 'Corner · Velvet, Forest · Black ash legs',
    verified: true,
    helpful: 19,
    reply:
      'Thanks, Ana. Velvet shifts a lot with the light, so we now say so beside every velvet swatch. Glad the sofa itself suits you.',
  },
  {
    id: 'joon',
    name: 'Joon H.',
    stars: 5,
    title: 'Covers really do come off',
    text: 'Spilled coffee in week two. Unzipped the seat cover, washed it cold, and it went back on without a fight.',
    date: '2026-10-27',
    details: 'Sofa · Linen, Sand · Oak legs',
    verified: true,
    helpful: 22,
  },
  {
    id: 'priya',
    name: 'Priya N.',
    stars: 3,
    title: 'Firm at first',
    text: 'Took about three weeks to soften. Now it is great, but the first evenings felt like a waiting-room bench.',
    date: '2026-10-14',
    details: 'Armchair · Boucle, Snow · Oak legs',
    verified: true,
    helpful: 15,
    reply:
      'That is normal for the feather-wrapped foam, and it does ease. If it still feels firm at day 60, write to us and we will swap the seat cushions.',
  },
  {
    id: 'callum',
    name: 'Callum F.',
    stars: 5,
    title: 'Worth the wait',
    text: 'Four weeks from order to delivery, which they told me up front. Frame feels solid and nothing creaks.',
    date: '2026-10-02',
    details: 'Sofa · Velvet, Midnight · Walnut legs',
    verified: true,
    helpful: 11,
  },
];

export interface Region {
  id: string;
  label: string;
  /** The first digits of its ZIP codes. */
  zips: string[];
  /** Weeks from order to door, fewest and most. Absent where we quote. */
  weeks?: readonly [number, number];
}

export const REGIONS: Region[] = [
  {
    id: 'west',
    label: 'West Coast',
    zips: [
      '90',
      '91',
      '92',
      '93',
      '94',
      '95',
      '960',
      '961',
      '97',
      '98',
      '990',
      '991',
      '992',
      '993',
      '994',
    ],
    weeks: [3, 4],
  },
  {
    id: 'mountain',
    label: 'Mountain states',
    zips: ['59', '8'],
    weeks: [4, 5],
  },
  {
    id: 'middle',
    label: 'Midwest and South',
    zips: ['35', '36', '37', '38', '39', '4', '5', '6', '7'],
    weeks: [4, 5],
  },
  {
    id: 'east',
    label: 'East Coast',
    zips: ['0', '1', '2', '30', '31', '32', '33', '34'],
    weeks: [5, 6],
  },
  {
    id: 'far',
    label: 'Alaska and Hawaii',
    zips: ['967', '968', '995', '996', '997', '998', '999'],
  },
  {
    id: 'territories',
    label: 'US territories and military addresses',
    zips: [
      '006',
      '007',
      '008',
      '009',
      '09',
      '340',
      '962',
      '963',
      '964',
      '965',
      '966',
      '969',
    ],
  },
];

/** The region a ZIP code is in: the one naming the longest start of it. */
export function regionOf(typed: string): Region | undefined {
  const zip = typed.trim();
  if (!/^\d{5}/.test(zip)) return undefined;
  let found: Region | undefined;
  let longest = 0;
  for (const region of REGIONS)
    for (const start of region.zips)
      if (start.length > longest && zip.startsWith(start)) {
        found = region;
        longest = start.length;
      }
  return found;
}

export const PRODUCT_QUESTIONS = [
  {
    question: 'Can I put the corner on either side?',
    answer:
      'Yes. It arrives with the chaise on the right, and you can swap it whenever you like: the chaise unbolts.',
  },
  {
    question: 'Is the boucle all right with cats?',
    answer:
      'It hides snags well, and the covers come off to wash. No fabric is claw-proof, so a throw over the favorite arm helps.',
  },
  {
    question: 'Do the cushions need plumping?',
    answer:
      'The back cushions, now and then. The seat cushions keep their shape on their own.',
  },
];

export const BUYING_QUESTIONS: Question[] = [
  {
    question: 'How does the 100-night trial work?',
    answer:
      'Live with it for up to 100 nights. If it is not right, we collect it free and refund you in full.',
  },
  {
    question: 'Do you carry it upstairs?',
    answer:
      'Yes, to any room and any floor, as long as it fits through the doors on the way.',
  },
  {
    question: 'What happens to my old sofa?',
    answer:
      'Add "Take my old sofa" in the cart and the crew takes it on the same visit. We pass on what can be used again.',
  },
  {
    question: 'Does it need putting together?',
    answer:
      'No. The crew screws the legs on, and the corner size bolts together in the room. You sit down.',
  },
];

export const DELIVERY_QUESTIONS: Question[] = [
  {
    question: 'What if it does not fit through the door?',
    answer: `Measure the narrowest door first: ${SHARED.doorway} inches is enough for every size. If it still will not go, we take it back free, trial or not.`,
  },
  {
    question: 'How do I start a return?',
    answer: `Write to ${STORE.email} within 100 nights of delivery. We book a day, collect it from the room and refund you once it is back.`,
  },
  {
    question: 'Can I change my delivery day?',
    answer:
      'Yes, up to three days before. We call you a few days ahead to confirm it, too.',
  },
  {
    question: 'Is the trial for every fabric?',
    answer: 'Yes, every size, fabric and leg finish.',
  },
];
