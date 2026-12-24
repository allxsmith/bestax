import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Cell,
  Flex,
  Grid,
  Icon,
  IconText,
  Link,
  Paragraph,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { CallToAction } from '../blocks/call-to-action';
import { Fixtures } from '../blocks/fixtures';
import { SplitHero } from '../blocks/hero';
import { TeamMark, TeamName } from '../blocks/league-kit';
import { LogoRow } from '../blocks/logo-row';
import { Band, Eyebrow, SectionHead } from '../blocks/marketing-kit';
import { StatsBand } from '../blocks/stats-band';
import { DivisionTable } from '../composites/DivisionTable';
import { HeroArt } from '../composites/HeroArt';
import { PlayerLink } from '../composites/People';
import { linkScore, toFixture } from '../composites/fixture';
import {
  COMING_HALF,
  NEXT_SEASON,
  PLAYOFF_NIGHT,
  SEASON,
  THIS_HALF,
  NEXT_FIRST_NIGHT,
  evening,
  longDate,
  monthDay,
  shortDate,
  weekNight,
  weekday,
} from '../data/dates';
import { DIVISIONS, LEAGUE, SPONSORS, TEAMS, VENUES } from '../data/league';
import {
  PLAYER_LINES,
  SEASON_MATCHES,
  SEMIFINALS,
  TOTALS,
  seedOf,
} from '../data/season';
import { SPOTS, signUps } from '../data/store';

const top = <K extends 'ppf' | 'inPct' | 'fours'>(key: K) =>
  [...PLAYER_LINES].sort((a, b) => b[key] - a[key])[0];

