import { useState, type FormEvent } from 'react';
import { useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Control,
  DateInput,
  Field,
  Flex,
  Icon,
  Input,
  Message,
  Paragraph,
  RadioCard,
  Radios,
  Section,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn } from '../composites/focus';
import { useSay } from '../composites/useSay';
import { PiecePicture } from '../composites/Pictures';
import { problemsIn } from '../composites/problemsIn';
import { findPiece } from '../data/products';
import { SHOP, dayWords } from '../data/store';
import { emailField } from '../forms';
import { DEMO_CARD, GIFT_CARD, asCode, giftCards } from '../gifts';
import { bag } from '../stores';

const AMOUNTS = ['25', '50', '100', '200'];
const OTHER = 'other';
const LEAST = 10;
const MOST = 500;
const NOTE_LENGTH = 200;

/** Midnight today, which is how the date field gives a day. */
const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/** What the card is worth in dollars, or null while it isn't an amount we sell. */
const worth = ({ amount, other }: { amount: string; other: string }) => {
  const dollars = Number(amount === OTHER ? other : amount);
  return Number.isInteger(dollars) && dollars >= LEAST && dollars <= MOST
    ? dollars
    : null;
};

/** What a gift card has to have, with what to say beside the field when it doesn't. */
const schema = z
  .object({
    amount: z.string(),
    other: z.string(),
    name: z.string().trim().min(1, 'Say who it is for.'),
    email: emailField,
    note: z.string().trim(),
    on: z
      .date()
      .nullable()
      .transform((day, context) => {
        if (day && day >= startOfToday()) return day;
        context.addIssue({
          code: 'custom',
          message: 'Pick today or a day after it.',
        });
        return z.NEVER;
      }),
  })
  .superRefine(
    (values, context) => {
      if (worth(values) !== null) return;
      context.addIssue({
        code: 'custom',
        path: ['other'],
        message: `Enter whole dollars, from $${String(LEAST)} to $${String(MOST)}.`,
      });
    },
    // With a bad day too, which would otherwise leave this check out.
    { when: () => true }
  );

type Gift = z.output<typeof schema>;

/** The fields that can need another look, in the order the form asks. */
const CHECKED = ['other', 'name', 'email', 'on'] as const;

/** What is left on a card, by its code. */
function Balance() {
  const [typed, setTyped] = useState('');
  const [answer, setAnswer] = useState<{ ok: boolean; text: string }>();
  const [say, said] = useSay();
  const check = (event: FormEvent) => {
    event.preventDefault();
    const left = giftCards.get()[asCode(typed)];
    const next =
      left === undefined
        ? { ok: false, text: `We don’t know that code. Try ${DEMO_CARD}.` }
        : {
            ok: true,
            text: `${formatMoney(left, { cents: 'always' })} left. It never expires.`,
          };
    setAnswer(next);
    say(next.text);
  };
  return (
    <Box shadow="shadowless" bgColor="scheme-main-bis">
      <form noValidate onSubmit={check}>
        <Strong display="block" mb="3">
          Got one already?
        </Strong>
        <Field hasAddons mb="0">
          <Control isExpanded>
            <Input
              aria-label="Gift card code"
              placeholder={DEMO_CARD}
              autoComplete="off"
              autoCapitalize="characters"
              value={typed}
              onChange={event => {
                setTyped(event.target.value);
                setAnswer(undefined);
              }}
            />
          </Control>
          <Control>
            <Button type="submit">Check balance</Button>
          </Control>
        </Field>
      </form>
      {said}
      {answer && (
        <Paragraph
          mt="3"
          textColor={answer.ok ? 'success' : 'danger'}
          colorShade="on-scheme"
        >
          <Icon
            name={answer.ok ? 'circle-check' : 'circle-xmark'}
            size="small"
          />{' '}
          {answer.text}
        </Paragraph>
      )}
    </Box>
  );
}

