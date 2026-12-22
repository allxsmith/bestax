/**
 * Projects as cover cards in a grid, two or three across. `WorkGrid` takes
 * the projects and renders each with the template's own card, built from the
 * parts here: `WorkCard` (bare, or a shadowed Card), a cover (`PaletteCover`,
 * a poster on one palette color, or `SlotCover`, a band for a preview of the
 * template's), and `WorkMeta`, `WorkTitle`, `WorkTags`, `WorkDescription`,
 * `WorkFigures` and `WorkFooter` under it.
 *
 * Filtering is the page's: it hands `WorkGrid` the projects left, with the
 * filter-panel and results-bar blocks above it for the controls, the count
 * and the empty state.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './work-grid.css';
import type { CSSProperties, Key, ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Card,
  Cell,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Span,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';

export type CoverTone =
  | 'primary'
  | 'link'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'dark'
  | 'deep';

/**
 * Each tone's field, its words and its big icon: the color with its own
 * invert for the words, and a shade of it for the mark, lighter on a deep
 * color and darker on a bright one. `deep` is primary's 15 shade, and
 * `dark`, which has no shades, takes grey for its mark.
 */
const TONES = {
  primary: { field: {}, words: 'invert', mark: '60' },
  link: { field: {}, words: 'invert', mark: '80' },
  info: { field: {}, words: 'invert', mark: '40' },
  success: { field: {}, words: 'invert', mark: '30' },
  warning: { field: {}, words: 'invert', mark: '30' },
  danger: { field: {}, words: 'invert', mark: '35' },
  dark: { field: {}, words: 'invert', mark: undefined },
  deep: { field: { backgroundColorShade: '15' }, words: '95', mark: '40' },
} as const;

/** The one border the block draws, in the scheme's border color: no helper prop sets a border. */
const BORDER: CSSProperties = { border: '1px solid var(--bulma-border)' };

export function WorkGrid<T>({
  items,
  itemKey,
  columns = 2,
  children,
}: {
  items: readonly T[];
  itemKey: (item: T) => Key;
  /**
   * How many across at most: 2 (one on a phone), or 3 (two on a tablet, one on
   * a phone), counted by the grid's own width, as Bulma's fixed grid does.
   */
  columns?: 2 | 3;
  /** Each project's card. */
  children: (item: T) => ReactNode;
}) {
  return (
    <Grid
      isFixed
      fixedCols={1}
      fixedColsTablet={2}
      fixedColsDesktop={columns}
      gap={3}
    >
      {items.map(item => (
        <Cell key={itemKey(item)}>{children(item)}</Cell>
      ))}
    </Grid>
  );
}

/**
 * A project's card: its cover, then its words. `bare` sets them on the page
 * with no box; `card` is a shadowed Card with the words padded, laid out as
 * a column so the footers along a row line up. With `to`, a click anywhere
 * on the card opens that route, and the title stays the one link a keyboard
 * and a screen reader meet.
 */
export function WorkCard({
  surface = 'bare',
  cover,
  to,
  children,
}: {
  surface?: 'bare' | 'card';
  cover: ReactNode;
  /** The route a click anywhere on the card opens: the title's own `to`. */
  to?: string;
  children: ReactNode;
}) {
  // An empty link over the whole card, for a pointer alone. work-grid.css
  // puts what a visitor can press inside the card above it.
  const whole = to && (
    <Link as={RouterLink} to={to} overlay aria-hidden tabIndex={-1} />
  );
  if (surface === 'card')
    return (
      <Card
        className="work-card"
        fullHeight
        pos="relative"
        display="flex"
        flexDirection="column"
      >
        {cover}
        <Card.Content flexGrow="1" display="flex" flexDirection="column">
          {children}
        </Card.Content>
        {whole}
      </Card>
    );
  return (
    <Flex
      className="work-card"
      fullHeight
      pos="relative"
      flexDirection="column"
    >
      {cover}
      <Flex flexDirection="column" flexGrow="1" mt="4">
        {children}
      </Flex>
      {whole}
    </Flex>
  );
}

/**
 * A poster for a cover: the client's wordmark with an icon, a line, and the
 * icon again, large, in a shade of the cover's color.
 */
