/**
 * A hero with its words on one side and its art on the other: an eyebrow, a
 * size 1 heading, a line under it, the actions and a footnote, beside a
 * scene or any picture. On a phone the art sits under the words.
 */
import type { ReactNode } from 'react';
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
  className?: string;
}) {
  return (
    <Hero className={className}>
      <Hero.Body px="5" py="6">
        <Container>
          <Columns isVCentered gap="6">
            <Column>
              {eyebrow}
              <Title
                as="h1"
                textSize="1"
                textSizeMobile="2"
                textWeight="bold"
                mt="4"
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
            {art && <Column>{art}</Column>}
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
  );
}
