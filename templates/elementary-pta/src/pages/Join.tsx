import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import {
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Checkboxes,
  Column,
  Columns,
  Fieldset,
  Flex,
  Grid,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  Select,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Faq } from '../blocks/faq';
import { Band, SectionHead } from '../blocks/marketing-kit';
import { ErrorNote } from '../composites/ErrorNote';
import { send } from '../composites/form';
import { Mark } from '../composites/Mark';
import { Note } from '../composites/Note';
import { Optional } from '../composites/Optional';
import { PageHead } from '../composites/PageHead';
import { DEMO_PAY, dollars, PLANS, TEACHERS } from '../content';

const HELP = [
  'Family nights',
  'Fundraisers',
  'In the classrooms',
  'The newsletter',
];

/** What a membership has to have, with what to say beside the field when it doesn't. */
const schema = z.object({
  plan: z.string(),
  name: z.string().trim().min(1, 'Add your name.'),
  second: z.string().trim(),
  // Trimmed first, since a phone can fill in an address with a space after it.
  email: z
    .string()
    .trim()
    .min(1, 'We need an email for the newsletter.')
    .pipe(
      z.email(
        'That email needs a name, an @ and a domain, like you@example.com.'
      )
    ),
  teacher: z.string(),
  help: z.array(z.string()),
  pay: z.string(),
});

type Values = z.output<typeof schema>;

const EMPTY: Values = {
  plan: 'family',
  name: '',
  second: '',
  email: '',
  teacher: '',
  help: [],
  pay: 'online',
};

const planOf = (picked: string) =>
  PLANS.find(({ value }) => value === picked) ?? PLANS[1];

/** The memberships as cards, one of them picked. */
function Plans({
  plan,
  onPick,
}: {
  plan: string;
  onPick: (plan: string) => void;
}) {
  return (
    <Fieldset variant="unstyled" legend="Choose a membership">
      <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={4}>
        {PLANS.map(option => (
          <Cell key={option.value}>
            <RadioCard
              name="plan"
              fullHeight
              value={option.value}
              checked={plan === option.value}
              onChange={() => onPick(option.value)}
              title={`${option.name}, ${dollars(option.dues)} a year`}
              description={option.text}
            >
              {option.tag && (
                <Tag
                  isRounded
                  backgroundColor="primary"
                  backgroundColorShade="soft"
                >
                  <Span textColor="primary" colorShade="bold">
                    {option.tag}
                  </Span>
                </Tag>
              )}
              {option.perks.map(perk => (
                <Span key={perk} display="block" textSize="7" mt="1">
                  <Icon
                    name="check"
                    size="small"
                    textColor="success"
                    colorShade="on-scheme"
                    mr="1"
                  />
                  {perk}
                </Span>
              ))}
            </RadioCard>
          </Cell>
        ))}
      </Grid>
    </Fieldset>
  );
}

function Welcome({ values }: { values: Values }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);
  const plan = planOf(values.plan);
  const rows = [
    ['Membership', plan.name],
    [
      values.second ? 'Members' : 'Member',
      [values.name, values.second].filter(Boolean).join(' and '),
    ],
    ['Dues', dollars(plan.dues)],
  ];
  return (
    <Band tone="muted" aria-label="Your membership">
      <Columns isCentered>
        <Column sizeTablet="two-thirds" sizeDesktop="half">
          <div ref={ref} tabIndex={-1}>
            <Box p="6" textAlign="centered">
              <Mark size={64} />
              <Title as="h1" textSize="3" mt="3" mb="3">
                Welcome to the PTA
              </Title>
              <Paragraph mb="5">
                You’re a member for the 2026 to 2027 school year. Your first
                newsletter comes on Friday, to {values.email}.
              </Paragraph>
              <Block>
                {rows.map(([label, value]) => (
                  <Flex
                    key={label}
                    justifyContent="space-between"
                    gap="2"
                    mb="2"
                  >
                    <span>{label}</span>
                    <Strong textAlign="right">{value}</Strong>
                  </Flex>
                ))}
              </Block>
              <Block textAlign="left">
                <Note
                  icon="circle-info"
                  title="Nothing was charged"
                  tone="warning"
                >
                  {values.pay === 'online'
                    ? 'This is a demo. A real site shows its payment provider’s receipt here.'
                    : `Bring ${dollars(plan.dues)} to the front office. This is a demo, so nobody is waiting for it.`}
                </Note>
              </Block>
              <Buttons isCentered>
                <Button as={Link} to="/volunteer" color="primary">
                  <Icon name="hand" />
                  <span>Find a shift</span>
                </Button>
                <Button as={Link} to="/events">
                  <Icon name="calendar-day" />
                  <span>See events</span>
                </Button>
              </Buttons>
            </Box>
          </div>
        </Column>
      </Columns>
    </Band>
  );
}

