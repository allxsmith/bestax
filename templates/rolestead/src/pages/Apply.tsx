import { useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import {
  Box,
  Breadcrumb,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Divider,
  Dropzone,
  Flex,
  Grid,
  Icon,
  Input,
  Paragraph,
  Radio,
  Radios,
  Section,
  Select,
  Span,
  Stack,
  Steps,
  Strong,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { useSession } from '../blocks/auth-kit';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { api } from '../api';
import { DayField, dayFromNow, dayProblem } from '../composites/DayField';
import { CompanyLogo } from '../composites/CompanyLogo';
import { Facts } from '../composites/Facts';
import { Missing } from '../composites/Missing';
import { problemsIn } from '../composites/problemsIn';
import { companyById, jobById, payText } from '../data/jobs';
import { applications, useList } from '../stores';

const STEPS = ['You', 'Résumé', 'Questions', 'Review'];
const NEXT = ['Next: résumé', 'Next: questions', 'Review'];
const LETTER_MAX = 2000;

/** Every answer, whichever step asks for it. */
const answers = z.object({
  first: z.string().trim(),
  last: z.string().trim(),
  // Trimmed, since a phone can fill in an address with a space after it.
  email: z.string().trim(),
  phone: z.string().trim(),
  town: z.string(),
  visa: z.string(),
  resume: z.array(z.instanceof(File)),
  letter: z.string(),
  portfolio: z.string(),
  start: z.string(),
  why: z.string().trim(),
  notice: z.string(),
});

type Answers = z.output<typeof answers>;

/**
 * What each step checks before the next one opens, with what to say when an
 * answer isn't right. The last only shows them.
 */
const checksFor = (company: string): z.ZodType<Answers, Answers>[] => [
  answers.extend({
    first: answers.shape.first.min(1, 'Enter your first name'),
    last: answers.shape.last.min(1, 'Enter your last name'),
    email: answers.shape.email.pipe(
      z.email('Enter an email address like name@example.com')
    ),
    phone: answers.shape.phone.refine(
      phone => phone.replace(/\D/g, '').length >= 7,
      `Add a phone number, so ${company} can call you about an interview`
    ),
  }),
  answers.extend({
    resume: answers.shape.resume.min(1, 'Add your résumé'),
    start: z.string().superRefine((day, context) => {
      const message = dayProblem(day);
      if (message) context.addIssue({ code: 'custom', message });
    }),
  }),
  answers.extend({
    why: answers.shape.why.min(
      1,
      `Say in a line or two why you want to work at ${company}`
    ),
  }),
  answers,
];

/** The answers that can need another look, in the order the steps ask. */
const CHECKED = [
  'first',
  'last',
  'email',
  'phone',
  'resume',
  'start',
  'why',
] as const;

/**
 * The application, in four steps. Each step checks its own fields before
 * the next opens, and lists what to fix over them.
 */
export function Apply() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const user = useSession()?.user;
  const sent = useList(applications);
  const job = jobById(id);
  const company = job && companyById(job.company);
  const [first = '', ...rest] = (user?.name ?? '').split(' ');
  const [step, setStep] = useState(0);
  const [problems, setProblems] = useState<FormProblem[]>([]);
  // Busy until the next page takes over, so a second press can't send twice.
  const [isDone, setIsDone] = useState(false);
  // Read once, as the page opens, so sending this one doesn't swap the form.
  const [already] = useState(() => sent.some(each => each.job === id));
  const checks = useMemo(() => checksFor(company?.name ?? ''), [company]);
  const form = useForm({
    schema: checks[step],
    defaultValues: {
      first,
      last: rest.join(' '),
      email: user?.email ?? '',
      phone: '',
      town: 'Sablewater',
      visa: 'yes',
      resume: [],
      letter: '',
      portfolio: '',
      start: dayFromNow(14),
      why: '',
      notice: '2 weeks',
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const letter = useWatch({ control: form.control, name: 'letter' });
  // A step that passed starts the next one afresh, with every answer kept, so
  // its fields aren't checked before they're sent.
  const { isSubmitSuccessful } = form.formState;
  useEffect(() => {
    if (isSubmitSuccessful) form.reset(undefined, { keepValues: true });
  }, [form, isSubmitSuccessful]);
  // Each step takes focus to its heading, so a screen reader hears where it
  // is. The first one leaves focus where the page put it.
  const shownStepRef = useRef(0);
  useEffect(() => {
    if (shownStepRef.current === step) return;
    shownStepRef.current = step;
    document.getElementById('apply-step')?.focus();
  }, [step]);
  if (!job || !company) {
    return (
      <Missing
        icon="briefcase"
        title="That job is not on the board"
        description="It may have closed. The search has everything that is open."
      >
        <Button as={Link} to="/jobs" color="primary">
          Find jobs
        </Button>
      </Missing>
    );
  }
  if (already) {
    return (
      <Missing
        icon="paper-plane"
        title="You already applied for this job"
        description={`My applications shows where it stands with ${company.name}.`}
      >
        <Button as={Link} to="/applications" color="primary">
          Go to My applications
        </Button>
      </Missing>
    );
  }

  const submit = async (values: Answers) => {
    setProblems([]);
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    try {
      await api.apply({
        to: values.email,
        subject: `Your application to ${company.name}`,
        text: `We sent your application for ${job.title} to ${company.name}. They usually reply within 6 days, and every step shows up in My applications.`,
        link: '/applications',
      });
    } catch {
      setProblems([{ field: 'send', message: "It didn't send. Try again." }]);
      return;
    }
    applications.set([{ job: job.id, sentAt: Date.now(), stage: 0 }, ...sent]);
    setIsDone(true);
    await navigate(`/jobs/${job.id}/applied`, {
      state: { sentTo: values.email },
    });
  };
  // What the last step shows. Nothing on it changes them.
  const answered = form.getValues();
  const back = () => {
    form.reset(undefined, { keepValues: true });
    setProblems([]);
    setStep(step - 1);
  };

  return (
    <Section>
      <Container breakpoint="desktop" isMax>
        <Breadcrumb aria-label="Breadcrumb" size="small">
          <li>
            <Link to="/jobs">Jobs</Link>
          </li>
          <li>
            <Link to={`/jobs/${job.id}`}>{job.title}</Link>
          </li>
          <li className="is-active">
            <Link to={`/jobs/${job.id}/apply`} aria-current="page">
              Apply
            </Link>
          </li>
        </Breadcrumb>
        <Title as="h1" textSize="3">
          Apply to {company.name}
        </Title>
        <Steps
          value={step}
          color="primary"
          mobileMode="compact"
          items={STEPS.map(label => ({ label }))}
          aria-label="Steps of the application"
          mb="5"
        />
        <Columns gap="6">
          <Column>
            <Box mb="0">
              <Form
                form={form}
                onSubmit={submit}
                onInvalid={errors => setProblems(problemsIn(errors, CHECKED))}
              >
                <Title as="h2" id="apply-step" tabIndex={-1} textSize="5">
                  Step {step + 1} of 4: {STEPS[step]}
                </Title>
                <ErrorSummary problems={problems} />
                {step === 0 && (
                  <>
                    <Grid minCol={10} columnGap="3" mb="3">
                      <Cell>
                        <Input
                          id="first"
                          label="First name"
                          autoComplete="given-name"
                          bind={form.field('first')}
                        />
                      </Cell>
                      <Cell>
                        <Input
                          id="last"
                          label="Last name"
                          autoComplete="family-name"
                          bind={form.field('last')}
                        />
                      </Cell>
                    </Grid>
                    <Input
                      id="email"
                      type="email"
                      label="Email"
                      autoComplete="email"
                      iconLeftName="envelope"
                      bind={form.field('email')}
                    />
                    <Input
                      id="phone"
                      type="tel"
                      label="Phone"
                      autoComplete="tel"
                      iconLeftName="phone"
                      placeholder="(555) 014-0000"
                      bind={form.field('phone')}
                    />
                    <Select
                      label="Where do you live?"
                      iconLeftName="location-dot"
                      bind={form.field('town')}
                    >
                      <option>Sablewater</option>
                      <option>Brackenport</option>
                      <option>Fennick Hollow</option>
                      <option>Somewhere else</option>
                    </Select>
                    <Radios
                      as="fieldset"
                      label="Can you work in the US without a visa?"
                      bind={form.field('visa')}
                    >
                      <Radio value="yes">Yes</Radio>
                      <Radio value="no">No, I would need one</Radio>
                    </Radios>
                  </>
                )}
                {step === 1 && (
                  <>
                    <Dropzone
                      id="resume"
                      label="Résumé"
                      accept=".pdf,.doc,.docx"
                      maxFiles={1}
                      maxSize={5 * 1024 * 1024}
                      hint="PDF or Word, up to 5 MB. It stays in this browser tab."
                      buttonLabel="Choose a file"
                      bind={form.field('resume')}
                    />
                    <TextArea
                      label="Cover letter (optional)"
                      rows={5}
                      maxLength={LETTER_MAX}
                      bind={form.field('letter')}
                      message={`${String(letter.length)} of ${LETTER_MAX.toLocaleString('en-US')} characters`}
                    />
                    <Grid minCol={10} columnGap="3" mb="3">
                      <Cell>
                        <Input
                          label="Portfolio link (optional)"
                          type="url"
                          iconLeftName="link"
                          placeholder="yourname.example/work"
                          bind={form.field('portfolio')}
                        />
                      </Cell>
                      <Cell>
                        <FormField
                          name="start"
                          control={form.control}
                          render={({ field: { value, onChange } }) => (
                            <DayField
                              id="start"
                              label="Earliest start date"
                              icon="briefcase"
                              value={value}
                              onChange={onChange}
                              problems={problems}
                            />
                          )}
                        />
                      </Cell>
                    </Grid>
                  </>
                )}
                {step === 2 && (
                  <>
                    <TextArea
                      id="why"
                      label={`Why do you want to work at ${company.name}?`}
                      rows={4}
                      bind={form.field('why')}
                    />
                    <Select
                      label="How much notice do you need to give?"
                      bind={form.field('notice')}
                    >
                      <option>None</option>
                      <option>2 weeks</option>
                      <option>1 month</option>
                      <option>3 months</option>
                    </Select>
                  </>
                )}
                {step === 3 && (
                  <>
                    <Paragraph mb="3">
                      Check what {company.name} will get, then send it.
                    </Paragraph>
                    <Facts
                      items={[
                        ['Name', `${answered.first} ${answered.last}`, 'user'],
                        ['Email', answered.email, 'envelope'],
                        ['Phone', answered.phone, 'phone'],
                        ['Lives in', answered.town, 'location-dot'],
                        ['Résumé', answered.resume[0]?.name ?? 'None', 'file'],
                        [
                          'Cover letter',
                          answered.letter
                            ? `${String(answered.letter.length)} characters`
                            : 'None',
                          'pen',
                        ],
                        ['Notice', answered.notice, 'hourglass-half'],
                      ]}
                    />
                  </>
                )}
                <Divider />
                <Flex justifyContent="space-between" flexWrap="wrap" gap="1">
                  {step > 0 ? (
                    <Button type="button" onClick={back}>
                      <Icon name="arrow-left" />
                      <span>Back</span>
                    </Button>
                  ) : (
                    <span />
                  )}
                  <FormSubmit id="send" color="primary" isLoading={isDone}>
                    {step === 3 ? (
                      <>
                        <Icon name="paper-plane" />
                        <span>Send application</span>
                      </>
                    ) : (
                      <>
                        <span>{NEXT[step]}</span>
                        <Icon name="arrow-right" />
                      </>
                    )}
                  </FormSubmit>
                </Flex>
              </Form>
            </Box>
          </Column>
          <Column size="one-third">
            <Stack gap="2">
              <Box mb="0">
                <Paragraph
                  textSize="7"
                  textWeight="semibold"
                  textColor="grey"
                  textTransform="uppercase"
                  mb="3"
                >
                  Applying to
                </Paragraph>
                <Flex gap="1.5">
                  <CompanyLogo company={company} size="medium" />
                  <Paragraph>
                    <Strong display="block">{job.title}</Strong>
                    <Span display="block" textSize="7" textColor="grey">
                      {company.name} · {job.where} · {job.place}
                    </Span>
                    <Strong textColor="success" colorShade="on-scheme">
                      {payText(job)}
                    </Strong>
                  </Paragraph>
                </Flex>
              </Box>
              <Box
                mb="0"
                bgColor="info"
                backgroundColorShade="soft"
                shadow="shadowless"
              >
                <Flex gap="1.5">
                  <Icon
                    name="lightbulb"
                    textColor="info"
                    colorShade="on-scheme"
                  />
                  <Paragraph textSize="7">
                    {company.name} reads every cover letter. A few lines on why
                    you want this job is plenty.
                  </Paragraph>
                </Flex>
              </Box>
            </Stack>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
