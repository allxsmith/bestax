import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import {
  Block,
  Box,
  Button,
  Checkbox,
  CheckboxCard,
  Column,
  Columns,
  Container,
  Divider,
  Dropzone,
  Fieldset,
  Flex,
  Icon,
  IconText,
  Input,
  Link,
  ListItem,
  Message,
  Paragraph,
  Section,
  SegmentedControl,
  Select,
  Span,
  TextArea,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { NextSteps } from '../composites/NextSteps';
import { Person } from '../composites/Person';
import { Eyebrow, Lead, PageTitle } from '../composites/Type';
import { BUDGETS, SERVICES, STARTS, STUDIO, type Brief } from '../content';

/** What the form holds while it is filled in. */
interface Draft {
  name: string;
  email: string;
  company: string;
  website: string;
  needs: string[];
  budget: string;
  start: string;
  launch: string;
  about: string;
  letter: boolean;
}

const EMPTY: Draft = {
  name: '',
  email: '',
  company: '',
  website: '',
  needs: [],
  budget: '',
  start: STARTS[1],
  launch: '',
  about: '',
  letter: false,
};

type Problems = Partial<
  Record<'name' | 'email' | 'needs' | 'budget' | 'about', string>
>;

/** Each field's problem, in the order the form shows them, or none. */
function check(draft: Draft): Problems {
  const problems: Problems = {};
  if (!draft.name.trim()) problems.name = 'Enter your name.';
  if (!draft.email.trim()) problems.email = 'Enter your email address.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim()))
    problems.email = 'Enter an address like name@company.com.';
  if (draft.needs.length === 0)
    problems.needs = 'Pick at least one, even if you’re not sure yet.';
  if (!draft.budget)
    problems.budget =
      'Pick a range. It helps us suggest the right shape of project.';
  if (!draft.about.trim())
    problems.about = 'Tell us a little about the project.';
  return problems;
}

/** What the summary calls each field that has a problem, and the id it sends focus to. */
const SUMMARY: Record<keyof Problems, [string, string, string]> = {
  name: ['brief-name', 'Your name', 'is missing.'],
  email: ['brief-email', 'Your email address', 'isn’t one we can reply to.'],
  needs: ['brief-need-0', 'Pick at least one thing', 'you need.'],
  budget: ['brief-budget', 'Pick a budget', ', even a rough one.'],
  about: ['brief-about', 'Tell us about the project', 'in a line or two.'],
};

/**
 * Sends focus to a field from the summary. The budget is drawn twice, and
 * its Select is hidden from a tablet up, so focus goes to the segments
 * there.
 */
function focusField(id: string) {
  const field = document.getElementById(id);
  if (field && field.offsetParent !== null) field.focus();
  else
    document
      .querySelector<HTMLElement>(`#${id}-segments [role="radio"]`)
      ?.focus();
}

/** A numbered part of the form: a Fieldset whose legend carries its number. */
function Part({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <Fieldset
      variant="unstyled"
      mb="5"
      legend={
        <Flex alignItems="center" gap="3" mb="2">
          <Span
            display="inline-flex"
            justifyContent="center"
            alignItems="center"
            radius="rounded"
            bgColor="primary"
            backgroundColorShade="soft"
            textColor="primary"
            colorShade="bold"
            textSize="7"
            textWeight="bold"
            style={{ width: '1.75rem', height: '1.75rem' }}
            aria-hidden="true"
          >
            {n}
          </Span>
          <Title as="h2" textSize="5" mb="0">
            {title}
          </Title>
        </Flex>
      }
    >
      {children}
    </Fieldset>
  );
}

const optional = (label: string) => (
  <>
    {label}{' '}
    <Span textWeight="normal" textColor="grey">
      (optional)
    </Span>
  </>
);

/** The brief: four parts, checked when it is sent, with every problem listed at the top. */
function BriefForm() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [problems, setProblems] = useState<Problems>({});
  const set = (change: Partial<Draft>) => {
    const next = { ...draft, ...change };
    setDraft(next);
    // Once the form has been sent with problems, each clears as it is fixed.
    if (Object.keys(problems).length > 0) {
      const now = check(next);
      setProblems(old =>
        Object.fromEntries(Object.entries(now).filter(([key]) => key in old))
      );
    }
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    const found = check(draft);
    setProblems(found);
    if (Object.keys(found).length > 0) {
      // The summary takes the focus, so a screen reader starts at the list.
      requestAnimationFrame(() =>
        document.getElementById('brief-problems')?.focus()
      );
      return;
    }
    // A real site would send the brief and `files` to its server here; the template
    // shows the next page with the brief it was handed.
    const brief: Brief = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      company: draft.company.trim(),
      website: draft.website.trim(),
      needs: draft.needs,
      budget: BUDGETS.find(budget => budget.value === draft.budget)!.label,
      start: draft.start,
      launch: draft.launch,
      about: draft.about.trim(),
      files: files.map(file => file.name),
      letter: draft.letter,
    };
    navigate('/contact/sent', { state: { brief, sentAt: Date.now() } });
  };
  const wrong = Object.keys(problems) as (keyof Problems)[];
  return (
    <Box p="5" mb="0">
      <form noValidate onSubmit={send} aria-label="Project brief">
        {wrong.length > 0 && (
          <Block id="brief-problems" tabIndex={-1} role="alert" mb="5">
            <Message color="danger">
              <Message.Body>
                <IconText
                  iconProps={{ name: 'circle-exclamation' }}
                  textWeight="semibold"
                >
                  {wrong.length === 1
                    ? 'One thing to fix before we can send this'
                    : `${wrong.length} things to fix before we can send this`}
                </IconText>
                <UnorderedList mt="2">
                  {wrong.map(key => {
                    const [id, label, rest] = SUMMARY[key];
                    return (
                      <ListItem key={key}>
                        <Link
                          href={`#${id}`}
                          textColor="inherit"
                          textTransform="underlined"
                          onClick={event => {
                            event.preventDefault();
                            focusField(id);
                          }}
                        >
                          {label}
                        </Link>
                        {rest.startsWith(',') ? rest : ` ${rest}`}
                      </ListItem>
                    );
                  })}
                </UnorderedList>
              </Message.Body>
            </Message>
          </Block>
        )}
        <Part n={1} title="About you">
          <Columns isMultiline>
            <Column sizeTablet="half">
              <Input
                id="brief-name"
                label="Your name"
                iconLeftName="user"
                autoComplete="name"
                value={draft.name}
                onChange={event => set({ name: event.target.value })}
                color={problems.name ? 'danger' : undefined}
                aria-invalid={problems.name ? true : undefined}
                message={problems.name}
                messageColor="danger"
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                id="brief-email"
                type="email"
                label="Email"
                iconLeftName="envelope"
                autoComplete="email"
                value={draft.email}
                onChange={event => set({ email: event.target.value })}
                color={problems.email ? 'danger' : undefined}
                aria-invalid={problems.email ? true : undefined}
                message={problems.email}
                messageColor="danger"
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                label={optional('Company')}
                iconLeftName="building"
                autoComplete="organization"
                value={draft.company}
                onChange={event => set({ company: event.target.value })}
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                label={optional('Website')}
                iconLeftName="globe"
                autoComplete="url"
                value={draft.website}
                onChange={event => set({ website: event.target.value })}
              />
            </Column>
          </Columns>
        </Part>
        <Divider />
        <Part n={2} title="What do you need?">
          <Columns isMultiline>
            {SERVICES.map((service, index) => (
              <Column key={service.n} sizeTablet="half">
                <CheckboxCard
                  id={`brief-need-${index}`}
                  color="primary"
                  title={service.title}
                  description={service.deliverables.slice(0, 2).join(', ')}
                  checked={draft.needs.includes(service.title)}
                  // No aria-describedby for the problem: it would take the
                  // place of the card's own description. The summary says it.
                  aria-invalid={problems.needs ? true : undefined}
                  onChange={event =>
                    set({
                      needs: event.target.checked
                        ? [...draft.needs, service.title]
                        : draft.needs.filter(need => need !== service.title),
                    })
                  }
                />
              </Column>
            ))}
          </Columns>
          {problems.needs && (
            <Paragraph
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
              mt="2"
            >
              {problems.needs}
            </Paragraph>
          )}
        </Part>
        <Divider />
        <Part n={3} title="Budget and timing">
          <Paragraph id="brief-budget-label" textWeight="semibold" mb="2">
            Rough budget
          </Paragraph>
          {/* One choice, drawn twice: segments where they fit, a Select on a phone. */}
          <Block id="brief-budget-segments" mb="0" displayMobile="none">
            <SegmentedControl
              aria-labelledby="brief-budget-label"
              aria-describedby={
                problems.budget ? 'brief-budget-problem' : undefined
              }
              aria-invalid={problems.budget ? true : undefined}
              color="primary"
              value={draft.budget || null}
              onChange={budget => set({ budget })}
            >
              {BUDGETS.map(budget => (
                <SegmentedControl.Segment
                  key={budget.value}
                  value={budget.value}
                >
                  {budget.label}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          </Block>
          <Block mb="0" displayTablet="none">
            <Select
              id="brief-budget"
              aria-labelledby="brief-budget-label"
              aria-describedby={
                problems.budget ? 'brief-budget-problem' : undefined
              }
              aria-invalid={problems.budget ? true : undefined}
              color={problems.budget ? 'danger' : undefined}
              isExpanded
              isFullwidth
              value={draft.budget}
              onChange={event => set({ budget: event.target.value })}
            >
              <option value="">Choose a range</option>
              {BUDGETS.map(budget => (
                <option key={budget.value} value={budget.value}>
                  {budget.label}
                </option>
              ))}
            </Select>
          </Block>
          {problems.budget && (
            <Paragraph
              id="brief-budget-problem"
              textSize="7"
              textColor="danger"
              colorShade="on-scheme"
              mt="2"
            >
              {problems.budget}
            </Paragraph>
          )}
          <Columns mt="3">
            <Column sizeTablet="half">
              <Select
                label="When would you like to start?"
                iconLeftName="calendar"
                isExpanded
                isFullwidth
                value={draft.start}
                onChange={event => set({ start: event.target.value })}
              >
                {STARTS.map(start => (
                  <option key={start}>{start}</option>
                ))}
              </Select>
            </Column>
            <Column sizeTablet="half">
              <Input
                label={optional('Launch date')}
                iconLeftName="flag-checkered"
                placeholder="Spring 2027"
                value={draft.launch}
                onChange={event => set({ launch: event.target.value })}
              />
            </Column>
          </Columns>
        </Part>
        <Divider />
        <Part n={4} title="The project">
          <TextArea
            id="brief-about"
            label="Tell us a little about it"
            rows={5}
            value={draft.about}
            onChange={event => set({ about: event.target.value })}
            color={problems.about ? 'danger' : undefined}
            aria-invalid={problems.about ? true : undefined}
            message={
              problems.about ??
              'What it is, who it’s for, and what a great result would look like.'
            }
            messageColor={problems.about ? 'danger' : undefined}
          />
          <Dropzone
            label={optional('Attach a brief')}
            hint="A PDF or a deck, up to 20 MB, one file"
            accept=".pdf,.key,.ppt,.pptx"
            maxFiles={1}
            maxSize={20_000_000}
            files={files}
            onFilesChange={setFiles}
          />
        </Part>
        <Divider />
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="4"
        >
          <Checkbox
            checked={draft.letter}
            onChange={event => set({ letter: event.target.checked })}
          >
            Send me the studio’s quarterly letter
          </Checkbox>
          <Button type="submit" color="primary" size="medium" isRounded>
            <span>Send the brief</span>
            <Icon name="paper-plane" />
          </Button>
        </Flex>
      </form>
    </Box>
  );
}

const NEXT = [
  {
    icon: 'envelope-open-text',
    title: 'We reply in two working days',
    text: 'With questions, or a no and a name who’d suit you better.',
  },
  {
    icon: 'video',
    title: 'A 30-minute intro call',
    text: 'You, Mira and whoever would lead the work.',
  },
  {
    icon: 'file-signature',
    title: 'A proposal within a week',
    text: 'Scope, team, timeline and a fixed estimate.',
  },
];

export function Contact() {
  return (
    <>
      <Section pb="4">
        <Container>
          <Eyebrow>Start a project</Eyebrow>
          <PageTitle>Tell us about your project</PageTitle>
          <Lead mt="4">
            A few lines is plenty. We read every brief and reply within two
            working days, even when it isn’t a fit.
          </Lead>
        </Container>
      </Section>
      <Section pt="4">
        <Container>
          <Columns isDesktop gap="6">
            <Column size="8">
              <BriefForm />
            </Column>
            <Column>
              <Box>
                <Person
                  name="Mira Okafor"
                  heading="Rather talk it through?"
                  line="Mira Okafor, founder"
                />
                <Paragraph mt="4">
                  Call for 20 minutes. No deck, no pitch, just questions.
                </Paragraph>
                <Button
                  as="a"
                  href={STUDIO.phoneHref}
                  isRounded
                  isFullwidth
                  mt="4"
                >
                  <Icon name="phone" />
                  <span>Call {STUDIO.phone}</span>
                </Button>
              </Box>
              <NextSteps steps={NEXT} />
              <UnorderedList mt="5" aria-label="The studio’s details">
                <ListItem mb="2">
                  <IconText iconProps={{ name: 'envelope', textColor: 'grey' }}>
                    <Link href={`mailto:${STUDIO.email}`}>{STUDIO.email}</Link>
                  </IconText>
                </ListItem>
                <ListItem mb="2">
                  <IconText iconProps={{ name: 'phone', textColor: 'grey' }}>
                    <Link href={STUDIO.phoneHref}>{STUDIO.phone}</Link>
                  </IconText>
                </ListItem>
                <ListItem mb="2">
                  <IconText
                    iconProps={{ name: 'location-dot', textColor: 'grey' }}
                  >
                    {STUDIO.street}, {STUDIO.city}
                  </IconText>
                </ListItem>
                <ListItem>
                  <IconText iconProps={{ name: 'clock', textColor: 'grey' }}>
                    {STUDIO.hours}
                  </IconText>
                </ListItem>
              </UnorderedList>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
