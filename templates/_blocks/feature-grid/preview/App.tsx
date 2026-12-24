import { Button, Flex, Icon, Span, Tag, Title } from '@allxsmith/bestax-bulma';
import { PaleTag } from './blocks/pale-tones';
import { FeatureGrid } from './blocks/feature-grid';
import { Band, SectionHead } from './blocks/marketing-kit';

const footer = (price: string) => (
  <>
    <PaleTag color="primary">{price}</PaleTag>
    <Button color="ghost" size="small">
      <span>More</span>
      <Icon name="arrow-right" />
    </Button>
  </>
);

// `?with=aside` gives the first card a tag beside its icon, and
// `?with=footers` gives two cards footers too wide for a phone's row, a price
// beside two tags and a label beside a price, for the browser tests.
const show = new URLSearchParams(window.location.search).get('with');
const withAside = show === 'aside';
const withFooters = show === 'footers';

const price = (text: string) => (
  <Title as="p" textSize="4" textWeight="semibold" mb="0">
    {text}
  </Title>
);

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
            footer: withFooters ? (
              <>
                {price('$12')}
                <Flex gap="1" flexWrap="wrap">
                  <PaleTag isRounded color="success">
                    <Icon name="leaf" size="small" />
                    <span>Vegetarian</span>
                  </PaleTag>
                  <Tag isRounded>
                    <Icon name="wheat-awn-circle-exclamation" size="small" />
                    <span>Gluten-free</span>
                  </Tag>
                </Flex>
              </>
            ) : (
              footer('From $3')
            ),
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
            footer: withFooters ? (
              <>
                <Span textColor="grey">Yearly membership</Span>
                {price('From $1,200')}
              </>
            ) : (
              footer('Free')
            ),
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
