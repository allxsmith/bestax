import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';
import {
  ReviewItem,
  ReviewSummary,
  ReviewToolbar,
  WriteReview,
  filterReviews,
  type ReviewSort,
} from '../blocks/reviews';
import { FABRICS, RATING, REVIEWS, REVIEW_COUNT, SIZES, STORE } from '../data';
import { fabricName } from '../sofa';

const QUESTIONS = [
  {
    name: 'size',
    label: 'Size you bought',
    options: SIZES.map(size => size.label),
  },
  {
    name: 'fabric',
    label: 'Fabric',
    options: FABRICS.map(fabric => fabricName(fabric.id)),
  },
];

/** The reviews, narrowed by stars and words, and the form to write one. */
export function Reviews() {
  // `?write` opens the form, so the product page's button can.
  const [asked, setAsked] = useSearchParams();
  const [stars, setStars] = useState<number[]>([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<ReviewSort>('helpful');
  const listRef = useRef<HTMLDivElement>(null);
  const found = filterReviews(REVIEWS, { stars, query, sort });
  return (
    <Band>
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="4"
        mb="6"
      >
        <div>
          <Title as="h1" textSize="2" mb="2">
            Reviews of the Settlewood Sofa
          </Title>
          <Paragraph>
            From people who bought one. This demo holds {REVIEWS.length} of
            them.
          </Paragraph>
        </div>
        <Button
          color="primary"
          onClick={() => setAsked({ write: '' }, { preventScrollReset: true })}
        >
          <Icon name="pen" />
          <span>Write a review</span>
        </Button>
      </Flex>
      <Columns gap="6">
        <Column sizeTablet="4">
          <Box>
            <ReviewSummary
              average={RATING.average}
              count={REVIEW_COUNT}
              spread={RATING.spread}
            />
          </Box>
        </Column>
        <Column>
          <ReviewToolbar
            count={found.length}
            stars={stars}
            onStarsChange={left => {
              // The tag pressed goes, so the focus moves on to the star buttons:
              // to all of them, since Enter held down would press just one.
              setStars(left);
              document.getElementById('stars')?.focus();
            }}
            sort={sort}
            onSortChange={setSort}
            query={query}
            onQueryChange={setQuery}
            searchPlaceholder="Search reviews, such as cat or velvet"
          />
          <Flex
            id="stars"
            tabIndex={-1}
            gap="2"
            flexWrap="wrap"
            my="4"
            role="group"
            aria-label="Stars"
          >
            {[5, 4, 3].map(star => (
              <Button
                key={star}
                size="small"
                isRounded
                color={stars.includes(star) ? 'primary' : undefined}
                aria-pressed={stars.includes(star)}
                onClick={() =>
                  setStars(
                    stars.includes(star)
                      ? stars.filter(each => each !== star)
                      : [...stars, star]
                  )
                }
              >
                {star} stars
              </Button>
            ))}
          </Flex>
          <div ref={listRef} tabIndex={-1} role="group" aria-label="Reviews">
            <Box>
              {found.length === 0 ? (
                <EmptyState
                  icon="magnifying-glass"
                  titleAs="h2"
                  title="No review says that"
                  description="Try another word, or take the stars off."
                >
                  <Button
                    onClick={() => {
                      setStars([]);
                      setQuery('');
                      // This button goes with the empty state.
                      listRef.current?.focus();
                    }}
                  >
                    Show every review
                  </Button>
                </EmptyState>
              ) : (
                found.map(review => (
                  <ReviewItem
                    key={review.id}
                    review={review}
                    brand={STORE.name}
                    headingAs="h3"
                  />
                ))
              )}
            </Box>
          </div>
        </Column>
      </Columns>
      <WriteReview
        open={asked.has('write')}
        onClose={() =>
          setAsked({}, { replace: true, preventScrollReset: true })
        }
        onSubmit={() => {
          // A real store would send the review here.
        }}
        questions={QUESTIONS}
        minLength={30}
        labels={{
          honest: 'I bought this sofa, and this review is my own honest view',
        }}
        sentText="In a real store it would show here once we had checked it came from an order. In this demo it goes nowhere."
      />
    </Band>
  );
}
