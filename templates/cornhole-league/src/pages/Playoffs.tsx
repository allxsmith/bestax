import { Link as RouterLink } from 'react-router';
import {
  Block,
  Button,
  Cell,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Bracket, type BracketSlot } from '../blocks/bracket';
import { saveFile } from '../blocks/file-save';
import { TeamName } from '../blocks/league-kit';
import { IconTile } from '../blocks/marketing-kit';
import { SectionBox } from '../blocks/section-box';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { calendarFile } from '../data/calendar';
import {
  PLAYOFF_NIGHT,
  QUARTERFINALS,
  SEASON,
  evening,
  longDate,
  pastSeason,
  weekday,
} from '../data/dates';
import { VENUES, team$, type Team } from '../data/league';
import {
  QUARTERFINAL_MATCHES,
  SEMIFINALS,
  matchWinner,
  seedOf,
} from '../data/season';

const slot = (team: Team, score?: number, won?: boolean): BracketSlot => ({
  team,
  seed: seedOf(team),
  score,
  won,
});

const FORMAT = [
  {
    icon: 'sitemap',
    title: 'Eight teams',
    text: 'The top four in each division, seeded by the standings.',
  },
  {
    icon: 'flag-checkered',
    title: 'Best of three',
    text: 'Games to 21, as in the season. Lose a match and you are out.',
  },
  {
    icon: 'circle-half-stroke',
    title: 'Higher seed picks',
    text: 'The higher seed chooses bag color and which end to start from.',
  },
];

const CHAMPIONS = [
  { team: 'slide-rules', how: 'beat Board Meeting 2–1' },
  { team: 'woodchucks', how: 'beat Bag Dads 2–0' },
  { team: 'board-meeting', how: 'beat Hole Patrol 2–1' },
  { team: 'bag-dads', how: 'beat Corn Fed 2–1' },
];

/** The bracket, with the quarterfinals played and playoff night to come, how the playoffs work, and who won before. */
export function Playoffs() {
  const when = evening(PLAYOFF_NIGHT).toLowerCase();
  const taproom = VENUES.taproom;
  return (
    <Page>
      <PageHead
        eyebrow={`Playoff night · ${when}`}
        icon="trophy"
        title="Playoffs"
        text={`The top four from each division, single elimination, every match best of three. The semifinals and the final are ${weekday(PLAYOFF_NIGHT)} at the ${taproom.name}.`}
        actions={
          <>
            <Button
              onClick={() =>
                saveFile(
                  'clovermead-playoff-night.ics',
                  calendarFile({
                    id: 'playoff-night',
                    title: 'Clovermead Cornhole playoff night',
                    date: PLAYOFF_NIGHT,
                    from: '190000',
                    to: '213000',
                    place: `${taproom.name}, ${taproom.address}`,
                    notes: 'Semifinals at 7:00 PM, the final at 8:30 PM.',
                  }),
                  'text/calendar'
                )
              }
            >
              <Icon name="calendar-plus" />
              <span>Add to calendar</span>
            </Button>
            <Button
              as={RouterLink}
              to="/playoffs#where"
              color="primary"
            >
              <Icon name="location-dot" />
              <span>Directions</span>
            </Button>
          </>
        }
      />
      <Bracket
        label={`${SEASON} playoffs`}
        level={2}
        defaultRound="semifinals"
        rounds={[
          {
            id: 'quarterfinals',
            name: 'Quarterfinals',
            when: `${longDate(QUARTERFINALS)} · Grange Hall`,
            matches: QUARTERFINAL_MATCHES.map(match => ({
              id: match.id,
              top: slot(
                match.home,
                match.homeGames,
                matchWinner(match) === match.home
              ),
              bottom: slot(
                match.away,
                match.awayGames,
                matchWinner(match) === match.away
              ),
            })),
          },
          {
            id: 'semifinals',
            name: 'Semifinals',
            when: `${longDate(PLAYOFF_NIGHT)} · 7:00 PM`,
            matches: SEMIFINALS.map(semi => ({
              id: semi.id,
              top: slot(semi.home),
              bottom: slot(semi.away),
              note: `${semi.boards} · ${when} 7:00 PM`,
            })),
          },
          {
            id: 'final',
            name: 'Final',
            when: `${longDate(PLAYOFF_NIGHT)} · 8:30 PM`,
            matches: [
              {
                id: 'final',
                top: { placeholder: 'Winner of semifinal 1' },
                bottom: { placeholder: 'Winner of semifinal 2' },
                note: 'Boards 1 & 2 · 8:30 PM',
              },
            ],
          },
        ]}
        championLabel={`${SEASON} champion`}
        champion={`Crowned ${weekday(PLAYOFF_NIGHT)} night, about 9:30.`}
      />

      <SectionBox id="where" title="Where it is" icon="location-dot" mt="5">
        <Paragraph>
          <Span textWeight="semibold">{taproom.name}</Span>, {taproom.address}.
        </Paragraph>
        <Paragraph textSize="7" textColor="grey" mt="2">
          Park behind the building, off Mill Street. Boards 1 to 4 are on the
          back patio, under the heaters. Free to watch, and the kitchen stays
          open till ten.
        </Paragraph>
      </SectionBox>

      <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={5} mt="5">
        <Cell>
          <SectionBox title="How the playoffs work" icon="circle-info">
            <Flex flexDirection="column" gap="4">
              {FORMAT.map(item => (
                <Flex key={item.title} gap="3" alignItems="flex-start">
                  <IconTile name={item.icon} />
                  <Block mb="0">
                    <Title as="h3" textSize="6" mb="1">
                      {item.title}
                    </Title>
                    <Paragraph textSize="7" textColor="grey">
                      {item.text}
                    </Paragraph>
                  </Block>
                </Flex>
              ))}
            </Flex>
          </SectionBox>
        </Cell>
        <Cell>
          <SectionBox title="Past champions" icon="trophy">
            <Flex flexDirection="column" gap="4">
              {CHAMPIONS.map((champion, k) => (
                <Flex
                  key={champion.team}
                  alignItems="center"
                  justifyContent="space-between"
                  gap="3"
                >
                  <TeamName
                    team={team$(champion.team)}
                    sub={champion.how}
                    isStrong
                  />
                  <Span textSize="7" textColor="grey">
                    {pastSeason(k + 1)}
                  </Span>
                </Flex>
              ))}
            </Flex>
          </SectionBox>
        </Cell>
      </Grid>
    </Page>
  );
}
