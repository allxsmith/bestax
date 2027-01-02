export const NAME = 'Eavesholt';
export const FULL_NAME = 'Eavesholt Architects';
export const ADDRESS = 'The Old Net Loft, Saltmarsh';
export const EMAIL = 'hello@eavesholt.example';
export const PHONE = '555-0163';
export const DEMO_LINE =
  'A demo. The practice, its people and its buildings are made up.';

export const LINKS = [
  { label: 'The street', to: '/', within: '/buildings/*' },
  { label: 'How it goes', to: '/how' },
  { label: 'Who we are', to: '/who' },
];

export interface Person {
  name: string;
  about: string;
  /** The building to ask them about, by its id. */
  ask: string;
  /** The shape over their name, in drawings/marks.tsx. */
  roof: 'slope' | 'arch' | 'peaks' | 'flat' | 'steps';
}

export const PEOPLE: Person[] = [
  {
    name: 'Ines Calloway',
    about: 'Started it in 2016',
    ask: 'reedmace-house',
    roof: 'slope',
  },
  {
    name: 'Dov Lindqvist',
    about: 'Draws, and builds the models',
    ask: 'saltmarsh-library',
    roof: 'arch',
  },
  {
    name: 'Marisol Pike',
    about: 'On site every Tuesday',
    ask: 'kiln-row',
    roof: 'peaks',
  },
  {
    name: 'Tobias Wren',
    about: 'Talks to the town',
    ask: 'oxbow-school',
    roof: 'flat',
  },
  {
    name: 'Hana Ferris',
    about: 'Learning, second year',
    ask: 'larkmoor-clinic',
    roof: 'steps',
  },
];

export const TAKING_ON = [
  { id: 'houses', label: 'Houses', value: 'From June' },
  { id: 'small', label: 'Small jobs', value: 'From April' },
  {
    id: 'public',
    label: 'Schools and public buildings',
    value: 'Full this year',
  },
];
