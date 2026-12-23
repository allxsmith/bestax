import { Suspense, lazy, useState } from 'react';
import {
  Block,
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  Skeleton,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import {
  ReviewItem,
  ReviewSummary,
  ReviewToolbar,
  WriteReview,
  filterReviews,
  type ReviewDraft,
  type ReviewSort,
} from '../blocks/reviews';
import { isOneSize, ratings, type Piece } from '../data/products';
import { writtenReviews } from '../data/reviews';
import { SHOP } from '../data/store';
import { useKept } from '../list';
import { ownReviews } from '../stores';
import { DisplayTitle } from './DisplayTitle';

// The one chart in the shop, so its library loads when the reviews do.
const FitChart = lazy(() => import('./FitChart'));

const FIT_ANSWERS = ['Runs small', 'True to size', 'Runs large'];
// The form starts on each question's first choice, so that one answers nothing.
const UNSAID = 'Rather not say';
const FEW = 3;

/** What buyers think of a piece: the ratings, how it fits, their words, and a form for yours. */
export function PieceReviews({ piece }: { piece: Piece }) {
  const user = useSession()?.user;
  const all = useKept(ownReviews);
  const own = all.filter(review => review.piece === piece.id);
  const written = [...own, ...writtenReviews(piece.id)];
  const [stars, setStars] = useState<number[]>([]);
  const [sort, setSort] = useState<ReviewSort>('helpful');
  const [query, setQuery] = useState('');
  const [everything, setEverything] = useState(false);
  const [writing, setWriting] = useState(false);

  const spread = piece.spread.map(
    (count, at) => count + own.filter(review => review.stars === 5 - at).length
  );
  const fits = piece.fits.map(
    (count, at) => count + own.filter(review => review.fit === at).length
  );
  const found = filterReviews(written, { stars, sort, query });
  const narrowed = stars.length > 0 || query.trim() !== '';
  const shown = everything || narrowed ? found : found.slice(0, FEW);

  const send = (draft: ReviewDraft) => {
    const { size, fit } = draft.answers;
    const now = new Date();
    ownReviews.set([
      {
        id: `own-${String(now.getTime())}`,
        piece: piece.id,
        name: user?.name ?? 'You',
        stars: draft.stars,
        title: draft.title,
        text: draft.text,
        details: piece.sizes.includes(size) ? `Bought ${size}` : undefined,
        // The day here, which the block reads as written.
        date: [
          now.getFullYear(),
          String(now.getMonth() + 1).padStart(2, '0'),
          String(now.getDate()).padStart(2, '0'),
        ].join('-'),
        fit: FIT_ANSWERS.includes(fit) ? FIT_ANSWERS.indexOf(fit) : undefined,
      },
      ...all,
    ]);
    // It is the newest, so the list is put in the order that shows it first.
    setStars([]);
    setQuery('');
    setSort('newest');
  };

  return (
    <>
      <Columns isDesktop gap="6">
        <Column sizeDesktop="4">
          <DisplayTitle as="h2" textSize="2" mb="5">
            Reviews
          </DisplayTitle>
          <ReviewSummary
            average={piece.rating}
            count={ratings(piece) + own.length}
            spread={spread}
            stars={stars}
            onStarsChange={setStars}
          >
            {!isOneSize(piece) && (
              <Block mt="5" mb="0">
                <Paragraph textSize="7" textWeight="semibold" mb="2">
                  How it fits
                </Paragraph>
                <Suspense fallback={<Skeleton lines={5} />}>
                  <FitChart fits={fits} />
                </Suspense>
              </Block>
            )}
            <Button isFullwidth mt="5" onClick={() => setWriting(true)}>
              <Icon name="pen" />
              <span>Write a review</span>
            </Button>
          </ReviewSummary>
        </Column>
        <Column>
          {written.length > 1 && (
            <ReviewToolbar
              count={shown.length}
              stars={stars}
              onStarsChange={setStars}
              sort={sort}
              onSortChange={setSort}
              query={query}
              onQueryChange={setQuery}
              searchPlaceholder="Search reviews"
            />
          )}
          {shown.map(review => (
            <ReviewItem
              key={review.id}
              review={review}
              brand={SHOP.name}
              headingAs="h3"
              onReport={
                own.some(each => each.id === review.id) ? undefined : () => {}
              }
            />
          ))}
          {shown.length === 0 && (
            <Paragraph>
              No written review matches. Most buyers leave stars and no words.
            </Paragraph>
          )}
          {!narrowed && found.length > FEW && (
            <Button
              aria-expanded={everything}
              onClick={() => setEverything(!everything)}
            >
              {everything
                ? 'Show fewer'
                : `Read all ${String(found.length)} written reviews`}
            </Button>
          )}
        </Column>
      </Columns>
      <WriteReview
        open={writing}
        onClose={() => setWriting(false)}
        title={`Review the ${piece.name}`}
        sentText="Your review is on the page now, first in the list. It stays in this browser."
        questions={
          isOneSize(piece)
            ? undefined
            : [
                {
                  name: 'size',
                  label: 'Size bought',
                  options: [UNSAID, ...piece.sizes],
                },
                {
                  name: 'fit',
                  label: 'How it fits',
                  options: [UNSAID, ...FIT_ANSWERS],
                },
              ]
        }
        onSubmit={send}
      />
    </>
  );
}
