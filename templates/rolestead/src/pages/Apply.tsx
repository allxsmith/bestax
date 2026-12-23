import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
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
import { useSession } from '../blocks/auth-kit';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { api } from '../api';
import { DayField, dayFromNow, dayProblem } from '../composites/DayField';
import { CompanyLogo } from '../composites/CompanyLogo';
import { Facts } from '../composites/Facts';
import { Missing } from '../composites/Missing';
import { companyById, jobById, payText } from '../data/jobs';
import { applications, useList } from '../stores';

const STEPS = ['You', 'Résumé', 'Questions', 'Review'];
const NEXT = ['Next: résumé', 'Next: questions', 'Review'];
const LETTER_MAX = 2000;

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
  const [sending, setSending] = useState(false);
  // Read once, as the page opens, so sending this one doesn't swap the form.
  const [already] = useState(() => sent.some(each => each.job === id));
  const [form, setForm] = useState(() => ({
    first,
    last: rest.join(' '),
    email: user?.email ?? '',
    phone: '',
    town: 'Sablewater',
    visa: 'yes',
    letter: '',
    portfolio: '',
    start: dayFromNow(14),
    why: '',
    notice: '2 weeks',
  }));
  const [files, setFiles] = useState<File[]>([]);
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
  const set = (field: keyof typeof form) => (value: string) =>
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

  const check = (): FormProblem[] => {
    const found: FormProblem[] = [];
    if (step === 0) {
      if (!form.first.trim()) {
        found.push({ field: 'first', message: 'Enter your first name' });
      }
      if (!form.last.trim()) {
        found.push({ field: 'last', message: 'Enter your last name' });
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
        found.push({
          field: 'email',
          message: 'Enter an email address like name@example.com',
        });
      }
      if (form.phone.replace(/\D/g, '').length < 7) {
        found.push({
          field: 'phone',
          message: `Add a phone number, so ${company.name} can call you about an interview`,
        });
      }
    }
    if (step === 1) {
      if (files.length === 0) {
        found.push({ field: 'resume', message: 'Add your résumé' });
      }
      const start = dayProblem(form.start);
      if (start) found.push({ field: 'start', message: start });
    }
    if (step === 2 && !form.why.trim()) {
      found.push({
        field: 'why',
        message: `Say in a line or two why you want to work at ${company.name}`,
      });
    }
    return found;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = check();
    setProblems(found);
    if (found.length > 0) return;
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    setSending(true);
    try {
      await api.apply({
        to: form.email,
        subject: `Your application to ${company.name}`,
        text: `We sent your application for ${job.title} to ${company.name}. They usually reply within 6 days, and every step shows up in My applications.`,
        link: '/applications',
      });
    } catch {
      setSending(false);
      setProblems([{ field: 'send', message: "It didn't send. Try again." }]);
      return;
    }
    applications.set([{ job: job.id, sentAt: Date.now(), stage: 0 }, ...sent]);
    await navigate(`/jobs/${job.id}/applied`, {
      state: { sentTo: form.email },
    });
  };
  const back = () => {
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
            <a href={`/jobs/${job.id}/apply`} aria-current="page">
              Apply
            </a>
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
              <form noValidate onSubmit={event => void submit(event)}>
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
                          value={form.first}
                          onChange={event => set('first')(event.target.value)}
                          {...invalid('first')}
                        />
                      </Cell>
                      <Cell>
                        <Input
                          id="last"
                          label="Last name"
                          autoComplete="family-name"
                          value={form.last}
                          onChange={event => set('last')(event.target.value)}
                          {...invalid('last')}
                        />
                      </Cell>
                    </Grid>
                    <Input
                      id="email"
                      type="email"
                      label="Email"
                      autoComplete="email"
                      iconLeftName="envelope"
                      value={form.email}
                      onChange={event => set('email')(event.target.value)}
                      {...invalid('email')}
                    />
                    <Input
                      id="phone"
                      type="tel"
                      label="Phone"
                      autoComplete="tel"
                      iconLeftName="phone"
                      placeholder="(555) 014-0000"
                      value={form.phone}
                      onChange={event => set('phone')(event.target.value)}
                      {...invalid('phone')}
                    />
                    <Select
                      label="Where do you live?"
                      iconLeftName="location-dot"
                      value={form.town}
                      onChange={event => set('town')(event.target.value)}
                    >
                      <option>Sablewater</option>
                      <option>Brackenport</option>
                      <option>Fennick Hollow</option>
                      <option>Somewhere else</option>
                    </Select>
                    <Radios
                      as="fieldset"
                      label="Can you work in the US without a visa?"
                      name="visa"
                      value={form.visa}
                      onChange={set('visa')}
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
                      files={files}
                      onFilesChange={setFiles}
                      {...invalid('resume')}
                    />
                    <TextArea
                      label="Cover letter (optional)"
                      rows={5}
                      maxLength={LETTER_MAX}
                      value={form.letter}
                      onChange={event => set('letter')(event.target.value)}
                      message={`${String(form.letter.length)} of ${LETTER_MAX.toLocaleString('en-US')} characters`}
                    />
                    <Grid minCol={10} columnGap="3" mb="3">
                      <Cell>
                        <Input
                          label="Portfolio link (optional)"
                          type="url"
                          iconLeftName="link"
                          placeholder="yourname.example/work"
                          value={form.portfolio}
                          onChange={event =>
                            set('portfolio')(event.target.value)
                          }
                        />
                      </Cell>
                      <Cell>
                        <DayField
                          id="start"
                          label="Earliest start date"
                          icon="briefcase"
                          value={form.start}
                          onChange={set('start')}
                          isWrong={Boolean(problem('start'))}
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
                      value={form.why}
                      onChange={event => set('why')(event.target.value)}
                      {...invalid('why')}
                    />
                    <Select
                      label="How much notice do you need to give?"
                      value={form.notice}
                      onChange={event => set('notice')(event.target.value)}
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
                        ['Name', `${form.first} ${form.last}`, 'user'],
                        ['Email', form.email, 'envelope'],
                        ['Phone', form.phone, 'phone'],
                        ['Lives in', form.town, 'location-dot'],
                        ['Résumé', files[0]?.name ?? 'None', 'file'],
                        [
                          'Cover letter',
                          form.letter
                            ? `${String(form.letter.length)} characters`
                            : 'None',
                          'pen',
                        ],
                        ['Notice', form.notice, 'hourglass-half'],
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
                  <Button
                    id="send"
                    type="submit"
                    color="primary"
                    isLoading={sending}
                  >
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
                  </Button>
                </Flex>
              </form>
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
