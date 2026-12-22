import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  IconText,
  Paragraph,
  SegmentedControl,
  Span,
  SubTitle,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { BackdropHero } from '../blocks/hero';
import { TeamName } from '../blocks/league-kit';
import { Band, Eyebrow, IconTile } from '../blocks/marketing-kit';
import { SectionBox } from '../blocks/section-box';
import { Standings } from '../blocks/standings';
import { GameDays, groupLabel } from '../composites/Games.tsx';
import { HeroBackdrop, HeroShot } from '../composites/HeroArt.tsx';
import { NewsCard } from '../composites/NewsCard.tsx';
import { NightPanel } from '../composites/NightPanel.tsx';
import { ClosureNotice } from '../composites/Notice.tsx';
import { SectionTitle } from '../composites/PageHead.tsx';
import { SiteNav } from '../composites/SiteNav.tsx';
import { HOLIDAY_CUP, NEWS, NEXT } from '../data/content.ts';
import { day, dayPair, daySpan, fullMonthDay } from '../data/dates.ts';
import {
  GROUPS,
  LEAGUE,
  LEARN_TO_PLAY,
  NEXT_SEASON,
  SEASON,
  rinkOf,
  teamOf,
  type GroupId,
} from '../data/league.ts';
import {
  recordLine,
  resultsOf,
  statusOf,
  tableOf,
  weekendOf,
  type Game,
} from '../data/season.ts';
import { setGroup, useGroup } from '../store.ts';

/** A finished game as a card: both teams with their scores, and the rink. */
function ResultCard({ game }: { game: Game }) {
  const sheet = game.sheet!;
  const status = statusOf(sheet);
  return (
    <Box mb="0" fullHeight>
      <Flex justifyContent="space-between" alignItems="center" mb="3">
        <Tag>{groupLabel(game)}</Tag>
        <Span
          textSize="7"
          textWeight="semibold"
          textTransform="uppercase"
          textColor={sheet.overtime ? 'danger' : 'grey'}
          colorShade={sheet.overtime ? 'on-scheme' : undefined}
        >
          {status}
        </Span>
      </Flex>
      {[
        [sheet.home, sheet.away],
        [sheet.away, sheet.home],
      ].map(([mine, theirs]) => (
        <Flex
          key={mine.town}
          justifyContent="space-between"
          alignItems="center"
          py="1"
        >
          <TeamName
            team={teamOf(game.group, mine.town)}
            isStrong={mine.score > theirs.score}
            isMuted={mine.score < theirs.score}
          />
          <Title
            as="p"
            textSize="4"
            mb="0"
            textColor={mine.score < theirs.score ? 'grey' : undefined}
          >
            {mine.score}
          </Title>
        </Flex>
      ))}
      <Flex justifyContent="space-between" alignItems="center" mt="3">
        <IconText textSize="7" textColor="grey">
          <Icon name="location-dot" />
          <span>{rinkOf(game.rink).name}</span>
        </IconText>
        <Link to={`/results/${game.group}/${game.id}`}>
          <Span textSize="7" textWeight="medium">
            Game sheet
          </Span>
        </Link>
      </Flex>
    </Box>
  );
}

/** The newest results the home page shows: the two scored groups' last weekend. */
function latestResults() {
  const [u12, u14] = [resultsOf('u12'), resultsOf('u14')];
  // The newest U12 game is Sunday's, and the one that went to overtime is
  // two after it.
  return [u12[2], u14[0], u12[0]];
}