export function Join() {
  const form = useForm({
    schema,
    defaultValues: EMPTY,
    // The note over the fields takes the focus, not the first of them.
    shouldFocusError: false,
  });
  const plan = planOf(useWatch({ control: form.control, name: 'plan' }));
  // Kept until the next try, so it doesn't move the fields while they're fixed.
  const [note, setNote] = useState<'fix' | 'failed'>();
  // What was sent, since the fields can change while it's on its way.
  const [sent, setSent] = useState<Values>();

  const submit = async (values: Values) => {
    setNote(undefined);
    try {
      await send();
      setSent(values);
    } catch {
      setNote('failed');
    }
  };

  if (sent) return <Welcome values={sent} />;
  return (
    <>
      <PageHead
        title="Join the PTA"
        text="Members vote on how the money is spent and hear first about every event. One membership covers your whole household."
      />
      <Band aria-label="Join">
        <Form form={form} onSubmit={submit} onInvalid={() => setNote('fix')}>
          <Block mb="6">
            <FormField
              name="plan"
              control={form.control}
              render={({ field: { value, onChange } }) => (
                <Plans plan={value} onPick={onChange} />
              )}
            />
          </Block>
          <Columns isDesktop gap="6">
            <Column>
              <Title as="h2" textSize="4" mb="2">
                About you
              </Title>
              <Paragraph mb="5">Takes about two minutes.</Paragraph>
              {note && (
                <ErrorNote
                  tries={form.formState.submitCount}
                  title={
                    note === 'failed'
                      ? 'That didn’t go through'
                      : 'Almost there'
                  }
                >
                  {note === 'failed'
                    ? 'Nothing you typed is lost. Try again in a moment.'
                    : 'Fix the fields marked below, then send it again.'}
                </ErrorNote>
              )}
              <Columns isMultiline>
                <Column sizeTablet="half">
                  <Input
                    label="Your name"
                    iconLeftName="user"
                    autoComplete="name"
                    required
                    bind={form.field('name')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label={<Optional>A second adult</Optional>}
                    iconLeftName="user-plus"
                    bind={form.field('second')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Input
                    label="Email"
                    type="email"
                    iconLeftName="envelope"
                    autoComplete="email"
                    required
                    bind={form.field('email')}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Select
                    label={<Optional>Your child’s teacher</Optional>}
                    isFullwidth
                    message="So the room parent can say hello."
                    bind={form.field('teacher')}
                  >
                    <option value="">Choose a teacher</option>
                    {TEACHERS.map(teacher => (
                      <option key={teacher}>{teacher}</option>
                    ))}
                  </Select>
                </Column>
              </Columns>
              <Block>
                <Checkboxes
                  as="fieldset"
                  label={<Optional>What would you like to help with?</Optional>}
                  bind={form.field('help')}
                >
                  {HELP.map(what => (
                    <Checkboxes.Checkbox key={what} value={what}>
                      {what}
                    </Checkboxes.Checkbox>
                  ))}
                </Checkboxes>
              </Block>
              <Block>
                <Radios
                  as="fieldset"
                  label="How you’ll pay"
                  bind={form.field('pay')}
                >
                  <Radios.Radio value="online">Online</Radios.Radio>
                  <Radios.Radio value="office">
                    Cash or check at the front office
                  </Radios.Radio>
                </Radios>
              </Block>
              <Block mb="5">
                <Note icon="circle-info" title="Demo form" tone="warning">
                  {DEMO_PAY}
                </Note>
              </Block>
              <FormSubmit color="primary" size="medium">
                <Icon name="user-plus" />
                <span>Join for {dollars(plan.dues)}</span>
              </FormSubmit>
            </Column>
            <Column sizeDesktop="4">
              <Box>
                <Title as="h2" textSize="5" mb="3">
                  Where your {dollars(plan.dues)} goes
                </Title>
                <Paragraph>
                  Dues keep the lights on: insurance, the newsletter and the
                  welcome breakfast. Everything we raise beyond that goes to the
                  classrooms.
                </Paragraph>
              </Box>
            </Column>
          </Columns>
        </Form>
      </Band>
      <Band tone="muted" aria-label="Common questions">
        <Faq
          head={
            <SectionHead
              align="left"
              title="Before you join"
              text="What families ask us most."
            />
          }
          questions={[
            {
              question: 'Do I have to come to meetings?',
              answer:
                'No. Plenty of members never do, and you can read the minutes online.',
            },
            {
              question: 'Can grandparents join?',
              answer:
                'Yes. Anyone who cares about a Thimbleberry student is welcome.',
            },
            {
              question: 'Is my membership for one child?',
              answer:
                'It’s for your whole household, however many children you have here.',
            },
          ]}
        />
      </Band>
    </>
  );
}
