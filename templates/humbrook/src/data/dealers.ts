// The shops that come to the big room's call. They're guests there and nowhere
// else, so the team's list, its doors and its search don't have them. Like
// everyone at Marrowby they're made up.

export interface Dealer {
  id: string;
  name: string;
  first: string;
}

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

const dealerOf = (name: string, id?: string): Dealer => {
  const [first] = name.split(' ');
  return { id: id ?? `dealer-${first.toLowerCase()}`, name, first };
};

/** Rowan is the same guest who reads along with other calls. */
export const DEALERS: Dealer[] = [
  dealerOf('Rowan Wickham', 'rowan'),
  ...NAMES.map(name => dealerOf(name)),
];

export const isDealer = (id: string) => DEALERS.some(one => one.id === id);
