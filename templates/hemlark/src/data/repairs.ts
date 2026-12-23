// What Hemlark mends, how long each takes, and the questions people ask first.
export const MENDS = [
  {
    title: 'Seams and tears',
    text: 'Resewn, or darned where it shows best.',
    time: 'About 1 week',
    piece: 'fieldwork-overshirt',
    color: 'Clay',
  },
  {
    title: 'Buttons and zippers',
    text: 'Matched to the ones it left with.',
    time: 'A few days',
    piece: 'longmere-wool-coat',
    color: 'Oat',
  },
  {
    title: 'Cuffs and knees',
    text: 'Rebound or patched in the same cloth.',
    time: 'About 2 weeks',
    piece: 'wide-leg-twill-trouser',
    color: 'Charcoal',
  },
  {
    title: 'Knits',
    text: 'Holes rewoven stitch by stitch.',
    time: 'About 3 weeks',
    piece: 'brackenrib-crew-knit',
    color: 'Fern',
  },
];

/** What can be wrong, each with the days until it is home again, the mail included. */
export const FAULTS = [
  { name: 'Tear', days: 14 },
  { name: 'Seam', days: 14 },
  { name: 'Button', days: 10 },
  { name: 'Zipper', days: 10 },
  { name: 'Worn cuff', days: 21 },
  { name: 'Hole in a knit', days: 28 },
  { name: 'Something else', days: 21 },
];

export const REPAIR_ANSWERS = [
  {
    question: 'Do I need the receipt?',
    answer:
      'No. The label inside has a batch number, and that is all we need. Bought it second-hand? Same deal.',
  },
  {
    question: 'Should I wash it first?',
    answer:
      'Yes please, and let it dry. We can’t mend a damp piece, and the menders thank you.',
  },
  {
    question: 'Can I pick a visible mend?',
    answer:
      'You can. Choose “Show it off” when you book, and we pick a thread that stands out.',
  },
];