/** Gift cards: who it is for, how much and when, then into the bag. */
export function GiftCards() {
  const navigate = useNavigate();
  const today = startOfToday();
  const form = useForm({
    schema,
    defaultValues: {
      amount: '100',
      other: '',
      name: '',
      email: '',
      note: '',
      on: today,
    },
    // Moved with what is said, below.
    shouldFocusError: false,
  });
  const [amount, other, name, note] = useWatch({
    control: form.control,
    name: ['amount', 'other', 'name', 'note'],
  });
  const [say, said] = useSay();
  const dollars = worth({ amount, other });
  const coat = findPiece('longmere-wool-coat');

  const add = async ({ name, email, note, on, ...price }: Gift) => {
    const words = dayWords(on, { year: true });
    bag.add({
      id: `${GIFT_CARD}:${crypto.randomUUID()}`,
      productId: GIFT_CARD,
      name: 'Gift card',
      price: (worth(price) ?? 0) * 100,
      details: [`For ${name}`, `By email, ${words}`],
      max: 1,
      data: { name, to: email, note, on: words },
    });
    await navigate('/bag');
  };

  // One column on a phone, so the heading comes before the picture there.
  return (
    <Section>
      <Container>
        <div className="gift-page">
          <div className="gift-head">
            <DisplayTitle as="h1" textSize="1" mb="3">
              Gift cards
            </DisplayTitle>
            <Paragraph textSize="5" mb="0">
              Let them pick the color. Sent by email on the day you choose.
            </Paragraph>
          </div>
          <div className="gift-card">
            <Block mb="0" className="framed is-wide">
              {coat && <PiecePicture piece={coat} color="Rust" fit="cover" />}
              <Flex
                className="gift-label"
                justifyContent="space-between"
                alignItems="flex-end"
                gap="3"
                p="4"
              >
                <Block mb="0">
                  <DisplayTitle as="p" textSize="3" mb="1">
                    {SHOP.name}
                  </DisplayTitle>
                  <Paragraph>For {name.trim() || 'someone'}</Paragraph>
                </Block>
                <Strong textSize="3">
                  {dollars === null ? '$' : formatMoney(dollars * 100)}
                </Strong>
              </Flex>
            </Block>
          </div>
          <Form
            className="gift-form"
            form={form}
            onSubmit={add}
            onInvalid={errors => {
              const [first] = problemsIn(errors, CHECKED, 'gift-');
              say(first.message);
              focusOn(first.field);
            }}
          >
            {said}
            <Radios
              bind={form.field('amount')}
              // A pick clears the other amount's problem, so its box opens
              // with nothing wrong yet.
              onChange={() => form.clearErrors('other')}
              label="Amount"
            >
              <Columns isMobile isMultiline gap="2" flexGrow="1">
                {[...AMOUNTS, OTHER].map(each => (
                  <Column key={each} sizeMobile="one-third">
                    <RadioCard
                      value={each}
                      color="primary"
                      hasIndicator={false}
                      textAlign="centered"
                      title={each === OTHER ? 'Other' : `$${each}`}
                    />
                  </Column>
                ))}
              </Columns>
            </Radios>
            {amount === OTHER && (
              <Input
                label="How much, in dollars"
                inputMode="numeric"
                id="gift-other"
                bind={form.field('other')}
              />
            )}
            <Columns gap="3" mt="3" mb="0">
              <Column>
                <Input
                  label="Their name"
                  id="gift-name"
                  bind={form.field('name')}
                />
              </Column>
              <Column>
                <Input
                  label="Their email"
                  type="email"
                  iconLeftName="envelope"
                  id="gift-email"
                  bind={form.field('email')}
                />
              </Column>
            </Columns>
            <TextArea
              label="A note"
              rows={3}
              maxLength={NOTE_LENGTH}
              bind={form.field('note')}
              message={`${String(note.length)} of ${String(NOTE_LENGTH)}`}
            />
            <DateInput
              label="Send it on"
              format="MM/DD/YYYY"
              iconLeftName="calendar-day"
              min={today}
              id="gift-on"
              bind={form.field('on')}
            />
            <Message color="warning" mt="4">
              This is a demo. The card buys nothing real, and the checkout takes
              test cards only.
            </Message>
            <FormSubmit
              // Busy until the next page takes over, so a second press can't send twice.
              isLoading={form.formState.isSubmitSuccessful}
              color="primary"
              size="medium"
              isFullwidth
            >
              <Icon name="bag-shopping" />
              <span>
                Add to bag
                {dollars !== null && ` · ${formatMoney(dollars * 100)}`}
              </span>
            </FormSubmit>
          </Form>
          <div className="gift-balance">
            <Balance />
          </div>
        </div>
      </Container>
    </Section>
  );
}
