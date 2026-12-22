import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Span,
  SubTitle,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { StatsBand } from '../blocks/stats-band';
import { Steps } from '../blocks/steps';
import { TeamGrid } from '../blocks/team-grid';
import { Testimonials } from '../blocks/testimonials';
import { Plans } from '../composites/Plans';
import { ShedBand } from '../composites/ShedBand';
import { TodayBox } from '../composites/TodayBox';
import { FormatTags } from '../composites/ToneTag';
import { TypeCard } from '../composites/TypeCard';
import {
  CLUB,
  COACHES,
  FIGURES,
  FIRST_WEEK,
  FORMATS,
  QUOTES,
  TYPE_KEYS,
} from '../content';
import { coachPerson } from '../people';

const typeOf = (name: string) => FORMATS[name].type;

export function Home() {
  return (
    <>
      <ShedBand size="medium" phoneArt>
        <Columns className="yard-hero">
          <Column sizeTablet="9" sizeDesktop="7">
            <Tag color="white" isRounded>
              <Icon name="gift" size="small" />
              <span>Your first class is free</span>
            </Tag>
            <Title
              as="h1"
              textSize="1"
              textWeight="bold"
              textColor="white"
              className="yard-headline"
              mt="4"
            >
              Get strong in the old rail shed.
            </Title>
            <SubTitle
              as="p"
              textSize="5"
              textColor="primary"
              colorShade="90"
              mt="3"
            >
              Coached strength, conditioning, cycle, boxing and yoga classes
              seven days a week, and an open gym from 5 AM. Every level is
              welcome, and every class has a coach who learns your name.
            </SubTitle>
            <Buttons mt="5">
              <Button
                as={RouterLink}
                to="/timetable?first=1"
                color="primary"
                size="medium"
              >
                <Icon name="ticket" />
                <span>Book a free class</span>
              </Button>
              <Button
                as={RouterLink}
                to="/timetable"
                color="white"
                isOutlined
                size="medium"
              >
                <Icon name="calendar-week" />
                <span>See the timetable</span>
              </Button>
            </Buttons>
            <Flex flexWrap="wrap" columnGap="2.5" rowGap="1" mt="5">
              <Span textColor="white">
                <Icon name="star" size="small" textColor="warning" /> 4.9 from
                860 members
              </Span>
              <Span textColor="white">
                <Icon name="clock" size="small" /> Open from 5 AM on weekdays
              </Span>
            </Flex>
          </Column>
        </Columns>
      </ShedBand>
      <TodayBox />

      <Band aria-labelledby="classes-title">
        <SectionHead
          id="classes-title"
          icon="layer-group"
          eyebrow="Classes"
          title="Six ways to train, one membership"
          text="Mix them however you like. Most members lift twice a week and add one of everything else."
        />
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={3}
          gap={5}
        >
          {TYPE_KEYS.map(type => (
            <Cell key={type}>
              <TypeCard type={type}>
                <Tags mt="auto">
                  <FormatTags
                    names={Object.keys(FORMATS).filter(
                      name => typeOf(name) === type
                    )}
                    type={typeOf}
                  />
                </Tags>
              </TypeCard>
            </Cell>
          ))}
        </Grid>
        <Buttons isCentered mt="6">
          <Button as={RouterLink} to="/classes" color="primary" isOutlined>
            <span>Explore every class</span>
            <Icon name="arrow-right" />
          </Button>
        </Buttons>
      </Band>

      <StatsBand figures={FIGURES} tone="primary" label="The club in numbers" />

      <Band tone="muted" aria-labelledby="start-title">
        <SectionHead
          id="start-title"
          icon="flag-checkered"
          eyebrow="New here?"
          title="Start with one free class"
          text="No card and no contract. Come once, and decide after."
        />
        <Steps steps={FIRST_WEEK} label="How your first week goes" />
      </Band>

      <Band aria-labelledby="plans-title">
        <SectionHead
          id="plans-title"
          icon="id-card"
          eyebrow="Memberships"
          title="Simple prices, no joining fee"
          text="Month to month, with 30 days notice to cancel. Pay for a year and get two months free."
        />
        <Plans />
        <Paragraph textAlign="centered" mt="5">
          Not ready to commit?{' '}
          <Link
            as={RouterLink}
            to="/memberships#passes"
            textColor="primary"
            colorShade="on-scheme"
            textWeight="semibold"
          >
            See class packs and day passes
          </Link>
        </Paragraph>
      </Band>

      <Band tone="muted" aria-labelledby="coaches-title">
        <Columns isVCentered mb="4">
          <Column>
            <SectionHead
              id="coaches-title"
              icon="user-group"
              eyebrow="Coaches"
              title="Coaches who know your name"
              align="left"
            />
          </Column>
          <Column isNarrow>
            <Button as={RouterLink} to="/coaches">
              <span>Meet every coach</span>
              <Icon name="arrow-right" />
            </Button>
          </Column>
        </Columns>
        <TeamGrid
          surface="card"
          avatarSize={64}
          columns={{ mobile: 1, tablet: 2, desktop: 4 }}
          people={COACHES.slice(0, 4).map(coach => coachPerson(coach))}
        />
      </Band>

      <Band aria-labelledby="members-title">
        <SectionHead
          id="members-title"
          icon="comment"
          eyebrow="Members"
          title="Why they keep coming back"
        />
        <Testimonials quotes={QUOTES} />
      </Band>

      <Band tone="muted">
        <Block mb="0">
          <CallToAction
            tone="deep"
            title="Your first class is on us."
            text="Pick any class this week. Your coach meets you ten minutes early, shows you around and sets you up. No card, no contract, no joining fee."
            actions={
              <>
                <Button
                  as={RouterLink}
                  to="/timetable?first=1"
                  color="white"
                  size="medium"
                >
                  <Icon name="ticket" />
                  <span>Book a free class</span>
                </Button>
                <Button
                  as="a"
                  href={CLUB.phoneHref}
                  color="white"
                  isOutlined
                  size="medium"
                >
                  <Icon name="phone" />
                  <span>{CLUB.phone}</span>
                </Button>
              </>
            }
          />
        </Block>
      </Band>
    </>
  );
}
