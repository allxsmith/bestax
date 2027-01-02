// The shops that come to the big room's call. They're guests there and nowhere
// else, so the team's list, its doors and its search don't have them. Like
// everyone at Marrowby they're made up.

export interface Dealer {
  id: string;
  name: string;
  first: string;
  /** What their initials are drawn on, dark enough for white ones. */
  color: string;
}

const COLORS = [
  '#287a74',
  '#a9573a',
  '#8a6318',
  '#7d5a7d',
  '#4b6473',
  '#52703f',
];

const NAMES = [
  'Odile Farraday',
  'Bram Hollowick',
  'Tamsin Orrey',
  'Ivo Pennick',
  'Maren Tolliver',
  'Dashiell Crake',
  'Nell Abernow',
  'Soren Vickery',
  'Pilar Ainscough',
  'Gus Thackery',
  'Wren Halloway',
  'Otis Marlpit',
  'Fenna Drury',
  'Cyril Boothman',
  'Lark Ennisby',
  'Hugo Stanwick',
  'Ione Larkspur',
];

const dealerOf = (name: string, k: number, id?: string): Dealer => {
  const [first] = name.split(' ');
  return {
    id: id ?? `dealer-${first.toLowerCase()}`,
    name,
    first,
    color: COLORS[k % 6],
  };
};

/** Rowan is the same guest who reads along with other calls. */
export const DEALERS: Dealer[] = [
  dealerOf('Rowan Wickham', 0, 'rowan'),
  ...NAMES.map((name, k) => dealerOf(name, k + 1)),
];

export const isDealer = (id: string) => DEALERS.some(one => one.id === id);
