import { Link } from 'react-router';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  ListItem,
  Paragraph,
  Span,
  Strong,
  SubTitle,
  Tag,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { FeatureGrid } from '../blocks/feature-grid';
import { LogoRow } from '../blocks/logo-row';
import { Band, Eyebrow, IconTile, SectionHead } from '../blocks/marketing-kit';
import { DietTags } from '../blocks/menu';
import { StatsBand } from '../blocks/stats-band';
import { Testimonials } from '../blocks/testimonials';
import { ChefQuote } from '../composites/ChefQuote';
import { EmberBand } from '../composites/EmberBand';
import { FindUs } from '../composites/FindUs';
import { HoursCard } from '../composites/HoursCard';
import { QuickBook } from '../composites/QuickBook';
import { MARKS, PRESS, QUOTES, SIGNATURES, STATS } from '../content';
import { hoursOn } from '../schedule';

/** "Open tonight from 5 PM", or when it opens next, once tonight is over. */
function tonight() {
  const day = new Date();
  const now = `${String(day.getHours()).padStart(2, '0')}:${String(day.getMinutes()).padStart(2, '0')}`;
  for (let i = 0; i < 7; i++) {
    const hours = hoursOn(day);
    if (hours && !(i === 0 && now >= hours.close)) {
      const from = Number(hours.open.slice(0, 2)) - 12;
      return i === 0
        ? `Open tonight from ${from} PM`
        : `Open ${day.toLocaleDateString('en-US', { weekday: 'long' })} from ${from} PM`;
    }
    day.setDate(day.getDate() + 1);
  }
  return 'Closed for now';
}

function Hero() {
  return (
    <EmberBand size="medium" phoneArt>
      <Columns mb="0">
        <Column sizeTablet="10" sizeDesktop="6">
          <Tag
            isRounded
            size="medium"
            backgroundColor="primary"
            backgroundColorShade="20"
          >
            <Icon name="circle" size="small" textColor="success" textSize="7" />
            <Span textColor="primary" colorShade="90">
              {tonight()}
            </Span>
          </Tag>
          <Title
            as="h1"
            textSize="1"
            textSizeMobile="2"
            textWeight="semibold"
            textColor="white"
            mt="5"
          >
            Dinner, cooked over an open fire.
          </Title>
          <SubTitle
            as="p"
            textSize="5"
            textColor="primary"
            colorShade="90"
            mt="4"
          >
            Seasonal plates from our wood-fired hearth, natural wines, and a
            room that feels like a long evening with friends. On the harbor in
            Port Ellery since 2015.
          </SubTitle>
          <Buttons mt="6">
            <Button as={Link} to="/reserve" color="primary" size="medium">
              <Icon name="calendar-check" />
              <span>Book a table</span>
            </Button>
            <Button as={Link} to="/menu" color="white" isOutlined size="medium">
              <Icon name="utensils" />
              <span>See the menu</span>
            </Button>
          </Buttons>
          <Flex alignItems="center" flexWrap="wrap" gap="2" mt="5">
            <Span
              role="img"
              aria-label="Rated 4.8 out of 5"
              textColor="warning"
            >
              {[1, 2, 3, 4].map(star => (
                <Icon key={star} name="star" />
              ))}
              <Icon name="star-half-stroke" />
            </Span>
            <Span textColor="primary" colorShade="90">
              <Strong textColor="white">4.8</Strong> from 2,310 guests
            </Span>
          </Flex>
        </Column>
      </Columns>
    </EmberBand>
  );
}

