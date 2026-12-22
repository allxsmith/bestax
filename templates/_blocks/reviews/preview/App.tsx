import { useState } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  RatingLine,
  ReviewItem,
  ReviewSummary,
  ReviewToolbar,
  WriteReview,
  filterReviews,
  reviewSpread,
  spreadAverage,
  type Review,
  type ReviewSort,
} from './blocks/reviews';
import { Grinder } from './Pictures';

// An invented hand coffee grinder and its buyers. Nobody here is real.
const REVIEWS: Review[] = [
  {
    id: 'r1',
    name: 'Odile P.',
    stars: 5,
    title: 'Even grind, no static',
    text: 'Thirty turns for a cup, and the grounds fall straight into the jar with none clinging to the sides. The steps click, so I can find my setting again.',
    date: '2026-11-28',
    details: 'Bought the steel body',
    verified: true,
    helpful: 41,
  },
  {
    id: 'r2',
    name: 'Ravi K.',
    stars: 5,
    title: 'Quiet enough for mornings',
    text: 'Nobody wakes up. It fits a bag for travel and the handle folds flat.',
    date: '2026-11-12',
    details: 'Bought the steel body',
    verified: true,
    helpful: 28,
  },
  {
    id: 'r3',
    name: 'Tamsin W.',
    stars: 4,
    title: 'Small jar',
    text: 'Lovely to use. The jar only holds enough for two cups, so a pot for four takes two rounds.',
    date: '2026-10-30',
    details: 'Bought the walnut body',
    verified: true,
    helpful: 19,
    reply:
      'Thanks, Tamsin. A larger jar that fits the same thread comes out in spring, and we will write to you when it does.',
  },
  {
    id: 'r4',
    name: 'Joon H.',
    stars: 3,
    title: 'Stiff at first',
    text: 'The first week took real effort on a fine setting. It eased once the burrs wore in.',
    date: '2026-10-14',
    details: 'Bought the walnut body',
    helpful: 11,
  },
  {
    id: 'r5',
    name: 'Callum F.',
    stars: 5,
    title: 'Worth the wait',
    text: 'Three weeks from order to door, which they told me up front. Solid, and nothing rattles.',
    date: '2026-10-02',
    details: 'Bought the steel body',
    verified: true,
    helpful: 7,
  },
];

const spread = reviewSpread(REVIEWS);
const average = spreadAverage(spread);

// The block on its own: the rating line, the summary whose rows filter by
// stars, the sorted list, and "Write a review", which opens the form.
export default function App() {
  const [stars, setStars] = useState<number[]>([]);
  const [sort, setSort] = useState<ReviewSort>('helpful');
  const [query, setQuery] = useState('');
  const [writing, setWriting] = useState(false);
  const [mine, setMine] = useState<string>();
  const shown = filterReviews(REVIEWS, { stars, sort, query });
  return (
    <Section>
      <Container>
        <Flex alignItems="center" gap="4" mb="6">
          <Box
            p="0"
            mb="0"
            shadow="shadowless"
            overflow="hidden"
            className="preview-picture"
          >
            <Grinder />
          </Box>
          <div>
            <Title as="h1" textSize="3" textWeight="bold" mb="2">
              The Millrace grinder
            </Title>
            <RatingLine
              value={average}
              count={REVIEWS.length}
              href="#reviews"
            />
          </div>
        </Flex>
        <Columns gap="6" id="reviews">
          <Column sizeTablet="4">
            <Title as="h2" textSize="4" mb="5">
              Reviews
            </Title>
            <ReviewSummary
              average={average}
              count={REVIEWS.length}
              spread={spread}
              stars={stars}
              onStarsChange={setStars}
            >
              <Button isFullwidth mt="5" onClick={() => setWriting(true)}>
                <Icon name="pen" />
                <span>Write a review</span>
              </Button>
            </ReviewSummary>
            {mine ? (
              <Paragraph role="status" textSize="7" textColor="grey" mt="3">
                Your review, "{mine}", is waiting to be checked.
              </Paragraph>
            ) : null}
          </Column>
          <Column>
            <ReviewToolbar
              count={shown.length}
              stars={stars}
              onStarsChange={setStars}
              sort={sort}
              onSortChange={setSort}
              query={query}
              onQueryChange={setQuery}
              searchPlaceholder="Search reviews, such as jar"
            />
            {shown.length ? (
              shown.map(review => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  brand="Millrace"
                  headingAs="h3"
                  onReport={() => undefined}
                />
              ))
            ) : (
              <EmptyState
                title="No review matches"
                description="Take a filter off, or search for another word."
              />
            )}
          </Column>
        </Columns>
      </Container>
      <WriteReview
        open={writing}
        onClose={() => setWriting(false)}
        questions={[
          {
            name: 'body',
            label: 'Body you bought',
            options: ['Steel', 'Walnut'],
          },
          {
            name: 'brew',
            label: 'How you brew',
            options: ['Pour over', 'Press', 'Espresso'],
          },
        ]}
        sentText="Your review shows here once we have checked it came from an order, usually within a day. In this demo it is kept in your browser only."
        onSubmit={review => setMine(review.title)}
      />
    </Section>
  );
}
