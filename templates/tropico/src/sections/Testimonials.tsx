import {
  Avatar,
  Block,
  CarouselItem,
  Container,
  Paragraph,
  Section,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import TropicoCarousel from './TropicoCarousel.tsx';

const testimonials = [1, 2];

/**
 * The home page's testimonials. The original's script attaches bulma-carousel
 * to `#carousel-demo`, an id this carousel shares with the opening one, so
 * the testimonials are a carousel too. The customer is shown by the initials
 * of their made-up name, at the size the original's photo took, rather than
 * a face; the name under it says who it is, so the avatar is decoration, as
 * the photo with its empty `alt` was.
 */
function Testimonials() {
  return (
    <Section>
      <Block textAlign="centered" mb="0">
        <Title size="1">Testimonial</Title>
        <SubTitle as="h4">
          There are many variations of passages of Lorem Ipsum available, but
          the majority have
        </SubTitle>
      </Block>
      <Container>
        <TropicoCarousel label="Testimonials">
          {testimonials.map(testimonial => (
            <CarouselItem key={testimonial}>
              <Container>
                <Block textAlign="centered" mb="0">
                  <Avatar
                    name="George Ipsum"
                    alt=""
                    size={256}
                    mb="5"
                    color="primary"
                  />
                  <Title size="3">George Ipsum</Title>
                  <Paragraph>
                    There are many variations of passages of Lorem Ipsum
                    available, but the majority have suffered alteration in some
                    form, by injected humour, or randomised words which don't
                    look even slightly believable. If you are going to use a
                    passage of Lorem Ipsum, you need to be sure
                  </Paragraph>
                </Block>
              </Container>
            </CarouselItem>
          ))}
        </TropicoCarousel>
      </Container>
    </Section>
  );
}

export default Testimonials;