export function PaletteCover({
  tone,
  icon,
  wordmark,
  line,
  size = 'tile',
  className,
}: {
  tone: CoverTone;
  /** A Font Awesome icon's name. */
  icon: string;
  wordmark: ReactNode;
  line: ReactNode;
  /**
   * `tile`: four by three. `row`: from a tablet up, a fixed height, so the
   * covers along a row of unequal columns line up. `hero`: wide and short
   * from a tablet up, for a page's opening.
   */
  size?: 'tile' | 'row' | 'hero';
  /** A class for the template's own font. */
  className?: string;
}) {
  const color = tone === 'deep' ? 'primary' : tone;
  const { field, words, mark } = TONES[tone];
  return (
    <Flex
      className={['work-cover', `is-${size}`, className]
        .filter(Boolean)
        .join(' ')}
      pos="relative"
      flexDirection="column"
      justifyContent="space-between"
      overflow="hidden"
      aspectRatio="4by3"
      radius="large"
      p={size === 'hero' ? undefined : '5'}
      bgColor={color}
      {...field}
      textColor={color}
      colorShade={words}
    >
      <Span className="work-cover-wordmark" textSize="5" textWeight="bold">
        {/* A margin that follows the reading direction, as no helper's does. */}
        <Icon name={icon} style={{ marginInlineEnd: '0.25rem' }} />
        {wordmark}
      </Span>
      <Span
        className="work-cover-mark"
        pos="absolute"
        textColor={mark ? color : 'grey'}
        colorShade={mark}
        aria-hidden
      >
        <Icon name={icon} />
      </Span>
      <Span
        className="work-cover-line"
        pos="relative"
        textSize="3"
        textSizeMobile="4"
        textWeight="bold"
      >
        {line}
      </Span>
    </Flex>
  );
}

/**
 * A band for a cover of the template's own, such as a preview: a fixed
 * height on a dark field, padded, with what it holds clipped to it.
 */
export function SlotCover({
  height,
  background = 'hsl(var(--bulma-primary-h), var(--bulma-primary-s), var(--bulma-primary-10-l))',
  children,
}: {
  /** A CSS length. Left out, 12.5rem. */
  height?: string;
  /** A CSS background. Left out, primary's 10 shade, which is dark in both schemes. */
  background?: string;
  children: ReactNode;
}) {
  return (
    <Block
      className="work-slot-cover"
      overflow="hidden"
      p="4"
      mb="0"
      style={
        {
          background,
          ...(height ? { '--work-slot-cover-height': height } : {}),
        } as CSSProperties
      }
    >
      {children}
    </Block>
  );
}

/** The small line above the title, such as the client and the year. */
export function WorkMeta({ children }: { children: ReactNode }) {
  return (
    <Paragraph textSize="7" textColor="grey" mb="1">
      {children}
    </Paragraph>
  );
}

/**
 * The project's title, a router link with `to`. `tag` sits at its right,
 * such as a kind or a status, and `arrow` puts a round arrow there instead,
 * which is decoration: the title is the link.
 */
export function WorkTitle({
  children,
  to,
  as = 'h3',
  tag,
  arrow = false,
  className,
}: {
  children: ReactNode;
  to?: string;
  as?: 'h2' | 'h3' | 'h4';
  tag?: ReactNode;
  arrow?: boolean;
  /** A class for the template's own font. */
  className?: string;
}) {
  return (
    <Flex justifyContent="space-between" alignItems="flex-start" gap="2">
      <Title
        as={as}
        textSize="5"
        textWeight="semibold"
        mb="0"
        className={className}
      >
        {to ? (
          <Link as={RouterLink} to={to} textColor="inherit">
            {children}
          </Link>
        ) : (
          children
        )}
      </Title>
      {tag}
      {arrow && (
        <Button as="span" isRounded aria-hidden flexShrink="0">
          <Icon name="arrow-right" />
        </Button>
      )}
    </Flex>
  );
}

/** A row of the project's kinds, as outlined pills. */
export function WorkTags({ tags }: { tags: readonly string[] }) {
  return (
    <Tags mt="3" mb="0">
      {tags.map(tag => (
        <Tag key={tag} isRounded backgroundColor="inherit" style={BORDER}>
          {tag}
        </Tag>
      ))}
    </Tags>
  );
}

/** A paragraph that takes the card's spare height, so what follows lines up along a row. */
export function WorkDescription({ children }: { children: ReactNode }) {
  return (
    <Paragraph flexGrow="1" mt="2">
      {children}
    </Paragraph>
  );
}

/** A small muted figure: an icon or a colored dot, then its words. */
export function WorkFigure({
  icon,
  iconColor,
  dot,
  children,
}: {
  /** A Font Awesome icon's name. */
  icon?: string;
  iconColor?: 'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';
  /** A CSS color for a dot in the icon's place, such as a language's. */
  dot?: string;
  children: ReactNode;
}) {
  return (
    <Flex alignItems="center" gap="1">
      {dot && (
        <Span
          display="inline-block"
          radius="rounded"
          aria-hidden
          style={{ width: '0.625rem', height: '0.625rem', background: dot }}
        />
      )}
      {icon && <Icon name={icon} size="small" textColor={iconColor} />}
      <span>{children}</span>
    </Flex>
  );
}

/** A wrapping row of figures. */
export function WorkFigures({ children }: { children: ReactNode }) {
  return (
    <Flex
      flexWrap="wrap"
      alignItems="center"
      gap="2"
      textSize="7"
      textColor="grey"
      mt="4"
    >
      {children}
    </Flex>
  );
}

/** The card's actions, under a weak rule, above a whole-card link. */
export function WorkFooter({ children }: { children: ReactNode }) {
  return (
    <Flex
      pos="relative"
      gap="1"
      mt="5"
      pt="4"
      style={{ borderTop: '1px solid var(--bulma-border-weak)', zIndex: 1 }}
    >
      {children}
    </Flex>
  );
}