/** The home page: what's on next, where the table stands, last week's scores and who is throwing well. */
export function Home() {
  const saved = signUps.use().filter(entry => entry.night === 'thursday');
  const taken = SPOTS.thursday.taken + saved.length;
  const left = Math.max(0, SPOTS.thursday.of - taken);
  const lastNight = SEASON_MATCHES.filter(match => match.week === 10);
  const hot = [
    {
      label: 'Points per frame',
      icon: 'bullseye',
      line: top('ppf'),
      value: top('ppf').ppf.toFixed(1),
    },
    {
      label: 'Bags in the hole',
      icon: 'circle-dot',
      line: top('inPct'),
      value: `${top('inPct').inPct}%`,
    },
    {
      label: 'Four-baggers',
      icon: 'fire',
      line: top('fours'),
      value: String(top('fours').fours),
    },
  ];
  return (
    <>
      <SplitHero
        eyebrow={
          <PaleTag color="danger" isRounded>
            <Icon name="trophy" size="small" />
            <span>
              Playoff night is {weekday(PLAYOFF_NIGHT)},{' '}
              {shortDate(PLAYOFF_NIGHT)}
            </span>
          </PaleTag>
        }
        title={`Bags fly every Thursday in ${LEAGUE.county}.`}
        text="Twelve two-player teams, ten league nights at the Grange Hall, and one playoff night at the Hollis Ferry Taproom to settle it."
        actions={
          <>
            <Button as={RouterLink} to="/join" color="primary" size="medium">
              <Icon name="clipboard-list" />
              <span>Sign up for {COMING_HALF}</span>
            </Button>
            <Button as={RouterLink} to="/playoffs" size="medium">
              <Icon name="sitemap" />
              <span>See the bracket</span>
            </Button>
          </>
        }
        footnote={
          <Flex alignItems="center" gap="3" flexWrap="wrap">
            <Flex gap="1" aria-hidden>
              {TEAMS.slice(0, 5).map(team => (
                <TeamMark key={team.id} team={team} size="small" />
              ))}
            </Flex>
            <Span textSize="7" textColor="grey">
              12 teams, 24 throwers.{' '}
              {left > 0
                ? `${left} of ${SPOTS.thursday.of} spots left for ${COMING_HALF}.`
                : `${NEXT_SEASON} is full, with a waitlist.`}
            </Span>
          </Flex>
        }
        art={<HeroArt />}
      />

      <Band tone="muted" aria-labelledby="playoff-night">
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="3"
          mb="5"
        >
          <Block mb="0">
            <PaleTag color="danger" isRounded>
              <Icon name="clock" size="small" />
              <span>{evening(PLAYOFF_NIGHT)} at 7:00 PM</span>
            </PaleTag>
            <Title as="h2" id="playoff-night" textSize="3" mt="3" mb="2">
              Playoff night
            </Title>
            <Paragraph textColor="grey">
              Semifinals at seven, the final at half past eight, at the{' '}
              {VENUES.taproom.name}.
            </Paragraph>
          </Block>
          <Button as={RouterLink} to="/playoffs">
            <span>Open the bracket</span>
            <Icon name="arrow-right" />
          </Button>
        </Flex>
        <Grid isFixed fixedCols={1} fixedColsDesktop={3} gap={5}>
          {SEMIFINALS.map(semi => (
            <Cell key={semi.id}>
              <Box mb="0" fullHeight>
                <Flex justifyContent="space-between" gap="2" mb="4">
                  <Title as="h3" textSize="6" mb="0">
                    {semi.label}
                  </Title>
                  <Span textSize="7" textColor="grey">
                    {semi.time} · {semi.boards.toLowerCase()}
                  </Span>
                </Flex>
                {[semi.home, semi.away].map(team => (
                  <Flex
                    key={team.id}
                    justifyContent="space-between"
                    alignItems="center"
                    gap="2"
                    mb="3"
                  >
                    <TeamName
                      team={team}
                      sub={team.detail}
                      isStrong
                      isClipped
                    />
                    <Tag isRounded>{seedOf(team)}</Tag>
                  </Flex>
                ))}
              </Box>
            </Cell>
          ))}
          <Cell>
            <Box mb="0" fullHeight bgColor="primary" textColor="white">
              <Flex justifyContent="space-between" gap="2" mb="4">
                <Title as="h3" textSize="6" mb="0" textColor="white">
                  The final
                </Title>
                <Span textSize="7">8:30 PM · boards 1 & 2</Span>
              </Flex>
              <IconText
                mb="3"
                iconProps={{ name: 'trophy' }}
                display="inline-flex"
                flexWrap="nowrap"
              >
                <Span textWeight="semibold">Who takes the {SEASON} title?</Span>
              </IconText>
              <Paragraph textSize="7">
                Free to watch. The kitchen stays open till ten.
              </Paragraph>
            </Box>
          </Cell>
        </Grid>
      </Band>

      <Band aria-labelledby="standings">
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="3"
          mb="5"
        >
          <Block mb="0">
            <Eyebrow icon="flag-checkered">Final table</Eyebrow>
            <Title as="h2" id="standings" textSize="3" mt="3" mb="0">
              Standings
            </Title>
          </Block>
          <Link as={RouterLink} to="/standings" textWeight="semibold">
            <IconText>
              <span>Full standings</span>
              <Icon name="arrow-right" />
            </IconText>
          </Link>
        </Flex>
        <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={5}>
          {DIVISIONS.map(division => (
            <Cell key={division}>
              <DivisionTable division={division} level="h3" />
            </Cell>
          ))}
        </Grid>
      </Band>

      <Band tone="muted" aria-labelledby="last-night">
        <SectionHead
          id="last-night"
          icon="calendar-check"
          eyebrow={`Week 10 · ${monthDay(weekNight(10))}`}
          title="Last league night"
          text="Best of three games to 21. Open a score for the match, frame by frame."
          align="left"
        />
        <Fixtures
          title={longDate(weekNight(10))}
          level="h3"
          note={`${VENUES.grange.name} · first bags at 7:00 PM`}
          fixtures={lastNight.map(toFixture)}
          renderScore={linkScore}
        />
      </Band>

      <StatsBand
        label="The season in numbers"
        figures={[
          {
            icon: 'people-group',
            value: '12 teams',
            label: 'in two divisions',
          },
          {
            icon: 'bullseye',
            value: `${TOTALS.frames.toLocaleString('en-US')} frames`,
            label: `thrown this ${THIS_HALF}`,
          },
          {
            icon: 'fire',
            value: `${TOTALS.fours} four-baggers`,
            label: 'every bag in the hole',
          },
          {
            icon: 'calendar-check',
            value: `Since ${LEAGUE.since}`,
            label: 'on Depot Road',
          },
        ]}
      />

      <Band aria-labelledby="hot">
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="3"
          mb="5"
        >
          <Block mb="0">
            <Eyebrow icon="fire">This season</Eyebrow>
            <Title as="h2" id="hot" textSize="3" mt="3" mb="0">
              Who's throwing hot
            </Title>
          </Block>
          <Link as={RouterLink} to="/leaders" textWeight="semibold">
            <IconText>
              <span>All leaders</span>
              <Icon name="arrow-right" />
            </IconText>
          </Link>
        </Flex>
        <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5}>
          {hot.map(({ label, icon, line, value }) => (
            <Cell key={label}>
              <Box mb="0" fullHeight>
                <IconText
                  textColor="grey"
                  textSize="7"
                  iconProps={{ name: icon }}
                  display="inline-flex"
                  flexWrap="nowrap"
                >
                  <span>{label}</span>
                </IconText>
                <Flex
                  justifyContent="space-between"
                  alignItems="flex-end"
                  gap="3"
                  mt="3"
                >
                  <Block mb="0">
                    <Paragraph>
                      <PlayerLink player={line.player} />
                    </Paragraph>
                    <TeamName team={line.team} size="small" />
                  </Block>
                  <Title as="p" textSize="2" mb="0">
                    {value}
                  </Title>
                </Flex>
              </Box>
            </Cell>
          ))}
        </Grid>
      </Band>

      <LogoRow caption="League nights are brought to you by" logos={SPONSORS} />

      <CallToAction
        eyebrow={
          <Tag color="white" isRounded>
            <Icon name="seedling" size="small" />
            <span>{NEXT_SEASON}</span>
          </Tag>
        }
        title={`Sign-ups for ${COMING_HALF} are open`}
        text={`Ten Thursdays from ${monthDay(NEXT_FIRST_NIGHT)}, $60 a team, boards and bags on us. ${
          left > 0
            ? `${left} of ${SPOTS.thursday.of} spots left.`
            : 'Every spot is taken, and the waitlist is open.'
        }`}
        actions={
          <>
            <Button as={RouterLink} to="/join" color="white" size="medium">
              <Icon name="clipboard-list" />
              <span>Sign up a team</span>
            </Button>
            <Button
              as={RouterLink}
              to="/rules"
              color="white"
              isOutlined
              size="medium"
            >
              <Icon name="book-open" />
              <span>Read the rules</span>
            </Button>
          </>
        }
        note={
          <Paragraph
            textSize="7"
            textColor="primary"
            colorShade="90"
            textAlign="centered"
            mt="3"
          >
            Nothing to pay now.
          </Paragraph>
        }
      />
    </>
  );
}
