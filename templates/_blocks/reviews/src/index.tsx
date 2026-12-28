/**
 * A product's reviews: the rating line under its name (`RatingLine`), the
 * average with the spread over the stars as bars (`ReviewSummary`), one
 * review with who wrote it, what they bought and the team's reply
 * (`ReviewItem`), the row that says what is filtered and sorts the list
 * (`ReviewToolbar`), and the form to write one, with its errors and its
 * thank-you (`ReviewForm`, and `WriteReview`, the same in a Modal).
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import { PaleTag } from '../pale-tones';
import './reviews.css';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  Delete,
  Flex,
  Icon,
  Input,
  LinkButton,
  Modal,
  Paragraph,
  Progress,
  Rate,
  Select,
  Span,
  Strong,
  Tag,
  TextArea,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import {
  REVIEW_SORTS,
  formatReviewDate,
  type Review,
  type ReviewSort,
} from './reviews';

export {
  REVIEW_SORTS,
  filterReviews,
  formatReviewDate,
  reviewSpread,
  spreadAverage,
  type Review,
  type ReviewSort,
} from './reviews';

const plural = (count: number) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? 'review' : 'reviews'}`;

/**
 * A rating as stars, to read and not to set: whole, half and empty ones,
 * and one image to a screen reader, named "4.8 out of 5".
 */
export function Stars({
  value,
  size,
  label,
}: {
  /** From 0 to 5. A half star shows from a quarter up to three quarters. */
  value: number;
  size?: 'small' | 'medium';
  /** The image's name. Left out, it's the value "out of 5". */
  label?: string;
}) {
  return (
    <Span
      role="img"
      aria-label={label ?? `${value} out of 5`}
      className={['review-stars', size ? `is-${size}` : '']
        .filter(Boolean)
        .join(' ')}
    >
      {[1, 2, 3, 4, 5].map(star => {
        const part = value - (star - 1);
        return (
          <Icon
            key={star}
            name={part >= 0.25 && part < 0.75 ? 'star-half-stroke' : 'star'}
            variant={part >= 0.25 ? 'solid' : 'regular'}
            size="small"
            textColor={part >= 0.25 ? 'warning' : 'grey-light'}
            aria-hidden
          />
        );
      })}
    </Span>
  );
}

/** The line under a product's name: its stars, the average and the count, which can link to the reviews. */
export function RatingLine({
  value,
  count,
  href,
  size,
}: {
  value: number;
  count: number;
  /** Where the reviews are, such as `#reviews`. Left out, the count is plain words. */
  href?: string;
  size?: 'small';
}) {
  return (
    <Span
      textSize={size === 'small' ? '7' : undefined}
      className="review-rating-line"
    >
      <Stars value={value} size={size} />
      <Strong>{value}</Strong>
      {href ? (
        <a href={href} className="review-rating-link">
          {plural(count)}
        </a>
      ) : (
        <Span textColor="grey">{plural(count)}</Span>
      )}
    </Span>
  );
}

export interface ReviewSummaryProps {
  /** The average, out of five. */
  average: number;
  /** How many reviews there are. */
  count: number;
  /** How many gave each number of stars, five first (`reviewSpread`). */
  spread: number[];
  /** The stars the list is narrowed to. With `onStarsChange`, each bar's row is a button that sets them. */
  stars?: number[];
  /** Called with the stars to show when a row is pressed. Left out, the rows are plain. */
  onStarsChange?: (stars: number[]) => void;
  /** Under the bars, such as a fit meter or the "Write a review" button. */
  children?: ReactNode;
  className?: string;
}

