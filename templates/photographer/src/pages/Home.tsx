import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, IconTile } from '../blocks/marketing-kit';
import { Testimonials } from '../blocks/testimonials';
import { Matted } from '../composites/Matted';
import { Navbar } from '../composites/Navbar';
import { PhotoHero } from '../composites/PhotoHero';
import { PhotoWall } from '../composites/PhotoWall';
import { SeriesCard } from '../composites/SeriesCard';
import { useTitle } from '../composites/useTitle';
import { Head, Over } from '../composites/Words';
import { WorkshopCard } from '../composites/WorkshopCard';
import {
  PHOTOS,
  QUOTE,
  SERIES,
  SIZES,
  WORKSHOPS,
  photoCalled,
} from '../content';

const PROMISES = [
  { icon: 'scroll', text: 'Archival cotton paper, rated for a hundred years' },
  { icon: 'signature', text: 'Signed and numbered, in editions of 25' },
  { icon: 'border-all', text: 'Unframed, or in oak with museum glass' },
];

export function Home() {
  useTitle();
  return (
    <>
      <PhotoHero
        drawing={PHOTOS[0]}
        label="A snowy ridge under the northern lights, a cabin’s window lit below it"
        navbar={<Navbar over />}
      >
        <Columns>
          <Column sizeDesktop="8">
            <Over onPhoto>Landscape and night-sky photographs</Over>
            <Title
              as="h1"
              textSize="1"
              textSizeMobile="2"
              fontFamily="secondary"
              textWeight="medium"
              textColor="white"
            >
              Light at the edges of the day.
            </Title>
            <Buttons mt="5">
              <Button as={RouterLink} to="/work" color="white" size="medium">
                <span>View the work</span>
                <Icon name="arrow-right" />
              </Button>
              <Button
                as={RouterLink}
                to="/prints"
                color="white"
                isOutlined
                size="medium"
              >
                <Icon name="image" />
                <span>Shop prints</span>
              </Button>
            </Buttons>
            <Paragraph textColor="white" mt="5">
              <Icon name="camera" size="small" /> {PHOTOS[0].where},{' '}
              {PHOTOS[0].when}
            </Paragraph>
          </Column>
        </Columns>
      </PhotoHero>

      <Band>
        <Columns isCentered>
          <Column sizeDesktop="8">
            <Paragraph
              textSize="3"
              textSizeMobile="4"
              fontFamily="secondary"
              textAlign="centered"
            >
              I photograph the northwest coast and its mountains in the hours
              most people sleep through: blue hour, moonrise, and the nights the
              sky turns green.
            </Paragraph>
          </Column>
        </Columns>
      </Band>

      <Band aria-labelledby="series">
        <Head
          id="series"
          over="Series"
          title="Places I keep going back to"
          action={
            <Button as={RouterLink} to="/work">
              <span>All work</span>
              <Icon name="arrow-right" />
            </Button>
          }
        />
        <Columns isMultiline>
          {SERIES.slice(0, 4).map(series => (
            <Column
              key={series.slug}
              sizeTablet="half"
              sizeDesktop="one-quarter"
            >
              <SeriesCard series={series} />
            </Column>
          ))}
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="recent">
        <Head id="recent" over="Selected work" title="Recent favorites" />
        <PhotoWall
          photos={PHOTOS.slice(0, 6)}
          label="Recent favorites"
          hasCaptions={false}
          isWide
        />
      </Band>

      <Band aria-labelledby="prints">
        <Columns isDesktop isVCentered gap="6">
          <Column>
            <Matted photo={photoCalled('The Needles')} isLarge />
          </Column>
          <Column>
            <Over>Prints</Over>
            <Title
              as="h2"
              id="prints"
              textSize="3"
              fontFamily="secondary"
              textWeight="medium"
            >
              Made by hand, to last a lifetime
            </Title>
            <Paragraph textSize="5" mb="5">
              Every print is made in my studio, signed, numbered and checked by
              eye before it leaves.
            </Paragraph>
            {PROMISES.map(({ icon, text }) => (
              <Flex key={text} alignItems="center" gap="3" mb="3">
                <IconTile name={icon} />
                <span>{text}</span>
              </Flex>
            ))}
            <Flex alignItems="center" flexWrap="wrap" gap="4" mt="5">
              <Button
                as={RouterLink}
                to="/prints"
                color="primary"
                size="medium"
              >
                <span>Browse prints</span>
                <Icon name="arrow-right" />
              </Button>
              <span>From ${SIZES[0].price}</span>
            </Flex>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="next">
        <Head id="next" over="Workshops" title="Come out at night with me" />
        <WorkshopCard workshop={WORKSHOPS[0]} />
        <Block mt="6" mb="0">
          <Columns isCentered>
            <Column sizeDesktop="8">
              <Testimonials quotes={[QUOTE]} />
            </Column>
          </Columns>
        </Block>
      </Band>
    </>
  );
}
