import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Progress,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { useSession } from '../blocks/auth-kit';
import { SectionBox } from '../blocks/section-box';
import { Jersey } from '../composites/Jersey.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import {
  CHILDREN,
  PRACTICES,
  SIGNED_UP,
  VOLUNTEER,
  type Child,
} from '../data/content.ts';
import { day, daysAway, shortWeekday } from '../data/dates.ts';
import {
  NEXT_SEASON,
  TOWNS,
  groupOf,
  homeOf,
  rinkOf,
  teamOf,
  townOf,
} from '../data/league.ts';
import { nextGameOf } from '../data/season.ts';
import { useRegistrations } from '../store.ts';

/** A player's next game as words: "at Rimeford Owls", "vs Cedar Notch Foxes". */
function nextOf(child: Child) {
  const game = nextGameOf(child.group, child.town);
  if (!game) return null;
  const home = game.home === child.town;
  return {
    game,
    what: `${home ? 'vs' : 'at'} ${teamOf(child.group, home ? game.away : game.home).name}`,
    where: [rinkOf(game.rink).name, game.rinkDetail?.split(' · ')[0]]
      .filter(Boolean)
      .join(', '),
  };
}

export function Family() {
  const session = useSession();
  const saved = useRegistrations(session?.user.id);
  // Noah's registration came in before the site was opened. Anyone else is
  // registered once this browser has sent their form.
  const registered = (id: string) =>
    id === SIGNED_UP || saved.some(one => one.child === id);
  const added = saved.filter(
    one => !CHILDREN.some(child => child.id === one.child)
  );
  const week = CHILDREN.flatMap(child => {
    const [offset, time] = PRACTICES[child.group];
    const next = nextOf(child);
    return [
      {
        key: `${child.id}-practice`,
        date: day(offset),
        time,
        what: `${child.first} · ${groupOf(child.group).label} practice`,
        where: homeOf(townOf(child.town)),
      },
      ...(next && daysAway(next.game.date) < 7
        ? [
            {
              key: `${child.id}-game`,
              date: next.game.date,
              time: next.game.time,
              what: `${child.first} · ${next.what}`,
              where: next.where,
            },
          ]
        : []),
    ];
  }).sort((a, b) => a.date.getTime() - b.date.getTime());

  return (
    <Section>
      <Container>
        <PageHead
          eyebrow={`Signed in as ${session?.user.name}`}
          icon="house-user"
          title="Your family"
          text="Your players, their teams and what's next for each."
          actions={
            <Button as={Link} to="/register?player=new" color="primary">
              <Icon name="user-plus" />
              <span>Register a player</span>
            </Button>
          }
        />
        <Columns>
          <Column sizeDesktop="7">
            {CHILDREN.map(child => {
              const group = groupOf(child.group);
              const team = teamOf(child.group, child.town);
              const next = nextOf(child);
              const done = registered(child.id);
              return (
                <Box
                  key={child.id}
                  role="article"
                  data-testid={`child-${child.id}`}
                >
                  <Flex alignItems="center" flexWrap="wrap" gap="4" mb="4">
                    <Jersey
                      number={child.number}
                      tone={townOf(child.town).tone}
                    />
                    <Block mb="0" flexGrow="1">
                      <Title as="h2" textSize="4" mb="1">
                        {child.first} {child.last[0]}.
                      </Title>
                      <Paragraph textSize="7">
                        Number {child.number} · {group.label} ·{' '}
                        <Link to={`/teams/${team.id}`}>{team.name}</Link>
                      </Paragraph>
                    </Block>
                    <PaleTag color={done ? 'success' : 'warning'}>
                      <Icon name={done ? 'check' : 'clock'} size="small" />
                      <span>
                        {done ? 'Registered' : 'Not registered'} for{' '}
                        {NEXT_SEASON}
                      </span>
                    </PaleTag>
                  </Flex>
                  <Flex
                    justifyContent="space-between"
                    alignItems="flex-end"
                    flexWrap="wrap"
                    gap="3"
                  >
                    <Block mb="0">
                      <Paragraph
                        textSize="7"
                        textWeight="semibold"
                        textColor="grey"
                        textTransform="uppercase"
                      >
                        Next game
                      </Paragraph>
                      {next ? (
                        <>
                          <Paragraph textWeight="semibold">
                            {shortWeekday(next.game.date)} {next.game.time}{' '}
                            {next.what}
                          </Paragraph>
                          <Paragraph textSize="7" textColor="grey">
                            <Link to={`/rinks#${next.game.rink}`}>
                              {next.where}
                            </Link>
                          </Paragraph>
                        </>
                      ) : (
                        <Paragraph>The season's games are played.</Paragraph>
                      )}
                    </Block>
                    <Buttons mb="0">
                      <Button
                        as={Link}
                        to={`/register?player=${child.id}`}
                        size="small"
                        aria-label={`Edit ${child.first}'s details`}
                      >
                        <Icon name="pen" />
                        <span>Edit details</span>
                      </Button>
                      {!done && (
                        <Button
                          as={Link}
                          to={`/register?player=${child.id}`}
                          size="small"
                          color="primary"
                          aria-label={`Register ${child.first} for ${NEXT_SEASON}`}
                        >
                          <Icon name="pen-to-square" />
                          <span>Register</span>
                        </Button>
                      )}
                    </Buttons>
                  </Flex>
                </Box>
              );
            })}
            {added.map(one => (
              <Box key={one.child} role="article">
                <Flex alignItems="center" flexWrap="wrap" gap="4">
                  <Icon
                    name="person-skating"
                    size="large"
                    radius="rounded"
                    bgColor="primary"
                    backgroundColorShade="soft"
                    textColor="primary"
                    colorShade="on-scheme"
                  />
                  <Block mb="0" flexGrow="1">
                    <Title as="h2" textSize="4" mb="1">
                      {one.first} {one.last[0]}.
                    </Title>
                    <Paragraph textSize="7">
                      {one.program} ·{' '}
                      {TOWNS.find(town => town.id === one.town)?.name} · a team
                      after the evaluation skate
                    </Paragraph>
                  </Block>
                  <PaleTag color="success">
                    <Icon name="check" size="small" />
                    <span>Registered for {NEXT_SEASON}</span>
                  </PaleTag>
                  <Button
                    as={Link}
                    to={`/register?player=${one.child}`}
                    size="small"
                    aria-label={`Edit ${one.first}'s details`}
                  >
                    <Icon name="pen" />
                    <span>Edit details</span>
                  </Button>
                </Flex>
              </Box>
            ))}
          </Column>
          <Column>
            <SectionBox
              icon="calendar-days"
              title="This week for your family"
              flush
            >
              {week.map((item, i) => (
                <Flex
                  key={item.key}
                  gap="4"
                  px="5"
                  py="3"
                  style={{
                    background:
                      i % 2 ? 'var(--bulma-scheme-main-bis)' : undefined,
                  }}
                >
                  <Block mb="0" flexShrink="0">
                    <Title as="p" textSize="5" mb="0">
                      {shortWeekday(item.date)}
                    </Title>
                    <Paragraph textSize="7" textColor="grey">
                      {item.time}
                    </Paragraph>
                  </Block>
                  <Block mb="0">
                    <Paragraph textSize="7" textWeight="medium">
                      {item.what}
                    </Paragraph>
                    <Paragraph textSize="7" textColor="grey">
                      {item.where}
                    </Paragraph>
                  </Block>
                </Flex>
              ))}
            </SectionBox>
            <SectionBox
              icon="hand-holding-heart"
              title="Volunteer hours"
              note="Scorekeeping counts double at tournaments"
              mt="5"
            >
              <Title as="p" textSize="3" mb="2">
                {VOLUNTEER.done} of {VOLUNTEER.asked}
              </Title>
              <Progress
                value={VOLUNTEER.done}
                max={VOLUNTEER.asked}
                color="success"
                size="small"
                aria-label={`${VOLUNTEER.done} of ${VOLUNTEER.asked} volunteer hours given this season`}
              />
            </SectionBox>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