/** The average, its stars and the count, over the spread of the stars as bars. */
export function ReviewSummary({
  average,
  count,
  spread,
  stars = [],
  onStarsChange,
  children,
  className,
}: ReviewSummaryProps) {
  const most = Math.max(...spread, 1);
  return (
    <Block mb="0" className={className}>
      <Flex alignItems="flex-end" gap="3">
        <Span textSize="1" textWeight="bold" className="review-summary-average">
          <Strong>{average}</Strong>
        </Span>
        <Block mb="1">
          <Stars value={average} size="medium" />
          <Paragraph textSize="7" textColor="grey">
            {plural(count)}
          </Paragraph>
        </Block>
      </Flex>
      <Block mt="5" mb="0" className="review-spread">
        {spread.map((each, at) => {
          const star = 5 - at;
          const on = stars.includes(star);
          const row = (
            <>
              <Span className="review-spread-star" aria-hidden="true">
                {star}
                <Icon name="star" size="small" textColor="warning" />
              </Span>
              <Progress
                value={each}
                max={most}
                color="warning"
                size="small"
                aria-hidden="true"
                className="review-spread-bar"
              />
              <Span
                textColor="grey"
                className="review-spread-count"
                aria-hidden="true"
              >
                {each.toLocaleString('en-US')}
              </Span>
            </>
          );
          const name = `${star} ${star === 1 ? 'star' : 'stars'}: ${plural(each)}`;
          return onStarsChange ? (
            <Button
              type="button"
              key={star}
              size="small"
              className="review-spread-row"
              aria-label={name}
              aria-pressed={on}
              onClick={() =>
                onStarsChange(
                  on ? stars.filter(s => s !== star) : [...stars, star]
                )
              }
            >
              {row}
            </Button>
          ) : (
            <Block key={star} mb="0" className="review-spread-row">
              <Span visibility="sr-only">{name}</Span>
              {row}
            </Block>
          );
        })}
      </Block>
      {children}
    </Block>
  );
}

/** The words a review writes, for another language. */
export interface ReviewItemLabels {
  verified?: string;
  /** The reply's head, from the brand's name. */
  team?: (brand: string) => string;
  helpful?: string;
  /** The helpful button's words, from its count. */
  yes?: (count: number) => string;
  report?: string;
  reported?: string;
}

export interface ReviewItemProps {
  review: Review;
  /** The brand, which heads the team's reply. */
  brand: string;
  /** The heading a review's title is, for the page's outline. */
  headingAs?: 'h3' | 'h4' | 'h5';
  /**
   * Whether this reader has marked the review helpful. Left out, the review
   * keeps the vote itself and adds it to `review.helpful`, which then counts
   * everyone else's. Given, the page holds the vote, and `review.helpful` is
   * the whole count.
   */
  voted?: boolean;
  /** Called when a reader marks the review helpful, or takes that back. */
  onHelpful?: (review: Review, helpful: boolean) => void;
  /** Called when a reader reports the review. Left out, the review has no Report. */
  onReport?: (review: Review) => void;
  /** A BCP 47 tag the date is written in. */
  locale?: string;
  labels?: ReviewItemLabels;
}

