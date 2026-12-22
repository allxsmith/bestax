/**
 * A group of people, each an initials Avatar with a name and a role, in one
 * of three densities. `full` sets the Avatar beside the name in a card, with
 * tags, a bio, labelled tag groups and actions under them. `stacked` sets the
 * Avatar above the name, for a strip of faces-by-initials. `compact` is one
 * bordered box of small rows, for a board or a long list. A page with
 * several groups (staff, then a board) renders the block once per group,
 * each with its own heading and layout.
 *
 * No photos: the Avatar draws initials from the name, in a color the person
 * sets or the Avatar picks from the name.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import type { CSSProperties, ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Card,
  Cell,
  Divider,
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

export type TeamTone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** A shade of a color, as the helper props name them. */
export type TeamShade =
  'soft' | 'bold' | 'on-scheme' | '15' | '20' | '25' | '90' | '95';

export interface PersonTag {
  label: string;
  /** The color whose soft shade the Tag takes. Left out, a plain Tag. */
  color?: TeamTone;
  /** A Font Awesome icon's name, before the label. */
  icon?: string;
}

export interface PersonAvatar {
  /** The Avatar's color. Left out, the Avatar picks one from the name. */
  color?: TeamTone | 'dark';
  /** A shade of `color` for the background, such as `soft`, in the solid color's place. `dark` has none. */
  shade?: TeamShade;
  /** The initials' color, for a shaded background. Left out, `color`. */
  textColor?: TeamTone | 'white';
  /** The initials' shade, for a shaded background: `base` for the color itself. Left out, `bold`. */
  textShade?: TeamShade | 'base';
  shape?: 'round' | 'square';
  /** The letters, where the name's first and last initials aren't them ("Dr. Amy Lin"). */
  initials?: string;
}

export interface Person {
  name: string;
  /** Tells two people of one name apart in the list. Left out, the name does. */
  id?: string;
  /** A route to the person's page: the name becomes a router link. */
  to?: string;
  /** The line under the name, such as a job title. */
  role?: ReactNode;
  /** A color for the role line, in its on-scheme shade unless `roleShade` says another. */
  roleColor?: TeamTone;
  roleShade?: 'on-scheme' | 'bold';
  avatar?: PersonAvatar;
  /** The head's far end: a Tag such as "Keynote", or a small action such as an email IconButton. */
  end?: ReactNode;
  /** A small muted line under the role, such as "Coaching here since 2019". */
  meta?: ReactNode;
  /** A row of rounded Tags, such as specialties. */
  tags?: PersonTag[];
  bio?: ReactNode;
  /** Rows of small Tags, each under a small uppercase label, such as "Teaches". */
  groups?: Array<{ label: string; tags: PersonTag[] }>;
  /** A line under a thin rule, clamped to two rows, such as a talk's title. */
  detail?: ReactNode;
  /** Pinned to the card's foot: actions, a Tag, an office. */
  footer?: ReactNode;
}

export interface TeamColumns {
  mobile?: 1 | 2;
  tablet?: 1 | 2 | 3 | 4;
  desktop?: 1 | 2 | 3 | 4;
}

type Layout = 'full' | 'stacked' | 'compact';
type Surface = 'bare' | 'card' | 'bordered';
type AvatarPixels = 40 | 64 | 96;
type NameTag = 'h2' | 'h3' | 'h4' | 'h5';

/** A name's level under a group's heading. */
const UNDER = { h2: 'h3', h3: 'h4', h4: 'h5' } as const;

const DEFAULTS: Record<
  Layout,
  { surface: Surface; avatar: AvatarPixels; columns: Required<TeamColumns> }
> = {
  full: {
    surface: 'card',
    avatar: 64,
    columns: { mobile: 1, tablet: 2, desktop: 3 },
  },
  stacked: {
    surface: 'bare',
    avatar: 96,
    columns: { mobile: 2, tablet: 4, desktop: 4 },
  },
  compact: {
    surface: 'bordered',
    avatar: 40,
    columns: { mobile: 1, tablet: 2, desktop: 4 },
  },
};

/** The one border the block draws, in the scheme's border color: no helper prop sets a border. */
const BORDER: CSSProperties = { border: '1px solid var(--bulma-border)' };

/** Two rows at most, then an ellipsis: no helper prop clamps lines. */
const CLAMP: CSSProperties = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
};

/**
 * A word wider than its column, such as an address, breaks inside it rather
 * than widen it: no helper prop sets either.
 */
const FIT: CSSProperties = { minWidth: 0, overflowWrap: 'anywhere' };

/** A Tag wider than its row wraps its words: a Bulma Tag is one line of a set height. */
const WRAP: CSSProperties = {
  maxWidth: '100%',
  height: 'auto',
  minHeight: '2em',
  whiteSpace: 'normal',
};

