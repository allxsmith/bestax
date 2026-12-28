import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Box,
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
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { api } from '../api';
import { DayField, dayFromNow, dayProblem } from '../composites/DayField';
import { JobCard } from '../composites/JobCard';
import { PageHead } from '../composites/PageHead';
import { problemsIn } from '../composites/problemsIn';
import {
  CATEGORIES,
  LEVELS,
  PLACES,
  PLACE_ICON,
  TYPES,
  type Job,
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

/** The number in what's typed as pay, `$58,000` or `58000`, or 0 for none. */
const amount = (typed: string) => Number(typed.replace(/[^\d.]/g, '')) || 0;

/** What a job post has to be, with what to say when it isn't. */
const schema = z
  .object({
    title: z.string().trim().min(1, 'Give the job a title'),
    category: z.string(),
    level: z.enum(LEVELS),
    type: z.enum(TYPES),
    place: z.enum(PLACES),
    address: z.string(),
    from: z.string().refine(amount, 'Enter the lowest pay'),
    to: z.string(),
    per: z.string(),
    description: z
      .string()
      .trim()
      .min(40, 'Describe the job in a few sentences'),
    skills: z.array(z.string()),
    plan: z.string(),
    // Trimmed first, since a phone can fill in an address with a space after it.
    email: z
      .string()
      .trim()
      .pipe(z.email('Enter the email address applications go to')),
    closing: z.string().superRefine((day, context) => {
      const message = dayProblem(day);
      if (message) context.addIssue({ code: 'custom', message });
    }),
  })
  .superRefine(({ from, to }, context) => {
    if (amount(to) && amount(to) >= amount(from)) return;
    context.addIssue({
      code: 'custom',
      path: ['to'],
      message: 'Enter the highest pay, at or over the lowest',
    });
  });

type JobPost = z.output<typeof schema>;

/** The fields that can need another look, in the order the form asks. */
const CHECKED = [
  'title',
  'from',
  'to',
  'description',
  'email',
  'closing',
] as const;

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
  // Busy until the next page takes over, so a second press can't send twice.
  const [isDone, setIsDone] = useState(false);
  const form = useForm({
    schema,
    defaultValues: {
      title: 'Glaze technician',
      category: 'Skilled trades',
      level: 'Mid level',
      type: 'Full time',
      place: 'On site',
      address: 'Pier 4 Workshops, Harbor Street, Sablewater',
      from: '58000',
      to: '66000',
      per: 'Year',
      description:
        'Mix, test and apply the glazes for our everyday range, and keep a record of every firing so the next batch matches the last.',
      skills: ['Glaze chemistry', 'Kiln firing', 'Record keeping'],
      plan: 'Featured',
      email: 'hiring@brightkiln.example',
      closing: dayFromNow(30),
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  // The card beside the form shows these as they're typed.
  const [title, category, level, type, place, lowest, highest, per, planId] =
    useWatch({
      control: form.control,
      name: [
        'title',
        'category',
        'level',
        'type',
        'place',
        'from',
        'to',
        'per',
        'plan',
      ],
    });
  const plan = PLANS.find(p => p.id === planId) ?? PLANS[0];
  const preview: Job = {
    id: 'glaze-technician',
    title: title || 'Job title',
    company: 'brightkiln',
    where: 'Sablewater',
    place,
    type,
    level,
    category,
    pay: [amount(lowest), amount(highest) || amount(lowest)],
    hourly: per === 'Hour',
    posted: 0,
    applied: 0,
  };

  const submit = async (job: JobPost) => {
    setProblems([]);
    try {
      await api.postJob({
        to: job.email,
        subject: `Your job is live: ${job.title}`,
        text:
          plan.cost > 0
            ? `${job.title} is live on Rolestead on the ${plan.id} plan. An invoice for $${String(plan.cost)} follows. This is a demo, so no invoice is sent and no money moves.`
            : `${job.title} is live on Rolestead for 30 days, at no cost.`,
        link: '/post/done',
      });
    } catch {
      setProblems([{ field: 'send', message: "It didn't send. Try again." }]);
      return;
    }
    posted.set([
      {
        title: job.title,
        plan: plan.id,
        email: job.email,
        closing: job.closing,
      },
    ]);
    setIsDone(true);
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
                <Form
                  form={form}
                  onSubmit={submit}
                  onInvalid={errors => setProblems(problemsIn(errors, CHECKED))}
                >
                  <ErrorSummary problems={problems} />
                  <Stack gap="3">
                    <section>
                      <Numbered n={1}>The job</Numbered>
                      <Input
                        id="title"
                        label="Job title"
                        bind={form.field('title')}
                      />
                      <Grid minCol={10} columnGap="3" mb="3">
                        <Cell>
                          <Select
                            label="Category"
                            isFullwidth
                            bind={form.field('category')}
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
                            bind={form.field('level')}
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
                      <FormField
                        name="type"
                        control={form.control}
                        render={({
                          field: { value, onChange, onBlur, ref },
                        }) => (
                          <SegmentedControl
                            ref={ref}
                            aria-labelledby="hours-label"
                            color="primary"
                            value={value}
                            onChange={onChange}
                            onBlur={onBlur}
                          >
                            {TYPES.map(type => (
                              <SegmentedControl.Segment key={type} value={type}>
                                {type}
                              </SegmentedControl.Segment>
                            ))}
                          </SegmentedControl>
                        )}
                      />
                    </section>
                    <section>
                      <Numbered n={2}>Where</Numbered>
                      <Strong display="block" mb="2" id="place-label">
                        Work place
                      </Strong>
                      <FormField
                        name="place"
                        control={form.control}
                        render={({
                          field: { value, onChange, onBlur, ref },
                        }) => (
                          <SegmentedControl
                            ref={ref}
                            aria-labelledby="place-label"
                            color="primary"
                            value={value}
                            onChange={onChange}
                            onBlur={onBlur}
                            mb="4"
                          >
                            {PLACES.map(place => (
                              <SegmentedControl.Segment
                                key={place}
                                value={place}
                              >
                                <Icon name={PLACE_ICON[place]} size="small" />
                                <span>{place}</span>
                              </SegmentedControl.Segment>
                            ))}
                          </SegmentedControl>
                        )}
                      />
                      <Input
                        label="Address"
                        iconLeftName="location-dot"
                        bind={form.field('address')}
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
                            // The highest pay is held to this one.
                            bind={form.field('from', {
                              rules: { deps: ['to'] },
                            })}
                          />
                        </Cell>
                        <Cell>
                          <Input
                            id="to"
                            label="To"
                            inputMode="numeric"
                            iconLeftName="dollar-sign"
                            bind={form.field('to')}
                          />
                        </Cell>
                        <Cell>
                          <Select
                            label="Per"
                            isFullwidth
                            bind={form.field('per')}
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
                        bind={form.field('description')}
                        message="What the work is, who it is with, and what someone needs to bring."
                      />
                      <Taginput
                        bind={form.field('skills')}
                        label="Skills"
                        placeholder="Add a skill"
                        tagColor="primary"
                        message="Press Enter after each one."
                      />
                    </section>
                    <section>
                      <Numbered n={5}>Plan</Numbered>
                      <FormField
                        name="plan"
                        control={form.control}
                        render={({
                          field: { name, value, onChange, onBlur },
                        }) => (
                          <Grid
                            minCol={8}
                            role="radiogroup"
                            aria-label="Plan"
                            mb="4"
                          >
                            {PLANS.map(option => (
                              <Cell key={option.id}>
                                <RadioCard
                                  name={name}
                                  value={option.id}
                                  color="primary"
                                  hasIndicator
                                  fullHeight
                                  checked={value === option.id}
                                  onBlur={onBlur}
                                  onChange={() => onChange(option.id)}
                                  title={option.id}
                                  description={option.line}
                                >
                                  <Strong textSize="4">{option.price}</Strong>
                                </RadioCard>
                              </Cell>
                            ))}
                          </Grid>
                        )}
                      />
                      <Grid minCol={10} columnGap="3" mb="3">
                        <Cell>
                          <Input
                            id="email"
                            type="email"
                            label="Applications go to"
                            iconLeftName="envelope"
                            bind={form.field('email')}
                          />
                        </Cell>
                        <Cell>
                          <FormField
                            name="closing"
                            control={form.control}
                            render={({ field: { value, onChange } }) => (
                              <DayField
                                id="closing"
                                label="Closing date"
                                icon="hourglass-half"
                                value={value}
                                onChange={onChange}
                                problems={problems}
                              />
                            )}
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
                    <FormSubmit id="send" color="primary" isLoading={isDone}>
                      <Icon name="paper-plane" />
                      <span>Post job</span>
                    </FormSubmit>
                  </Flex>
                </Form>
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
