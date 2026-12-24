import { Link } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Card,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  IconText,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { useColorMode } from '../blocks/color-scheme';
import { EventList } from '../blocks/event-list';
import { SplitHero } from '../blocks/hero';
import { Band, Eyebrow } from '../blocks/marketing-kit';
import { PostCard, PostRow } from '../blocks/post-list';
import { MoreLink } from '../composites/MoreLink';
import { asPost } from '../composites/posts';
import { SchoolScene } from '../composites/SchoolScene';
import { ToneTile, type Tone } from '../composites/ToneTile';
import { AHEAD, asItem, bareName, LUNCH_TODAY, NEWS, SCHOOL } from '../content';

const LINKS: {
  icon: string;
  title: string;
  text: string;
  tone: Tone;
  to: string;
}[] = [
  {
    icon: 'calendar-days',
    title: 'Calendar',
    text: 'Days off, events and early releases',
    tone: 'primary',
    to: '/calendar',
  },
  {
    icon: 'utensils',
    title: 'Lunch menu',
    text: 'This week’s breakfast and lunch',
    tone: 'warning',
    to: '/lunch',
  },
  {
    icon: 'user-clock',
    title: 'Report an absence',
    text: 'Call the line, or send a note',
    tone: 'danger',
    to: '/contact',
  },
  {
    icon: 'sun',
    title: 'Before and after care',
    text: 'From 7 AM to 6 PM',
    tone: 'success',
    to: '/care',
  },
  {
    icon: 'file-signature',
    title: 'Forms',
    text: 'Every form the office asks for',
    tone: 'info',
    to: '/families#forms',
  },
  {
    icon: 'bell',
    title: 'Bell schedule',
    text: 'Arrival, lunch and dismissal',
    tone: 'primary',
    to: '/families#bells',
  },
];

const FIGURES = [
  { icon: 'children', value: '412', label: 'students, K to 5' },
  { icon: 'chalkboard-user', value: '18', label: 'classrooms' },
  { icon: 'book-open', value: '9,200', label: 'library books' },
  { icon: 'seedling', value: '1961', label: 'on the hill since' },
];

function QuickLinks() {
  return (
    <Band tone="muted" aria-labelledby="quick-links">
      <Title as="h2" id="quick-links" visibility="sr-only">
        Quick links
      </Title>
      <Grid isFixed fixedCols={1} fixedColsTablet={2} fixedColsDesktop={3}>
        {LINKS.map(link => (
          <Cell key={link.title}>
            {/* The whole card is the link, so a thumb can't miss it. */}
            <Link to={link.to}>
              <Box fullHeight display="flex" alignItems="center" gap="2" mb="0">
                <ToneTile name={link.icon} tone={link.tone} />
                <Block mb="0" flexGrow="1">
                  <Strong display="block">{link.title}</Strong>
                  <Paragraph textSize="7">{link.text}</Paragraph>
                </Block>
                <Icon name="chevron-right" textColor="grey" />
              </Box>
            </Link>
          </Cell>
        ))}
      </Grid>
    </Band>
  );
}

function NewsAndNext() {
  const [lead, ...rest] = NEWS.slice(0, 3);
  return (
    <Band aria-labelledby="happening">
      <Columns isDesktop gap="6">
        <Column>
          <Flex
            justifyContent="space-between"
            alignItems="flex-end"
            flexWrap="wrap"
            gap="2"
            mb="5"
          >
            <div>
              <Eyebrow icon="newspaper">News</Eyebrow>
              <Title as="h2" id="happening" textSize="3" mt="3" mb="0">
                What’s happening
              </Title>
            </div>
            <MoreLink to="/news">All news</MoreLink>
          </Flex>
          <Box>
            <PostRow post={asPost(lead)} categoryStyle="tag" />
          </Box>
          <Columns>
            {rest.map(story => (
              <Column key={story.slug}>
                <Box fullHeight>
                  <PostCard post={asPost(story)} categoryStyle="tag" />
                </Box>
              </Column>
            ))}
          </Columns>
        </Column>
        <Column sizeDesktop="4">
          <Box>
            <Title as="h2" textSize="5" mb="4">
              Coming up
            </Title>
            <EventList
              label="Coming up"
              layout="lines"
              level="h3"
              items={AHEAD.slice(0, 6).map(asItem)}
            />
            <Button as={Link} to="/calendar" isFullwidth mt="4">
              <Icon name="calendar-days" />
              <span>Full calendar</span>
            </Button>
          </Box>
          <Card>
            <Card.Content>
              <Flex alignItems="center" gap="2" mb="3">
                <ToneTile name="utensils" tone="warning" />
                <div>
                  <Paragraph textSize="7" textColor="grey">
                    Today’s lunch, Wednesday
                  </Paragraph>
                  <Title as="h2" textSize="6" mb="0">
                    {LUNCH_TODAY.main}
                  </Title>
                </div>
              </Flex>
              <Paragraph textSize="7" mb="2">
                With {LUNCH_TODAY.sides} and {LUNCH_TODAY.fruit.toLowerCase()}.
              </Paragraph>
              <MoreLink to="/lunch">The week’s menu</MoreLink>
            </Card.Content>
          </Card>
        </Column>
      </Columns>
    </Band>
  );
}

