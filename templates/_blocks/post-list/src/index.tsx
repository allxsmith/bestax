/**
 * A list of stories or news posts, as cards in a grid or as rows with the
 * cover beside the words: each has a cover, the section it sits in, its
 * title as a router link, a line about it and its byline. The first card
 * can run the grid's full width, and the list can end in Pagination.
 * `PostCard` and `PostRow` are a single post, for a page that lays its own
 * out, and `TintCover` is a cover for a post with no picture.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Cell,
  Column,
  Columns,
  Divider,
  Flex,
  Grid,
  Icon,
  Link,
  Pagination,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import './post-list.css';

/** The colors a category's Tag and a tinted cover take, in Bulma's names. */
export type PostColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** Bulma's two text families: the page's, and the second one a Theme sets. */
export type PostFamily = 'primary' | 'secondary';

export interface Post {
  /** The router path of the post's own page. */
  to: string;
  title: ReactNode;
  /** The section or category it sits in, with a color where it's drawn as a Tag. */
  category?: string | { label: string; color?: PostColor };
  /** A line or two about it. */
  dek?: ReactNode;
  /** Who wrote it, as it should read: "Maren Oakes", or "By the office". */
  byline?: ReactNode;
  /** After the byline: the date, or how long it takes to read. */
  meta?: ReactNode;
  /** The picture, which fills a 16 by 9 box: a scene with `fit="cover"`, or a `TintCover`. */
  cover?: ReactNode;
}

interface PostLook {
  /** The family titles and lines are set in. */
  family?: PostFamily;
  /** A category as small capitals above the title, or as a Tag in its color. */
  categoryStyle?: 'kicker' | 'tag';
  /** The heading a title is, by where the list sits in the page's outline. */
  headingLevel?: 'h2' | 'h3';
}

/**
 * A cover for a post with no picture, on a color's soft shade, which
 * follows the color scheme: a line from the story under a quote mark, or
 * one large icon. It fills the box it is put in, and the line's size follows
 * the box's width, so a narrow card shows all of a short one.
 */
export function TintCover({
  color = 'primary',
  quote,
  icon = 'quote-left',
  family,
}: {
  color?: PostColor;
  /** A line from the story, in italics. Without one, the icon stands alone. */
  quote?: ReactNode;
  icon?: string;
  family?: PostFamily;
}) {
  return (
    <Flex
      fullHeight
      flexDirection="column"
      justifyContent={quote ? 'space-between' : 'center'}
      alignItems={quote ? undefined : 'center'}
      p="5"
      bgColor={color}
      backgroundColorShade="soft"
      textColor={color}
      colorShade="on-scheme"
      aria-hidden={quote ? undefined : true}
      className="tint-cover"
    >
      <Icon
        name={icon}
        textSize={quote ? '4' : '2'}
        size={quote ? undefined : 'large'}
      />
      {quote && (
        <Paragraph
          className="tint-cover-quote"
          textTransform="italic"
          fontFamily={family}
        >
          {quote}
        </Paragraph>
      )}
    </Flex>
  );
}

/** The 16 by 9 box a cover fills, with rounded corners. */
function CoverBox({ children }: { children: ReactNode }) {
  return (
    <Block relative aspectRatio="16by9" radius="large" overflow="hidden" mb="0">
      <Block overlay mb="0">
        {children}
      </Block>
    </Block>
  );
}

function Category({
  category,
  categoryStyle,
}: {
  category: NonNullable<Post['category']>;
  categoryStyle: NonNullable<PostLook['categoryStyle']>;
}) {
  const { label, color = 'primary' } =
    typeof category === 'string' ? { label: category } : category;
  if (categoryStyle === 'tag') {
    return (
      <Tag isRounded backgroundColor={color} backgroundColorShade="soft">
        <Span textColor={color} colorShade="on-scheme">
          {label}
        </Span>
      </Tag>
    );
  }
  return (
    <Span
      textSize="7"
      textWeight="semibold"
      textTransform="uppercase"
      textColor="primary"
      colorShade="on-scheme"
    >
      {label}
    </Span>
  );
}

/** The byline in the text's own color, then the meta in grey. */
function Credit({ byline, meta }: Pick<Post, 'byline' | 'meta'>) {
  if (!byline && !meta) return null;
  return (
    <Paragraph textSize="7" textColor="grey" mt="3">
      {byline && <Strong textWeight="medium">{byline}</Strong>}
      {byline && meta && ' · '}
      {meta}
    </Paragraph>
  );
}

