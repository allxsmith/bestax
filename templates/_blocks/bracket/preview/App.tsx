import type { ReactNode } from 'react';
import {
  Box,
  Container,
  Icon,
  Link,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  LeagueProvider,
  type LeagueTeam,
  type TeamTone,
} from './blocks/league-kit';
import { Bracket, type BracketRound, type BracketSlot } from './blocks/bracket';

// An invented two-player league's playoffs, and an invented youth league's
// cup under it.
const team = (
  id: string,
  name: string,
  short: string,
  tone: TeamTone
): LeagueTeam => ({ id, name, short, tone });

const PAIRS = {
  bagDads: team('bag-dads', 'Bag Dads', 'BD', 'primary'),
  sackAttack: team('sack-attack', 'Sack Attack', 'SA', 'danger-soft'),
  holePatrol: team('hole-patrol', 'Hole Patrol', 'HP', 'dark'),
  woodchucks: team('woodchucks', 'Woodchucks', 'WC', 'warning'),
  boardMeeting: team('board-meeting', 'Board Meeting', 'BM', 'success'),
  airmail: team('airmail-carriers', 'Airmail Carriers', 'AC', 'info'),
  slideRules: team('slide-rules', 'Slide Rules', 'SR', 'link'),
  kernels: team(
    'lucky-kernels',
    'The Lucky Kernels of Clovermead County',
    'LK',
    'link-soft'
  ),
};

const TOWNS = {
  herons: team('herons', 'Kettle Bend Herons', 'KB', 'info'),
  owls: team('owls', 'Rimeford Owls', 'RF', 'warning'),
  moose: team('moose', 'Silverpine Moose', 'SP', 'success'),
  otters: team('otters', 'Tumblewater Otters', 'TW', 'primary'),
};

const side = (
  of: LeagueTeam,
  seed: string,
  score?: number,
  won?: boolean
): BracketSlot => ({ team: of, seed, score, won });

const PLAYOFFS: BracketRound[] = [
  {
    id: 'quarterfinals',
    name: 'Quarterfinals',
    when: 'Monday, December 14, 7:00 PM · Clovermead Grange Hall',
    matches: [
      {
        id: 'qf1',
        top: side(PAIRS.bagDads, 'M1', 2, true),
        bottom: side(PAIRS.sackAttack, 'G4', 0, false),
      },
      {
        id: 'qf2',
        top: side(PAIRS.holePatrol, 'G2', 1, false),
        bottom: side(PAIRS.woodchucks, 'M3', 2, true),
      },
      {
        id: 'qf3',
        top: side(PAIRS.boardMeeting, 'G1', 2, true),
        bottom: side(PAIRS.airmail, 'M4', 1, false),
      },
      {
        id: 'qf4',
        top: side(PAIRS.slideRules, 'M2', 2, true),
        bottom: side(PAIRS.kernels, 'G3', 0, false),
      },
    ],
  },
  {
    id: 'semifinals',
    name: 'Semifinals',
    when: 'Thursday, December 17 · 7:00 PM',
    matches: [
      {
        id: 'sf1',
        top: side(PAIRS.bagDads, 'M1', 1),
        bottom: side(PAIRS.woodchucks, 'M3', 0),
        note: 'Boards 1 & 2 · game 2',
        live: true,
      },
      {
        id: 'sf2',
        top: side(PAIRS.boardMeeting, 'G1'),
        bottom: side(PAIRS.slideRules, 'M2'),
        note: 'Boards 3 & 4 · 7:00 PM',
      },
    ],
  },
  {
    id: 'final',
    name: 'Final',
    when: 'Thursday, December 17 · 8:30 PM',
    matches: [
      {
        id: 'f',
        top: { placeholder: 'Winner of semifinal 1' },
        bottom: { placeholder: 'Winner of semifinal 2' },
        note: 'Boards 1 & 2 · 8:30 PM',
      },
    ],
  },
];

const CUP: BracketRound[] = [
  {
    id: 'cup-semifinals',
    name: 'Semifinals',
    when: 'Saturday, November 28',
    matches: [
      {
        id: 'cup-sf1',
        top: side(TOWNS.herons, 'A1', 5, true),
        bottom: side(TOWNS.owls, 'B2', 2, false),
        note: '2:00 PM · Sheet A',
      },
      {
        id: 'cup-sf2',
        top: side(TOWNS.moose, 'B1', 3, true),
        bottom: side(TOWNS.otters, 'A2', 2, false),
        note: 'Saturday, November 28, 2:00 PM · Sheet B · OT',
      },
    ],
  },
  {
    id: 'cup-final',
    name: 'Final',
    when: 'Sunday, November 29',
    matches: [
      {
        id: 'cup-f',
        top: side(TOWNS.herons, 'A1', 3, true),
        bottom: side(TOWNS.moose, 'B1', 1, false),
        note: '1:00 PM · Sheet A',
      },
    ],
  },
];

const DECIDER: BracketRound[] = [
  {
    id: 'decider',
    name: 'Decider',
    matches: [
      {
        id: 'decider-match',
        top: side(PAIRS.slideRules, '1'),
        bottom: side(PAIRS.boardMeeting, '2'),
      },
    ],
  },
];

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box>
      <Title as="h2" textSize="5" mb="5">
        {title}
      </Title>
      {children}
    </Box>
  );
}

function Trophy({
  tone,
  title,
  children,
}: {
  tone: 'warning' | 'info';
  title: string;
  children: ReactNode;
}) {
  return (
    <Box
      bgColor={tone}
      backgroundColorShade="soft"
      hasShadow={false}
      textAlign="centered"
      mb="0"
      flexGrow="1"
    >
      <Icon
        name="trophy"
        size="large"
        features="fa-2x"
        textColor={tone}
        colorShade="on-scheme"
        aria-hidden
      />
      <Paragraph textWeight="bold">{title}</Paragraph>
      <Paragraph textSize="7">{children}</Paragraph>
    </Box>
  );
}

// The block on its own: eight teams with the first round played, a
// semifinal under way and the final still waiting; a cup of four discs,
// played through, whose names and scores link; and a single deciding match
// with no dates, no seeds to speak of and no champion's box.
export default function App() {
  return (
    <Section>
      <Container>
        <Panel title="Fall playoffs">
          <Bracket
            label="Fall playoffs bracket"
            rounds={PLAYOFFS}
            defaultRound="semifinals"
            champion={
              <Trophy tone="warning" title="Fall champion">
                Crowned Thursday night, about 9:30.
              </Trophy>
            }
          />
        </Panel>
        <LeagueProvider
          shape="disc"
          renderTeam={(of, name) => <Link href={`#${of.id}`}>{name}</Link>}
        >
          <Panel title="Harvest Cup, under 12">
            <Bracket
              label="Harvest Cup bracket"
              rounds={CUP}
              level={3}
              championLabel="Cup winner"
              renderScore={(match, _slot, score) => (
                <Link href={`#game-${match.id}`}>{score}</Link>
              )}
              champion={
                <Trophy tone="info" title="Kettle Bend Herons">
                  Harvest Cup champions
                </Trophy>
              }
            />
          </Panel>
        </LeagueProvider>
        <Panel title="One match for it all">
          <Bracket label="Decider bracket" rounds={DECIDER} />
        </Panel>
      </Container>
    </Section>
  );
}
