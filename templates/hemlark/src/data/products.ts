// What Hemlark sells: twelve invented pieces. Every price is in cents.
import type { GarmentProduct } from '../scenes/garment';

export interface Tone {
  name: string;
  color: string;
}

const tone = (name: string, color: string): Tone => ({ name, color });
const CLAY = tone('Clay', '#b5654a');
const INK = tone('Ink', '#2f3d57');
const FERN = tone('Fern', '#5f7a5a');
const OAT = tone('Oat', '#cdbd9f');
const CREAM = tone('Cream', '#e6dfce');
const CHARCOAL = tone('Charcoal', '#4a4d55');
const RUST = tone('Rust', '#a4502f');
const SKY = tone('Sky', '#8fb0cc');
const PLUM = tone('Plum', '#6d4560');
const STONE = tone('Stone', '#a8a59c');

/** Every color, in the order the filter lists them. */
export const TONES = [
  CLAY,
  INK,
  FERN,
  OAT,
  CREAM,
  CHARCOAL,
  RUST,
  SKY,
  PLUM,
  STONE,
];

export const CATEGORIES = [
  'Outerwear',
  'Knitwear',
  'Shirts & tees',
  'Trousers & skirts',
  'Dresses',
  'Accessories',
] as const;
export type Category = (typeof CATEGORIES)[number];

export type Material = 'Cotton' | 'Wool' | 'Linen' | 'Canvas';
export const MATERIALS: Material[] = ['Cotton', 'Wool', 'Linen', 'Canvas'];

export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const SHOE_SIZES = ['6', '7', '8', '9', '10', '11'];
export const ONE_SIZE = 'One size';

export interface Piece {
  id: string;
  name: string;
  kind: GarmentProduct;
  category: Category;
  /** Who it is cut for. A piece for everyone names both. */
  who: ('Women' | 'Men')[];
  material: Material;
  price: number;
  /** The price before the sale. */
  was?: number;
  colors: Tone[];
  sizes: string[];
  /** What was made of a color in a size, where it isn't the usual run: `Clay/XS`, or a size in every color. */
  made?: Record<string, number>;
  isNew?: boolean;
  isBestseller?: boolean;
  /** Under the name: what it is and how it fits. */
  fit: string;
  text: string;
  details: string[];
  care: string;
  /** The average of its ratings, how many gave each number of stars, five first. */
  rating: number;
  spread: number[];
  /** How buyers said it fits: small, true to size, large. */
  fits: [number, number, number];
  /** What to wear it with, by id. */
  with: string[];
}

const COTTON_CARE =
  'Wash cool with like colors and hang to dry. The dye softens a little with each wash, which is the idea.';
const WOOL_CARE =
  'Hand wash cool or dry clean, then dry flat. Air it between wears and it needs washing far less.';
const LINEN_CARE =
  'Wash cool, dry on the line and iron while damp, or leave the creases in. Linen gets softer every year.';
const CANVAS_CARE =
  'Brush off dirt when it is dry, then sponge with cool soapy water. Keep it out of the machine.';

