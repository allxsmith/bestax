import { useMemo, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import {
  Block,
  Box,
  Cell,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Grid,
  Icon,
  Input,
  Paragraph,
  Radio,
  Radios,
  Section,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  DayAndTime,
  bookingId,
  formatDay,
  formatTime,
  isPhone,
  useDayAndTime,
} from '../blocks/booking-form';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { Crumbs } from '../composites/Crumbs';
import { TourSummary } from '../composites/TourSummary';
import { problemsIn } from '../composites/problemsIn';
import { agentById, firstName } from '../data/agents';
import {
  homeById,
  openHouse,
  openHours,
  shortDay,
  type Home,
} from '../data/homes';
import { TOUR_MINUTES, isClosed, isoDay, openTimes } from '../data/times';
import { tour } from '../stores';
import { NoHome } from './NotFound';

const WAYS: [way: string, icon: string][] = [
  ['In person', 'person-walking'],
  ['Video call', 'video'],
];

/** What the form has to have beside the day and time, with what to say when it doesn't. */
const schemaFor = (agent: string) =>
  z.object({
    how: z.string(),
    name: z.string().trim().min(1, 'Enter your name'),
    phone: z.string().refine(isPhone, `Enter a phone number ${agent} can text`),
    // Trimmed first, since a phone can fill in an address with a space after it.
    email: z
      .string()
      .trim()
      .pipe(z.email('Enter your email address, so we can send the details')),
    working: z.string(),
  });

const inDays = (count: number) => {
  const day = new Date();
  day.setDate(day.getDate() + count);
  return day;
};

/** The form that books a tour of a home, with the home beside it. */
export function Tour() {
  const home = homeById(useParams().id);
  return home ? <TourForm key={home.id} home={home} /> : <NoHome />;
}

function TourForm({ home }: { home: Home }) {
  const navigate = useNavigate();
  const agent = agentById(home.agent);
  const first = agent ? firstName(agent.name) : 'An agent';
  const [span] = useState(() => ({ first: inDays(0), last: inDays(42) }));
  const when = useDayAndTime({ openTimes, isClosed, ...span });
  const schema = useMemo(() => schemaFor(first), [first]);
  const form = useForm({
    schema,
    defaultValues: {
      how: WAYS[0][0],
      name: '',
      phone: '',
      email: '',
      working: 'No',
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const how = useWatch({ control: form.control, name: 'how' });
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const open = openHouse(home);

  const noTime = problems.find(problem => problem.field === 'when')?.message;

  /** What's missing from the day and time, which the booking form's block holds. */
  const checkWhen = (): FormProblem[] => {
    // A page left open can hold a time that has gone by.
    if (when.recheck() && when.day && when.time) return [];
    return [
      {
        field: 'when',
        message: when.day
          ? 'Pick a time for your tour'
          : 'Pick a day and a time for your tour',
      },
    ];
  };

  const submit = ({ how, email }: z.output<typeof schema>) => {
    const found = checkWhen();
    setProblems(found);
    if (found.length > 0 || !when.day || !when.time) return;
    tour.set({
      id: bookingId(),
      home: home.id,
      day: isoDay(when.day),
      time: when.time,
      how,
      email,
    });
    void navigate(`/homes/${home.id}/toured`);
  };

  return (
    <Section pt="5">
      <Container>
        <Crumbs
          items={[
            [home.deal === 'rent' ? 'Rent' : 'Buy', `/homes?for=${home.deal}`],
            [home.street, `/homes/${home.id}`],
            ['Book a tour', `/homes/${home.id}/tour`],
          ]}
        />
        <Columns isDesktop gap="6">
          <Column>
            <Title as="h1" textSize="3" mb="2">
              Book a tour of {home.street}
            </Title>
            <Paragraph mb="5">
              {first} shows you around. A tour takes about {TOUR_MINUTES}{' '}
              minutes and is free to cancel.
            </Paragraph>
            <Box mb="0">
              <Form
                form={form}
                onSubmit={submit}
                onInvalid={errors =>
                  setProblems([
                    ...checkWhen(),
                    ...problemsIn(errors, ['name', 'phone', 'email']),
                  ])
                }
              >
                <ErrorSummary problems={problems} />
                <Title as="h2" textSize="5" id="how">
                  How would you like to see it?
                </Title>
                <Block>
                  <FormField
                    name="how"
                    control={form.control}
                    render={({ field: { value, onChange, onBlur, ref } }) => (
                      <SegmentedControl
                        ref={ref}
                        aria-labelledby="how"
                        color="primary"
                        value={value}
                        onChange={onChange}
                        onBlur={onBlur}
                      >
                        {WAYS.map(([way, icon]) => (
                          <SegmentedControl.Segment key={way} value={way}>
                            <Icon name={icon} />
                            <span>{way}</span>
                          </SegmentedControl.Segment>
                        ))}
                      </SegmentedControl>
                    )}
                  />
                </Block>
                <Title as="h2" textSize="5">
                  When
                </Title>
                <Block id="when" tabIndex={-1}>
                  <DayAndTime
                    state={when}
                    label="Day of the tour"
                    belowCalendar={
                      open && (
                        <Paragraph textSize="7" textColor="grey" mt="2">
                          The open house is {shortDay(open)}, {openHours(home)}:
                          no booking needed.
                        </Paragraph>
                      )
                    }
                  />
                  {noTime && !when.time && (
                    <Paragraph textColor="danger" colorShade="on-scheme">
                      <Icon name="circle-exclamation" /> {noTime}
                    </Paragraph>
                  )}
                </Block>
                <Title as="h2" textSize="5">
                  Your details
                </Title>
                <Grid minCol={10} columnGap="3" mb="3">
                  <Cell>
                    <Input
                      label="Name"
                      autoComplete="name"
                      id="name"
                      bind={form.field('name')}
                    />
                  </Cell>
                  <Cell>
                    <Input
                      label="Phone"
                      type="tel"
                      autoComplete="tel"
                      iconLeftName="phone"
                      id="phone"
                      bind={form.field('phone')}
                      message={`${first} texts you the day before.`}
                    />
                  </Cell>
                </Grid>
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  iconLeftName="envelope"
                  placeholder="name@example.com"
                  id="email"
                  bind={form.field('email')}
                />
                <Radios
                  as="fieldset"
                  label="Are you working with an agent?"
                  bind={form.field('working')}
                >
                  {['No', 'Yes, with Gableway', 'Yes, with someone else'].map(
                    answer => (
                      <Radio key={answer} value={answer}>
                        {answer}
                      </Radio>
                    )
                  )}
                </Radios>
                <Divider />
                <Flex
                  justifyContent="space-between"
                  alignItems="center"
                  flexWrap="wrap"
                  gap="1"
                >
                  <Paragraph textColor="grey">
                    Free to cancel any time before.
                  </Paragraph>
                  <FormSubmit color="primary">
                    <Icon name="calendar-check" />
                    <span>Book tour</span>
                  </FormSubmit>
                </Flex>
              </Form>
            </Box>
          </Column>
          <Column size="one-third">
            <TourSummary
              home={home}
              day={when.day ? formatDay(when.day) : undefined}
              time={when.time ? formatTime(when.time) : undefined}
              how={how}
              agent={agent?.name ?? 'An agent'}
            />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
