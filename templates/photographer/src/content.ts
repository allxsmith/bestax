/*
 * Everything the site says: the photographs, the series they belong to, the
 * prints, the workshops and the words around them. Every page reads from
 * here, so this is the file to make yours.
 */
import type { PaletteName } from './scenes/scene-kit';

export const SITE = {
  name: 'Ines Halloran',
  about:
    'Landscape and night-sky photographs from the northwest coast, its mountains and its dunes.',
  email: 'studio@ineshalloran.example',
};

export const NAV = [
  { label: 'Work', to: '/work', within: '/work/*' },
  { label: 'Prints', to: '/prints' },
  { label: 'Workshops', to: '/workshops' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

/** What a picture shows. `city` is the city-skyline scene, the rest wild-places. */
export type Place =
  | 'aurora-ridge'
  | 'mountain-lake'
  | 'sea-stacks'
  | 'dunes'
  | 'pine-forest'
  | 'city';

/** How a photograph is drawn. */
export interface Drawing {
  place: Place;
  palette: PaletteName;
  seed: number;
  /** Drawn left to right the other way, so two of one kind differ. */
  mirrored?: boolean;
}

export type Shape = 'landscape' | 'portrait' | 'square';

export interface Photo extends Drawing {
  title: string;
  where: string;
  when: string;
  series: string;
  shape: Shape;
  /** The lens, the aperture, the time and the ISO. */
  made: string;
}

export const PHOTOS: Photo[] = [
  {
    title: 'Corona over Carrow',
    where: 'Carrow Ridge',
    when: 'March 2026',
    series: 'northern-lights',
    place: 'aurora-ridge',
    palette: 'aurora',
    seed: 2,
    shape: 'landscape',
    made: '14mm, f/2.8, 8s, ISO 3200',
  },
  {
    title: 'Lough Venn, first light',
    where: 'Lough Venn',
    when: 'June 2025',
    series: 'high-country',
    place: 'mountain-lake',
    palette: 'sunlit',
    seed: 3,
    shape: 'portrait',
    made: '24mm, f/11, 1/30s, ISO 100',
  },
  {
    title: 'The Needles',
    where: 'Skerry Point',
    when: 'October 2025',
    series: 'coastlines',
    place: 'sea-stacks',
    palette: 'dusk',
    seed: 1,
    shape: 'landscape',
    made: '35mm, f/8, 2s, ISO 100',
  },
  {
    title: 'Ardmoor, late',
    where: 'Ardmoor Dunes',
    when: 'August 2024',
    series: 'dune-sea',
    place: 'dunes',
    palette: 'ember',
    seed: 4,
    shape: 'square',
    made: '70mm, f/8, 1/250s, ISO 200',
  },
  {
    title: 'Harbor lights',
    where: 'Kelmouth',
    when: 'January 2026',
    series: 'after-dark',
    place: 'city',
    palette: 'night',
    seed: 1,
    shape: 'landscape',
    made: '50mm, f/5.6, 15s, ISO 200',
  },
  {
    title: 'Stillwater, blue hour',
    where: 'Lough Venn',
    when: 'February 2026',
    series: 'high-country',
    place: 'mountain-lake',
    palette: 'night',
    seed: 5,
    shape: 'square',
    made: '20mm, f/4, 20s, ISO 800',
  },
  {
    title: 'Fenwood in fog',
    where: 'Fenwood',
    when: 'November 2025',
    series: 'high-country',
    place: 'pine-forest',
    palette: 'day',
    seed: 2,
    shape: 'portrait',
    made: '85mm, f/5.6, 1/60s, ISO 400',
  },
  {
    title: 'Green on the ridge',
    where: 'Carrow Ridge',
    when: 'March 2025',
    series: 'northern-lights',
    place: 'aurora-ridge',
    palette: 'night',
    seed: 6,
    mirrored: true,
    shape: 'portrait',
    made: '14mm, f/2, 6s, ISO 2500',
  },
  {
    title: 'Skerry Point, midday',
    where: 'Skerry Point',
    when: 'May 2025',
    series: 'coastlines',
    place: 'sea-stacks',
    palette: 'day',
    seed: 3,
    mirrored: true,
    shape: 'landscape',
    made: '24mm, f/11, 1/125s, ISO 100',
  },
  {
    title: 'Dune shadows',
    where: 'Ardmoor Dunes',
    when: 'August 2024',
    series: 'dune-sea',
    place: 'dunes',
    palette: 'sunlit',
    seed: 2,
    shape: 'landscape',
    made: '100mm, f/8, 1/500s, ISO 100',
  },
  {
    title: 'Last tram home',
    where: 'Kelmouth',
    when: 'December 2025',
    series: 'after-dark',
    place: 'city',
    palette: 'dusk',
    seed: 3,
    shape: 'portrait',
    made: '35mm, f/2.8, 1/30s, ISO 1600',
  },
  {
    title: 'Pines under the aurora',
    where: 'Fenwood',
    when: 'March 2026',
    series: 'northern-lights',
    place: 'pine-forest',
    palette: 'aurora',
    seed: 4,
    shape: 'landscape',
    made: '14mm, f/2.8, 10s, ISO 3200',
  },
  {
    title: 'High tarn at dusk',
    where: 'Carrow Ridge',
    when: 'September 2025',
    series: 'high-country',
    place: 'mountain-lake',
    palette: 'dusk',
    seed: 7,
    mirrored: true,
    shape: 'landscape',
    made: '16mm, f/8, 4s, ISO 100',
  },
  {
    title: 'Embers on the sand',
    where: 'Ardmoor Dunes',
    when: 'July 2025',
    series: 'dune-sea',
    place: 'dunes',
    palette: 'dusk',
    seed: 5,
    shape: 'portrait',
    made: '50mm, f/9, 1/60s, ISO 100',
  },
  {
    title: 'Low-tide moon',
    where: 'Skerry Point',
    when: 'January 2025',
    series: 'coastlines',
    place: 'sea-stacks',
    palette: 'night',
    seed: 8,
    shape: 'square',
    made: '24mm, f/4, 25s, ISO 640',
  },
];

export const photoCalled = (title: string) => {
  const photo = PHOTOS.find(each => each.title === title);
  if (!photo) throw new Error(`No photograph is called "${title}".`);
  return photo;
};

export const yearOf = (photo: Photo) => photo.when.split(' ')[1];

export interface Series {
  slug: string;
  name: string;
  cover: Drawing;
  lead: string;
  story: string[];
  facts: { label: string; value: string }[];
}

export const SERIES: Series[] = [
  {
    slug: 'northern-lights',
    name: 'Northern Lights',
    cover: { place: 'aurora-ridge', palette: 'aurora', seed: 3 },
    lead: 'Three winters of watching a forecast, packing a thermos and driving north on the nights it said yes.',
    story: [
      'Most of those nights it was wrong. On the forty-one it wasn’t, the sky over Carrow Ridge went green, then violet, then did things I still don’t have words for.',
      'These are the frames I’d hang on my own wall. They’re quiet on purpose: a ridge, a few pines, one lit window, and the sky doing all the work.',
    ],
    facts: [
      { label: 'Shot over', value: 'Three winters' },
      { label: 'Where', value: 'Carrow Ridge and Fenwood' },
      { label: 'Nights out', value: '41, of about 120 tries' },
      { label: 'Kit', value: 'A wide fast lens, a tripod, a red headlamp' },
    ],
  },
  {
    slug: 'coastlines',
    name: 'Coastlines',
    cover: { place: 'sea-stacks', palette: 'dusk', seed: 2 },
    lead: 'The same mile of shore, in every weather it has.',
    story: [
      'I grew up a ten-minute walk from Skerry Point, and it took me years to photograph it well. I kept pointing the camera at the rocks. The rocks aren’t the picture. The water between them is.',
      'So I started going back with a tide table and no plan, and I waited for the sea to leave something behind.',
    ],
    facts: [
      { label: 'Shot over', value: 'Two years, and still going' },
      { label: 'Where', value: 'Skerry Point' },
      { label: 'Best tide', value: 'An hour after low water' },
      { label: 'Kit', value: 'Rubber boots and a lot of lens cloths' },
    ],
  },
  {
    slug: 'high-country',
    name: 'High Country',
    cover: { place: 'mountain-lake', palette: 'sunlit', seed: 4 },
    lead: 'Lakes that hold still for about nine minutes a day.',
    story: [
      'At first light, before the wind gets up, Lough Venn turns into a second sky. Then a fish rises, or a breeze comes over the ridge, and it’s a lake again.',
      'Most of this series is from those minutes. The rest is from the walk home, when the fog hadn’t noticed the sun yet.',
    ],
    facts: [
      { label: 'Shot over', value: 'A year of early mornings' },
      { label: 'Where', value: 'Lough Venn, Carrow Ridge and Fenwood' },
      { label: 'Alarm set for', value: '3:40 AM' },
      { label: 'Kit', value: 'A light tripod and a warm hat' },
    ],
  },
  {
    slug: 'dune-sea',
    name: 'Dune Sea',
    cover: { place: 'dunes', palette: 'ember', seed: 3 },
    lead: 'Sand is the only landscape I know that’s different by lunch.',
    story: [
      'The dunes at Ardmoor move a few feet a year, and their shadows move by the minute. I walked in along the edges so I wouldn’t leave a line of footprints through my own picture.',
      'I did anyway, twice. Those are the ones you won’t see here.',
    ],
    facts: [
      { label: 'Shot over', value: 'Two summers' },
      { label: 'Where', value: 'Ardmoor Dunes' },
      { label: 'Best light', value: 'The last forty minutes' },
      { label: 'Kit', value: 'A long lens, and tape over every seam' },
    ],
  },
  {
    slug: 'after-dark',
    name: 'After Dark',
    cover: { place: 'city', palette: 'night', seed: 1 },
    lead: 'What a harbor town does with its lights once everyone’s gone in.',
    story: [
      'I went to Kelmouth for a show and stayed out for the trams. A city at night has the same thing I look for on a ridge: a big dark shape, and one small lit window.',
    ],
    facts: [
      { label: 'Shot over', value: 'One winter' },
      { label: 'Where', value: 'Kelmouth' },
      { label: 'Best night', value: 'The first dry one after rain' },
      { label: 'Kit', value: 'One small lens, and a railing for a tripod' },
    ],
  },
];

export const seriesAt = (slug: string | null | undefined) =>
  SERIES.find(series => series.slug === slug);

export const photosIn = (slug: string) =>
  PHOTOS.filter(photo => photo.series === slug);

/** "2025 to 2026", or one year when that's all there is. */
export function yearsOf(photos: Photo[]) {
  const years = photos.map(yearOf).sort();
  const [first, last] = [years[0], years[years.length - 1]];
  return first === last ? first : `${first} to ${last}`;
}

/** "4 photographs, 2025 to 2026". */
export function seriesLine(slug: string) {
  const photos = photosIn(slug);
  return `${photos.length} photographs, ${yearsOf(photos)}`;
}

export const SIZES = [
  { value: 's', label: '12×16', price: 120 },
  { value: 'm', label: '20×28', price: 180 },
  { value: 'l', label: '28×40', price: 260 },
];

/** Each edition stops at 25. */
export const PRINTS = [
  { photo: photoCalled('Corona over Carrow'), left: 9 },
  { photo: photoCalled('The Needles'), left: 14 },
  { photo: photoCalled('Ardmoor, late'), left: 0 },
  { photo: photoCalled('High tarn at dusk'), left: 21 },
  { photo: photoCalled('Dune shadows'), left: 6 },
  { photo: photoCalled('Harbor lights'), left: 17 },
];

export const PAPER = [
  {
    icon: 'scroll',
    title: 'Cotton rag paper',
    text: 'Matte, heavy and rated to last a hundred years.',
  },
  {
    icon: 'signature',
    title: 'Signed and numbered',
    text: 'Each edition stops at 25. A certificate comes with it.',
  },
  {
    icon: 'truck-fast',
    title: 'Sent in a week',
    text: 'Flat or framed, tracked and insured, anywhere in the US.',
  },
];

export const QUESTIONS = [
  {
    question: 'How are prints sent?',
    answer:
      'Unframed prints travel flat between boards, and framed ones in a wooden crate. Both are tracked and insured.',
  },
  {
    question: 'Can I see the paper first?',
    answer:
      'Yes. I’ll mail you a small sample of the paper and a proof of the photograph for $10, taken off the print.',
  },
  {
    question: 'Do you frame?',
    answer:
      'In oak or black-stained ash, with a wide mat and museum glass. Framing adds two weeks.',
  },
  {
    question: 'What if it arrives damaged?',
    answer:
      'Send me a photo of the box and the print, and I’ll make and send you a new one.',
  },
];

export interface Workshop {
  name: string;
  when: string;
  where: string;
  level: string;
  price: number;
  booked: number;
  of: number;
  photo: Photo;
}

export const WORKSHOPS: Workshop[] = [
  {
    name: 'Night skies on Carrow Ridge',
    when: 'March 13 to 15, 2027',
    where: 'Carrow Ridge',
    level: 'All levels',
    price: 640,
    booked: 5,
    of: 8,
    photo: photoCalled('Green on the ridge'),
  },
  {
    name: 'Coast at blue hour',
    when: 'May 21 to 23, 2027',
    where: 'Skerry Point',
    level: 'Beginners welcome',
    price: 480,
    booked: 6,
    of: 6,
    photo: photoCalled('Low-tide moon'),
  },
  {
    name: 'Dunes in the long light',
    when: 'September 4 to 6, 2027',
    where: 'Ardmoor Dunes',
    level: 'Some experience',
    price: 520,
    booked: 2,
    of: 6,
    photo: photoCalled('Dune shadows'),
  },
];

export const NIGHT = [
  {
    icon: 'cloud-moon',
    title: 'Read the sky',
    text: 'At 5:00 PM we check the cloud and aurora forecasts together, and pick the spot.',
  },
  {
    icon: 'person-hiking',
    title: 'Walk in at dusk',
    text: 'A short walk with headlamps, while there’s still light to compose by.',
  },
  {
    icon: 'camera',
    title: 'Wait, then shoot',
    text: 'Focus on a star, take a test frame each, and pour the cocoa. When the sky moves, I’m beside you.',
  },
];

export const QUOTE = {
  quote:
    'Ines got eight of us, all strangers, onto a ridge at two in the morning, and every one of us came home with the shot.',
  name: 'Daniel Ferro',
  role: 'Night skies workshop, 2026',
};

export const RECOGNITION = [
  { label: '2025', value: 'Winner, Tidewrack Photography Prize' },
  { label: '2025', value: 'Edges of the Day, a solo show, Kelmouth' },
  { label: '2024', value: 'Shortlisted, Open Skies Awards' },
];

export const BAG = [
  { label: 'Body', value: 'A full-frame mirrorless' },
  { label: 'Lenses', value: '14mm, 24 to 70mm, 70 to 200mm' },
  { label: 'Support', value: 'A carbon tripod, a ball head' },
  { label: 'Light', value: 'A headlamp with a red setting' },
];
