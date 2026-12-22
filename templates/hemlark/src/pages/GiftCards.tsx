import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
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
  Radios,
  RadioCard,
  Section,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { formatMoney } from '../blocks/store-kit';
import { DisplayTitle } from '../composites/DisplayTitle';
import { focusOn } from '../composites/focus';
import { useSay } from '../composites/useSay';
import { PiecePicture } from '../composites/Pictures';
import { findPiece } from '../data/products';
import { SHOP, dayWords } from '../data/store';
import { isEmail } from '../forms';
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
  const [amount, setAmount] = useState('100');
  const [other, setOther] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const today = startOfToday();
  const [on, setOn] = useState<Date | null>(today);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [say, said] = useSay();
  const dollars = Number(amount === OTHER ? other : amount);
  const priced =
    Number.isInteger(dollars) && dollars >= LEAST && dollars <= MOST;
  const coat = findPiece('longmere-wool-coat');

  const wrong = (key: string) => ({
    id: `gift-${key}`,
    message: problems[key],
    messageColor: 'danger' as const,
    color: problems[key] ? ('danger' as const) : undefined,
    'aria-invalid': problems[key] ? true : undefined,
  });
  const add = (event: FormEvent) => {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (!priced)
      found.other = `Enter whole dollars, from $${String(LEAST)} to $${String(MOST)}.`;
    if (!name.trim()) found.name = 'Say who it is for.';
    if (!isEmail(email)) found.email = 'Enter an email like name@example.com.';
    if (!on || on < today) found.on = 'Pick today or a day after it.';
    setProblems(found);
    const first = Object.keys(found)[0];
    if (first || !on) {
      say(found[first]);
      focusOn(`gift-${first}`);
      return;
    }
    setAdding(true);
    const words = dayWords(on, { year: true });
    bag.add({
      id: `${GIFT_CARD}:${crypto.randomUUID()}`,
      productId: GIFT_CARD,
      name: 'Gift card',
      price: dollars * 100,
      details: [`For ${name.trim()}`, `By email, ${words}`],
      max: 1,
      data: {
        name: name.trim(),
        to: email.trim(),
        note: note.trim(),
        on: words,
      },
    });
    void navigate('/bag');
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
                  {priced ? formatMoney(dollars * 100) : '$'}
                </Strong>
              </Flex>
            </Block>
          </div>
          <form className="gift-form" noValidate onSubmit={add}>
            {said}
            <Radios
              name="gift-amount"
              label="Amount"
              value={amount}
              onChange={setAmount}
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
                {...wrong('other')}
                value={other}
                onChange={event => setOther(event.target.value)}
              />
            )}
            <Columns gap="3" mt="3" mb="0">
              <Column>
                <Input
                  label="Their name"
                  {...wrong('name')}
                  value={name}
                  onChange={event => setName(event.target.value)}
                />
              </Column>
              <Column>
                <Input
                  label="Their email"
                  type="email"
                  iconLeftName="envelope"
                  {...wrong('email')}
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                />
              </Column>
            </Columns>
            <TextArea
              label="A note"
              rows={3}
              maxLength={NOTE_LENGTH}
              value={note}
              onChange={event => setNote(event.target.value)}
              message={`${String(note.length)} of ${String(NOTE_LENGTH)}`}
            />
            <DateInput
              label="Send it on"
              format="MM/DD/YYYY"
              iconLeftName="calendar-day"
              min={today}
              {...wrong('on')}
              value={on}
              onChange={setOn}
            />
            <Message color="warning" mt="4">
              This is a demo. The card buys nothing real, and the checkout takes
              test cards only.
            </Message>
            <Button
              type="submit"
              color="primary"
              size="medium"
              isFullwidth
              isLoading={adding}
            >
              <Icon name="bag-shopping" />
              <span>
                Add to bag{priced && ` · ${formatMoney(dollars * 100)}`}
              </span>
            </Button>
          </form>
          <div className="gift-balance">
            <Balance />
          </div>
        </div>
      </Container>
    </Section>
  );
}
