/**
 * Heroes. `SplitHero` has its words on one side and its art on the other:
 * an eyebrow, a size 1 heading, a line under it, the actions and a footnote,
 * beside a scene or any picture, stacked on a phone. With an `h2` it closes a
 * page as well as opening one. `BackdropHero` lays its words over a picture
 * that fills it, with the navbar in its head.
 */
import type { ComponentProps, ReactNode } from 'react';
import {
  Block,
  Buttons,
  Column,
  Columns,
  Container,
  Hero,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';

export function SplitHero({
  eyebrow,
  title,
  text,
  actions,
  footnote,
  art,
  artSize,
  headingLevel = 'h1',
  className,
}: {
  /** A Tag above the heading. */
  eyebrow?: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  /** The buttons, side by side from a tablet up and stacked on a phone. */
  actions?: ReactNode;
  /** A line under the actions, such as a rating. */
  footnote?: ReactNode;
  /** The picture, and anything that goes with it, on the right. */
  art?: ReactNode;
  /**
   * The art's share of the row from the desktop up, in twelfths, such as
   * `7` for a live demo that needs the room. Left out, the two sides are
   * even.
   */
  artSize?: ComponentProps<typeof Column>['sizeDesktop'];
  /**
   * `h1` for the hero a page opens with, at size 1, or `h2` for one further
   * down, at size 3, the size a section's heading takes.
   */
  headingLevel?: 'h1' | 'h2';
  className?: string;
}) {
  const h1 = headingLevel === 'h1';
  return (
    <Hero className={className}>
      <Hero.Body px="5" py="6">
        <Container>
          <Columns isVCentered gap="6">
            <Column>
              {eyebrow}
              <Title
                as={headingLevel}
                textSize={h1 ? '1' : '3'}
                textSizeMobile={h1 ? '2' : undefined}
                textWeight="bold"
                mt={h1 ? '4' : '3'}
              >
                {title}
              </Title>
              {text && (
                <SubTitle as="p" textSize="5" mt="3">
                  {text}
                </SubTitle>
              )}
              {actions && <Buttons mt="5">{actions}</Buttons>}
              {footnote && <Block mt="4">{footnote}</Block>}
            </Column>
            {art && <Column sizeDesktop={artSize}>{art}</Column>}
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

/**
 * A dark hero with a picture behind its words, such as a night-sky scene
 * that fills it from a tablet up (`backdrop`), and the navbar in its head.
 * On a phone the backdrop goes, and `phoneArt`, the whole picture, sits
 * under the words instead, so nothing is drawn behind text on a small
 * screen.
 */
export function BackdropHero({
  navbar,
  backdrop,
  phoneArt,
  children,
  size,
}: {
  /** The site's navbar, transparent over the backdrop. */
  navbar?: ReactNode;
  /** What fills the hero from a tablet up, such as a scene with `fit="cover"`. */
  backdrop: ReactNode;
  /** What sits under the words on a phone. */
  phoneArt?: ReactNode;
  children: ReactNode;
  /** `medium` for a home page's hero, left out for a page's band. */
  size?: 'medium';
}) {
  return (
    <Hero
      color="dark"
      bgColor="primary"
      backgroundColorShade="05"
      size={size}
      relative
      overflow="clipped"
    >
      <Block overlay mb="0" visibilityMobile="hidden">
        {backdrop}
      </Block>
      {navbar && <Hero.Head relative>{navbar}</Hero.Head>}
      <Hero.Body relative px="5">
        <Container>
          {children}
          {phoneArt && (
            <Block mt="6" mb="0" visibilityTablet="hidden">
              {phoneArt}
            </Block>
          )}
        </Container>
      </Hero.Body>
    </Hero>
  );
}
