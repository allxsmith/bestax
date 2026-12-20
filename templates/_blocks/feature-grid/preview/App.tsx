import { Button, Icon, Tag } from '@allxsmith/bestax-bulma';
import { FeatureGrid } from './blocks/feature-grid';
import { Band, SectionHead } from './blocks/marketing-kit';

const footer = (price: string) => (
  <>
    <Tag color="primary" isLight>
      {price}
    </Tag>
    <Button color="ghost" size="small">
      <span>More</span>
      <Icon name="arrow-right" />
    </Button>
  </>
);

// `?with=aside` gives the first card a tag beside its icon, for the
// browser tests.
const withAside =
  new URLSearchParams(window.location.search).get('with') === 'aside';

// The block on its own, as an invented bookshop's services.
export default function App() {
  return (
    <Band aria-labelledby="grid-title">
      <SectionHead
        id="grid-title"
        icon="book"
        eyebrow="Services"
        title="More than a bookshop"
        text="Six things we do besides selling books."
      />
      <FeatureGrid
        features={[
          {
            icon: 'book-open',
            title: 'Reading room',
            text: 'A quiet room upstairs, free for anyone with a book.',
            footer: footer('Free'),
            aside: withAside && (
              <Tag isRounded data-testid="aside">
                New
              </Tag>
            ),
          },
          {
            icon: 'mug-hot',
            title: 'Café',
            text: 'Coffee, tea and cake from the bakery next door.',
            footer: footer('From $3'),
          },
          {
            icon: 'gift',
            title: 'Gift wrapping',
            text: 'Any book wrapped while you wait.',
            footer: footer('$2'),
          },
          {
            icon: 'truck',
            title: 'Delivery',
            text: 'Next-day delivery anywhere in town.',
            footer: footer('$4'),
          },
          {
            icon: 'users',
            title: 'Book clubs',
            text: 'Four clubs that meet once a month.',
            footer: footer('Free'),
          },
          {
            icon: 'magnifying-glass',
            title: 'Book finding',
            text: "We track down the book you can't find.",
            footer: footer('Free'),
          },
        ]}
      />
    </Band>
  );
}