/** One review: who wrote it, what they bought, their words, and the team's reply. */
export function ReviewItem({
  review,
  brand,
  headingAs = 'h4',
  voted,
  onHelpful,
  onReport,
  locale,
  labels,
}: ReviewItemProps) {
  const [ownVote, setOwnVote] = useState(false);
  const [reported, setReported] = useState(false);
  const helpful = voted ?? ownVote;
  const count =
    (review.helpful ?? 0) + (voted === undefined && ownVote ? 1 : 0);
  return (
    <article className="review">
      <Flex alignItems="center" gap="3">
        <Avatar
          name={review.name}
          color="primary"
          size="48x48"
          aria-hidden="true"
          className="review-avatar"
        />
        <Block mb="0" className="review-who">
          <Flex alignItems="center" flexWrap="wrap" columnGap="2">
            <Strong>{review.name}</Strong>
            {review.verified ? (
              <PaleTag color="success" isRounded>
                <Icon name="circle-check" size="small" />
                <span>{labels?.verified ?? 'Verified buyer'}</span>
              </PaleTag>
            ) : null}
          </Flex>
          {review.details ? (
            <Paragraph textSize="7" textColor="grey">
              {review.details}
            </Paragraph>
          ) : null}
        </Block>
        <Span textSize="7" textColor="grey" className="review-date">
          <time dateTime={review.date}>
            {formatReviewDate(review.date, locale)}
          </time>
        </Span>
      </Flex>
      <Flex alignItems="center" flexWrap="wrap" columnGap="2" mt="3">
        <Stars value={review.stars} size="small" />
        <Title as={headingAs} textSize="6" textWeight="semibold" mb="0">
          {review.title}
        </Title>
      </Flex>
      <Paragraph mt="2">{review.text}</Paragraph>
      {review.reply ? (
        <Box shadow="shadowless" bgColor="scheme-main-ter" p="4" mt="4" mb="0">
          <Paragraph textSize="7" textWeight="semibold" mb="1">
            <Icon name="reply" size="small" textColor="grey" />{' '}
            <Strong>{(labels?.team ?? (each => `${each} team`))(brand)}</Strong>
          </Paragraph>
          <Paragraph textSize="7">{review.reply}</Paragraph>
        </Box>
      ) : null}
      <Flex alignItems="center" gap="2" mt="3">
        <Span textSize="7" textColor="grey">
          {labels?.helpful ?? 'Helpful?'}
        </Span>
        <ToggleButton
          size="small"
          color="primary"
          pressed={helpful}
          onPressedChange={next => {
            setOwnVote(next);
            onHelpful?.(review, next);
          }}
        >
          <Icon name="thumbs-up" size="small" />
          <span>{(labels?.yes ?? (each => `Yes (${each})`))(count)}</span>
        </ToggleButton>
        {onReport ? (
          <LinkButton
            type="button"
            variant="text"
            size="small"
            disabled={reported}
            onClick={() => {
              setReported(true);
              onReport(review);
            }}
          >
            {reported
              ? (labels?.reported ?? 'Reported')
              : (labels?.report ?? 'Report')}
          </LinkButton>
        ) : null}
      </Flex>
    </article>
  );
}

export interface ReviewToolbarProps {
  /** How many reviews the list shows now. */
  count: number;
  /** The stars the list is narrowed to, each shown as a Tag that takes it off. */
  stars?: number[];
  onStarsChange?: (stars: number[]) => void;
  sort: ReviewSort;
  onSortChange: (sort: ReviewSort) => void;
  /** What the search box holds. With `onQueryChange`, the row has a search box. */
  query?: string;
  onQueryChange?: (query: string) => void;
  /** The search box's hint. */
  searchPlaceholder?: string;
}

/** The row over a list of reviews: a search, the sort, the count and what is filtered. */
export function ReviewToolbar({
  count,
  stars = [],
  onStarsChange,
  sort,
  onSortChange,
  query = '',
  onQueryChange,
  searchPlaceholder = 'Search reviews',
}: ReviewToolbarProps) {
  return (
    <Block mb="4">
      <Flex alignItems="center" flexWrap="wrap" gap="2" mb="3">
        {onQueryChange ? (
          <Block mb="0" className="review-search">
            <Input
              type="search"
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              iconLeftName="magnifying-glass"
              value={query}
              onChange={event => onQueryChange(event.target.value)}
            />
          </Block>
        ) : null}
        <Block mb="0" className="review-sort">
          <Select
            aria-label="Sort reviews by"
            value={sort}
            onChange={event => onSortChange(event.target.value as ReviewSort)}
          >
            {REVIEW_SORTS.map(each => (
              <option key={each.value} value={each.value}>
                {each.label}
              </option>
            ))}
          </Select>
        </Block>
      </Flex>
      <Flex alignItems="center" flexWrap="wrap" gap="2">
        <Span textSize="7" textColor="grey" role="status">
          {plural(count)}
        </Span>
        {[...stars]
          .sort((a, b) => b - a)
          .map(star => {
            const name = `${star} ${star === 1 ? 'star' : 'stars'}`;
            return (
              <Tag key={star} isRounded size="medium">
                {name}
                {onStarsChange ? (
                  <Delete
                    size="small"
                    ariaLabel={`Remove ${name}`}
                    onClick={() => onStarsChange(stars.filter(s => s !== star))}
                  />
                ) : null}
              </Tag>
            );
          })}
      </Flex>
    </Block>
  );
}