function Initials({ person, size }: { person: Person; size: AvatarPixels }) {
  const { color, shade, textColor, textShade, shape, initials } =
    person.avatar ?? {};
  // A shade is a helper class over the Avatar's own color. The Avatar keeps
  // `color` for its background, so no helper prop reaches its text: the
  // initials take the text helper's class by name.
  const shaded = color !== undefined && color !== 'dark' && shade;
  const text = textColor ?? color;
  const colors = shaded
    ? ({
        color,
        backgroundColor: color,
        backgroundColorShade: shade,
        className:
          text === 'white' || textShade === 'base'
            ? `has-text-${text}`
            : `has-text-${text}-${textShade ?? 'bold'}`,
      } as const)
    : ({ color } as const);
  return (
    <Avatar
      // The name is beside it, so the picture adds nothing to read.
      alt=""
      name={person.name}
      initials={initials}
      size={size === 40 ? 40 : size === 64 ? '64x64' : '96x96'}
      shape={shape === 'square' ? 'rounded' : 'circle'}
      {...colors}
    />
  );
}

function SoftTag({ tag, isRounded }: { tag: PersonTag; isRounded?: boolean }) {
  if (!tag.color)
    return (
      <Tag isRounded={isRounded} style={WRAP}>
        {tag.icon && <Icon name={tag.icon} size="small" />}
        <span style={FIT}>{tag.label}</span>
      </Tag>
    );
  return (
    <Tag
      isRounded={isRounded}
      backgroundColor={tag.color}
      backgroundColorShade="soft"
      style={WRAP}
    >
      {tag.icon && (
        <Icon
          name={tag.icon}
          size="small"
          textColor={tag.color}
          colorShade="bold"
        />
      )}
      <Span
        textColor={tag.color}
        colorShade="bold"
        textWeight="semibold"
        style={FIT}
      >
        {tag.label}
      </Span>
    </Tag>
  );
}

function Name({
  person,
  as,
  size,
}: {
  person: Person;
  as: NameTag | 'p';
  size: '5' | '6';
}) {
  return (
    <Title as={as} textSize={size} textWeight="semibold" mb="1">
      {person.to ? (
        <Link as={RouterLink} to={person.to} textColor="inherit">
          {person.name}
        </Link>
      ) : (
        person.name
      )}
    </Title>
  );
}

function Role({ person }: { person: Person }) {
  if (!person.role) return null;
  return (
    <Paragraph
      textWeight={person.roleColor ? 'semibold' : undefined}
      textColor={person.roleColor}
      colorShade={person.roleColor && (person.roleShade ?? 'on-scheme')}
    >
      {person.role}
    </Paragraph>
  );
}

/**
 * A stacked tile's head: the Avatar, the words under it, and `end` at the
 * Avatar's far side. `end` comes last in the page, so what it holds is read
 * under this person's name, and the grid draws it in the first row. No
 * helper prop places a child in a grid's row and column. Centered, the
 * columns either side of the Avatar are equal, so it stays over its name.
 */
function StackedHead({
  person,
  size,
  as,
  centered,
}: {
  person: Person;
  size: AvatarPixels;
  as: NameTag;
  centered: boolean;
}) {
  return (
    <Block
      alignSelf="stretch"
      mb="0"
      style={{
        display: 'grid',
        gridTemplateColumns: centered ? '1fr auto 1fr' : 'auto 1fr',
        // No column gap when centered: a phone's tile has no room to spare.
        gap: centered ? '1rem 0' : '1rem 0.5rem',
      }}
    >
      <Flex style={{ gridRow: 1, gridColumn: centered ? 2 : 1 }}>
        <Initials person={person} size={size} />
      </Flex>
      <div style={{ ...FIT, gridRow: 2, gridColumn: '1 / -1' }}>
        <Name person={person} as={as} size="5" />
        <Role person={person} />
        {person.meta && (
          <Paragraph textSize="7" textColor="grey">
            {person.meta}
          </Paragraph>
        )}
      </div>
      {person.end && (
        <Flex
          alignItems="flex-start"
          justifyContent="flex-end"
          style={{ gridRow: 1, gridColumn: centered ? 3 : 2 }}
        >
          {person.end}
        </Flex>
      )}
    </Block>
  );
}

/** What full and stacked share under the head: tags, bio, groups, detail and the footer. */
function Rest({ person, centered }: { person: Person; centered: boolean }) {
  // Tags is a flex row already; the display prop is what lets the helper
  // center it.
  const justify = centered
    ? ({ display: 'flex', justifyContent: 'center' } as const)
    : {};
  return (
    <>
      {person.tags && person.tags.length > 0 && (
        <Tags mt="3" mb="0" {...justify}>
          {person.tags.map(tag => (
            <SoftTag key={tag.label} tag={tag} isRounded />
          ))}
        </Tags>
      )}
      {/* The bio takes the spare height, so the feet along a row line up. */}
      {person.bio && <Paragraph mt="3">{person.bio}</Paragraph>}
      {person.groups?.map(group => (
        <Block key={group.label} mb="0" alignSelf="stretch">
          <Divider my="4" />
          <Paragraph
            textSize="7"
            textWeight="semibold"
            textTransform="uppercase"
            textColor="grey"
            mb="2"
          >
            {group.label}
          </Paragraph>
          <Tags mb="0" {...justify}>
            {group.tags.map(tag => (
              <SoftTag key={tag.label} tag={tag} />
            ))}
          </Tags>
        </Block>
      ))}
      {person.detail && (
        <>
          {/* A centered tile's column would shrink the rule to nothing. */}
          <Divider my="4" alignSelf="stretch" />
          <Paragraph alignSelf="stretch" style={CLAMP}>
            {person.detail}
          </Paragraph>
        </>
      )}
      {person.footer && (
        <Block mt="auto" mb="0" pt="4">
          {person.footer}
        </Block>
      )}
    </>
  );
}

