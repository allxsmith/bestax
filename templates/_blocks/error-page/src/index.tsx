import type { ReactNode } from 'react';
import {
  Block,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Section,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
// The tag's icon is Font Awesome's, so the block loads its stylesheet.
import '@fortawesome/fontawesome-free/css/all.min.css';
import './error-page.css';

/** The colors the tag over the heading takes, on the color's soft shade. */
export type ErrorPageColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface ErrorPageProps {
  /**
   * The picture, drawn to cover its panel: a scene with `fit="cover"`. Its
   * own label says what it shows.
   */
  scene: ReactNode;
  /** What happened, in two or three words, as the tag: "Error 404". */
  code: ReactNode;
  /** The tag's Font Awesome icon. */
  icon?: string;
  /** The tag's color. Left out, the tag is the scheme's own grey. */
  color?: ErrorPageColor;
  /** The page's heading. */
  title: ReactNode;
  /** The heading's element, an `h1` unless the page already has one. */
  titleAs?: 'h1' | 'h2';
  /**
   * The words' element: the page's `main`, or a `div` inside a layout that
   * already has one.
   */
  as?: 'main' | 'div';
  /** A line or two under the heading. */
  text?: ReactNode;
  /** What this page offers of its own: a search, a reference, a countdown. */
  children?: ReactNode;
  /** The ways out, as Buttons. They stack to the full width on a phone. */
  actions?: ReactNode;
  /** A last small line under the actions. */
  foot?: ReactNode;
  /** A bar over the page, such as the site's navbar. */
  header?: ReactNode;
  /** Words on the left and the scene on the right, from a desktop up. */
  reversed?: boolean;
}

/**
 * A whole page for an error or a pause: not found, no access, a failure,
 * planned work, no connection. The scene sits in its own panel beside the
 * words, and over them on a phone. The words are a `main` landmark, unless
 * `as` says otherwise.
 */
export function ErrorPage({
  scene,
  code,
  icon,
  color,
  title,
  titleAs = 'h1',
  as = 'main',
  text,
  children,
  actions,
  foot,
  header,
  reversed,
}: ErrorPageProps) {
  return (
    <Flex className="error-page" flexDirection="column">
      {header}
      <Flex as={as} flexGrow="1" alignItems="center">
        <Section flexGrow="1">
          <Container>
            <Columns
              className={
                reversed
                  ? 'error-page-columns error-page-reversed'
                  : 'error-page-columns'
              }
              isDesktop
              isVCentered
            >
              <Column alignSelf="stretch">
                <div className="error-page-art">{scene}</div>
              </Column>
              <Column>
                <Tag
                  isRounded
                  size="medium"
                  backgroundColor={color}
                  backgroundColorShade={color && 'soft'}
                >
                  {icon && (
                    <Icon
                      name={icon}
                      size="small"
                      mr="2"
                      textColor={color}
                      colorShade={color && 'on-scheme'}
                    />
                  )}
                  <Span
                    textWeight="semibold"
                    textColor={color}
                    colorShade={color && 'on-scheme'}
                  >
                    {code}
                  </Span>
                </Tag>
                <Title
                  as={titleAs}
                  textSize="1"
                  textSizeMobile="2"
                  textWeight="bold"
                  mt="4"
                  mb="4"
                >
                  {title}
                </Title>
                {text && <Paragraph textSize="5">{text}</Paragraph>}
                {children && <Block mt="5">{children}</Block>}
                {actions && (
                  <Buttons className="error-page-actions" mt="5" mb="0">
                    {actions}
                  </Buttons>
                )}
                {foot && (
                  <Paragraph textColor="grey" mt="5">
                    {foot}
                  </Paragraph>
                )}
              </Column>
            </Columns>
          </Container>
        </Section>
      </Flex>
    </Flex>
  );
}
