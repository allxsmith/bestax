import { Link, useLocation } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { NextSteps } from '../composites/NextSteps';
import { Note } from '../composites/Note';
import { Lead } from '../composites/Type';
import { SAMPLE_REQUEST, areaOf, type Consultation } from '../content';

/** The next working day, as "Friday, December 18", and its weekday alone. */
function nextWorkingDay(from: Date) {
  const day = new Date(from);
  do day.setDate(day.getDate() + 1);
  while (day.getDay() === 0 || day.getDay() === 6);
  const write = (options: Intl.DateTimeFormatOptions) =>
    day.toLocaleDateString('en-US', options);
  return {
    full: `${write({ weekday: 'long' })}, ${write({ day: 'numeric', month: 'long' })}`,
    weekday: write({ weekday: 'long' }),
  };
}

/**
 * The page after the request is sent, with what the form handed it. A
 * visitor who opens the address directly sees a sample request, so the page
 * always has something to show.
 */
export function Received() {
  const state = useLocation().state as {
    request?: Consultation;
    sentAt?: number;
  } | null;
  const request = state?.request ?? SAMPLE_REQUEST;
  const first = request.name.trim().split(' ')[0];
  const { full, weekday } = nextWorkingDay(
    // Counted from the sending, so a reload days later promises the same day.
    state?.sentAt ? new Date(state.sentAt) : new Date()
  );
  const team =
    request.area && request.area !== 'other'
      ? `our ${areaOf(request.area).short.toLowerCase()} team`
      : 'the right team';
  const byEmail = request.reach === 'Email';
  return (
    <Section>
      <Container py="5">
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="8">
            <Box p="6">
              <Block textAlign="centered">
                <Icon
                  name="circle-check"
                  size="large"
                  textSize="2"
                  radius="rounded"
                  bgColor="success"
                  backgroundColorShade="soft"
                  textColor="success"
                  colorShade="on-scheme"
                  p="5"
                />
                <Title as="h1" textSize="2" textSizeMobile="3" mt="5">
                  Thank you, {first}. We have your request.
                </Title>
                <Lead mb="4">
                  An attorney from {team} will{' '}
                  {byEmail ? 'write to you at' : 'call you on'}{' '}
                  {/* A long address breaks, which no helper sets. */}
                  <Strong style={{ overflowWrap: 'anywhere' }}>
                    {byEmail ? request.email : request.phone}
                  </Strong>{' '}
                  by <Strong>{full}</Strong>.
                </Lead>
                <Tag size="medium">
                  <Icon name="hashtag" size="small" />
                  <span>Your reference: WA-2026-0418</span>
                </Tag>
              </Block>
              <Columns isCentered>
                <Column sizeTablet="10">
                  <NextSteps
                    steps={[
                      {
                        icon: 'user-shield',
                        title: 'Today: we check for conflicts',
                        text: 'You won’t hear from us until that’s done.',
                      },
                      {
                        icon: byEmail ? 'envelope' : 'phone-volume',
                        title: `By ${weekday}: an attorney ${byEmail ? 'writes' : 'calls'}`,
                        text: 'To arrange your free 30-minute meeting.',
                      },
                      {
                        icon: 'list-check',
                        title: 'Before the meeting: a short checklist',
                        text: 'What to bring, sent by email.',
                      },
                    ]}
                  />
                </Column>
              </Columns>
              <Note icon="lock">
                {' '}
                Until we confirm we can act for you, please don’t send documents
                or confidential details.
              </Note>
              <Buttons isCentered>
                <Button as={Link} to="/insights" color="primary">
                  <Icon name="book-open" />
                  <span>Read our insights</span>
                </Button>
                <Button as={Link} to="/">
                  Back to the home page
                </Button>
              </Buttons>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
