import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { z } from 'zod';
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
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { NextSteps } from '../composites/NextSteps';
import { Person } from '../composites/Person';
import { Eyebrow, Lead, PageTitle } from '../composites/Type';
import { BUDGETS, SERVICES, STARTS, STUDIO, type Brief } from '../content';

/** What a brief has to be, with what to say beside the field when it isn't. */
const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name.'),
  // Trimmed first, since a phone can fill in an address with a space after it.
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .pipe(z.email('Enter an address like name@company.com.')),
  company: z.string().trim(),
  website: z.string().trim(),
  needs: z
    .array(z.string())
    .min(1, 'Pick at least one, even if you’re not sure yet.'),
  budget: z
    .string()
    .min(1, 'Pick a range. It helps us suggest the right shape of project.'),
  start: z.string(),
  launch: z.string(),
  about: z.string().trim().min(1, 'Tell us a little about the project.'),
  files: z.array(z.instanceof(File)),
  letter: z.boolean(),
});

/** The fields that can need another look, in the order the form asks. */
const CHECKED = ['name', 'email', 'needs', 'budget', 'about'] as const;

/** What the summary calls each field that has a problem, and the id it sends focus to. */
const SUMMARY: Record<
  (typeof CHECKED)[number],
  [id: string, label: string, rest: string]
> = {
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
  const form = useForm({
    schema,
    defaultValues: {
      name: '',
      email: '',
      company: '',
      website: '',
      needs: [],
      budget: '',
      start: STARTS[1],
      launch: '',
      about: '',
      files: [],
      letter: false,
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const { errors, submitCount } = form.formState;
  // What the summary lists: the problems the last send found, less those fixed
  // since. A field emptied later says so beside it, so the alert doesn't come
  // back while someone types.
  const [listed, setListed] = useState({ send: 0, keys: [...CHECKED] });
  const wrong = (listed.send === submitCount ? listed.keys : CHECKED).filter(
    key => errors[key]
  );
  if (listed.send !== submitCount || listed.keys.length !== wrong.length)
    setListed({ send: submitCount, keys: wrong });
  // After each send with problems, so a screen reader starts at the list.
  useEffect(() => {
    if (submitCount === 0) return;
    // A frame later, since Safari doesn't scroll to what was only just added.
    const frame = requestAnimationFrame(() =>
      document.getElementById('brief-problems')?.focus()
    );
    return () => cancelAnimationFrame(frame);
  }, [submitCount]);

  const send = ({ budget, files, ...rest }: z.output<typeof schema>) => {
    // A real site would send the brief and `files` to its server here; the template
    // shows the next page with the brief it was handed.
    const brief: Brief = {
      ...rest,
      budget: BUDGETS.find(({ value }) => value === budget)!.label,
      files: files.map(file => file.name),
    };
    navigate('/contact/sent', { state: { brief, sentAt: Date.now() } });
  };
  return (
    <Box p="5" mb="0">
      <Form form={form} onSubmit={send} aria-label="Project brief">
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
                bind={form.field('name')}
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                id="brief-email"
                type="email"
                label="Email"
                iconLeftName="envelope"
                autoComplete="email"
                bind={form.field('email')}
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                label={optional('Company')}
                iconLeftName="building"
                autoComplete="organization"
                bind={form.field('company')}
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                label={optional('Website')}
                iconLeftName="globe"
                autoComplete="url"
                bind={form.field('website')}
              />
            </Column>
          </Columns>
        </Part>
        <Divider />
        <Part n={2} title="What do you need?">
          <FormField
            name="needs"
            control={form.control}
            render={({
              field: { value, onChange, onBlur },
              fieldState: { invalid, error },
            }) => (
              <>
                <Columns isMultiline>
                  {SERVICES.map((service, index) => (
                    <Column key={service.n} sizeTablet="half">
                      <CheckboxCard
                        id={`brief-need-${index}`}
                        color="primary"
                        title={service.title}
                        description={service.deliverables
                          .slice(0, 2)
                          .join(', ')}
                        checked={value.includes(service.title)}
                        // No aria-describedby for the problem: it would take the
                        // place of the card's own description. The summary says it.
                        aria-invalid={invalid ? true : undefined}
                        onChange={event =>
                          onChange(
                            event.target.checked
                              ? [...value, service.title]
                              : value.filter(need => need !== service.title)
                          )
                        }
                        onBlur={onBlur}
                      />
                    </Column>
                  ))}
                </Columns>
                {error && (
                  <Paragraph
                    textSize="7"
                    textColor="danger"
                    colorShade="on-scheme"
                    mt="2"
                  >
                    {error.message}
                  </Paragraph>
                )}
              </>
            )}
          />
        </Part>
        <Divider />
        <Part n={3} title="Budget and timing">
          <Paragraph id="brief-budget-label" textWeight="semibold" mb="2">
            Rough budget
          </Paragraph>
          <FormField
            name="budget"
            control={form.control}
            render={({
              field: { value, onChange, onBlur },
              fieldState: { invalid, error },
            }) => (
              <>
                {/* One choice, drawn twice: segments where they fit, a Select on a phone. */}
                <Block id="brief-budget-segments" mb="0" displayMobile="none">
                  <SegmentedControl
                    aria-labelledby="brief-budget-label"
                    aria-describedby={
                      invalid ? 'brief-budget-problem' : undefined
                    }
                    aria-invalid={invalid ? true : undefined}
                    color="primary"
                    value={value || null}
                    onChange={onChange}
                    onBlur={onBlur}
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
                      invalid ? 'brief-budget-problem' : undefined
                    }
                    aria-invalid={invalid ? true : undefined}
                    color={invalid ? 'danger' : undefined}
                    isExpanded
                    isFullwidth
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                  >
                    <option value="">Choose a range</option>
                    {BUDGETS.map(budget => (
                      <option key={budget.value} value={budget.value}>
                        {budget.label}
                      </option>
                    ))}
                  </Select>
                </Block>
                {error && (
                  <Paragraph
                    id="brief-budget-problem"
                    textSize="7"
                    textColor="danger"
                    colorShade="on-scheme"
                    mt="2"
                  >
                    {error.message}
                  </Paragraph>
                )}
              </>
            )}
          />
          <Columns mt="3">
            <Column sizeTablet="half">
              <Select
                label="When would you like to start?"
                iconLeftName="calendar"
                isExpanded
                isFullwidth
                bind={form.field('start')}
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
                bind={form.field('launch')}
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
            bind={form.field('about')}
            message="What it is, who it’s for, and what a great result would look like."
          />
          <Dropzone
            label={optional('Attach a brief')}
            hint="A PDF or a deck, up to 20 MB, one file"
            accept=".pdf,.key,.ppt,.pptx"
            maxFiles={1}
            maxSize={20_000_000}
            bind={form.field('files')}
          />
        </Part>
        <Divider />
        <Flex
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap="4"
        >
          <Checkbox bind={form.field('letter')}>
            Send me the studio’s quarterly letter
          </Checkbox>
          <FormSubmit color="primary" size="medium" isRounded>
            <span>Send the brief</span>
            <Icon name="paper-plane" />
          </FormSubmit>
        </Flex>
      </Form>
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
