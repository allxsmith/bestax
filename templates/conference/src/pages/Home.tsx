import { Link as RouterLink } from 'react-router';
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
  Link,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { CallToAction } from '../blocks/call-to-action';
import { ChartPanel } from '../blocks/chart-panel';
import { Countdown } from '../blocks/countdown';
import { Faq } from '../blocks/faq';
import { SplitHero } from '../blocks/hero';
import { LogoRow } from '../blocks/logo-row';
import { Band, Eyebrow, IconTile, SectionHead } from '../blocks/marketing-kit';
import { StatsBand } from '../blocks/stats-band';
import { TeamGrid } from '../blocks/team-grid';
import { Testimonials } from '../blocks/testimonials';
import { IconPoints } from '../composites/IconPoints';
import { SaveButton } from '../composites/SaveButton';
import { ScenePanel } from '../composites/ScenePanel';
import { TicketTiers } from '../composites/TicketTiers';
import { ToneTag, TrackTag } from '../composites/ToneTag';
import {
  AUDIENCE,
  EVENT,
  FEATURED,
  FIGURES,
  HIGHLIGHTS,
  PARTNERS,
  QUESTIONS,
  QUOTES,
  TRACKS,
  TRACK_BLURBS,
  VENUE_POINTS,
  clock,
  roomLabel,
  speaker,
  talkById,
} from '../content';
import { speakerPerson } from '../people';

