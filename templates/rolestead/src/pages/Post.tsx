import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import {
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
  IconText,
  Input,
  Paragraph,
  RadioCard,
  Section,
  SegmentedControl,
  Select,
  Stack,
  Strong,
  Tag,
  Taginput,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { api } from '../api';
import { DayField, dayFromNow, dayProblem } from '../composites/DayField';
import { JobCard } from '../composites/JobCard';
import { PageHead } from '../composites/PageHead';
import {
  CATEGORIES,
  LEVELS,
  PLACES,
  PLACE_ICON,
  TYPES,
  type Job,
  type Level,
  type Place,
} from '../data/jobs';
import { posted } from '../stores';

const PLANS = [
  { id: 'Standard', price: 'Free', cost: 0, line: '30 days in search' },
  {
    id: 'Featured',
    price: '$149',
    cost: 149,
    line: 'Top of search and in alerts',
  },
  {
    id: 'Five posts',
    price: '$499',
    cost: 499,
    line: 'Featured, use within a year',
  },
];

const TIPS = [
  'Say who the person will work with',
  'Keep the must-haves to five or fewer',
  'Name the first project they will own',
];

function Numbered({ n, children }: { n: number; children: string }) {
  return (
    <Title as="h2" textSize="5" display="flex" alignItems="center" gap="1.5">
      <Tag isRounded color="primary" aria-hidden="true">
        {n}
      </Tag>
      {children}
    </Title>
  );
}

/** The form an employer posts a job with, beside the card it will make. */
export function Post() {
  const navigate = useNavigate();
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState(() => ({
    title: 'Glaze technician',
    category: 'Skilled trades',
    level: 'Mid level' as Level,
    type: 'Full time' as Job['type'],
    place: 'On site' as Place,
    address: 'Pier 4 Workshops, Harbor Street, Sablewater',
    from: '58000',
    to: '66000',
    per: 'Year',
    description:
      'Mix, test and apply the glazes for our everyday range, and keep a record of every firing so the next batch matches the last.',
    plan: 'Featured',
    email: 'hiring@brightkiln.example',
    closing: dayFromNow(30),
  }));
  const [skills, setSkills] = useState<string[]>([
    'Glaze chemistry',
    'Kiln firing',
    'Record keeping',
  ]);
  const set =
    <K extends keyof typeof form>(field: K) =>
    (value: (typeof form)[K]) =>
      setForm(now => ({ ...now, [field]: value }));
  const problem = (field: string) =>
    problems.find(found => found.field === field)?.message;
  const invalid = (field: string) =>
    problem(field)
      ? ({
          color: 'danger',
          message: problem(field),
          messageColor: 'danger',
        } as const)
      : {};
  const plan = PLANS.find(p => p.id === form.plan) ?? PLANS[0];
  const from = Number(form.from.replace(/[^\d.]/g, ''));
  const to = Number(form.to.replace(/[^\d.]/g, ''));
  const preview: Job = {
    id: 'glaze-technician',
    title: form.title || 'Job title',
    company: 'brightkiln',
    where: 'Sablewater',
    place: form.place,
    type: form.type,
    level: form.level,
    category: form.category,
    pay: [from || 0, to || from || 0],
    hourly: form.per === 'Hour',
    posted: 0,
    applied: 0,
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found: FormProblem[] = [];
    if (!form.title.trim()) {
      found.push({ field: 'title', message: 'Give the job a title' });
    }
    if (!from) {
      found.push({ field: 'from', message: 'Enter the lowest pay' });
    }
    if (!to || to < from) {
      found.push({
        field: 'to',
        message: 'Enter the highest pay, at or over the lowest',
      });
    }
    if (form.description.trim().length < 40) {
      found.push({
        field: 'description',
        message: 'Describe the job in a few sentences',
      });
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      found.push({
        field: 'email',
        message: 'Enter the email address applications go to',
      });
    }
    const closing = dayProblem(form.closing);
    if (closing) found.push({ field: 'closing', message: closing });
    setProblems(found);
    if (found.length > 0) return;
    setSending(true);
    try {
      await api.postJob({
        to: form.email,
        subject: `Your job is live: ${form.title}`,
        text:
          plan.cost > 0
            ? `${form.title} is live on Rolestead on the ${plan.id} plan. An invoice for $${String(plan.cost)} follows. This is a demo, so no invoice is sent and no money moves.`
            : `${form.title} is live on Rolestead for 30 days, at no cost.`,
        link: '/post/done',
      });
    } catch {
      setSending(false);
      setProblems([{ field: 'send', message: "It didn't send. Try again." }]);
      return;
    }
    posted.set([
      {
        title: form.title,
        plan: plan.id,
        email: form.email,
        closing: form.closing,
      },
    ]);
    await navigate('/post/done');
  };

  return (
    <>
      <PageHead
        title="Post a job"
        text="A standard post is free for 30 days. Featured posts sit at the top and go out in alerts."
      />
      <Section>
        <Container>
          <Columns gap="6">
            <Column>
              <Box mb="0">
                <form noValidate onSubmit={event => void submit(event)}>
                  <ErrorSummary problems={problems} />
                  <Stack gap="3">
                    <section>
                      <Numbered n={1}>The job</Numbered>
                      <Input
                        id="title"
                        label="Job title"
                        value={form.title}
                        onChange={event => set('title')(event.target.value)}
                        {...invalid('title')}
                      />
                      <Grid minCol={10} columnGap="3" mb="3">
                        <Cell>
                          <Select
                            label="Category"
                            isFullwidth
                            value={form.category}
                            onChange={event =>
                              set('category')(event.target.value)
                            }
                          >
                            {CATEGORIES.map(([, name]) => (
                              <option key={name}>{name}</option>
                            ))}
                          </Select>
                        </Cell>
                        <Cell>
                          <Select
                            label="Level"
                            isFullwidth
                            value={form.level}
                            onChange={event =>
                              set('level')(event.target.value as Level)
                            }
                          >
                            {LEVELS.map(level => (
                              <option key={level}>{level}</option>
                            ))}
                          </Select>
                        </Cell>
                      </Grid>
                      <Strong display="block" mb="2" id="hours-label">
                        Hours
                      </Strong>
                      <SegmentedControl
                        aria-labelledby="hours-label"
                        color="primary"
                        value={form.type}
                        onChange={value => set('type')(value as Job['type'])}
                      >
                        {TYPES.map(type => (
                          <SegmentedControl.Segment key={type} value={type}>
                            {type}
                          </SegmentedControl.Segment>
                        ))}
                      </SegmentedControl>
                    </section>
                    <section>
                      <Numbered n={2}>Where</Numbered>
                      <Strong display="block" mb="2" id="place-label">
                        Work place
                      </Strong>
                      <SegmentedControl
                        aria-labelledby="place-label"
                        color="primary"
                        value={form.place}
                        onChange={value => set('place')(value as Place)}
                        mb="4"
                      >
                        {PLACES.map(place => (
                          <SegmentedControl.Segment key={place} value={place}>
                            <Icon name={PLACE_ICON[place]} size="small" />
                            <span>{place}</span>
                          </SegmentedControl.Segment>
                        ))}
                      </SegmentedControl>
                      <Input
                        label="Address"
                        iconLeftName="location-dot"
                        value={form.address}
                        onChange={event => set('address')(event.target.value)}
                        message="Shown on the job's page."
                      />
                    </section>
                    <section>
                      <Numbered n={3}>Pay</Numbered>
                      <Grid minCol={5} columnGap="3" mb="3">
                        <Cell>
                          <Input
                            id="from"
                            label="From"
                            inputMode="numeric"
                            iconLeftName="dollar-sign"
                            value={form.from}
                            onChange={event => set('from')(event.target.value)}
                            {...invalid('from')}
                          />
                        </Cell>
                        <Cell>
                          <Input
                            id="to"
                            label="To"
                            inputMode="numeric"
                            iconLeftName="dollar-sign"
                            value={form.to}
                            onChange={event => set('to')(event.target.value)}
                            {...invalid('to')}
                          />
                        </Cell>
                        <Cell>
                          <Select
                            label="Per"
                            isFullwidth
                            value={form.per}
                            onChange={event => set('per')(event.target.value)}
                          >
                            <option>Year</option>
                            <option>Hour</option>
                          </Select>
                        </Cell>
                      </Grid>
                      <Box
                        mb="0"
                        p="3"
                        bgColor="success"
                        backgroundColorShade="soft"
                        shadow="shadowless"
                      >
                        <IconText
                          iconProps={{ name: 'circle-check' }}
                          textSize="7"
                          textColor="success"
                          colorShade="on-scheme"
                        >
                          Every job on Rolestead shows its pay.
                        </IconText>
                      </Box>
                    </section>
                    <section>
                      <Numbered n={4}>About the job</Numbered>
                      <TextArea
                        id="description"
                        label="Description"
                        rows={5}
                        value={form.description}
                        onChange={event =>
                          set('description')(event.target.value)
                        }
                        message={
                          problem('description') ??
                          'What the work is, who it is with, and what someone needs to bring.'
                        }
                        color={problem('description') ? 'danger' : undefined}
                        messageColor={
                          problem('description') ? 'danger' : undefined
                        }
                      />
                      <Taginput
                        label="Skills"
                        placeholder="Add a skill"
                        value={skills}
                        onChange={tags => setSkills(tags.map(String))}
                        tagColor="primary"
                        message="Press Enter after each one."
                      />
                    </section>
                    <section>
                      <Numbered n={5}>Plan</Numbered>
                      <Grid
                        minCol={8}
                        role="radiogroup"
                        aria-label="Plan"
                        mb="4"
                      >
                        {PLANS.map(option => (
                          <Cell key={option.id}>
                            <RadioCard
                              name="plan"
                              value={option.id}
                              color="primary"
                              hasIndicator
                              fullHeight
                              checked={form.plan === option.id}
                              onChange={() => set('plan')(option.id)}
                              title={option.id}
                              description={option.line}
                            >
                              <Strong textSize="4">{option.price}</Strong>
                            </RadioCard>
                          </Cell>
                        ))}
                      </Grid>
                      <Grid minCol={10} columnGap="3" mb="3">
                        <Cell>
                          <Input
                            id="email"
                            type="email"
                            label="Applications go to"
                            iconLeftName="envelope"
                            value={form.email}
                            onChange={event => set('email')(event.target.value)}
                            {...invalid('email')}
                          />
                        </Cell>
                        <Cell>
                          <DayField
                            id="closing"
                            label="Closing date"
                            icon="hourglass-half"
                            value={form.closing}
                            onChange={set('closing')}
                            isWrong={Boolean(problem('closing'))}
                          />
                        </Cell>
                      </Grid>
                    </section>
                  </Stack>
                  <Divider />
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    flexWrap="wrap"
                    gap="1.5"
                  >
                    <Paragraph textSize="7" textColor="grey">
                      {plan.cost > 0
                        ? `We would invoice $${String(plan.cost)}. This is a demo: nothing is charged.`
                        : 'A standard post costs nothing.'}
                    </Paragraph>
                    <Button
                      id="send"
                      type="submit"
                      color="primary"
                      isLoading={sending}
                    >
                      <Icon name="paper-plane" />
                      <span>Post job</span>
                    </Button>
                  </Flex>
                </form>
              </Box>
            </Column>
            <Column size="one-third">
              <Stack gap="2">
                <IconText
                  iconProps={{ name: 'eye' }}
                  textSize="7"
                  textWeight="semibold"
                  textColor="grey"
                  textTransform="uppercase"
                >
                  How it will look
                </IconText>
                <JobCard
                  job={preview}
                  featured={plan.cost > 0}
                  headingLevel="h2"
                />
                <Box mb="0" bgColor="scheme-main-bis" shadow="shadowless">
                  <Strong display="block" mb="2">
                    Tips for a good post
                  </Strong>
                  <Stack as="ul" gap="0.5">
                    {TIPS.map(tip => (
                      <li key={tip}>
                        <IconText
                          iconProps={{ name: 'check', textColor: 'primary' }}
                          textSize="7"
                        >
                          {tip}
                        </IconText>
                      </li>
                    ))}
                  </Stack>
                </Box>
              </Stack>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
