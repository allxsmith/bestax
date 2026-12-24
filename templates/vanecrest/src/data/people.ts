// The demo's traders, every one invented. The order is how they stand on the
// leaderboard over all time.
type Tone = 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface Person {
  name: string;
  color: Tone;
}

export const PEOPLE: Person[] = [
  { name: 'Ines Halvard', color: 'primary' },
  { name: 'Theo Marchwell', color: 'link' },
  { name: 'Wren Okafor-Lind', color: 'success' },
  { name: 'Sami Rautavaara', color: 'warning' },
  { name: 'Priya Vancely', color: 'info' },
  { name: 'Felix Odunlade', color: 'danger' },
  { name: 'Mira Talbotte', color: 'primary' },
  { name: 'Cole Abernethy-Ruiz', color: 'link' },
  { name: 'Jonah Ekewell', color: 'success' },
  { name: 'Lena Ashbrook', color: 'warning' },
];
