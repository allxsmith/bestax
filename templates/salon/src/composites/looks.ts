import type { Status } from '../data/visits';

/** How each state of a visit looks: a word and an icon as well as a color. */
export const LOOK: Record<
  Status,
  {
    word: string;
    icon: string;
    color?: 'primary' | 'warning' | 'success';
  }
> = {
  done: { word: 'Done', icon: 'check', color: 'success' },
  chair: { word: 'With us', icon: 'scissors', color: 'primary' },
  here: { word: 'Waiting', icon: 'mug-hot', color: 'warning' },
  expected: { word: 'Booked', icon: 'clock' },
  break: { word: 'Break', icon: 'mug-saucer' },
};
