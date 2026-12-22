import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Icon,
  Link as TextLink,
  Paragraph,
  Span,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { Faq } from '../blocks/faq';
import { Band, Eyebrow, SectionHead } from '../blocks/marketing-kit';
import { Note } from '../composites/Note';
import { PageHead } from '../composites/PageHead';
import { PersonLine } from '../composites/PersonLine';
import { ToneTile, type Tone } from '../composites/ToneTile';
import { SCHOOL } from '../content';

const TIMES: {
  icon: string;
  title: string;
  hours: string;
  text: string;
  tone: Tone;
}[] = [
  {
    icon: 'mug-hot',
    title: 'Mornings',
    hours: '7 to 8:05 AM',
    text: 'Breakfast, quiet games and a walk to class at the bell.',
    tone: 'warning',
  },
  {
    icon: 'sun',
    title: 'Afternoons',
    hours: '2:50 to 6 PM',
    text: 'Snack, homework club, outside play and clubs until pickup.',
    tone: 'primary',
  },
  {
    icon: 'clock-rotate-left',
    title: 'Wednesdays',
    hours: '1:20 to 6 PM',
    text: 'Early-release days start with lunch, then a longer afternoon.',
    tone: 'danger',
  },
];

const AFTERNOON = [
  {
    time: '2:50 PM',
    title: 'Check in and snack',
    text: 'Children come straight from class, and a snack is on the table.',
  },
  {
    time: '3:15 PM',
    title: 'Homework club',
    text: 'A quiet room with help for anyone who wants it.',
  },
  {
    time: '4 PM',
    title: 'Outside',
    text: 'The field, the playground, or the gym when it rains.',
  },
  {
    time: '4:45 PM',
    title: 'Clubs and quiet corner',
    text: 'Art, building, chess or a book on the beanbags.',
  },
  {
    time: '6 PM',
    title: 'Pickup',
    text: 'Sign out at the front desk with a photo ID.',
  },
];

const RATES = [
  { title: 'Mornings', price: '$9' },
  { title: 'Afternoons', price: '$16', note: 'Most families' },
  { title: 'Both', price: '$22' },
];

export function Care() {
  return (
    <>
      <PageHead
        title="Before and after care"
        icon="sun"
        text="A calm start before the bell and a full afternoon after it, here at school, run by our own staff."
        under={{ label: 'Families', to: '/families' }}
        actions={
          <Button as={Link} to="/contact?topic=care" color="primary">
            <Icon name="pen-to-square" />
            <span>Ask for a place</span>
          </Button>
        }
      />
      <Band aria-label="Hours">
        <Columns>
          {TIMES.map(time => (
            <Column key={time.title}>
              <Box fullHeight mb="0">
                <Block mb="4" display="inline-block">
                  <ToneTile name={time.icon} tone={time.tone} />
                </Block>
                <Title as="h2" textSize="5" mb="1">
                  {time.title}
                </Title>
                <Title as="p" textSize="4" mb="2">
                  {time.hours}
                </Title>
                <Paragraph>{time.text}</Paragraph>
              </Box>
            </Column>
          ))}
        </Columns>
      </Band>
      <Band tone="muted" aria-label="A day and its cost">
        <Columns isDesktop gap="6">
          <Column>
            <Eyebrow icon="route">An afternoon</Eyebrow>
            <Title as="h2" textSize="3" mt="3" mb="5">
              What a day in care looks like
            </Title>
            <Timeline color="primary">
              {AFTERNOON.map(step => (
                <Timeline.Item key={step.time} title={step.title}>
                  <Span textSize="7" textColor="grey" display="block">
                    {step.time}
                  </Span>
                  {step.text}
                </Timeline.Item>
              ))}
            </Timeline>
          </Column>
          <Column>
            <Eyebrow icon="tags">Rates</Eyebrow>
            <Title as="h2" textSize="3" mt="3" mb="5">
              Pay for the days you use
            </Title>
            <Columns gap="2">
              {RATES.map(rate => (
                <Column key={rate.title}>
                  <Box fullHeight mb="0">
                    <Title as="h3" textSize="6" mb="2">
                      {rate.title}
                    </Title>
                    <Title
                      as="p"
                      textSize="3"
                      textColor="primary"
                      colorShade="on-scheme"
                      mb="0"
                    >
                      {rate.price}
                    </Title>
                    <Paragraph textSize="7">
                      a day{rate.note && `. ${rate.note}`}
                    </Paragraph>
                  </Box>
                </Column>
              ))}
            </Columns>
            <Note icon="hand-holding-heart" title="Help with the cost">
              Ask Ms. Lucia Brennan about reduced rates. Every request stays
              between you and her.
            </Note>
          </Column>
        </Columns>
      </Band>
      <Band aria-label="Questions">
        <Faq
          head={
            <SectionHead
              align="left"
              title="Questions"
              text="Anything else, ask Ms. Lucia Brennan, who runs the program."
            />
          }
          aside={
            <PersonLine
              name="Ms. Lucia Brennan"
              line={
                <>
                  Care program director,{' '}
                  <TextLink href={SCHOOL.careHref}>{SCHOOL.care}</TextLink>
                </>
              }
            />
          }
          questions={[
            {
              question: 'Do I have to sign up for every day?',
              answer:
                'No. Pick the days you need each month, and change them by the 20th for the month after.',
            },
            {
              question: 'What if I’m running late?',
              answer:
                'Call the care room. After 6 PM there’s a late fee, and we stay with your child until you arrive.',
            },
            {
              question: 'Is there care on days off?',
              answer:
                'Not on holidays. On staff days we run a full-day camp you sign up for separately.',
            },
            {
              question: 'Can my child do an after-school club too?',
              answer:
                'Yes. Club leaders walk children back to care when their club ends.',
            },
          ]}
        />
      </Band>
    </>
  );
}