function FromThePrincipal() {
  const name = 'Ms. Odile Fairbanks';
  return (
    <Band tone="muted" aria-label="From the principal">
      <Columns isDesktop isVCentered gap="6">
        <Column>
          <Box p="6" mb="0">
            <figure>
              <Icon
                name="quote-left"
                size="large"
                textSize="3"
                textColor="danger"
                colorShade="on-scheme"
                mb="3"
              />
              <blockquote>
                <Paragraph textSize="5">
                  Every child who walks up our hill is known by name. We want
                  them to leave fifth grade reading well, asking good questions
                  and looking out for each other.
                </Paragraph>
              </blockquote>
              <figcaption>
                <Flex alignItems="center" gap="2" mt="5">
                  <Avatar
                    name={bareName(name)}
                    alt=""
                    size="48x48"
                    color="primary"
                  />
                  <div>
                    <Strong display="block">{name}</Strong>
                    <Paragraph textSize="7">Principal</Paragraph>
                  </div>
                </Flex>
              </figcaption>
            </figure>
          </Box>
        </Column>
        <Column sizeDesktop="5">
          <Grid isFixed fixedCols={2}>
            {FIGURES.map(figure => (
              <Cell key={figure.label}>
                <Box
                  fullHeight
                  shadow="shadowless"
                  bgColor="primary"
                  backgroundColorShade="soft"
                  mb="0"
                >
                  <Icon
                    name={figure.icon}
                    textColor="primary"
                    colorShade="bold"
                  />
                  <Title
                    as="p"
                    textSize="3"
                    textColor="primary"
                    colorShade="bold"
                    mt="2"
                    mb="1"
                  >
                    {figure.value}
                  </Title>
                  <Paragraph textSize="7" textColor="primary" colorShade="bold">
                    {figure.label}
                  </Paragraph>
                </Box>
              </Cell>
            ))}
          </Grid>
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
        eyebrow={<Eyebrow icon="wind">Home of the Kites</Eyebrow>}
        title="Where Kitefield kids grow curious, kind and brave"
        text={SCHOOL.about}
        actions={
          <>
            <Button as={Link} to="/enroll" color="primary" size="medium">
              <span>Enroll for next fall</span>
              <Icon name="arrow-right" />
            </Button>
            <Button as={Link} to="/contact" size="medium">
              <Icon name="calendar-check" />
              <span>Plan a visit</span>
            </Button>
          </>
        }
        footnote={
          <Flex flexWrap="wrap" columnGap="5" rowGap="2">
            <IconText
              iconProps={{
                name: 'bell',
                textColor: 'primary',
                colorShade: 'on-scheme',
              }}
            >
              School day 8:20 AM to 2:50 PM
            </IconText>
            <IconText
              iconProps={{
                name: 'clock-rotate-left',
                textColor: 'primary',
                colorShade: 'on-scheme',
              }}
            >
              Wednesdays out at 1:20 PM
            </IconText>
          </Flex>
        }
        art={<SchoolScene dark={scheme === 'dark'} />}
      />
      <QuickLinks />
      <NewsAndNext />
      <FromThePrincipal />
      <Band aria-label="Enrollment">
        <CallToAction
          title="Starting kindergarten next fall?"
          text="Registration opens January 11. Meet the teachers at our open house on Thursday, February 4, at 5:30 PM."
          actions={
            <Button as={Link} to="/enroll" color="white" size="medium">
              <Icon name="seedling" />
              <span>Start enrollment</span>
            </Button>
          }
        />
      </Band>
    </>
  );
}