export function Home() {
  return (
    <>
      <SplitHero
        eyebrow={
          <Eyebrow icon="calendar-days">
            {EVENT.dates} · {EVENT.town}
          </Eyebrow>
        }
        title={EVENT.line}
        text="Talks, workshops and long hallway conversations about design systems, accessibility and fast front ends, with 1,400 builders at Glasspier Hall."
        actions={
          <>
            <Button as={RouterLink} to="/tickets" color="primary" size="medium">
              <Icon name="ticket" />
              <span>Get tickets</span>
            </Button>
            <Button as={RouterLink} to="/schedule" size="medium">
              <Icon name="calendar-days" />
              <span>See the schedule</span>
            </Button>
          </>
        }
        footnote={
          <IconText
            display="inline-flex"
            flexWrap="nowrap"
            gap="1"
            iconProps={{
              name: 'clock',
              textColor: 'warning',
              colorShade: 'on-scheme',
            }}
          >
            Early bird tickets save $170 until January 31.
          </IconText>
        }
        art={
          <>
            <ScenePanel height="23rem" seed={3} />
            <Block mt="4" mb="0">
              <Countdown
                to={EVENT.doors}
                boxed
                caps={false}
                label="Doors open in"
                reached="The doors are open"
              />
            </Block>
          </>
        }
      />

      <StatsBand figures={FIGURES} label="Glasspier in numbers" />

      <Band aria-labelledby="tracks-title">
        <SectionHead
          id="tracks-title"
          icon="layer-group"
          eyebrow="The program"
          title="Four tracks, one pier"
          text="Every talk belongs to a track, so you can follow the thread you care about or wander between stages."
        />
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={4}
          gap={5}
        >
          {TRACK_BLURBS.map(([track, text, talks]) => (
            <Cell key={track}>
              <Card fullHeight display="flex" flexDirection="column">
                <Card.Content
                  flexGrow="1"
                  display="flex"
                  flexDirection="column"
                >
                  <Icon
                    name={TRACKS[track].icon}
                    size="large"
                    radius="large"
                    textSize="4"
                    bgColor={
                      TRACKS[track].tone === 'dark'
                        ? 'primary'
                        : TRACKS[track].tone
                    }
                    backgroundColorShade="soft"
                    textColor={
                      TRACKS[track].tone === 'dark'
                        ? 'primary'
                        : TRACKS[track].tone
                    }
                    colorShade="on-scheme"
                  />
                  <Title
                    as="h3"
                    textSize="5"
                    textWeight="semibold"
                    mt="4"
                    mb="2"
                  >
                    {TRACKS[track].label}
                  </Title>
                  <Paragraph flexGrow="1">{text}</Paragraph>
                  <Link
                    as={RouterLink}
                    to={`/schedule?track=${track}`}
                    textWeight="medium"
                    mt="4"
                  >
                    <Span display="inline-flex" alignItems="center" gap="1">
                      <span>{talks} talks</span>
                      <Icon name="arrow-right" size="small" />
                    </Span>
                  </Link>
                </Card.Content>
              </Card>
            </Cell>
          ))}
        </Grid>
      </Band>

      <Band tone="muted" aria-labelledby="speakers-title">
        <Columns isVCentered mb="5">
          <Column>
            <SectionHead
              id="speakers-title"
              icon="microphone-lines"
              eyebrow="Speakers"
              title="Some of the people on stage"
              text="Engineers, designers and testers who ship for a living, and a few who’ve never spoken at a conference before."
              align="left"
            />
          </Column>
          <Column isNarrow>
            <Button as={RouterLink} to="/speakers">
              <span>All 36 speakers</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
        </Columns>
        <TeamGrid
          layout="stacked"
          surface="card"
          avatarSize={64}
          columns={{ mobile: 1, tablet: 2, desktop: 4 }}
          people={FEATURED.flatMap(id => {
            const person = speaker(id);
            return person ? [speakerPerson(person)] : [];
          })}
        />
      </Band>

      <Band aria-labelledby="taste-title">
        <Columns isDesktop gap="6">
          <Column size="5">
            <SectionHead
              id="taste-title"
              icon="calendar-days"
              eyebrow="Schedule"
              title="A taste of day one"
              text="Three stages from 9:30 AM to 5:30 PM, workshops the day before, and a harbor social on the deck on Thursday night."
              align="left"
            />
            <Button as={RouterLink} to="/schedule" color="primary">
              <span>Full schedule</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
          <Column>
            <Box p="0">
              {HIGHLIGHTS.map(id => {
                const talk = talkById(id);
                if (!talk) return null;
                return (
                  <Flex key={id} gap="4" p="4" alignItems="flex-start">
                    <Strong
                      flexShrink="0"
                      textAlign="right"
                      style={{ width: '4.5rem' }}
                    >
                      {clock(talk.time)}
                    </Strong>
                    <Block flexGrow="1" mb="0">
                      <Link
                        as={RouterLink}
                        to={`/schedule/${talk.id}`}
                        textColor="inherit"
                        textWeight="semibold"
                      >
                        {talk.title}
                      </Link>
                      <Flex
                        flexWrap="wrap"
                        alignItems="center"
                        columnGap="3"
                        rowGap="1"
                        mt="2"
                        textSize="7"
                      >
                        {talk.who && (
                          <Span
                            display="inline-flex"
                            alignItems="center"
                            gap="2"
                          >
                            <Avatar name={talk.who} size={24} />
                            <span>{talk.who}</span>
                          </Span>
                        )}
                        <IconText
                          display="inline-flex"
                          flexWrap="nowrap"
                          textColor="grey"
                          gap="1"
                          iconProps={{ name: 'location-dot', size: 'small' }}
                        >
                          {roomLabel(talk.room)}
                        </IconText>
                        <TrackTag track={talk.track} />
                      </Flex>
                    </Block>
                    <SaveButton talk={talk.id} title={talk.title} />
                  </Flex>
                );
              })}
            </Box>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="tickets-title">
        <SectionHead
          id="tickets-title"
          icon="ticket"
          eyebrow="Tickets"
          title="One ticket, both days"
          text="Every talk, lunch and coffee both days, the harbor social and the recordings."
        />
        <TicketTiers />
        <Paragraph textAlign="centered" mt="5">
          Students and community organizers pay $120.{' '}
          <Link as={RouterLink} to="/tickets#help">
            Apply for a reduced ticket
          </Link>
        </Paragraph>
      </Band>

      <Band aria-labelledby="room-title">
        <Columns isVCentered isDesktop gap="6">
          <Column size="5">
            <SectionHead
              id="room-title"
              icon="people-group"
              eyebrow="Who comes"
              title="A room full of people who ship"
              text="Last year 1,310 people came from 31 countries. Most build front ends for a living, and one in twenty was a student on a reduced ticket."
              align="left"
            />
          </Column>
          <Column>
            <ChartPanel
              icon="chart-simple"
              title="Who came in 2026"
              note="Share of attendees by what they do"
              level="h3"
            >
              <BarChart
                label="Share of 2026 attendees by what they do"
                data={AUDIENCE}
                dataKey="role"
                series={[{ name: 'share', label: 'Share', color: 'primary' }]}
                valueFormatter={value => `${value}%`}
                orientation="vertical"
                yAxisProps={{ width: 120 }}
                showLabels
                height={260}
              />
            </ChartPanel>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="venue-title">
        <Columns isVCentered isDesktop gap="6">
          <Column>
            <ScenePanel
              height="20rem"
              palette="dusk"
              seed={11}
              label="The view from the deck: the city across the water"
            />
          </Column>
          <Column>
            <ToneTag tone="primary" icon="location-dot" isRounded>
              Venue
            </ToneTag>
            <Title
              as="h2"
              id="venue-title"
              textSize="3"
              textWeight="bold"
              mt="3"
            >
              On the water, in the middle of town
            </Title>
            <Paragraph textSize="5" mb="5">
              Glasspier Hall is a glass-walled ferry terminal at the end of Pier
              4, ten minutes on foot from Port Aldine Central.
            </Paragraph>
            <IconPoints points={VENUE_POINTS} />
            <Button as={RouterLink} to="/venue" mt="4">
              <span>Plan your trip</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
        </Columns>
      </Band>

      <LogoRow caption="Made possible by our partners" logos={PARTNERS} />

      <Band aria-labelledby="said-title">
        <SectionHead
          id="said-title"
          icon="comment"
          eyebrow="Last year"
          title="What 2026’s attendees said"
        />
        <Testimonials quotes={QUOTES} />
      </Band>

      <Band tone="muted" aria-labelledby="questions-title">
        <Faq
          questions={QUESTIONS}
          head={
            <SectionHead
              id="questions-title"
              icon="circle-question"
              eyebrow="Questions"
              title="Before you book"
              align="left"
            />
          }
          aside={
            <Box>
              <Flex gap="4" alignItems="flex-start">
                <IconTile name="envelope" />
                <Block mb="0">
                  <Strong>Didn’t find your answer?</Strong>
                  <Paragraph>
                    Write to us and a person replies within two working days.
                  </Paragraph>
                  <Link href={`mailto:${EVENT.email}`}>{EVENT.email}</Link>
                </Block>
              </Flex>
            </Box>
          }
        />
      </Band>

      <Band>
        <CallToAction
          title="Have something to say?"
          text="Proposals for 2027 close on February 28. First-time speakers get a mentor, and we cover travel for everyone."
          actions={
            <Button as={RouterLink} to="/speak" color="white" size="medium">
              <Icon name="paper-plane" />
              <span>Submit a proposal</span>
            </Button>
          }
        />
      </Band>
    </>
  );
}