function Tile({
  surface,
  centered,
  children,
}: {
  surface: Surface;
  centered: boolean;
  children: ReactNode;
}) {
  const column = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: centered ? 'center' : undefined,
    textAlign: centered ? 'centered' : undefined,
  } as const;
  if (surface === 'card')
    return (
      <Card fullHeight display="flex" flexDirection="column">
        <Card.Content flexGrow="1" {...column}>
          {children}
        </Card.Content>
      </Card>
    );
  if (surface === 'bordered')
    return (
      <Box fullHeight shadow="shadowless" mb="0" style={BORDER} {...column}>
        {children}
      </Box>
    );
  return (
    <Flex fullHeight {...column}>
      {children}
    </Flex>
  );
}

export function TeamGrid({
  people,
  layout = 'stacked',
  align = 'start',
  surface,
  columns,
  avatarSize,
  heading,
  headingAs = 'h3',
  nameAs,
  className,
}: {
  people: Person[];
  /**
   * `full`: the Avatar beside the name in a card, then everything else.
   * `stacked`: the Avatar above the name. `compact`: a row per person, all
   * in one bordered box.
   */
  layout?: Layout;
  /** Where a stacked tile sets its Avatar and words. */
  align?: 'start' | 'center';
  /** What each person sits on. Left out: a card for full, nothing for stacked. Compact is always one bordered box. */
  surface?: Surface;
  /** How many across. Left out: 1, 2 and 3 for full; 2, 4 and 4 for stacked; 1, 2 and 4 for compact. */
  columns?: TeamColumns;
  /** The Avatar's side, in pixels. Left out: 64 for full, 96 for stacked, 40 for compact. */
  avatarSize?: AvatarPixels;
  /** The group's heading: a small uppercase label inside a compact box, a title over the others. */
  heading?: ReactNode;
  headingAs?: 'h2' | 'h3' | 'h4';
  /** The element of each name. Left out, a heading one level under `headingAs` when there is a heading, else `h3`. Compact names are paragraphs. */
  nameAs?: NameTag;
  /** A class on the block's root, for the template's own fonts. */
  className?: string;
}) {
  const defaults = DEFAULTS[layout];
  const size = avatarSize ?? defaults.avatar;
  const cols = { ...defaults.columns, ...columns };
  const centered = layout === 'stacked' && align === 'center';
  const nameTag = nameAs ?? (heading ? UNDER[headingAs] : 'h3');
  const grid = {
    isFixed: true,
    fixedCols: cols.mobile,
    fixedColsTablet: cols.tablet,
    fixedColsDesktop: cols.desktop,
  } as const;

  if (layout === 'compact')
    return (
      <Box shadow="shadowless" style={BORDER} className={className}>
        {heading && (
          <Title
            as={headingAs}
            textSize="7"
            textWeight="semibold"
            textTransform="uppercase"
            textColor="grey"
            mb="4"
          >
            {heading}
          </Title>
        )}
        <Grid {...grid} gap={3}>
          {people.map(person => (
            <Cell key={person.id ?? person.name} style={FIT}>
              <Flex alignItems="center" gap="1.5">
                <Initials person={person} size={size} />
                <div style={FIT}>
                  <Name person={person} as="p" size="6" />
                  <Role person={person} />
                </div>
              </Flex>
            </Cell>
          ))}
        </Grid>
      </Box>
    );

  return (
    <Block className={className}>
      {heading && (
        <Title as={headingAs} textSize="4" mb="5">
          {heading}
        </Title>
      )}
      <Grid {...grid} gap={3}>
        {people.map(person => (
          <Cell key={person.id ?? person.name} style={FIT}>
            <Tile surface={surface ?? defaults.surface} centered={centered}>
              {layout === 'full' ? (
                <Flex gap="2" alignItems="flex-start">
                  <Initials person={person} size={size} />
                  <Block flexGrow="1" mb="0" style={FIT}>
                    <Name person={person} as={nameTag} size="5" />
                    <Role person={person} />
                    {person.meta && (
                      <Paragraph textSize="7" textColor="grey">
                        {person.meta}
                      </Paragraph>
                    )}
                  </Block>
                  {person.end}
                </Flex>
              ) : (
                <StackedHead
                  person={person}
                  size={size}
                  as={nameTag}
                  centered={centered}
                />
              )}
              <Rest person={person} centered={centered} />
            </Tile>
          </Cell>
        ))}
      </Grid>
    </Block>
  );
}
