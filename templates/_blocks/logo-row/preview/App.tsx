import { LogoRow } from './blocks/logo-row';

// The block on its own, with invented customers.
export default function App() {
  return (
    <LogoRow
      caption="Read in more than 400 book clubs, from Millbrook to the coast"
      logos={[
        { icon: 'book-open', name: 'Fernhill Books' },
        { icon: 'kiwi-bird', name: 'Kestrel Works' },
        { icon: 'leaf', name: 'Moss & Main' },
        { icon: 'lightbulb', name: 'Paper Lantern' },
        { icon: 'water', name: 'Driftwood Co.' },
        { icon: 'compass', name: 'Brackenborough Readers' },
      ]}
    />
  );
}
