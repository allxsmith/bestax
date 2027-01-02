// What Jot, the team's AI helper, wrote about a call: the moments in it, what
// it may have decided, and what to know if you missed it. They were written in
// advance, and the record says so. Each names the sentence it came from, so
// nobody has to take Jot's word for it, and nothing counts until a person
// confirms it.

export interface JotMoment {
  id: string;
  title: string;
  /** The sentence it starts at. */
  line: string;
}

export interface JotDecision {
  id: string;
  text: string;
  /** Who Jot thinks has it to do. */
  owner: string;
  line: string;
}

export interface JotNotes {
  call: string;
  /** The channel it was in, which Jot has to be let into. */
  channel: string;
  moments: JotMoment[];
  decisions: JotDecision[];
  catchUps: { id: string; text: string; line: string }[];
}

export const JOT_NOTES: JotNotes[] = [
  {
    call: 'label-proof',
    channel: 'haywain',
    moments: [
      { id: 'small-type', title: 'The small type', line: 'said-1' },
      { id: 'making-room', title: 'Making room', line: 'said-5' },
      { id: 'two-versions', title: 'Two versions', line: 'said-8' },
      { id: 'battery', title: 'The battery rating', line: 'said-13' },
      { id: 'fold', title: 'The fold', line: 'said-20' },
      { id: 'a-yes', title: 'A yes from everyone', line: 'said-23' },
      { id: 'ten', title: 'Ten for the show', line: 'said-26' },
    ],
    decisions: [
      {
        id: 'right-hand-label',
        text: 'The right-hand label goes to the printer',
        owner: 'perrin',
        line: 'said-25',
      },
      {
        id: 'no-address',
        text: 'The web address comes off the label',
        owner: 'perrin',
        line: 'said-7',
      },
      {
        id: 'battery-rating',
        text: 'The battery rating goes by the charging socket',
        owner: 'ludo',
        line: 'said-15',
      },
      {
        id: 'ten-back',
        text: 'Ten labels are held back for the show bikes',
        owner: 'perrin',
        line: 'said-27',
      },
    ],
    catchUps: [
      {
        id: 'van',
        text: 'The new labels are on the van Thursday.',
        line: 'said-25',
      },
      {
        id: 'fold',
        text: 'The frame number clears the fold by four millimeters.',
        line: 'said-22',
      },
      {
        id: 'box',
        text: 'The web address is still on the box, twice.',
        line: 'said-6',
      },
    ],
  },
];
