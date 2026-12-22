import type { ReactNode } from 'react';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Content,
  Flex,
  Icon,
  Paragraph,
  Span,
  TableOfContents,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { Band, Eyebrow } from '../blocks/marketing-kit';
import { BagDots } from '../composites/Bags';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { LEAGUE } from '../data/league';

const SECTIONS = [
  { id: 'court', label: 'The court' },
  { id: 'throwing', label: 'Throwing' },
  { id: 'scoring', label: 'Scoring' },
  { id: 'winning', label: 'Winning a game' },
  { id: 'league-nights', label: 'League nights' },
  { id: 'playing-fair', label: 'Playing fair' },
];

function Rule({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`}>
      <Block mb="6">
        <Title as="h2" id={`${id}-title`} textSize="4">
          {title}
        </Title>
        <Content>{children}</Content>
      </Block>
    </section>
  );
}

/**
 * The court from above: two boards with their holes at the far ends, and
 * the distance between their front edges. Drawn here, in Bulma's colors.
 */
function Court() {
  return (
    <Box shadow="shadowless" bgColor="scheme-main-bis" mb="4">
      <svg
        viewBox="0 0 520 120"
        role="img"
        aria-label="Two boards facing each other, 27 feet apart from front edge to front edge, each with its hole at the far end."
        width="100%"
      >
        <rect
          x="10"
          y="30"
          width="110"
          height="60"
          rx="6"
          fill="var(--bulma-primary-soft)"
          stroke="var(--bulma-primary-on-scheme)"
          strokeWidth="2"
        />
        <circle cx="38" cy="60" r="11" fill="var(--bulma-primary-on-scheme)" />
        <rect
          x="400"
          y="30"
          width="110"
          height="60"
          rx="6"
          fill="var(--bulma-primary-soft)"
          stroke="var(--bulma-primary-on-scheme)"
          strokeWidth="2"
        />
        <circle cx="482" cy="60" r="11" fill="var(--bulma-primary-on-scheme)" />
        <line
          x1="124"
          y1="60"
          x2="396"
          y2="60"
          stroke="var(--bulma-text-weak)"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
        <text
          x="260"
          y="48"
          textAnchor="middle"
          fontSize="14"
          fill="var(--bulma-text)"
        >
          27 feet, front edge to front edge
        </text>
      </svg>
    </Box>
  );
}

const QUESTIONS = [
  {
    question: 'Can we bring our own bags?',
    answer:
      'Yes, if they are regulation size and weight and both captains are happy with them. Otherwise we have a set of league bags for every board.',
  },
  {
    question: "What if my partner can't make it?",
    answer:
      'Bring the sub you named when you signed up, or ask the league admin for one before the first throw. A team that can field nobody forfeits the night, two games to none.',
  },
  {
    question: 'What happens when it snows?',
    answer:
      'We call the night off by four in the afternoon, by email and by phone to each captain. Called-off matches are made up on the next free Sunday.',
  },
  {
    question: 'Do we need to be any good?',
    answer:
      'No. We ask how much you have played when you sign up so new teams are spread across both divisions, and most of the league started here.',
  },
];

/** The league's rules in plain words, with a list of sections to jump to, and the questions new teams ask. */
export function Rules() {
  return (
    <>
      <Page>
        <PageHead
          eyebrow="In plain words"
          icon="book-open"
          title="League rules"
          text="Our own short version of how we play. When something isn't covered, the night's league admin decides."
          actions={
            <Button onClick={() => window.print()}>
              <Icon name="print" />
              <span>Print</span>
            </Button>
          }
        />
        <Columns gap="6">
          <Column sizeDesktop="3" displayTouch="none">
            <TableOfContents
              items={SECTIONS}
              isSticky
              offset={24}
              labels={{ title: 'On this page' }}
            />
          </Column>
          <Column>
            <Rule id="court" title="The court">
              <Court />
              <p>
                Two boards face each other, 27 feet apart from front edge to
                front edge. Each board is two feet wide and four feet long, with
                a six-inch hole near the far end. You throw from beside one
                board at the other.
              </p>
            </Rule>
            <Rule id="throwing" title="Throwing">
              <p>
                A team is two players, one at each end. In a frame the two
                players at one end take turns until each has thrown four bags,
                then the players at the other end throw them back. Stay behind
                the front edge of your board when you let go. A bag that touches
                the ground before the board is out, even if it bounces on.
              </p>
            </Rule>
            <Rule id="scoring" title="Scoring">
              <p>
                A bag in the hole is worth 3. A bag that ends the frame on the
                board is worth 1. Add up each side, and only the difference
                scores, to the side with more.
              </p>
              <Box shadow="shadowless" bgColor="scheme-main-bis">
                <Title as="h3" textSize="6" mb="3">
                  An example frame
                </Title>
                <Flex flexDirection="column" gap="2">
                  <Flex alignItems="center" gap="3" flexWrap="wrap">
                    <BagDots side="red" holes={2} boards={1} />
                    <Span>Red: 2 in and 1 on, for 7</Span>
                  </Flex>
                  <Flex alignItems="center" gap="3" flexWrap="wrap">
                    <BagDots side="blue" holes={1} boards={2} />
                    <Span>Blue: 1 in and 2 on, for 5</Span>
                  </Flex>
                </Flex>
                <Paragraph mt="3" textWeight="semibold">
                  Red scores 2 for the frame. Blue scores nothing.
                </Paragraph>
              </Box>
            </Rule>
            <Rule id="winning" title="Winning a game">
              <p>
                The first team to 21 or more at the end of a frame wins the
                game. You can go past 21, and you never have to hit it exactly.
                A match is the best of three games.
              </p>
            </Rule>
            <Rule id="league-nights" title="League nights">
              <ul>
                <li>
                  First bags at 7:00 PM. Be at your boards ten minutes early.
                </li>
                <li>
                  Each team plays one match a night, and the schedule says which
                  boards.
                </li>
                <li>
                  The league admin enters each frame as it is thrown, and both
                  captains check the score before a game is finished.
                </li>
                <li>
                  A team more than fifteen minutes late forfeits its first game.
                </li>
              </ul>
            </Rule>
            <Rule id="playing-fair" title="Playing fair">
              <p>
                Call your own fouls, keep quiet while the other side throws, and
                shake hands at the end. It is a Thursday night with friends, and
                the standings will survive.
              </p>
            </Rule>
          </Column>
        </Columns>
      </Page>
      <Band tone="muted" aria-labelledby="questions">
        <Faq
          questions={QUESTIONS}
          head={
            <>
              <Eyebrow icon="circle-question">Questions</Eyebrow>
              <Title as="h2" id="questions" textSize="3" mt="3">
                Before your first night
              </Title>
              <Paragraph textColor="grey" mb="4">
                Anything else, write to the commissioner and you'll hear back
                within a day.
              </Paragraph>
              <Button as="a" href={`mailto:${LEAGUE.email}`}>
                <Icon name="envelope" />
                <span>Email the commissioner</span>
              </Button>
            </>
          }
        />
      </Band>
    </>
  );
}
