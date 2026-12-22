/**
 * The marketing kit: the pieces every marketing block is built with, and
 * nothing a visitor sees on its own. A band of the page (`Band`), the head
 * every section opens with (`SectionHead`), and the icon on a soft tile that
 * marks a feature (`IconTile`).
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import type { AriaAttributes, ReactNode } from 'react';
import {
  Block,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Span,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';

/**
 * What each part also takes and puts on its outer element: `aria-label` and
 * the rest of `aria-*`, and `data-*`. TypeScript lets a hyphenated attribute
 * by on any component, so one that a part dropped would go unnoticed.
 */
type PassedOn = AriaAttributes & { [name: `data-${string}`]: unknown };

/** The backgrounds a band takes: the page's, its second shade, or primary. */
export type BandTone = 'plain' | 'muted' | 'soft' | 'primary' | 'deep';

const BAND_COLORS = {
  plain: {},
  muted: { bgColor: 'scheme-main-bis' },
  soft: { bgColor: 'primary', backgroundColorShade: 'soft' },
  primary: { bgColor: 'primary', textColor: 'white' },
  deep: { bgColor: 'primary', backgroundColorShade: '15', textColor: 'white' },
} as const;

/**
 * A band across the page: a Section on a tone, around a Container. Name it
 * with `aria-labelledby` and its heading's id, or `aria-label` when it has
 * no heading.
 */
export function Band({
  tone = 'plain',
  id,
  className,
  children,
  ...passedOn
}: PassedOn & {
  tone?: BandTone;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Section {...passedOn} id={id} className={className} {...BAND_COLORS[tone]}>
      <Container>{children}</Container>
    </Section>
  );
}

/** The tile behind a feature's icon: a soft shade, or a deeper one on primary. */
export type TileTone = 'primary' | 'success' | 'on-primary';

const TILE_COLORS = {
  primary: {
    bgColor: 'primary',
    backgroundColorShade: 'soft',
    textColor: 'primary',
    colorShade: 'on-scheme',
  },
  success: {
    bgColor: 'success',
    backgroundColorShade: 'soft',
    textColor: 'success',
    colorShade: 'on-scheme',
  },
  'on-primary': {
    bgColor: 'primary',
    backgroundColorShade: '25',
    textColor: 'white',
  },
} as const;

/** An Icon at size large on a rounded tile: a feature's mark. */
export function IconTile({
  name,
  tone = 'primary',
  ...passedOn
}: PassedOn & {
  name: string;
  tone?: TileTone;
}) {
  return (
    <Icon
      {...passedOn}
      name={name}
      size="large"
      radius="large"
      textSize="4"
      {...TILE_COLORS[tone]}
    />
  );
}

/**
 * A Tag on a color's soft shade, which follows the color scheme, with its
 * words and icon in the color's on-scheme shade: an eyebrow, a price, a
 * status.
 */
export function SoftTag({
  color = 'primary',
  icon,
  isRounded,
  size,
  children,
  ...passedOn
}: PassedOn & {
  color?: 'primary' | 'success';
  icon?: string;
  isRounded?: boolean;
  size?: 'normal' | 'medium';
  children: ReactNode;
}) {
  return (
    <Tag
      {...passedOn}
      isRounded={isRounded}
      size={size}
      backgroundColor={color}
      backgroundColorShade="soft"
    >
      {icon && (
        <Icon
          name={icon}
          size="small"
          textColor={color}
          colorShade="on-scheme"
        />
      )}
      <Span textColor={color} colorShade="on-scheme">
        {children}
      </Span>
    </Tag>
  );
}

/** A small rounded Tag in primary's soft shade, with an icon, as a section's eyebrow. */
export function Eyebrow({
  icon,
  children,
  onPrimary,
  ...passedOn
}: PassedOn & {
  icon?: string;
  children: ReactNode;
  onPrimary?: boolean;
}) {
  if (onPrimary) {
    return (
      <Tag {...passedOn} isRounded color="white">
        {icon && <Icon name={icon} size="small" />}
        <span>{children}</span>
      </Tag>
    );
  }
  return (
    <SoftTag {...passedOn} icon={icon} isRounded>
      {children}
    </SoftTag>
  );
}

/**
 * The head a section opens with: an eyebrow, a size 3 heading and a line
 * under it. Give the section `aria-labelledby` the same `id`.
 */
export function SectionHead({
  id,
  icon,
  eyebrow,
  title,
  text,
  align = 'centered',
  onPrimary,
  ...passedOn
}: PassedOn & {
  id?: string;
  icon?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  align?: 'centered' | 'left';
  onPrimary?: boolean;
}) {
  const centered = align === 'centered';
  const words = (
    <>
      {eyebrow && (
        <Eyebrow icon={icon} onPrimary={onPrimary}>
          {eyebrow}
        </Eyebrow>
      )}
      <Title
        as="h2"
        id={id}
        textSize="3"
        textWeight="bold"
        mt="3"
        textColor={onPrimary ? 'white' : undefined}
      >
        {title}
      </Title>
      {text && (
        <SubTitle
          as="p"
          textSize="5"
          mt="3"
          textColor={onPrimary ? 'white' : undefined}
        >
          {text}
        </SubTitle>
      )}
    </>
  );
  if (!centered)
    return (
      <Block {...passedOn} mb="5">
        {words}
      </Block>
    );
  return (
    <Columns {...passedOn} isCentered mb="5">
      <Column sizeDesktop="8" textAlign="centered">
        {words}
      </Column>
    </Columns>
  );
}
