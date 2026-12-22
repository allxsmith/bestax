## A product's reviews: reviews

`src/blocks/reviews/` holds what a product page and a page of reviews show. `reviews.ts` is what
a review is and the sums over a list of them, with no React, and `index.tsx` draws them.

- **`Review`** is one review: `id`, `name`, `stars`, `title`, `text`, `date` (ISO, such as
  `2026-11-28`), and where they apply `details` (what was bought), `verified`, `helpful` and the
  team's `reply`.
- **`reviewSpread(reviews)`** counts the reviews at each number of stars, five first, and
  **`spreadAverage(spread)`** is the average it comes to. A shop with more reviews than the page
  holds passes its own counts instead. **`filterReviews(reviews, { stars, query, sort })`**
  narrows and orders a list.
- **`RatingLine`** goes under a product's name: stars, the average and the count, which links to
  the reviews with `href`. **`Stars`** is the stars alone, to read and not to set.
- **`ReviewSummary`** is the average over the spread as bars. With `stars` and `onStarsChange`
  each row is a button that filters the list by its stars. Its children go under the bars, such
  as the "Write a review" button.
- **`ReviewToolbar`** is the row over the list: a search (with `onQueryChange`), the sort, the
  count, and a tag for each star filter that takes it off.
- **`ReviewItem`** is one review. `brand` heads the team's reply. The helpful vote is kept in the
  component, and `onHelpful` and `onReport` tell the page, which is where a real shop would send
  them on. `headingAs` sets the title's heading level.
- **`WriteReview`** is the form in a `Modal`, opened with `open` and closed through `onClose`.
  `questions` adds selects, such as the size bought. Sent with something missing, it says what in
  one line, marks each field and moves to the first, and each problem clears as it is fixed.
  `onSubmit` receives the review once nothing is missing, and the dialog then thanks the buyer
  (`sentTitle`, `sentText`). **`ReviewForm`** is the same form for a page of its own.
- Nothing is sent anywhere: `onSubmit` is where the template, or a real shop, takes the review.
- `labels` on each holds the words it writes, for another language.