export function Home() {
  const stored = useGroup();
  const [shown, setShown] = useState<GroupId | 'all'>(stored);
  const games = (
    shown === 'all'
      ? GROUPS.flatMap(group => weekendOf(group.id))
      : weekendOf(shown)
  ).sort((a, b) => a.date.getTime() - b.date.getTime());
  const table = tableOf('u12')!;
  return (
    <>
      <Block className="frostmere-redline" mb="0">
        <BackdropHero
          size="medium"
          navbar={<SiteNav transparent />}
          backdrop={<HeroBackdrop />}
          phoneArt={<HeroShot />}
        >
          <Columns>
            <Column sizeDesktop="7">
              <Eyebrow icon="snowflake" onPrimary>
                {SEASON} season · week {LEAGUE.round}
              </Eyebrow>
              <Title as="h1" isSpaced textSize="1" textColor="white" mt="4">
                Six towns. Five rinks. One valley of hockey.
              </Title>
              <SubTitle as="p" textSize="4" textColor="white">
                Learn to Play through U14 for kids across the Frostmere Valley,
                with every team, game, rink and result in one place.
              </SubTitle>
              <Buttons>
                <Button as={Link} to="/register" color="white" size="medium">
                  <Icon name="pen-to-square" />
                  <span>Register for {NEXT_SEASON}</span>
                </Button>
                <Button
                  as={Link}
                  to={`/schedule/${stored}`}
                  color="white"
                  isOutlined
                  size="medium"
                >
                  <Icon name="calendar-days" />
                  <span>This weekend's games</span>
                </Button>
              </Buttons>
            </Column>
          </Columns>
        </BackdropHero>
      </Block>

      <Band aria-labelledby="programs">
        <Title as="h2" id="programs" visibility="sr-only">
          Programs
        </Title>
        <Columns isMultiline isMobile mb="0">
          {[
            { ...LEARN_TO_PLAY, to: '/register', icon: 'person-skating' },
            ...GROUPS.map(group => ({
              ...group,
              to: `/teams/${group.id}`,
              icon: 'hockey-puck',
            })),
          ].map((program, p) => (
            <Column
              key={program.label}
              sizeMobile="half"
              sizeDesktop="one-quarter"
            >
              <Box mb="0" fullHeight>
                <IconTile
                  name={program.icon}
                  tone={p === 0 ? 'success' : 'primary'}
                />
                <Title as="h3" textSize="4" mt="3" mb="1">
                  <Link
                    to={program.to}
                    onClick={() => {
                      if ('id' in program) setGroup(program.id);
                    }}
                  >
                    {program.label}
                  </Link>
                </Title>
                <Paragraph textWeight="medium">{program.ages}</Paragraph>
                <Paragraph textSize="7" textColor="grey">
                  {program.note}
                </Paragraph>
              </Box>
            </Column>
          ))}
        </Columns>
      </Band>

      <Band aria-labelledby="weekend">
        <SectionTitle
          id="weekend"
          icon="calendar-days"
          eyebrow={dayPair(day(0), day(1))}
          title="This weekend"
          action={
            <SegmentedControl
              aria-label="Age group of this weekend's games"
              size="small"
              color="primary"
              value={shown}
              onChange={value => setShown(value as GroupId | 'all')}
            >
              <SegmentedControl.Segment value="all">
                All ages
              </SegmentedControl.Segment>
              {GROUPS.map(group => (
                <SegmentedControl.Segment key={group.id} value={group.id}>
                  {group.label}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          }
        />
        <Columns>
          <Column sizeDesktop="two-thirds">
            <ClosureNotice />
            <GameDays stacked games={games} label={groupLabel} level="h3" />
          </Column>
          <Column>
            <SectionBox
              icon="ranking-star"
              title="U12 standings"
              note={`After ${table[0].played} games`}
              level="h3"
              flush
              actions={
                <Link to="/standings/u12" onClick={() => setGroup('u12')}>
                  <Span textSize="7" textWeight="medium">
                    Full table
                  </Span>
                </Link>
              }
            >
              <Standings
                label="U12 standings"
                columns={[
                  {
                    key: 'gp',
                    label: 'GP',
                    title: 'Games played',
                    onPhone: true,
                  },
                  { key: 'pts', label: 'PTS', title: 'Points', onPhone: true },
                ]}
                sortedBy="pts"
                rows={table.map(row => ({
                  team: { ...teamOf('u12', row.town), detail: recordLine(row) },
                  values: { gp: row.played, pts: row.points },
                }))}
              />
            </SectionBox>
          </Column>
        </Columns>
      </Band>

      <Band tone="muted" aria-labelledby="latest">
        <SectionTitle
          id="latest"
          icon="flag-checkered"
          eyebrow="Last weekend"
          title="Latest results"
          action={
            <Link to={`/results/${stored === 'u10' ? 'u12' : stored}`}>
              <IconText textWeight="medium">
                <span>All results</span>
                <Icon name="arrow-right" />
              </IconText>
            </Link>
          }
        />
        <Columns>
          {latestResults().map(game => (
            <Column key={`${game.group}/${game.id}`} sizeTablet="one-third">
              <ResultCard game={game} />
            </Column>
          ))}
        </Columns>
      </Band>

      <Band aria-labelledby="holiday-cup">
        <Box p="0" mb="0" overflow="clipped">
          <Columns gap="0" mb="0">
            <Column sizeTablet="two-fifths">
              <NightPanel p="6" fullHeight>
                <Icon
                  name="trophy"
                  size="large"
                  textSize="4"
                  radius="rounded"
                  bgColor="warning"
                  textColor="warning"
                  colorShade="invert"
                />
                <Paragraph textWeight="medium" mt="6">
                  {daySpan(HOLIDAY_CUP.first, HOLIDAY_CUP.last)}
                </Paragraph>
                <Title as="h2" id="holiday-cup" textSize="2" textColor="white">
                  {HOLIDAY_CUP.name}
                </Title>
              </NightPanel>
            </Column>
            <Column>
              <Box shadow="shadowless" radius="radiusless" mb="0" p="6">
                <Paragraph textSize="5">{HOLIDAY_CUP.intro}</Paragraph>
                <Columns isMultiline mt="3" mb="3">
                  {HOLIDAY_CUP.facts!.map(([icon, text]) => (
                    <Column key={text} sizeTablet="half" py="2">
                      <IconText>
                        <Icon
                          name={icon}
                          textColor="primary"
                          colorShade="on-scheme"
                        />
                        <span>{text}</span>
                      </IconText>
                    </Column>
                  ))}
                </Columns>
                <Buttons mb="0">
                  <Button as={Link} to={`/schedule/${stored}`} color="primary">
                    <Icon name="calendar-days" />
                    <span>See the schedule</span>
                  </Button>
                  <Button as={Link} to={`/tournaments/${HOLIDAY_CUP.id}`}>
                    <Icon name="sitemap" />
                    <span>How it works</span>
                  </Button>
                </Buttons>
              </Box>
            </Column>
          </Columns>
        </Box>
      </Band>

      <Band aria-labelledby="news">
        <SectionTitle
          id="news"
          icon="newspaper"
          eyebrow="From the league"
          title="News"
          action={
            <Link to="/news">
              <IconText textWeight="medium">
                <span>All news</span>
                <Icon name="arrow-right" />
              </IconText>
            </Link>
          }
        />
        <Columns>
          {NEWS.slice(0, 3).map(article => (
            <Column key={article.slug} sizeTablet="one-third">
              <NewsCard article={article} />
            </Column>
          ))}
        </Columns>
      </Band>

      <Band aria-labelledby="register">
        <CallToAction
          titleId="register"
          eyebrow={
            <Eyebrow icon="pen-to-square" onPrimary>
              {NEXT_SEASON}
            </Eyebrow>
          }
          title="Registration is open"
          text={`The early rate holds until ${fullMonthDay(NEXT.earlyRateEnds)}. New skaters start with a free evaluation skate before the season.`}
          actions={
            <Button as={Link} to="/register" color="white" size="medium">
              <Icon name="pen-to-square" />
              <span>Register a player</span>
            </Button>
          }
        />
      </Band>
    </>
  );
}