/** A question the form asks with a select, such as the size bought. */
export interface ReviewQuestion {
  /** The key its answer is kept under. */
  name: string;
  label: string;
  options: string[];
}

/** A review as the form hands it over. */
export interface ReviewDraft {
  stars: number;
  title: string;
  text: string;
  /** Each question's answer, by its name. */
  answers: Record<string, string>;
}

/** The words the form writes, for another language or another product. */
export interface ReviewFormLabels {
  rating?: string;
  /** The word for each number of stars, one first. */
  ratingWords?: string[];
  headline?: string;
  review?: string;
  /** Beside the checkbox, such as that the review is the buyer's own. */
  honest?: ReactNode;
  cancel?: string;
  send?: string;
  noStars?: string;
  /** The text is too short, from the fewest characters it takes. */
  tooShort?: (min: number) => string;
  noHeadline?: string;
  notHonest?: string;
  /** Under the text, from how many characters it holds. */
  characters?: (count: number) => string;
  /** The line over the form when it was sent with problems, from what is wrong. */
  problems?: (problems: string[]) => string;
}

export interface ReviewFormProps {
  /** Asked with selects, such as the size and the fabric bought. */
  questions?: ReviewQuestion[];
  /** The fewest characters a review's text takes. */
  minLength?: number;
  /** Called with the review once it has no problems. Where it goes is the template's. */
  onSubmit: (review: ReviewDraft) => void;
  /** Called by Cancel. Left out, the form has none. */
  onCancel?: () => void;
  /** The form's id, for a submit button outside it (`form={id}`). */
  id?: string;
  /** Leaves the form's own buttons out, for a page that draws them elsewhere, as `WriteReview` does in its foot. */
  hideActions?: boolean;
  labels?: ReviewFormLabels;
}

const WORDS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

type Problem = 'stars' | 'title' | 'text' | 'honest';

/** What each problem is called in the line over the form. */
const MISSING: Record<Problem, string> = {
  stars: 'a star rating',
  title: 'a headline',
  text: 'a few more words',
  honest: 'the tick that it is your own view',
};

const COUNTS = [
  'One thing is',
  'Two things are',
  'Three things are',
  'Four things are',
];

const PROBLEMS = (problems: string[]) =>
  `${COUNTS[problems.length - 1] ?? `${problems.length} things are`} missing: ${
    problems.length > 1
      ? `${problems.slice(0, -1).join(', ')} and ${problems[problems.length - 1]}`
      : problems[0]
  }.`;

/**
 * The form a buyer writes a review in: stars, what they bought, a headline,
 * their words with a count, and a tick that the view is their own. Sent
 * with something missing, it says what in one line, marks each field and
 * moves to the first.
 */
