/**
 * What a review is, and the sums and the narrowing a page of them needs,
 * with no React: the average, the spread over the stars, and the list
 * filtered by stars and sorted.
 */

export interface Review {
  id: string;
  /** Who wrote it, as shown, such as `Odile P.` */
  name: string;
  /** From one to five. */
  stars: number;
  title: string;
  text: string;
  /** When it was written, as an ISO date (`2026-11-28`), which the sort reads. */
  date: string;
  /** What they bought, such as `Bought M, usually M`. */
  details?: string;
  /** Whether the review came from an order. */
  verified?: boolean;
  /** How many readers found it helpful. */
  helpful?: number;
  /** The team's answer under it. */
  reply?: string;
}

export type ReviewSort = 'helpful' | 'newest' | 'highest' | 'lowest';

/** The sorts a page offers, in the order its select lists them. */
export const REVIEW_SORTS: { value: ReviewSort; label: string }[] = [
  { value: 'helpful', label: 'Most helpful' },
  { value: 'newest', label: 'Newest' },
  { value: 'highest', label: 'Highest rated' },
  { value: 'lowest', label: 'Lowest rated' },
];

/** A review's stars as a whole number from one to five. */
const starsOf = (review: Pick<Review, 'stars'>) =>
  Math.min(Math.max(Math.round(review.stars), 1), 5);

/**
 * How many reviews gave each number of stars, five first, as the summary's
 * bars read them.
 */
export function reviewSpread(reviews: Pick<Review, 'stars'>[]): number[] {
  const spread = [0, 0, 0, 0, 0];
  for (const review of reviews) spread[5 - starsOf(review)] += 1;
  return spread;
}

/** The average a spread comes to, to one decimal, or 0 with no reviews. */
export function spreadAverage(spread: number[]): number {
  const count = spread.reduce((sum, each) => sum + each, 0);
  if (count === 0) return 0;
  const stars = spread.reduce((sum, each, at) => sum + each * (5 - at), 0);
  return Math.round((stars / count) * 10) / 10;
}

const ORDER: Record<ReviewSort, (a: Review, b: Review) => number> = {
  helpful: (a, b) => (b.helpful ?? 0) - (a.helpful ?? 0),
  newest: (a, b) => b.date.localeCompare(a.date),
  highest: (a, b) => b.stars - a.stars,
  lowest: (a, b) => a.stars - b.stars,
};

/**
 * The reviews with any of `stars` (all of them when none is named), whose
 * words hold `query`, in the order `sort` gives. Ties keep the newest first.
 */
export function filterReviews(
  reviews: Review[],
  {
    stars = [],
    query = '',
    sort = 'helpful',
  }: { stars?: number[]; query?: string; sort?: ReviewSort } = {}
): Review[] {
  const words = query.trim().toLowerCase();
  return reviews
    .filter(review => stars.length === 0 || stars.includes(starsOf(review)))
    .filter(
      review =>
        !words ||
        [review.title, review.text, review.details ?? '', review.reply ?? '']
          .join(' ')
          .toLowerCase()
          .includes(words)
    )
    .sort((a, b) => ORDER[sort](a, b) || ORDER.newest(a, b));
}

/** A review's date for the eye: `Nov 28`, with the year once it isn't this one. */
export function formatReviewDate(
  date: string,
  locale = 'en-US',
  now = new Date()
): string {
  // The day alone, as written: a time after it would move it by a zone.
  const parts = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!parts) return date;
  const when = new Date(
    Number(parts[1]),
    Number(parts[2]) - 1,
    Number(parts[3])
  );
  if (Number.isNaN(when.getTime())) return date;
  return when.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: when.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}
