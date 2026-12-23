/*
 * Everything the page says: the band, the album, the shows and the addresses.
 * Every page reads from here, so this is the file to make yours.
 */

export const SOCIALS = [
  {
    icon: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/',
  },
  { icon: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/' },
  { icon: 'x-twitter', label: 'X', href: 'https://x.com/' },
];

export const ALBUM = {
  title: 'Paper Moons',
  day: '2027-03-14',
  tracks: [
    { title: 'Paper Moons', time: '4:12', tag: 'Single' },
    { title: 'Lanterns', time: '3:48' },
    { title: 'Night Ferry', time: '5:01' },
    { title: 'Saltwater Hymn', time: '3:26' },
    { title: 'Moths at the Window', time: '4:40', tag: 'Single' },
    { title: 'Low Tide', time: '2:58' },
    { title: 'Meridian', time: '4:22' },
    { title: 'All the Small Hours', time: '3:55' },
    { title: 'Glass Harbor', time: '4:31' },
    { title: 'Goodnight, Kelmouth', time: '4:07' },
  ] as { title: string; time: string; tag?: string }[],
  credits: [
    { label: 'Written by', value: 'Moth & Meridian' },
    { label: 'Recorded', value: 'In a boathouse on the estuary' },
    { label: 'Mixed by', value: 'Odile Ward' },
    { label: 'Artwork', value: 'Drawn for this template' },
  ],
  vinyl: { title: 'Moon-white 12-inch', price: 28 },
};

/** The day the album is out, in words: "March 14". */
export const releaseDate = part(ALBUM.day, { month: 'long', day: 'numeric' });

export const BAND = {
  name: 'Moth & Meridian',
  line: `Two voices, a tape machine and a lot of reverb. Our second album, ${ALBUM.title}, is out ${releaseDate}.`,
  booking: 'booking@mothandmeridian.example',
  press: 'press@mothandmeridian.example',
};

/** The album's length, added up from its songs: "10 songs, 41 minutes". */
export const lengthLine = (() => {
  const seconds = ALBUM.tracks.reduce((sum, { time }) => {
    const [minutes, rest] = time.split(':').map(Number);
    return sum + minutes * 60 + rest;
  }, 0);
  return `${ALBUM.tracks.length} songs, ${Math.round(seconds / 60)} minutes`;
})();

export interface Show {
  /** `2027-03-20`. */
  day: string;
  city: string;
  venue: string;
  price: number;
  left: 'plenty' | 'few' | 'none';
  /** Who opens. */
  guest: string;
}

export const TOUR = { title: 'Spring tour', season: 'Spring 2027' };

export const DOORS = '7:00 PM';

export const SHOWS: Show[] = [
  ['2027-03-20', 'Kelmouth', 'The Lantern Room', 18, 'few', 'Saltglass'],
  ['2027-03-21', 'Ardmoor', 'Dune Hall', 20, 'plenty', 'Saltglass'],
  ['2027-03-26', 'Skerry Point', 'The Boathouse', 18, 'none', 'Saltglass'],
  ['2027-03-28', 'Brackwater', 'The Chapel', 22, 'plenty', 'Saltglass'],
  ['2027-04-01', 'Fernmouth', 'The Glasshouse', 20, 'none', 'Paper Lung'],
  ['2027-04-03', 'Hollowmere', 'Old Corn Exchange', 22, 'few', 'Paper Lung'],
  ['2027-04-08', 'Linnford', 'The Signal Box', 18, 'plenty', 'Paper Lung'],
  ['2027-04-10', 'Kelmouth', 'Harbor Festival', 30, 'none', 'Six more bands'],
  ['2027-04-15', 'Tarrow', 'The Reading Room', 18, 'plenty', 'Wren Alder'],
  ['2027-04-17', 'East Cairn', 'Tramshed Two', 20, 'plenty', 'Wren Alder'],
  ['2027-04-23', 'Oldhaven', 'The Sail Loft', 20, 'few', 'Wren Alder'],
  ['2027-04-24', 'Kelmouth', 'The Lantern Room', 18, 'plenty', 'Saltglass'],
].map(([day, city, venue, price, left, guest]) => ({
  day,
  city,
  venue,
  price,
  left,
  guest,
})) as Show[];

export const PAST = [
  { when: 'November 2026', city: 'Tarrow', venue: 'The Reading Room' },
  { when: 'August 2026', city: 'Oldhaven', venue: 'Low Tide Festival' },
  { when: 'May 2026', city: 'Linnford', venue: 'The Signal Box' },
];

/** `2027-03-20` as a Date, at midnight where the visitor is. */
export function toDate(day: string) {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date);
}

/** Part of a day in words: `part('2027-03-20', { month: 'short' })`. */
export function part(day: string, options: Intl.DateTimeFormatOptions) {
  return toDate(day).toLocaleDateString('en-US', options);
}

/** The shows still to come, today's included. */
export const upcoming = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return SHOWS.filter(show => toDate(show.day) >= today);
};

/** The tour in a line: "12 shows from March 20, 3 sold out". */
export const tourLine = () => {
  const shows = upcoming();
  if (!shows.length) return 'No dates right now';
  const from = part(shows[0].day, { month: 'long', day: 'numeric' });
  const soldOut = shows.filter(show => show.left === 'none').length;
  const line = `${shows.length} ${shows.length === 1 ? 'show' : 'shows'} from ${from}`;
  return soldOut ? `${line}, ${soldOut} sold out` : line;
};
