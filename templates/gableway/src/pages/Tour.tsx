import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import {
  Block,
  Box,
  Button,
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
import {
  DayAndTime,
  bookingId,
  formatDay,
  formatTime,
  isEmail,
  isPhone,
  problemProps,
  useDayAndTime,
} from '../blocks/booking-form';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { Crumbs } from '../composites/Crumbs';
import { TourSummary } from '../composites/TourSummary';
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
  const [how, setHow] = useState(WAYS[0][0]);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [working, setWorking] = useState('No');
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const open = openHouse(home);

  const messageFor = (field: string) =>
    problems.find(problem => problem.field === field)?.message;
  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [name]: event.target.value });
      if (messageFor(name)) {
        setProblems(problems.filter(problem => problem.field !== name));
      }
    },
    ...problemProps(name, messageFor(name)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: FormProblem[] = [];
    // A page left open can hold a time that has gone by.
    const free = when.recheck();
    if (!free || !when.day || !when.time) {
      found.push({
        field: 'when',
        message: when.day
          ? 'Pick a time for your tour'
          : 'Pick a day and a time for your tour',
      });
    }
    if (!form.name.trim()) {
      found.push({ field: 'name', message: 'Enter your name' });
    }
    if (!isPhone(form.phone)) {
      found.push({
        field: 'phone',
        message: `Enter a phone number ${first} can text`,
      });
    }
    if (!isEmail(form.email.trim())) {
      found.push({
        field: 'email',
        message: 'Enter your email address, so we can send the details',
      });
    }
    setProblems(found);
    if (found.length > 0 || !when.day || !when.time) return;
    tour.set({
      id: bookingId(),
      home: home.id,
      day: isoDay(when.day),
      time: when.time,
      how,
      email: form.email.trim(),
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
              {first} shows you round. A tour takes about {TOUR_MINUTES} minutes
              and is free to cancel.
            </Paragraph>
            <Box mb="0">
              <form noValidate onSubmit={submit}>
                <ErrorSummary problems={problems} />
                <Title as="h2" textSize="5" id="how">
                  How would you like to see it?
                </Title>
                <Block>
                  <SegmentedControl
                    aria-labelledby="how"
                    color="primary"
                    value={how}
                    onChange={setHow}
                  >
                    {WAYS.map(([way, icon]) => (
                      <SegmentedControl.Segment key={way} value={way}>
                        <Icon name={icon} />
                        <span>{way}</span>
                      </SegmentedControl.Segment>
                    ))}
                  </SegmentedControl>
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
                  {messageFor('when') && !when.time && (
                    <Paragraph textColor="danger" colorShade="on-scheme">
                      <Icon name="circle-exclamation" /> {messageFor('when')}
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
                      {...field('name')}
                    />
                  </Cell>
                  <Cell>
                    <Input
                      label="Phone"
                      type="tel"
                      autoComplete="tel"
                      iconLeftName="phone"
                      {...field('phone')}
                      messageColor={messageFor('phone') ? 'danger' : undefined}
                      message={
                        messageFor('phone') ??
                        `${first} texts you the day before.`
                      }
                    />
                  </Cell>
                </Grid>
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  iconLeftName="envelope"
                  placeholder="name@example.com"
                  {...field('email')}
                />
                <Radios
                  as="fieldset"
                  label="Are you working with an agent?"
                  name="working"
                  value={working}
                  onChange={setWorking}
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
                  <Button type="submit" color="primary">
                    <Icon name="calendar-check" />
                    <span>Book tour</span>
                  </Button>
                </Flex>
              </form>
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
