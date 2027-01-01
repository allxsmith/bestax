import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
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
  Numberinput,
  Paragraph,
  Radio,
  RadioCard,
  Radios,
  Section,
  Select,
  Span,
  Stack,
  Steps,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { isPhone } from '../blocks/booking-form';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { AskUs, Faq } from '../blocks/faq';
import { ErrorSummary, type FormProblem } from '../blocks/inquiry-form';
import { Band, IconTile, SectionHead } from '../blocks/marketing-kit';
import { FrontArt } from '../composites/Art';
import { PageHead } from '../composites/PageHead';
import { problemsIn } from '../composites/problemsIn';
import { SOLD } from '../data/agents';
import { HOODS, SITE, dollars } from '../data/homes';
import { valuation } from '../stores';

const STEPS = ['Your home', 'About it', 'About you'];

const CONDITIONS: [icon: string, title: string, text: string][] = [
  ['hammer', 'Needs work', 'A project for the next owner'],
  ['thumbs-up', 'Good', 'Lived in and looked after'],
  ['star', 'Like new', 'Renovated in the last five years'],
];

const YOU_GET: [icon: string, title: string, text: string][] = [
  ['file-signature', 'A written valuation', 'With the sales it is based on'],
  ['house-user', 'A visit, if you like', 'Thirty minutes, no pressure'],
  ['chart-line', 'What to fix first', 'The changes buyers here pay for'],
];

const QUESTIONS = [
  {
    question: 'Is the valuation really free?',
    answer: 'Yes. You owe us nothing, and you do not have to sell with us.',
  },
  {
    question: 'How do you work out the number?',
    answer:
      'From the homes that sold near yours in the last year, what buyers paid for their size and condition, and a look around if you want one.',
  },
  {
    question: `What does it cost to sell with ${SITE.name}?`,
    answer:
      'Our fee is agreed before we list, and paid only when the sale completes.',
  },
];

/** The sellers' page: a valuation asked for in three steps, and what one gives them. */
export function Sell() {
  return (
    <>
      <PageHead
        title="What is your home worth?"
        text="A free valuation from a local agent, in writing, within two working days."
      />
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column>
              <ValuationForm />
            </Column>
            <Column size="one-third">
              <Stack gap="2.5">
                <Box mb="0">
                  <Title as="h2" textSize="5">
                    What you get
                  </Title>
                  <Stack gap="1.5">
                    {YOU_GET.map(([icon, title, text]) => (
                      <Flex key={title} alignItems="center" gap="1.5">
                        <IconTile name={icon} />
                        <Paragraph>
                          <Strong display="block">{title}</Strong>
                          <Span textSize="7" textColor="grey">
                            {text}
                          </Span>
                        </Paragraph>
                      </Flex>
                    ))}
                  </Stack>
                </Box>
                <Box mb="0">
                  <Title as="h2" textSize="5">
                    Sold near you
                  </Title>
                  <Stack gap="1.5">
                    {SOLD.map(sold => (
                      <Columns
                        key={sold.street}
                        isMobile
                        isVCentered
                        gap="2"
                        mb="0"
                      >
                        <Column size="one-quarter">
                          <FrontArt home={sold} />
                        </Column>
                        <Column>
                          <Strong display="block">{dollars(sold.price)}</Strong>
                          <Span textSize="7" textColor="grey">
                            {sold.street}, in {sold.month}
                          </Span>
                        </Column>
                      </Columns>
                    ))}
                  </Stack>
                </Box>
              </Stack>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Section pt="0">
        <Container>
          <ChartPanel
            title="What homes sell for, by neighborhood"
            icon="chart-column"
            level="h2"
          >
            <BarChart
              label="The median price of a home sold this year in each neighborhood, in thousands of dollars"
              data={HOODS.map(hood => ({
                hood: hood.name,
                median: hood.medians[hood.medians.length - 1],
              }))}
              dataKey="hood"
              series={[{ name: 'median', label: 'Median', color: 'primary' }]}
              valueFormatter={value => `$${String(value)}k`}
              height={260}
            />
            <ChartNote>
              The median price this year. Invented figures, as every home here
              is.
            </ChartNote>
          </ChartPanel>
        </Container>
      </Section>
      <Band tone="muted" aria-labelledby="questions">
        <Faq
          questions={QUESTIONS}
          head={
            <SectionHead
              id="questions"
              align="left"
              icon="circle-question"
              eyebrow="Selling"
              title="Questions sellers ask"
            />
          }
          aside={
            <AskUs icon="phone" title="Rather talk it over?">
              Call us on <a href={SITE.phoneHref}>{SITE.phone}</a>, any day but
              Sunday.
            </AskUs>
          }
        />
      </Band>
    </>
  );
}

