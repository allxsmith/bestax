import { StatsBand } from './blocks/stats-band';

const FIGURES = [
  { icon: 'calendar', value: 'Since 1999', label: 'on the same corner' },
  { icon: 'book', value: '18,000', label: 'books on the shelves' },
  { icon: 'users', value: '4 clubs', label: 'that meet every month' },
  { icon: 'star', value: '4.9 of 5', label: 'from 860 reviews' },
];

// The block on its own, on each of its two tones.
export default function App() {
  return (
    <>
      <StatsBand
        figures={FIGURES}
        tone="soft"
        label="On primary's soft shade"
      />
      <StatsBand figures={FIGURES} tone="primary" label="On primary" />
    </>
  );
}
