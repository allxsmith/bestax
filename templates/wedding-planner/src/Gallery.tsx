import {
  Card,
  Carousel,
  CarouselItem,
  Container,
  Content,
  Hero,
  Image,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import type { ReactNode } from 'react';
import { GardenParty } from './scenes/garden-party';
import { WeddingArch } from './scenes/wedding-arch';
import { WeddingSpots } from './scenes/wedding-spots';

/**
 * Pictures from the scene library, in place of the original's hot-linked
 * stock photos, each covering its card's 16:9 frame. For your own weddings'
 * photos, give each card's `Image` a `src` and alt text in place of its
 * picture, and take off its `aria-hidden`.
 */
const photos: { name: string; picture: ReactNode }[] = [
  {
    name: 'cake',
    picture: <WeddingSpots kind="cake" fit="cover" className="has-ratio" />,
  },
  {
    name: 'rings',
    picture: <WeddingSpots kind="rings" fit="cover" className="has-ratio" />,
  },
  {
    name: 'bouquet',
    picture: <WeddingSpots kind="bouquet" fit="cover" className="has-ratio" />,
  },
  {
    name: 'ceremony',
    picture: <WeddingArch palette="blush" fit="cover" className="has-ratio" />,
  },
  {
    name: 'reception',
    picture: <GardenParty fit="cover" className="has-ratio" />,
  },
];

/**
 * The gallery: three cards in view on a tablet or wider and one on a phone,
 * moving one card a step and running round from the last to the first, as
 * the original's bulma-carousel did with `slidesToShow: 3`, `slidesToScroll:
 * 1` and `infinite`.
 */
function Gallery() {
  return (
    <Hero mb="6" className="wedding-gallery">
      <Hero.Body p="0">
        <Container overflow="clipped">
          <Content>
            <Title textAlign="centered">Weddings Gallery</Title>
          </Content>
          <Section p="0">
            <Carousel
              className="wedding-carousel"
              itemsToShow={3}
              itemsToShowMobile={1}
              iconPrev="caret-left"
              iconNext="caret-right"
              ariaLabel="Weddings gallery"
            >
              {photos.map((photo, index) => (
                <CarouselItem key={photo.name}>
                  <Card>
                    <Card.Image>
                      {/* Decoration, as the original's photos were, so
                          screen readers pass over it. */}
                      <Image size="16by9" aria-hidden>
                        {photo.picture}
                      </Image>
                    </Card.Image>
                    <Card.Content>
                      <div>Mon titre {index + 1}</div>
                      <div>
                        Ici une petite description pour tester le slider
                      </div>
                    </Card.Content>
                  </Card>
                </CarouselItem>
              ))}
            </Carousel>
          </Section>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

export default Gallery;