/** Every answer, whichever step asks for it. */
const answers = z.object({
  address: z.string().trim(),
  type: z.string(),
  // Either can be left empty: the visit counts them.
  beds: z.number().nullable(),
  baths: z.number().nullable(),
  condition: z.string(),
  moving: z.string(),
  name: z.string().trim(),
  phone: z.string().trim(),
  // Trimmed, since a phone can fill in an address with a space after it.
  email: z.string().trim(),
});

type Answers = z.output<typeof answers>;

/** What each step checks before it goes on, with what to say when an answer isn't right. */
const CHECKS: z.ZodType<Answers, Answers>[] = [
  answers.extend({
    address: answers.shape.address.min(1, "Enter your home's address"),
  }),
  answers,
  answers.extend({
    name: answers.shape.name.min(1, 'Enter your name'),
    phone: answers.shape.phone.refine(
      isPhone,
      'Enter a phone number, so we can set up the visit'
    ),
    email: answers.shape.email.pipe(
      z.email('Enter your email address, so we can send the valuation')
    ),
  }),
];

function ValuationForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const typed = params.get('address') ?? '';
  // An address typed on the home page has answered the first step.
  const [step, setStep] = useState(typed.trim() ? 1 : 0);
  const [problems, setProblems] = useState<FormProblem[]>([]);
  const form = useForm({
    schema: CHECKS[step],
    defaultValues: {
      address: typed,
      type: 'House',
      beds: 3,
      baths: 1.5,
      condition: 'Good',
      moving: 'In 3 to 6 months',
      name: '',
      phone: '',
      email: '',
    },
    // The summary takes the focus, not the first field.
    shouldFocusError: false,
  });
  const address = useWatch({ control: form.control, name: 'address' });
  // A step that passed starts the next one afresh, with every answer kept, so
  // its fields aren't checked before they're sent.
  const { isSubmitSuccessful } = form.formState;
  useEffect(() => {
    if (isSubmitSuccessful) form.reset(undefined, { keepValues: true });
  }, [form, isSubmitSuccessful]);
  const movedRef = useRef(false);
  // Each step takes focus to its heading, but the page as it opens doesn't.
  useEffect(() => {
    if (movedRef.current) document.getElementById('sell-step')?.focus();
  }, [step]);
  const go = (next: number) => {
    movedRef.current = true;
    form.reset(undefined, { keepValues: true });
    setProblems([]);
    setStep(next);
  };

  const submit = ({ address, email }: Answers) => {
    if (step < 2) {
      go(step + 1);
      return;
    }
    valuation.set({ address, email });
    void navigate('/sell/sent');
  };

  return (
    <Box mb="0">
      <Steps
        value={step}
        size="small"
        color="primary"
        aria-label="Steps of the valuation"
        items={STEPS.map(label => ({ label }))}
        mobileMode="compact"
        mb="5"
      />
      <Form
        form={form}
        onSubmit={submit}
        onInvalid={errors =>
          setProblems(problemsIn(errors, ['address', 'name', 'phone', 'email']))
        }
      >
        <Title as="h2" id="sell-step" tabIndex={-1} textSize="5">
          Step {step + 1} of 3: {STEPS[step]}
        </Title>
        <ErrorSummary
          problems={problems}
          hint={step < 2 ? 'Fix it below, then go on.' : undefined}
        />
        {step === 0 ? (
          <Input
            label="Your home's address"
            autoComplete="street-address"
            iconLeftName="location-dot"
            placeholder="22 Gull Street, Old Harbor"
            id="address"
            bind={form.field('address')}
          />
        ) : (
          <Box bgColor="scheme-main-bis" shadow="shadowless" p="3">
            <Flex alignItems="center" gap="1">
              <Icon name="location-dot" textColor="primary" />
              <Strong flexGrow="1">{address}</Strong>
              <Button
                type="button"
                size="small"
                color="ghost"
                onClick={() => go(0)}
              >
                Change
                <Span visibility="sr-only"> the address</Span>
              </Button>
            </Flex>
          </Box>
        )}
        {step === 1 && (
          <>
            <Grid minCol={8} columnGap="2" mb="3">
              <Cell>
                <Select label="Type" isFullwidth bind={form.field('type')}>
                  <option>House</option>
                  <option>Condo</option>
                  <option>Townhouse</option>
                </Select>
              </Cell>
              <Cell>
                <Numberinput
                  label="Bedrooms"
                  bind={form.field('beds')}
                  min={0}
                  max={12}
                />
              </Cell>
              <Cell>
                <Numberinput
                  label="Bathrooms"
                  bind={form.field('baths')}
                  min={0}
                  max={12}
                  step={0.5}
                />
              </Cell>
            </Grid>
            <Strong id="condition" display="block" mb="2">
              Its condition
            </Strong>
            <FormField
              name="condition"
              control={form.control}
              render={({ field: { name, value, onChange, onBlur } }) => (
                <Grid
                  minCol={8}
                  gap="2"
                  mb="4"
                  role="radiogroup"
                  aria-labelledby="condition"
                >
                  {CONDITIONS.map(([icon, title, line]) => (
                    <Cell key={title}>
                      <RadioCard
                        name={name}
                        value={title}
                        color="primary"
                        hasIndicator
                        fullHeight
                        checked={value === title}
                        onBlur={onBlur}
                        onChange={() => onChange(title)}
                        title={
                          <>
                            <Icon name={icon} textColor="primary" /> {title}
                          </>
                        }
                        description={line}
                      />
                    </Cell>
                  ))}
                </Grid>
              )}
            />
            <Radios
              as="fieldset"
              label="When might you move?"
              bind={form.field('moving')}
            >
              {['Within 3 months', 'In 3 to 6 months', 'Just curious'].map(
                each => (
                  <Radio key={each} value={each}>
                    {each}
                  </Radio>
                )
              )}
            </Radios>
          </>
        )}
        {step === 2 && (
          <Block>
            <Input
              label="Name"
              autoComplete="name"
              id="name"
              bind={form.field('name')}
            />
            <Input
              label="Phone"
              type="tel"
              autoComplete="tel"
              iconLeftName="phone"
              id="phone"
              bind={form.field('phone')}
            />
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              iconLeftName="envelope"
              placeholder="name@example.com"
              id="email"
              bind={form.field('email')}
            />
          </Block>
        )}
        <Divider />
        <Flex justifyContent="space-between" flexWrap="wrap" gap="1">
          {step > 0 ? (
            <Button type="button" onClick={() => go(step - 1)}>
              <Icon name="arrow-left" />
              <span>Back</span>
            </Button>
          ) : (
            <span />
          )}
          <FormSubmit color="primary">
            <span>{step < 2 ? 'Continue' : 'Get my valuation'}</span>
            <Icon name="arrow-right" />
          </FormSubmit>
        </Flex>
      </Form>
    </Box>
  );
}