export function ReviewForm({
  questions = [],
  minLength = 30,
  onSubmit,
  onCancel,
  id: givenId,
  hideActions,
  labels,
}: ReviewFormProps) {
  const ownId = useId();
  const id = givenId ?? ownId;
  const formRef = useRef<HTMLFormElement>(null);
  const [stars, setStars] = useState(0);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [honest, setHonest] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // How many times it was sent. What is missing is a new alert each time, so
  // the same line twice is read out twice.
  const [tries, setTries] = useState(0);

  const length = text.trim().length;
  const found: Problem[] = [];
  if (stars < 1) found.push('stars');
  if (!title.trim()) found.push('title');
  if (length < minLength) found.push('text');
  if (!honest) found.push('honest');
  // Problems show once the form has been sent, and each clears as it's fixed.
  const problems = tries > 0 ? found : [];
  const has = (problem: Problem) => problems.includes(problem);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTries(now => now + 1);
    if (found.length) {
      // To the first field with a problem, once its error is on the page.
      const first = found[0];
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>(`[data-review-field="${first}"]`)
          ?.focus()
      );
      return;
    }
    onSubmit({
      stars,
      title: title.trim(),
      text: text.trim(),
      // Read from the questions as they are now, so each one shown is answered.
      answers: Object.fromEntries(
        questions.map(each => [
          each.name,
          answers[each.name] ?? each.options[0],
        ])
      ),
    });
  };

  const tooShort = (
    labels?.tooShort ??
    (min => `Write at least ${min} characters, so others can learn from it.`)
  )(minLength);

  return (
    <form id={id} ref={formRef} onSubmit={submit} noValidate>
      {problems.length ? (
        <Box
          key={tries}
          shadow="shadowless"
          bgColor="danger"
          backgroundColorShade="soft"
          display="flex"
          gap="3"
          p="3"
          mb="4"
          role="alert"
        >
          <Icon
            name="triangle-exclamation"
            textColor="danger"
            colorShade="on-scheme"
          />
          <Span textSize="7">
            <Strong>
              {(labels?.problems ?? PROBLEMS)(
                problems.map(each => MISSING[each])
              )}
            </Strong>
          </Span>
        </Box>
      ) : null}
      <Block
        mb="4"
        className={
          has('stars') ? 'review-form-stars is-danger' : 'review-form-stars'
        }
      >
        <Rate
          label={labels?.rating ?? 'Your rating'}
          value={stars}
          onChange={setStars}
          size="large"
          color="warning"
          showText
          texts={labels?.ratingWords ?? WORDS}
          data-review-field="stars"
          aria-invalid={has('stars') ? true : undefined}
          aria-describedby={has('stars') ? `${id}-stars-problem` : undefined}
        />
        {has('stars') ? (
          <Paragraph
            id={`${id}-stars-problem`}
            textSize="7"
            textColor="danger"
            colorShade="on-scheme"
            mt="1"
          >
            {labels?.noStars ?? 'Pick from one to five stars.'}
          </Paragraph>
        ) : null}
      </Block>
      {questions.length ? (
        <Columns isMultiline gap="3" mb="0">
          {questions.map(question => (
            <Column key={question.name} sizeTablet="half">
              <Select
                label={question.label}
                isFullwidth
                value={answers[question.name] ?? question.options[0]}
                onChange={event =>
                  setAnswers({
                    ...answers,
                    [question.name]: event.target.value,
                  })
                }
              >
                {question.options.map(option => (
                  <option key={option}>{option}</option>
                ))}
              </Select>
            </Column>
          ))}
        </Columns>
      ) : null}
      <Input
        label={labels?.headline ?? 'Headline'}
        value={title}
        maxLength={80}
        required
        onChange={event => setTitle(event.target.value)}
        data-review-field="title"
        color={has('title') ? 'danger' : undefined}
        aria-invalid={has('title') ? true : undefined}
        message={
          has('title')
            ? (labels?.noHeadline ?? 'Give your review a headline.')
            : undefined
        }
        messageColor="danger"
      />
      <TextArea
        label={labels?.review ?? 'Your review'}
        rows={3}
        value={text}
        required
        onChange={event => setText(event.target.value)}
        data-review-field="text"
        color={has('text') ? 'danger' : undefined}
        aria-invalid={has('text') ? true : undefined}
        message={
          has('text')
            ? tooShort
            : (
                labels?.characters ??
                (count => (count === 1 ? '1 character' : `${count} characters`))
              )(length)
        }
        messageColor={has('text') ? 'danger' : undefined}
      />
      <Block mb="0">
        <Checkbox
          checked={honest}
          required
          onChange={event => setHonest(event.target.checked)}
          data-review-field="honest"
          aria-invalid={has('honest') ? true : undefined}
          aria-describedby={has('honest') ? `${id}-honest-problem` : undefined}
        >
          {' '}
          {labels?.honest ??
            'I bought this, and this review is my own honest view'}
        </Checkbox>
        {has('honest') ? (
          <Paragraph
            id={`${id}-honest-problem`}
            textSize="7"
            textColor="danger"
            colorShade="on-scheme"
            mt="1"
          >
            {labels?.notHonest ?? 'Tick the box to say the view is your own.'}
          </Paragraph>
        ) : null}
      </Block>
      {hideActions ? null : (
        <Buttons mt="5" mb="0" isRight>
          {onCancel ? (
            <Button type="button" onClick={onCancel}>
              {labels?.cancel ?? 'Cancel'}
            </Button>
          ) : null}
          <Button type="submit" color="primary">
            <Icon name="paper-plane" />
            <span>{labels?.send ?? 'Send review'}</span>
          </Button>
        </Buttons>
      )}
    </form>
  );
}

