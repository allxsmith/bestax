import { Fragment } from 'react';
import {
  Block,
  Column,
  Columns,
  Container,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { WeddingSpots, type WeddingSpot } from './scenes/wedding-spots';

const text =
  'Scelerisque fermentum dui faucibus in ornare quam viverra orci. Ultricies mi quis hendrerit dolor. Aliquet lectus proin nibh nisl condimentum. Sit amet dictum sit amet justo donec. Iaculis eu non diam phasellus vestibulum lorem.';

/**
 * The steps, each a picture beside its text, on alternating sides: the text
 * comes first in the odd steps and the picture in the even ones, so on a
 * phone, where the columns stack, the order follows the markup as it does in
 * the original. Each picture is a kind of the wedding-spots scene, and `wide`
 * art takes 70% of its column, the rest 50%.
 */
const steps: { title: string; art: WeddingSpot; wide?: boolean }[] = [
  { title: 'Step one', art: 'plan', wide: true },
  { title: 'Step two', art: 'gown' },
  { title: 'Step three', art: 'album', wide: true },
  { title: 'Step four', art: 'toast' },
];

/** The features section the "Learn more" button scrolls to. */
function Steps() {
  return (
    <section id="features">
      {steps.map((step, index) => {
        const textFirst = index % 2 === 0;
        const copy = (
          <Column>
            <Title>{step.title}</Title>
            <Paragraph textColor="black">{text}</Paragraph>
          </Column>
        );
        const art = (
          <Column>
            {/* Decoration, as the original's illustrations were, so screen
                readers pass over it. Inline, as they were, so it follows the
                column's text, centered on a phone. */}
            <Block
              display="inline-block"
              mb="0"
              className={step.wide ? 'step-art-wide' : 'step-art'}
              aria-hidden
            >
              <WeddingSpots kind={step.art} />
            </Block>
          </Column>
        );
        return (
          <Fragment key={step.title}>
            <Container>
              <Columns>
                {textFirst ? copy : art}
                {textFirst ? art : copy}
              </Columns>
            </Container>
            {/* Two line breaks after the first and third steps, as in the
                original. */}
            {textFirst && (
              <>
                <br />
                <br />
              </>
            )}
          </Fragment>
        );
      })}
    </section>
  );
}

export default Steps;
