export interface Letter {
  name: string;
  street: string;
  text: string;
}

export const LETTERS: Letter[] = [
  {
    name: 'Ida Fontaine',
    street: 'Ferry Row',
    text: 'My grandson asked why the boat had to stop if everyone liked it. I have written to you because I had no answer.',
  },
  {
    name: 'Marcus Ellery',
    street: 'Bell Hill',
    text: 'Whoever drew up the raffle should run the trains.',
  },
  {
    name: 'R. Okonjo',
    street: 'Ropewalk Lane',
    text: 'Keep the limes. You can’t plant a hundred-year-old tree.',
  },
];

/** A show of hands, before the reader's own. */
export const POLL = {
  question: 'What should happen to the ferry?',
  answers: [
    { id: 'weekends', text: 'Keep it for weekends', votes: 700 },
    { id: 'lifeboat', text: 'Give it to the lifeboat crew', votes: 326 },
    { id: 'sell', text: 'Sell it', votes: 181 },
  ],
};