function Signatures() {
  return (
    <Band aria-labelledby="signatures">
      <SectionHead
        id="signatures"
        icon="fire-flame-curved"
        eyebrow="From the hearth"
        title="What people come back for"
        text="Everything passes through the fire: oak and apple wood, lit at noon and kept going until the last plate."
      />
      <FeatureGrid
        features={SIGNATURES.map(dish => ({
          icon: dish.icon,
          title: dish.title,
          text: dish.text,
          footer: (
            <>
              <Title as="p" textSize="4" textWeight="semibold" mb="0">
                {dish.price}
              </Title>
              <DietTags marks={MARKS} keys={dish.marks} />
            </>
          ),
        }))}
      />
      <Flex justifyContent="center" mt="6">
        <Button as={Link} to="/menu" color="primary" isLight>
          <Icon name="utensils" />
          <span>See the whole menu</span>
          <Icon name="arrow-right" />
        </Button>
      </Flex>
    </Band>
  );
}

function Story() {
  return (
    <Band aria-labelledby="story">
      <Columns isDesktop isVCentered gap="6">
        <Column>
          <SectionHead
            id="story"
            icon="book-open"
            eyebrow="Our story"
            title="A harbor kitchen built around one fire"
            align="left"
          />
          <SubTitle as="p" textSize="5">
            Maren Castillo and Theo Lindqvist opened Emberwick in an old net
            loft on Quayside Row, with forty seats and a hearth Maren built by
            hand.
          </SubTitle>
          <Paragraph>
            The menu follows the fourteen farms and two boats we buy from, so it
            changes a little every week. The bread is baked each afternoon in
            the oven the fire heats.
          </Paragraph>
          <UnorderedList mt="5">
            {[
              ['tree', 'Oak and apple wood from Hollow Creek, never gas'],
              ['tractor', 'Fourteen farms within forty miles'],
              ['wine-glass', 'A list of small, natural winemakers'],
            ].map(([icon, text]) => (
              <ListItem key={text} mb="3">
                <Flex alignItems="center" gap="3">
                  <IconTile name={icon} />
                  <Strong>{text}</Strong>
                </Flex>
              </ListItem>
            ))}
          </UnorderedList>
          <Button as={Link} to="/visit" color="primary" isLight mt="3">
            <span>Meet the team</span>
            <Icon name="arrow-right" />
          </Button>
        </Column>
        <Column>
          <ChefQuote />
        </Column>
      </Columns>
    </Band>
  );
}

function Visit() {
  return (
    <Band tone="muted" aria-labelledby="visit">
      <SectionHead
        id="visit"
        icon="location-dot"
        eyebrow="Visit us"
        title="Come find the fire"
        text="Two minutes from the Harbor Steps, with free parking on Quayside Row in the evening."
      />
      <Columns isDesktop gap="5">
        <Column>
          <HoursCard />
        </Column>
        <Column>
          <FindUs />
        </Column>
      </Columns>
    </Band>
  );
}

export function Home() {
  return (
    <>
      <Hero />
      <Band tone="muted" aria-labelledby="find-a-table">
        <QuickBook />
      </Band>
      <Signatures />
      <Story />
      <StatsBand figures={STATS} label="Emberwick in numbers" />
      <Band tone="muted" aria-labelledby="kind-words">
        <SectionHead
          id="kind-words"
          icon="heart"
          eyebrow="Kind words"
          title="What our guests say"
          text="Rated 4.8 out of 5 by 2,310 guests who booked with us."
        />
        <Testimonials quotes={QUOTES} />
      </Band>
      <LogoRow caption="As written up in" logos={PRESS} />
      <Band>
        <CallToAction
          eyebrow={
            <Eyebrow icon="champagne-glasses" onPrimary>
              Private dining
            </Eyebrow>
          }
          title="Celebrate with up to sixty of your people"
          text="The candlelit Cellar Room, the Chef's Counter or the whole restaurant, with set menus from $75 a guest."
          actions={
            <>
              <Button
                as={Link}
                to="/private-dining"
                color="white"
                size="medium"
              >
                <Icon name="paper-plane" />
                <span>Plan an event</span>
              </Button>
              <Button
                as={Link}
                to="/private-dining"
                color="white"
                isOutlined
                size="medium"
              >
                <Icon name="door-open" />
                <span>See the rooms</span>
              </Button>
            </>
          }
        />
      </Band>
      <Visit />
    </>
  );
}
