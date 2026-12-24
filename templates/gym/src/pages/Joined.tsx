import { Link, useLocation } from 'react-router';
import {
  Button,
  Buttons,
  Card,
  Cell,
  Column,
  Columns,
  DescriptionList,
  Flex,
  Grid,
  Icon,
  Message,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  downloadCalendarFile,
  formatDay,
  formatTime,
} from '../blocks/booking-form';
import { Band } from '../blocks/marketing-kit';
import { IconRow } from '../composites/IconRow';
import { PageIntro } from '../composites/PageIntro';
import { TypeTag } from '../composites/ToneTag';
import { CLUB, FORMATS } from '../content';
import {
  choiceOf,
  dueFor,
  exampleJoining,
  introCoach,
  memberNumber,
  priceWords,
  type Joining,
} from '../joining';
import { allSessions, shortDay, stateOf } from '../week';

const STARTERS = ['Barbell Basics', 'Boxing Basics', 'Mobility Reset'];

/** Someone has joined: what they joined on, their intro, and what to bring. */
export function Joined() {
  const handed = (useLocation().state as { joining?: Joining } | null)?.joining;
  const joining = handed ?? exampleJoining();
  const { firstName, email, day, time, period, id } = joining;
  const choice = choiceOf(joining.choice);
  const coach = introCoach(day);
  const due = dueFor(choice, period);
  const bring = [
    ['bottle-water', 'A water bottle, with refills by the desk'],
    ['shoe-prints', 'Clean indoor shoes'],
    ...(due
      ? [
          ['id-badge', 'Photo ID, for your membership'],
          [
            'credit-card',
            `Your first ${period === 'yearly' ? 'year' : 'month'}, $${due}, by card or cash`,
          ],
        ]
      : [['id-badge', 'Photo ID, for the desk']]),
  ];
  const open = allSessions().filter(session => stateOf(session) === 'open');
  const starters = STARTERS.flatMap(
    name => open.find(session => session.name === name) ?? []
  );
  return (
    <>
      <PageIntro
        icon="id-card"
        crumb="Welcome"
        title="You’re in"
        text="Welcome to the club. Here’s everything for your first visit."
      />
      <Band tone="muted">
        <Columns isCentered>
          <Column sizeTablet="11" sizeDesktop="9">
            {!handed && (
              <Message color="info" mb="5">
                An example. Join, and this page shows your own membership.
              </Message>
            )}
            <Card mb="5">
              <Card.Content>
                <Flex alignItems="center" gap="2" mb="5">
                  <Icon
                    name="check"
                    size="large"
                    textSize="4"
                    radius="rounded"
                    bgColor="success"
                    backgroundColorShade="soft"
                    textColor="success"
                    colorShade="on-scheme"
                    flexShrink="0"
                  />
                  <div>
                    <Title as="h2" textSize="4" textWeight="bold" mb="1">
                      Welcome to {CLUB.name}, {firstName}
                    </Title>
                    <Paragraph className="yard-break">
                      Your welcome email is on its way to{' '}
                      <Strong>{email}</Strong>.
                    </Paragraph>
                  </div>
                </Flex>
                <DescriptionList hasDividers orientationMobile="vertical">
                  <DescriptionList.Item
                    label={choice.price ? 'Membership' : 'Booked'}
                    value={
                      choice.price
                        ? `${choice.name}, ${priceWords(choice, period)}`
                        : 'A free first class'
                    }
                  />
                  <DescriptionList.Item
                    label="Member number"
                    value={memberNumber(id)}
                  />
                  <DescriptionList.Item
                    label="Your intro"
                    value={`${formatDay(day)} at ${formatTime(time)}`}
                  />
                  <DescriptionList.Item
                    label="With"
                    value={`${coach.name}, ${coach.role.toLowerCase()}`}
                  />
                  <DescriptionList.Item label="Where" value={CLUB.address} />
                </DescriptionList>
                <Buttons mt="5">
                  <Button
                    color="primary"
                    onClick={() =>
                      downloadCalendarFile(
                        { id, day, time, reason: { minutes: 30 } },
                        {
                          title: `Intro at ${CLUB.name} with ${coach.name}`,
                          location: CLUB.address,
                          uid: `${id}@switchyard.example`,
                          fileName: 'switchyard-intro.ics',
                        }
                      )
                    }
                  >
                    <Icon name="calendar-plus" />
                    <span>Add the intro to my calendar</span>
                  </Button>
                  <Button as={Link} to="/timetable">
                    <Icon name="calendar-week" />
                    <span>See the timetable</span>
                  </Button>
                </Buttons>
              </Card.Content>
            </Card>
            <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={5}>
              <Cell>
                <Card fullHeight>
                  <Card.Content>
                    <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                      Bring with you
                    </Title>
                    <Flex flexDirection="column" gap="1.5">
                      {bring.map(([icon, text]) => (
                        <IconRow key={text} icon={icon} title={text} />
                      ))}
                    </Flex>
                  </Card.Content>
                </Card>
              </Cell>
              <Cell>
                <Card fullHeight>
                  <Card.Content>
                    <Title as="h2" textSize="5" textWeight="semibold" mb="4">
                      Good first classes
                    </Title>
                    <Flex flexDirection="column" gap="2">
                      {starters.map(session => (
                        <Flex
                          key={session.id}
                          justifyContent="space-between"
                          alignItems="center"
                          flexWrap="wrap"
                          gap="1"
                        >
                          <div>
                            <Strong display="block">{session.name}</Strong>
                            <Paragraph textSize="7" mb="2">
                              {shortDay(session.start)},{' '}
                              {formatTime(session.time)}
                            </Paragraph>
                            <TypeTag type={FORMATS[session.name].type} />
                          </div>
                          <Button
                            as={Link}
                            to={`/timetable?class=${session.id}`}
                            size="small"
                            color="primary"
                            isOutlined
                            aria-label={`Book ${session.name}, ${shortDay(session.start)}`}
                          >
                            Book
                          </Button>
                        </Flex>
                      ))}
                    </Flex>
                  </Card.Content>
                </Card>
              </Cell>
            </Grid>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