/** A post's words: its category, its title as a link, its line and its credit. */
function PostWords({
  post,
  featured,
  flush,
  family,
  categoryStyle = 'kicker',
  headingLevel = 'h3',
}: PostLook & {
  post: Post;
  featured?: boolean;
  /** With nothing above the words, so they start at their box's top. */
  flush?: boolean;
}) {
  const { to, title, category, dek, byline, meta } = post;
  const top = flush ? '0' : '4';
  return (
    <>
      {category && (
        <Block mt={top} mb="1">
          <Category category={category} categoryStyle={categoryStyle} />
        </Block>
      )}
      <Title
        as={headingLevel}
        textSize={featured ? '2' : '4'}
        textSizeMobile={featured ? '3' : undefined}
        textWeight="semibold"
        fontFamily={family}
        mt={category ? undefined : top}
        mb="2"
      >
        <Link as={RouterLink} to={to} textColor="inherit">
          {title}
        </Link>
      </Title>
      {dek && (
        <Paragraph textSize={featured ? '5' : undefined} fontFamily={family}>
          {dek}
        </Paragraph>
      )}
      <Credit byline={byline} meta={meta} />
    </>
  );
}

/** A post as a card: the cover, then the words under it. */
export function PostCard({
  post,
  ...look
}: PostLook & {
  post: Post;
}) {
  return (
    <article>
      {post.cover && <CoverBox>{post.cover}</CoverBox>}
      <PostWords post={post} flush={!post.cover} {...look} />
    </article>
  );
}

/** A post as a row: the cover at the left, the words beside it. */
export function PostRow({
  post,
  family,
  categoryStyle = 'kicker',
  headingLevel = 'h3',
}: PostLook & { post: Post }) {
  const { to, title, category, dek, byline, meta, cover } = post;
  return (
    <article>
      <Columns isMobile gap="5">
        {cover && (
          <Column sizeMobile="4" sizeTablet="3">
            <CoverBox>{cover}</CoverBox>
          </Column>
        )}
        <Column>
          {category && (
            <Block mb="1">
              <Category category={category} categoryStyle={categoryStyle} />
            </Block>
          )}
          <Title
            as={headingLevel}
            textSize="4"
            textSizeMobile="5"
            textWeight="semibold"
            fontFamily={family}
            mb="2"
          >
            <Link as={RouterLink} to={to} textColor="inherit">
              {title}
            </Link>
          </Title>
          {/* On a phone a cover leaves the words a narrow column, so a row with
            one keeps its title and byline and drops the line. */}
          {dek && (
            <Paragraph
              fontFamily={family}
              visibilityMobile={cover ? 'hidden' : undefined}
            >
              {dek}
            </Paragraph>
          )}
          <Credit byline={byline} meta={meta} />
        </Column>
      </Columns>
    </article>
  );
}

export interface PostPagination {
  /** How many pages there are. */
  total: number;
  /** The page on show, from 1. */
  current: number;
  onPageChange: (page: number) => void;
  /** In place of "Previous" and "Next", such as "Newer" and "Older". */
  previousLabel?: ReactNode;
  nextLabel?: ReactNode;
}

export function PostList({
  posts,
  layout = 'cards',
  columns = 3,
  featured,
  pagination,
  label,
  ...look
}: PostLook & {
  posts: Post[];
  /** Cards in a grid, or rows with a rule between them. */
  layout?: 'cards' | 'rows';
  /** How many cards across from a tablet up. */
  columns?: 2 | 3;
  /** Runs the first card the grid's full width, cover beside its words. */
  featured?: boolean;
  /** Bestax's Pagination under the list. Leave it out for a list on one page. */
  pagination?: PostPagination;
  /** What the pagination is called, for a screen reader. */
  label?: string;
}) {
  const pager = pagination && pagination.total > 1 && (
    <Pagination
      aria-label={label ?? 'Pages'}
      align="centered"
      mt="5"
      {...pagination}
    />
  );
  if (layout === 'rows') {
    return (
      <>
        {posts.map((post, index) => (
          <Block key={post.to} mb="0">
            {index > 0 && <Divider my="5" />}
            <PostRow post={post} {...look} />
          </Block>
        ))}
        {pager}
      </>
    );
  }
  const [lead, ...rest] = featured ? posts : [undefined, ...posts];
  return (
    <>
      {lead && <FeaturedPost post={lead} {...look} />}
      <Grid isFixed fixedCols={1} fixedColsTablet={columns} gap={5}>
        {rest.map(post => (
          <Cell key={post!.to}>
            <PostCard post={post!} {...look} />
          </Cell>
        ))}
      </Grid>
      {pager}
    </>
  );
}

/**
 * The list's lead, wide: its cover beside its words from a tablet up, and
 * above them on a phone, with a larger title and line.
 */
function FeaturedPost({ post, ...look }: PostLook & { post: Post }) {
  return (
    <article>
      <Columns isVCentered gap="5" mb="5">
        {post.cover && (
          <Column sizeTablet="7">
            <CoverBox>{post.cover}</CoverBox>
          </Column>
        )}
        <Column>
          <PostWords post={post} featured flush {...look} />
        </Column>
      </Columns>
    </article>
  );
}
