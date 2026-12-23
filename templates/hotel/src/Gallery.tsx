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
import type { ComponentType } from 'react';
import { CocktailBar } from './scenes/cocktail-bar';
import { GardenParty } from './scenes/garden-party';
import { HearthDining } from './scenes/hearth-dining';
import type { SceneProps } from './scenes/scene-kit';
import { SeasideResort } from './scenes/seaside-resort';
import { SpaStones } from './scenes/spa-stones';

/**
 * The gallery's pictures, scenes from the bestax scene library, each with
 * the words a screen reader says for it; README.md says more. The pool is
 * the welcome's resort by day, at another seed.
 */
const photos: {
  name: string;
  Scene: ComponentType<SceneProps>;
  props?: SceneProps;
  alt: string;
}[] = [
  {
    name: 'pool',
    Scene: SeasideResort,
    props: { palette: 'day', seed: 2 },
    alt: 'The pool by day, with loungers and parasols and the sea beyond',
  },
  {
    name: 'restaurant',
    Scene: HearthDining,
    alt: 'The restaurant, a table for two by the window and an open hearth under pendant lamps',
  },
  {
    name: 'spa',
    Scene: SpaStones,
    alt: 'The spa: stacked stones, candles, rolled towels and an orchid by a small pool',
  },
  {
    name: 'terrace',
    Scene: GardenParty,
    alt: 'The terrace, a table laid with candles under strings of lights by the water',
  },
  {
    name: 'bar',
    Scene: CocktailBar,
    alt: 'The bar, its stools at the counter and lit shelves of bottles',
  },
];

/**
 * The gallery, three cards in view at a time and round without a break, as
 * the original's bulma-carousel was set up (`slidesToShow: 3`,
 * `slidesToScroll: 1`, `infinite`). bulma-carousel's default breakpoints show
 * one card on a phone; `Carousel`'s nearest is its mobile variant, below
 * Bulma's tablet breakpoint. `hotel-gallery` in index.css draws the arrows
 * as bulma-carousel did: white circles at the edges with a caret in each.
 */
function Gallery() {
  return (
    <Hero id="hotel-gallery">
      <Hero.Body p="0">
        <Container overflow="clipped">
          <Content>
            <Title size="4" className="main_title">
              Hotel Gallery
            </Title>
          </Content>
          <Section p="0">
            <Carousel
              className="hotel-gallery"
              iconPrev="caret-left"
              iconNext="caret-right"
              itemsToShow={3}
              itemsToShowMobile={1}
              itemsToScroll={1}
              ariaLabel="Hotel gallery"
            >
              {photos.map(({ name, Scene, props, alt }, index) => (
                <CarouselItem key={name}>
                  <Card>
                    <Card.Image>
                      <Image size="16by9">
                        <Scene
                          {...props}
                          className="has-ratio"
                          fit="cover"
                          label={alt}
                        />
                      </Image>
                    </Card.Image>
                    <Card.Content>
                      <div className="item__title">Mon titre {index + 1}</div>
                      <div className="item__description">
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
