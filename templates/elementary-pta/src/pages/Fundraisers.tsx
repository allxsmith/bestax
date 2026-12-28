import { useEffect, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  Paragraph,
  Progress,
  SegmentedControl,
  Select,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Band } from '../blocks/marketing-kit';
import { Steps } from '../blocks/steps';
import { ErrorNote } from '../composites/ErrorNote';
import { send } from '../composites/form';
import { IconLine } from '../composites/IconLine';
import { Note } from '../composites/Note';
import { Optional } from '../composites/Optional';
import { PageHead } from '../composites/PageHead';
import { ReadAThon } from '../composites/ReadAThon';
import { BUDGET, DEMO_PAY, dollars, TEACHERS } from '../content';

const AMOUNTS = ['10', '25', '50', '100'];
const OTHER = 'other';

/** The gift in dollars, or NaN while it isn't from $1 to $99,999.99. */
function giftOf({ amount, other }: { amount: string; other: string }) {
  const text = amount === OTHER ? other.trim().replace(/^\$/, '') : amount;
  const gift = /^\d+(\.\d{1,2})?$/.test(text) ? Number(text) : NaN;
  return gift >= 1 && gift < 100_000 ? gift : NaN;
}

/** What a gift has to have, with what to say beside the field when it doesn't. */
const schema = z
  .object({
    amount: z.string(),
    other: z.string(),
    room: z.string(),
    name: z.string().trim().min(1, 'Add your name.'),
    // Trimmed first, since a phone can fill in an address with a space after it.
    email: z.string().trim().pipe(z.email('We need an email for the receipt.')),
    isQuiet: z.boolean(),
  })
  .superRefine((values, context) => {
    if (!Number.isNaN(giftOf(values))) return;
    context.addIssue({
      code: 'custom',
      path: ['other'],
      message: 'Enter $1 to $99,999, such as 15 or 15.50.',
    });
  });

type Values = z.output<typeof schema>;

const EMPTY: Values = {
  amount: '25',
  other: '',
  room: '',
  name: '',
  email: '',
  isQuiet: false,
};

function GiveForm({ onSent }: { onSent: (values: Values) => void }) {
  const form = useForm({
    schema,
    defaultValues: EMPTY,
    // The note over the fields takes the focus, not the first of them.
    shouldFocusError: false,
  });
  const [amount, other] = useWatch({
    control: form.control,
    name: ['amount', 'other'],
  });
  const gift = giftOf({ amount, other });
  // Kept until the next try, so it doesn't move the fields while they're fixed.
  const [note, setNote] = useState<'fix' | 'failed'>();

  const submit = async (values: Values) => {
    setNote(undefined);
    try {
      await send();
      onSent(values);
    } catch {
      setNote('failed');
    }
  };

  return (
    <Box p="5">
      <Form form={form} onSubmit={submit} onInvalid={() => setNote('fix')}>
        <Title as="h2" textSize="4" mb="2">
          Give to the Read-a-thon
        </Title>
        <Paragraph mb="5">
          Every gift is counted toward the school’s goal.
        </Paragraph>
        {note && (
          <ErrorNote
            tries={form.formState.submitCount}
            title={
              note === 'failed' ? 'That didn’t go through' : 'Almost there'
            }
          >
            {note === 'failed'
              ? 'Nothing you typed is lost. Try again in a moment.'
              : 'Fix the fields marked below, then send it again.'}
          </ErrorNote>
        )}
        <Block mb="4">
          <Strong id="give-amount" display="block" mb="2">
            Amount
          </Strong>
          <FormField
            name="amount"
            control={form.control}
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <SegmentedControl
                ref={ref}
                aria-labelledby="give-amount"
                color="primary"
                hasAddons={false}
                value={value}
                // A pick clears the other amount's problem, so its box opens
                // with nothing wrong yet.
                onChange={next => {
                  onChange(next);
                  form.clearErrors('other');
                }}
                onBlur={onBlur}
              >
                {AMOUNTS.map(amount => (
                  <SegmentedControl.Segment key={amount} value={amount}>
                    {dollars(Number(amount))}
                  </SegmentedControl.Segment>
                ))}
                <SegmentedControl.Segment value={OTHER}>
                  Other
                </SegmentedControl.Segment>
              </SegmentedControl>
            )}
          />
        </Block>
        {amount === OTHER && (
          <Input
            label="Another amount, in dollars"
            iconLeftName="dollar-sign"
            inputMode="decimal"
            required
            bind={form.field('other')}
          />
        )}
        <Select
          label={<Optional>In honor of a classroom</Optional>}
          isFullwidth
          bind={form.field('room')}
        >
          <option value="">The whole school</option>
          {TEACHERS.map(teacher => (
            <option key={teacher}>{teacher}</option>
          ))}
        </Select>
        <Columns mt="3">
          <Column>
            <Input
              label="Your name"
              iconLeftName="user"
              autoComplete="name"
              required
              bind={form.field('name')}
            />
          </Column>
          <Column>
            <Input
              label="Email for the receipt"
              type="email"
              iconLeftName="envelope"
              autoComplete="email"
              required
              bind={form.field('email')}
            />
          </Column>
        </Columns>
        <Block>
          <Checkbox bind={form.field('isQuiet')}>
            Leave my name off the thank-you list
          </Checkbox>
        </Block>
        <Block mb="5">
          <Note icon="circle-info" title="Demo form" tone="warning">
            {DEMO_PAY}
          </Note>
        </Block>
        <FormSubmit color="primary" size="medium">
          <Icon name="heart" />
          <span>{Number.isNaN(gift) ? 'Give' : `Give ${dollars(gift)}`}</span>
        </FormSubmit>
      </Form>
    </Box>
  );
}

