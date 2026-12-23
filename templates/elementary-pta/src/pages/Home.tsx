import { Link } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useColorMode } from '../blocks/color-scheme';
import { EventList } from '../blocks/event-list';
import { FeatureGrid } from '../blocks/feature-grid';
import { SplitHero } from '../blocks/hero';
import { Band, Eyebrow, SectionHead } from '../blocks/marketing-kit';
import { StatsBand } from '../blocks/stats-band';
import { AddToCalendar } from '../composites/AddToCalendar';
import { MoreLink } from '../composites/MoreLink';
import { ReadAThon } from '../composites/ReadAThon';
import { AGENDA, EVENTS, NEXT_MEETING } from '../content';
import { FairTent } from '../scenes/fair-tent';

function ComingUp() {
  return (
    <Band tone="muted" aria-labelledby="coming-up">
      <Flex
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="2"
        mb="5"
      >
        <div>
          <Eyebrow icon="calendar-day">Coming up</Eyebrow>
          <Title as="h2" id="coming-up" textSize="3" mt="3" mb="0">
            Things to come to
          </Title>
        </div>
        <MoreLink to="/events">Every event</MoreLink>
      </Flex>
      <EventList
        label="Coming up"
        layout="cards"
        level="h3"
        items={EVENTS.slice(0, 3)}
        actions={event => <AddToCalendar event={event} />}
      />
    </Band>
  );
}

function WaysToHelp() {
  return (
    <Band aria-labelledby="ways-to-help">
      <SectionHead
        id="ways-to-help"
        icon="hand-holding-heart"
        eyebrow="Ways to help"
        title="Give what fits your week"
        text="An hour at the book fair counts as much as a seat on the board."
      />
      <FeatureGrid
        features={[
          {
            icon: 'hand',
            title: 'Volunteer an hour',
            text: 'Pick a shift at the next event. Most take less than an hour, and nobody needs experience.',
            footer: <MoreLink to="/volunteer">See open shifts</MoreLink>,
          },
          {
            icon: 'id-card',
            title: 'Become a member',
            text: 'Ten dollars a family, or five for staff. Members vote on how the money is spent.',
            footer: <MoreLink to="/join">Join the PTA</MoreLink>,
          },
          {
            icon: 'heart',
            title: 'Give to the Read-a-thon',
            text: 'Pledge a reader, or give to the whole school. Every gift buys books for the classrooms.',
            footer: <MoreLink to="/fundraisers#give">Give now</MoreLink>,
          },
        ]}
      />
    </Band>
  );
}

function MeetingAndQuote() {
  return (
    <Band aria-label="The next meeting, and a word from the president">
      <Columns isDesktop gap="5">
        <Column>
          <Box fullHeight mb="0">
            <Title as="h2" textSize="5" mb="0">
              Next meeting
            </Title>
            <EventList
              label="Next meeting"
              layout="lines"
              level="h3"
              items={[NEXT_MEETING]}
            />
            <Block mt="3" mb="4">
              {AGENDA.slice(2).map(item => (
                <Flex key={item} gap="2" mb="1">
                  <Icon
                    name="circle-check"
                    textColor="primary"
                    colorShade="on-scheme"
                  />
                  <span>{item}</span>
                </Flex>
              ))}
            </Block>
            <Buttons>
              <Button as={Link} to="/meetings" color="primary">
                <Icon name="users" />
                <span>About our meetings</span>
              </Button>
              <MoreLink to="/meetings#minutes">Past minutes</MoreLink>
            </Buttons>
          </Box>
        </Column>
        <Column>
          <Box
            fullHeight
            shadow="shadowless"
            bgColor="primary"
            backgroundColorShade="soft"
            p="6"
            mb="0"
          >
            <figure>
              <Icon
                name="quote-left"
                size="large"
                textSize="3"
                textColor="primary"
                colorShade="bold"
                mb="3"
              />
              <blockquote>
                <Paragraph textSize="5">
                  My first PTA job was pouring cocoa for forty minutes. Three
                  years later I’m president, and I still think the cocoa table
                  is the best seat in the house.
                </Paragraph>
              </blockquote>
              <figcaption>
                <Flex alignItems="center" gap="2" mt="5">
                  <Avatar
                    name="Dana Kowalczyk"
                    alt=""
                    size="48x48"
                    color="primary"
                  />
                  <div>
                    <Strong display="block">Dana Kowalczyk</Strong>
                    <Paragraph textSize="7">PTA president</Paragraph>
                  </div>
                </Flex>
              </figcaption>
            </figure>
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}

export function Home() {
  const { scheme } = useColorMode();
  return (
    <>
      <SplitHero
        eyebrow={
          <Eyebrow icon="seedling">For every Thimbleberry family</Eyebrow>
        }
        title="Raising kites, readers and a little money"
        text="We’re the parents, caregivers and teachers who run the book fairs, family nights and the Kite Run. Come to one thing. That’s how it starts."
        actions={
          <>
            <Button as={Link} to="/join" color="primary" size="medium">
              <Icon name="user-plus" />
              <span>Join for $10</span>
            </Button>
            <Button as={Link} to="/volunteer" size="medium">
              <Icon name="hand" />
              <span>Volunteer an hour</span>
            </Button>
          </>
        }
        art={
          <Box p="0" overflow="hidden" mb="0">
            <FairTent palette={scheme === 'dark' ? 'dusk' : 'sunlit'} />
          </Box>
        }
      />
      <Band aria-label="The Read-a-thon">
        <ReadAThon
          layout="wide"
          action={
            <Button as={Link} to="/fundraisers#give" color="primary">
              <Icon name="heart" />
              <span>Pledge a reader</span>
            </Button>
          }
        />
      </Band>
      <ComingUp />
      <WaysToHelp />
      <StatsBand
        label="Last year, together"
        figures={[
          {
            icon: 'sack-dollar',
            value: '$14,600',
            label: 'raised for the school',
          },
          { icon: 'chalkboard-user', value: '38', label: 'classroom grants' },
          { icon: 'people-roof', value: '6', label: 'family nights' },
          { icon: 'hand', value: '210', label: 'volunteers last year' },
        ]}
      />
      <MeetingAndQuote />
    </>
  );
}