export interface WriteReviewProps extends Omit<
  ReviewFormProps,
  'id' | 'hideActions' | 'onCancel'
> {
  /** Whether the dialog is open. */
  open: boolean;
  /** Called to close it: by its close button, Escape, Cancel or "Back to reviews". */
  onClose: () => void;
  /** The dialog's title. */
  title?: string;
  /** The thank-you's heading, once the review is sent. */
  sentTitle?: ReactNode;
  /** The thank-you's line, such as when the review will show. */
  sentText?: ReactNode;
  /** The thank-you's button. */
  backLabel?: string;
}

/**
 * The review form in a Modal, with its buttons in the foot. Once a review
 * is sent the dialog thanks the buyer in the form's place, and the next
 * time it opens it starts empty again.
 */
export function WriteReview({
  open,
  onClose,
  title = 'Write a review',
  sentTitle = 'Thank you',
  sentText = 'Your review shows here once we have checked it came from an order.',
  backLabel = 'Back to reviews',
  onSubmit,
  labels,
  ...form
}: WriteReviewProps) {
  const id = useId();
  const [sent, setSent] = useState(false);
  // Each opening starts with an empty form, however the last one was closed.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSent(false);
  }
  const close = onClose;
  // Sending takes the Send button away with focus on it, so focus moves to
  // the thank-you's button and stays in the dialog.
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (sent) backRef.current?.focus();
  }, [sent]);
  return (
    <Modal
      type="card"
      active={open}
      onClose={close}
      modalCardTitle={title}
      modalCardFoot={
        <Buttons isRight mb="0" className="review-dialog-actions">
          {sent ? (
            <Button type="button" ref={backRef} color="primary" onClick={close}>
              {backLabel}
            </Button>
          ) : (
            <>
              <Button type="button" onClick={close}>
                {labels?.cancel ?? 'Cancel'}
              </Button>
              <Button type="submit" form={id} color="primary">
                <Icon name="paper-plane" />
                <span>{labels?.send ?? 'Send review'}</span>
              </Button>
            </>
          )}
        </Buttons>
      }
    >
      {/* Here before the thank-you is, so that is read out as it arrives. */}
      <div role="status">
        {sent ? (
          <Block textAlign="centered" py="5" mb="0">
            <Box
              shadow="shadowless"
              bgColor="success"
              backgroundColorShade="soft"
              display="inline-flex"
              p="4"
              mb="4"
            >
              <Icon
                name="check"
                size="medium"
                textColor="success"
                colorShade="on-scheme"
              />
            </Box>
            <Title as="h3" textSize="5" textWeight="semibold" mb="2">
              {sentTitle}
            </Title>
            <Paragraph className="review-dialog-thanks">{sentText}</Paragraph>
          </Block>
        ) : null}
      </div>
      {open && !sent ? (
        <ReviewForm
          {...form}
          id={id}
          hideActions
          labels={labels}
          onSubmit={review => {
            onSubmit(review);
            setSent(true);
          }}
        />
      ) : null}
    </Modal>
  );
}