function Thanks({ values, onAgain }: { values: Values; onAgain: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1}>
      <Box p="6" textAlign="centered">
        <Icon
          name="heart"
          size="large"
          textSize="2"
          textColor="primary"
          colorShade="on-scheme"
        />
        <Title as="h2" textSize="3" mt="3" mb="3">
          Thank you, {values.name}
        </Title>
        <Paragraph mb="5">
          Your {dollars(giftOf(values))} for {values.room || 'the whole school'}{' '}
          would count toward the Read-a-thon’s goal.
        </Paragraph>
        <Block textAlign="left">
          <Note icon="circle-info" title="Nothing was charged" tone="warning">
            This is a demo. A real site shows its payment provider’s receipt
            here.
          </Note>
        </Block>
        <Buttons isCentered>
          <Button color="primary" onClick={onAgain}>
            <Icon name="rotate-left" />
            <span>Give again</span>
          </Button>
          <Button as={Link} to="/events">
            <Icon name="calendar-day" />
            <span>See events</span>
          </Button>
        </Buttons>
      </Box>
    </div>
  );
}

const TOTAL = BUDGET.reduce((sum, { amount }) => sum + amount, 0);

export function Fundraisers() {
  const [given, setGiven] = useState<Values>();
  return (
    <>
      <PageHead
        title="Fundraisers"
        text="What we’re raising money for this year, how it’s going, and how to give."
      />
      <Band aria-label="The Read-a-thon">
        <Block mb="6">
          <ReadAThon />
        </Block>
        <Steps
          label="How the Read-a-thon works"
          steps={[
            {
              icon: 'user-plus',
              title: 'Sign up a reader',
              text: 'Any student, any grade.',
            },
            {
              icon: 'book-open',
              title: 'Read and log',
              text: 'Minutes at home and at school.',
            },
            {
              icon: 'heart',
              title: 'Friends pledge',
              text: 'A flat gift, or one for each minute. Reach the goal, and it’s a sundae party.',
            },
          ]}
        />
      </Band>
      <Band id="give" tone="muted" aria-label="Give">
        <Columns isDesktop gap="5">
          <Column>
            {given ? (
              <Thanks values={given} onAgain={() => setGiven(undefined)} />
            ) : (
              <GiveForm onSent={setGiven} />
            )}
          </Column>
          <Column sizeDesktop="4">
            <Box>
              <Title as="h2" textSize="5" mb="4">
                Where the money goes
              </Title>
              {BUDGET.map(({ label, amount }) => (
                <Block key={label} mb="3">
                  <Flex justifyContent="space-between" mb="1">
                    <span>{label}</span>
                    <Strong>{dollars(amount)}</Strong>
                  </Flex>
                  <Progress
                    color="primary"
                    size="small"
                    value={amount}
                    max={TOTAL}
                    aria-label={label}
                    aria-valuetext={`${dollars(amount)} of ${dollars(TOTAL)}`}
                  />
                </Block>
              ))}
              <Paragraph textSize="7">
                This year’s budget of {dollars(TOTAL)}, approved in September.
              </Paragraph>
            </Box>
            <Box>
              <Title as="h2" textSize="5" mb="4">
                Earlier this year
              </Title>
              <Flex flexDirection="column" gap="2">
                <IconLine
                  icon="wind"
                  title="Fall Kite Day, $6,120"
                  tone="warning"
                >
                  New recess gear, and a kite for every class
                </IconLine>
                <IconLine
                  icon="book"
                  title="Fall book fair, $1,980"
                  tone="warning"
                >
                  In books for the classroom shelves
                </IconLine>
              </Flex>
            </Box>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