export const PIECES: Piece[] = [
  {
    id: 'fieldwork-overshirt',
    name: 'Fieldwork Overshirt',
    kind: 'overshirt',
    category: 'Shirts & tees',
    who: ['Men', 'Women'],
    material: 'Cotton',
    price: 12800,
    colors: [CLAY, INK, FERN],
    sizes: CLOTHING_SIZES,
    made: { 'Clay/XS': 2, XXL: 0 },
    isBestseller: true,
    fit: 'Unisex, relaxed fit',
    text: 'A heavy cotton twill shirt cut to wear open as a light jacket, with two flapped chest pockets. Garment-dyed, so each one fades a little its own way.',
    details: [
      '340 gsm organic cotton twill, garment-dyed',
      'Two chest pockets with button flaps',
      'Curved hem, long enough to tuck or wear out',
      'Corozo nut buttons, sewn with a shank',
    ],
    care: COTTON_CARE,
    rating: 4.8,
    spread: [177, 30, 5, 1, 1],
    fits: [9, 151, 54],
    with: [
      'wide-leg-twill-trouser',
      'fisherman-beanie',
      'market-canvas-tote',
      'cobble-low-sneaker',
    ],
  },
  {
    id: 'longmere-wool-coat',
    name: 'Longmere Wool Coat',
    kind: 'coat',
    category: 'Outerwear',
    who: ['Women'],
    material: 'Wool',
    price: 28900,
    colors: [OAT, CHARCOAL, RUST],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    made: { 'Oat/M': 3, 'Rust/XS': 0 },
    isNew: true,
    fit: 'Roomy, falls below the knee',
    text: 'A long coat in undyed and barely dyed wool, half lined so it moves. Cut with room in the shoulder for a thick knit underneath.',
    details: [
      '580 gsm wool, woven for us in one width',
      'Two deep flap pockets and one inside',
      'Half lined in cotton, with bound seams',
      'Three horn-look corozo buttons',
    ],
    care: WOOL_CARE,
    rating: 4.9,
    spread: [80, 7, 1, 0, 0],
    fits: [2, 71, 15],
    with: [
      'brackenrib-crew-knit',
      'wide-leg-twill-trouser',
      'fisherman-beanie',
      'cobble-low-sneaker',
    ],
  },
  {
    id: 'brackenrib-crew-knit',
    name: 'Brackenrib Crew Knit',
    kind: 'knit',
    category: 'Knitwear',
    who: ['Women', 'Men'],
    material: 'Wool',
    price: 11800,
    colors: [CREAM, FERN, PLUM],
    sizes: CLOTHING_SIZES,
    made: { 'Cream/S': 3, 'Plum/XXL': 0 },
    fit: 'Unisex, regular fit',
    text: 'A crew neck in soft lambswool, knitted in the round so there is no side seam to rub. Ribbed at the neck, cuffs and hem.',
    details: [
      'Seven-gauge lambswool, two ply',
      'Knitted in the round, with no side seams',
      'Deep ribbed cuffs that push up and stay up',
      'A spare hank of yarn comes with it, for mending',
    ],
    care: WOOL_CARE,
    rating: 4.7,
    spread: [120, 28, 6, 1, 1],
    fits: [18, 124, 14],
    with: [
      'wide-leg-twill-trouser',
      'longmere-wool-coat',
      'pleated-midi-skirt',
      'fisherman-beanie',
    ],
  },
  {
    id: 'everyday-heavy-tee',
    name: 'Everyday Heavy Tee',
    kind: 'tee',
    category: 'Shirts & tees',
    who: ['Men', 'Women'],
    material: 'Cotton',
    price: 4200,
    colors: [INK, STONE, CREAM, CLAY],
    sizes: CLOTHING_SIZES,
    isBestseller: true,
    fit: 'Unisex, boxy fit',
    text: 'The tee we wear to work: thick enough to hold its shape and to hide what is under it, with a neck that stays flat.',
    details: [
      '260 gsm organic cotton jersey',
      'Bound neck, sewn twice',
      'Shrunk before it is cut, so it stays the size you bought',
    ],
    care: COTTON_CARE,
    rating: 4.6,
    spread: [290, 78, 20, 9, 5],
    fits: [31, 309, 62],
    with: [
      'fieldwork-overshirt',
      'wide-leg-twill-trouser',
      'quarry-chore-jacket',
      'cobble-low-sneaker',
    ],
  },
  {
    id: 'wide-leg-twill-trouser',
    name: 'Wide-Leg Twill Trouser',
    kind: 'trousers',
    category: 'Trousers & skirts',
    who: ['Women', 'Men'],
    material: 'Cotton',
    price: 11200,
    colors: [OAT, CHARCOAL, FERN],
    sizes: CLOTHING_SIZES,
    made: { 'Fern/L': 2 },
    fit: 'Unisex, high waist, wide leg',
    text: 'A high waist and a wide, straight leg in brushed cotton twill, pressed with a crease that lasts about a week and looks better after.',
    details: [
      '300 gsm brushed cotton twill',
      'Deep front pockets, one button pocket behind',
      'An extra inch in the hem, to let down',
    ],
    care: COTTON_CARE,
    rating: 4.5,
    spread: [88, 28, 10, 3, 2],
    fits: [22, 94, 15],
    with: [
      'brackenrib-crew-knit',
      'everyday-heavy-tee',
      'cobble-low-sneaker',
      'longmere-wool-coat',
    ],
  },
  {
    id: 'pleated-midi-skirt',
    name: 'Pleated Midi Skirt',
    kind: 'skirt',
    category: 'Trousers & skirts',
    who: ['Women'],
    material: 'Cotton',
    price: 7200,
    was: 9600,
    colors: [RUST, INK, SKY],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    made: { XS: 0, 'Rust/S': 2, 'Sky/M': 1 },
    fit: 'Sits at the waist, falls to mid-calf',
    text: 'Soft pleats stitched down at the hip, so it swings from there and lies flat above. The last of the run, in three colors.',
    details: [
      'Washed cotton poplin',
      'Pleats stitched down to the hip',
      'Side button, with a spare inside the band',
    ],
    care: COTTON_CARE,
    rating: 4.8,
    spread: [53, 9, 2, 0, 0],
    fits: [6, 52, 6],
    with: [
      'brackenrib-crew-knit',
      'seaglass-linen-shirt',
      'market-canvas-tote',
      'longmere-wool-coat',
    ],
  },
  {
    id: 'linen-day-dress',
    name: 'Linen Day Dress',
    kind: 'dress',
    category: 'Dresses',
    who: ['Women'],
    material: 'Linen',
    price: 14800,
    colors: [SKY, CLAY, CREAM],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    made: { 'Clay/L': 0 },
    isNew: true,
    fit: 'Easy fit, tied at the waist',
    text: 'Flax linen, washed until it stops arguing. A V neck, short sleeves, a belt of its own and pockets you can use.',
    details: [
      '190 gsm washed flax linen',
      'Pockets in both side seams',
      'A belt of its own, on loops you can snip off',
    ],
    care: LINEN_CARE,
    rating: 4.7,
    spread: [74, 18, 4, 1, 0],
    fits: [7, 77, 13],
    with: [
      'market-canvas-tote',
      'cobble-low-sneaker',
      'longmere-wool-coat',
      'brackenrib-crew-knit',
    ],
  },
  {
    id: 'market-canvas-tote',
    name: 'Market Canvas Tote',
    kind: 'tote',
    category: 'Accessories',
    who: ['Women', 'Men'],
    material: 'Canvas',
    price: 5800,
    colors: [OAT, INK, FERN],
    sizes: [ONE_SIZE],
    isBestseller: true,
    fit: '17 inches wide, 15 inches tall',
    text: 'A tote that stands up on its own and carries a week of vegetables. The handles go over a coat sleeve.',
    details: [
      '18 oz cotton canvas, one layer',
      'Handles sewn through the base, not just the sides',
      'One inside pocket, big enough for a phone and keys',
    ],
    care: CANVAS_CARE,
    rating: 4.9,
    spread: [285, 21, 3, 1, 0],
    fits: [0, 310, 0],
    with: [
      'fieldwork-overshirt',
      'linen-day-dress',
      'fisherman-beanie',
      'everyday-heavy-tee',
    ],
  },
  {
    id: 'cobble-low-sneaker',
    name: 'Cobble Low Sneaker',
    kind: 'sneakers',
    category: 'Accessories',
    who: ['Women', 'Men'],
    material: 'Canvas',
    price: 13500,
    colors: [CREAM, CHARCOAL],
    sizes: SHOE_SIZES,
    made: { 'Cream/6': 0, 'Cream/11': 2 },
    fit: 'US unisex sizes, true to size',
    text: 'A plain low sneaker in waxed canvas on a stitched rubber sole. The sole comes off, so we can put a new one on.',
    details: [
      'Waxed cotton canvas upper',
      'Stitched rubber sole, which we replace',
      'Cork insole that takes the shape of your foot',
    ],
    care: CANVAS_CARE,
    rating: 4.4,
    spread: [46, 16, 7, 3, 1],
    fits: [15, 52, 6],
    with: [
      'wide-leg-twill-trouser',
      'everyday-heavy-tee',
      'quarry-chore-jacket',
      'linen-day-dress',
    ],
  },
  {
    id: 'fisherman-beanie',
    name: 'Fisherman Beanie',
    kind: 'beanie',
    category: 'Accessories',
    who: ['Women', 'Men'],
    material: 'Wool',
    price: 3600,
    colors: [RUST, OAT, INK, FERN],
    sizes: [ONE_SIZE],
    made: { 'Fern/One size': 0 },
    isBestseller: true,
    fit: 'One size, stretches to fit',
    text: 'A short ribbed beanie in the same lambswool as our knits, with a cuff you turn up once.',
    details: [
      'Lambswool, ribbed for stretch',
      'Knitted in one piece, closed by hand',
      'Sits above the ears, or over them unrolled',
    ],
    care: WOOL_CARE,
    rating: 4.8,
    spread: [158, 24, 5, 1, 0],
    fits: [0, 188, 0],
    with: [
      'brackenrib-crew-knit',
      'longmere-wool-coat',
      'fieldwork-overshirt',
      'market-canvas-tote',
    ],
  },
  {
    id: 'quarry-chore-jacket',
    name: 'Quarry Chore Jacket',
    kind: 'chore-jacket',
    category: 'Outerwear',
    who: ['Men'],
    material: 'Canvas',
    price: 16800,
    colors: [FERN, INK],
    sizes: CLOTHING_SIZES,
    made: { S: 2, M: 1, L: 3, XL: 0, XXL: 2, XS: 1 },
    fit: 'Straight fit, room for a knit',
    text: 'A canvas work jacket with two patch pockets that take a whole hand and a tape measure. Stiff on day one, yours by spring.',
    details: [
      '12 oz cotton canvas, garment-washed',
      'Two patch pockets, bar-tacked at the corners',
      'Three-panel sleeves, so your arms go up',
    ],
    care: COTTON_CARE,
    rating: 4.6,
    spread: [37, 11, 3, 1, 0],
    fits: [4, 40, 8],
    with: [
      'everyday-heavy-tee',
      'wide-leg-twill-trouser',
      'fisherman-beanie',
      'cobble-low-sneaker',
    ],
  },
  {
    id: 'seaglass-linen-shirt',
    name: 'Seaglass Linen Shirt',
    kind: 'shirt',
    category: 'Shirts & tees',
    who: ['Men', 'Women'],
    material: 'Linen',
    price: 6800,
    was: 9800,
    colors: [SKY, CREAM],
    sizes: CLOTHING_SIZES,
    made: { XS: 0, 'Sky/M': 2, 'Cream/L': 1, XXL: 0 },
    fit: 'Unisex, loose fit',
    text: 'A short-sleeved linen shirt with a curved hem, for the two hot weeks and under a jacket the rest of the year. Last sizes.',
    details: [
      '160 gsm washed flax linen',
      'One chest pocket with a flap',
      'Real shell buttons, two spare',
    ],
    care: LINEN_CARE,
    rating: 4.5,
    spread: [27, 9, 4, 1, 0],
    fits: [3, 29, 9],
    with: [
      'wide-leg-twill-trouser',
      'market-canvas-tote',
      'pleated-midi-skirt',
      'cobble-low-sneaker',
    ],
  },
];

