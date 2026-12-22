import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Grid,
  Icon,
  Paragraph,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { saveFile } from '../blocks/file-save';
import { IconTile } from '../blocks/marketing-kit';
import { Page } from '../composites/Page';
import { calendarFile } from '../data/calendar';
import {
  NEXT_FIRST_NIGHT,
  addDays,
  longDate,
  monthDay,
  monthName,
} from '../data/dates';
import { VENUES } from '../data/league';
import { SPOTS, signUps } from '../data/store';

/** What the page shows when it's opened with no sign-up saved in this browser. */
const SAMPLE = {
  team: 'Bean There',
  captainEmail: 'rosa.alvarez@example.com',
  night: 'thursday' as const,
};

/** The page a sent sign-up lands on: the team's name, what happens next, and the first night for the calendar. */
export function SignUpDone() {
  const saved = signUps.use();
  const entry = saved[saved.length - 1] ?? SAMPLE;
  const thursday = entry.night === 'thursday';
  const spots = SPOTS[entry.night];
  const waiting =
    spots.taken + saved.filter(one => one.night === entry.night).length >
    spots.of;
  const venue = thursday ? VENUES.grange : VENUES.commons;
  // The Sunday league starts the Sunday after the Thursday one.
  const opening = thursday ? NEXT_FIRST_NIGHT : addDays(NEXT_FIRST_NIGHT, 3);
  const first = monthDay(opening);
  const steps = [
    {
      icon: 'calendar-days',
      title: `The schedule comes out in ${monthName(addDays(NEXT_FIRST_NIGHT, -14))}`,
      text: waiting
        ? 'If a team drops out before then, the spot goes down the waitlist.'
        : 'You will get it by email, and it goes up on the Schedule page.',
    },
    waiting
      ? {
          icon: 'envelope',
          title: 'We write if a spot opens',
          text: 'There is nothing to pay while you wait.',
        }
      : {
          icon: 'money-bill',
          title: 'Pay $60 on the first night',
          text: `At the ${venue.short}, before the first throw.`,
        },
    {
      icon: 'bullseye',
      title: 'Practice your airmail',
      text: 'The boards at the Grange Hall are open Tuesdays from six.',
    },
  ];
  return (
    <Page>
      <Columns isCentered>
        <Column sizeDesktop="8" textAlign="centered">
          <Icon
            name="check"
            size="large"
            textSize="3"
            radius="rounded"
            bgColor="success"
            backgroundColorShade="soft"
            textColor="success"
            colorShade="on-scheme"
            aria-hidden
          />
          <Title as="h1" textSize="2" textSizeMobile="3" mt="4">
            {entry.team}, {waiting ? "you're on the waitlist" : "you're in!"}
          </Title>
          <SubTitle as="p" textSize="5" mt="3">
            We sent a copy to {entry.captainEmail}.{' '}
            {waiting ? 'Every spot in the' : 'Your spot in the'}{' '}
            {thursday ? 'Thursday league' : 'Sunday league'}{' '}
            {waiting ? 'is taken for now.' : 'is held until the first night.'}
          </SubTitle>
        </Column>
      </Columns>
      <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={5} my="5">
        {steps.map(step => (
          <Cell key={step.title}>
            <Box mb="0" fullHeight>
              <IconTile name={step.icon} />
              <Title as="h2" textSize="6" mt="3" mb="2">
                {step.title}
              </Title>
              <Paragraph textSize="7" textColor="grey">
                {step.text}
              </Paragraph>
            </Box>
          </Cell>
        ))}
      </Grid>
      <Block>
        <Buttons isCentered>
          <Button
            color="primary"
            onClick={() =>
              saveFile(
                'clovermead-first-night.ics',
                calendarFile({
                  id: 'first-night',
                  title: `Clovermead Cornhole, first ${thursday ? 'league night' : 'Sunday'}`,
                  date: opening,
                  from: thursday ? '190000' : '140000',
                  to: thursday ? '210000' : '160000',
                  place: `${venue.name}, ${venue.address}`,
                  notes: `First bags at ${thursday ? '7:00' : '2:00'} PM on ${longDate(opening)}. Bring $60 for the season.`,
                }),
                'text/calendar'
              )
            }
          >
            <Icon name="calendar-plus" />
            <span>Add {first} to your calendar</span>
          </Button>
          <Button as={RouterLink} to="/rules">
            <Icon name="book-open" />
            <span>Read the rules</span>
          </Button>
        </Buttons>
      </Block>
    </Page>
  );
}
