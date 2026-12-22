/**
 * A thin band across the page for a standing notice, such as "Demo site":
 * an icon, a bold lead-in, the line, and a link, centered in a container the
 * navbar's width, on a color's soft shade with its bold shade for the words.
 * `short` is the line a phone shows in the full one's place, so the band
 * stays a row or two there. It is a note (`role="note"`), not a live region
 * or a landmark, so a screen reader reads it where it sits and never again.
 * It stays unless `onDismiss` is given, which adds a close button and leaves
 * remembering the choice to the template.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Container,
  Flex,
  Icon,
  IconButton,
  Link,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';

export type NoticeTone =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** A label with one address: `to`, a route of the template's for the router, or `href`, any other. */
export type NoticeLink = { label: string } & (
  { to: string; href?: never } | { href: string; to?: never }
);

/** The link takes the band's color, so its weight and underline mark it. */
const linkLook = {
  textColor: 'inherit',
  textWeight: 'semibold',
  textTransform: 'underlined',
} as const;

export function NoticeBar({
  lead,
  children,
  short,
  icon = 'circle-info',
  tone = 'warning',
  link,
  onDismiss,
  dismissLabel = 'Close the notice',
}: {
  /** The bold words the line opens with, such as "Demo site." */
  lead?: ReactNode;
  /** The line. */
  children: ReactNode;
  /** A shorter line for a phone, where the full one would run to three rows. */
  short?: ReactNode;
  /** A Font Awesome icon's name. */
  icon?: string;
  /** The color whose soft shade the band takes, with its bold shade for the words. */
  tone?: NoticeTone;
  /** A link after the line, such as "About this template". */
  link?: NoticeLink;
  /** Adds a close button at the right, which calls this. Left out, the notice stays. */
  onDismiss?: () => void;
  /** The close button's name. */
  dismissLabel?: string;
}) {
  return (
    <Block
      role="note"
      bgColor={tone}
      backgroundColorShade="soft"
      textColor={tone}
      colorShade="bold"
      textSize="7"
      px="5"
      py="2"
      mb="0"
    >
      <Container>
        <Flex alignItems="center" gap="3">
          <Paragraph textAlign="centered" flexGrow="1">
            <Icon name={icon} mr="1" style={{ verticalAlign: 'middle' }} />
            {lead && <Strong textColor="inherit">{lead} </Strong>}
            {short ? (
              <>
                <Span displayMobile="none">{children}</Span>
                <Span displayTablet="none">{short}</Span>
              </>
            ) : (
              children
            )}
            {link && ' '}
            {link &&
              (link.to !== undefined ? (
                <Link as={RouterLink} to={link.to} {...linkLook}>
                  {link.label}
                </Link>
              ) : (
                <Link href={link.href} {...linkLook}>
                  {link.label}
                </Link>
              ))}
          </Paragraph>
          {onDismiss && (
            <IconButton
              icon="xmark"
              aria-label={dismissLabel}
              size="small"
              color="ghost"
              textColor="inherit"
              flexShrink="0"
              onClick={onDismiss}
            />
          )}
        </Flex>
      </Container>
    </Block>
  );
}
