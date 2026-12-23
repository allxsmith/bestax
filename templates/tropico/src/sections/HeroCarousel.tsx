import {
  Button,
  Buttons,
  CarouselItem,
  Column,
  Columns,
  Container,
  Image,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import TropicoCarousel from './TropicoCarousel.tsx';
import { FruitBowl } from '../scenes/fruit-bowl';

const slides = [1, 2, 3];

/**
 * The home page's opening carousel. The buttons take the template's own
 * orange and black, from src/index.css, which no `color` of Bulma's gives.
 * Each slide's bowl of fruit is the scene library's, at its own size, a seed
 * of its own per slide; it is decoration, as the original's picture with its
 * empty `alt` was, so screen readers pass over it.
 */
function HeroCarousel() {
  return (
    <Section className="tropico-opening">
      {/* The original's `pb-6` was on the element bulma-carousel built its
          slider in, so it sat below the slides and their dots. */}
      <Container pb="6">
        <TropicoCarousel label="Welcome">
          {slides.map(slide => (
            <CarouselItem key={slide}>
              <Columns>
                <Column size="half">
                  <Title as="h2" textSize="1">
                    Welcome to Our Fruits Shop
                  </Title>
                  <Paragraph mb="5">
                    There are many variations of passages of Lorem Ipsum
                    available, but the majority have suffered alteration in some
                    form, by injected humour, or randomised words which don't
                    look even slightly believable.
                  </Paragraph>
                  <Buttons>
                    <Button size="medium" className="tropico-orange">
                      SHOP NOW
                    </Button>
                    <Button size="medium" className="tropico-black">
                      CONTACT US
                    </Button>
                  </Buttons>
                </Column>
                <Column size="half">
                  <Image as="figure" aria-hidden>
                    <FruitBowl seed={slide} />
                  </Image>
                </Column>
              </Columns>
            </CarouselItem>
          ))}
        </TropicoCarousel>
      </Container>
    </Section>
  );
}

export default HeroCarousel;