const BY_ID = new Map(PIECES.map(piece => [piece.id, piece]));
export const findPiece = (id: string | undefined) => BY_ID.get(id ?? '');
export const pieces = (ids: readonly string[]) =>
  ids.flatMap(id => BY_ID.get(id) ?? []);

/** How many ratings a piece has. */
export const ratings = (piece: Piece) =>
  piece.spread.reduce((sum, count) => sum + count, 0);

/** The run made of a color in a size, before anything sold. */
export const madeOf = (piece: Piece, color: string, size: string) =>
  piece.made?.[`${color}/${size}`] ?? piece.made?.[size] ?? 12;

export const isOneSize = (piece: Piece) => piece.sizes[0] === ONE_SIZE;

export interface ShopSection {
  title: string;
  text: string;
  /** What the breadcrumb calls it, when the title is a phrase. */
  crumb?: string;
  /** Two of its pieces, for a section that opens as a collection. */
  pictures?: { id: string; color: string }[];
  has: (piece: Piece) => boolean;
}

/** The shop's sections, by the last part of their address. */
export const SECTIONS: Record<string, ShopSection> = {
  new: {
    title: 'New in',
    text: 'Fresh from the cutting table, in small runs.',
    has: piece => Boolean(piece.isNew),
  },
  women: {
    title: 'Women',
    text: 'A long coat, a dress that likes the wind, and knits to go under both.',
    pictures: [
      { id: 'longmere-wool-coat', color: 'Rust' },
      { id: 'linen-day-dress', color: 'Sky' },
    ],
    has: piece => piece.who.includes('Women'),
  },
  men: {
    title: 'Men',
    text: 'Work jackets, heavy shirts and trousers with room to kneel.',
    pictures: [
      { id: 'quarry-chore-jacket', color: 'Fern' },
      { id: 'fieldwork-overshirt', color: 'Ink' },
    ],
    has: piece => piece.who.includes('Men'),
  },
  knitwear: {
    title: 'Knitwear',
    text: 'Lambswool, knitted in the round and easy to mend.',
    has: piece => piece.kind === 'knit' || piece.kind === 'beanie',
  },
  accessories: {
    title: 'Accessories',
    text: 'What goes on your head, on your feet and over your shoulder.',
    has: piece => piece.category === 'Accessories',
  },
  sale: {
    title: 'Last of the run',
    crumb: 'Sale',
    text: 'The final sizes of colors we won’t dye again, and still mended for free.',
    pictures: [
      { id: 'pleated-midi-skirt', color: 'Rust' },
      { id: 'seaglass-linen-shirt', color: 'Sky' },
    ],
    has: piece => piece.was !== undefined,
  },
};
