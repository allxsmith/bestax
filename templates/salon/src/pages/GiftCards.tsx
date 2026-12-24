import {
  useId,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  Span,
  Strong,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Band, Heading, PageHead } from '../composites/Parts';
import { focusSoon } from '../composites/focusSoon';
import { isEmail, problemProps } from '../composites/check';
import { DAYS, TODAY, relativeDay, shortDay } from '../data/dates';
import { SALON } from '../data/salon';
import { addCard, salon, type GiftCard } from '../data/store';
import { SpaStones } from '../scenes/spa-stones';

const PICTURES = [
  { id: 'spa', name: 'Day', palette: 'sunlit' },
  { id: 'dusk', name: 'Dusk', palette: 'dusk' },
  { id: 'plain', name: 'Plain', palette: undefined },
] as const;
const MOST = 200;

const money = (amount: number) =>
  `$${amount.toFixed(Number.isInteger(amount) ? 0 : 2)}`;

type Field = 'amount' | 'to' | 'from' | 'email';

export function GiftCards() {
  const id = useId();
  const [picture, setPicture] = useState<string>('spa');
  const [choice, setChoice] = useState('75');
  const [other, setOther] = useState('');
  const [form, setForm] = useState({
    to: '',
    from: '',
    email: '',
    message: '',
    sendOn: TODAY,
  });
  const [showing, setShowing] = useState(false);
  const [made, setMade] = useState<GiftCard | null>(null);
  const amount = choice === 'other' ? Number(other) : Number(choice);
  const right = Number.isInteger(amount) && amount >= 25 && amount <= 500;

  const check = () => {
    const problems: Partial<Record<Field, string>> = {};
    if (!right) problems.amount = 'Enter whole dollars, from 25 to 500.';
    if (!form.to.trim()) problems.to = 'Say who it is for.';
    if (!form.from.trim()) problems.from = 'Say who it is from.';
    if (!isEmail(form.email))
      problems.email = 'Enter an email like name@mailbox.example.';
    return problems;
  };
  const problems = showing ? check() : {};
  const text = (field: 'to' | 'from' | 'email') => ({
    id: `${id}-${field}`,
    value: form[field],
    onChange: (event: { target: { value: string } }) =>
      setForm({ ...form, [field]: event.target.value }),
    ...problemProps(problems[field]),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = (Object.keys(check()) as Field[])[0];
    if (found) {
      setShowing(true);
      document.getElementById(`${id}-${found}`)?.focus();
      return;
    }
    // The button that made it goes with the form.
    focusSoon('card-ready');
    setMade(
      addCard({
        left: amount,
        to: form.to.trim(),
        from: form.from.trim(),
        picture,
        ...(form.message.trim() ? { message: form.message.trim() } : {}),
        sendOn: form.sendOn,
      })
    );
  };

  return (
    <Band>
      <PageHead
        title="Give someone an afternoon"
        lead="Good for anything here, hair or spa. It doesn't run out."
      />
      <Columns isDesktop gap="6">
        <Column>
          <Card
            picture={picture}
            amount={right ? money(amount) : '$ -'}
            to={form.to.trim()}
            from={form.from.trim()}
            message={form.message.trim()}
          />
          <Radios
            label="Picture"
            name={`${id}-picture`}
            value={picture}
            onChange={setPicture}
          >
            {PICTURES.map(each => (
              <RadioCard
                key={each.id}
                value={each.id}
                title={each.name}
                color="primary"
              />
            ))}
          </Radios>
        </Column>
        <Column>
          {made ? (
            <Made
              card={made}
              email={form.email}
              onAgain={() => {
                setMade(null);
                focusSoon(`${id}-to`);
                setShowing(false);
                setForm({ ...form, to: '', email: '', message: '' });
              }}
            />
          ) : (
            <Box>
              <form onSubmit={submit} noValidate aria-label="A gift card">
                <Paragraph textWeight="semibold" mb="2" id={`${id}-label`}>
                  Amount
                </Paragraph>
                <SegmentedControl
                  color="primary"
                  aria-labelledby={`${id}-label`}
                  aria-describedby={`${id}-amounts`}
                  value={choice}
                  onChange={setChoice}
                  hasAddons={false}
                  mb="3"
                >
                  {['45', '75', '110'].map(each => (
                    <SegmentedControl.Segment key={each} value={each}>
                      ${each}
                    </SegmentedControl.Segment>
                  ))}
                  <SegmentedControl.Segment value="other">
                    Other
                  </SegmentedControl.Segment>
                </SegmentedControl>
                {choice === 'other' && (
                  <Input
                    id={`${id}-amount`}
                    label="How much?"
                    inputMode="numeric"
                    iconLeftName="dollar-sign"
                    value={other}
                    onChange={event => setOther(event.target.value)}
                    {...problemProps(problems.amount, 'Whole dollars.')}
                  />
                )}
                <Paragraph
                  id={`${id}-amounts`}
                  textSize="7"
                  textColor="grey"
                  mb="5"
                >
                  $45 is a blowout. $110 is a warm stone massage. Other takes
                  $25 to $500.
                </Paragraph>
                <Columns isMultiline>
                  <Column sizeTablet="half">
                    <Input label="For" autoComplete="off" {...text('to')} />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      label="From"
                      autoComplete="given-name"
                      {...text('from')}
                    />
                  </Column>
                  <Column size="full">
                    <Input
                      label="Their email"
                      type="email"
                      iconLeftName="envelope"
                      autoComplete="off"
                      {...text('email')}
                    />
                  </Column>
                  <Column size="full">
                    <TextArea
                      id={`${id}-message`}
                      label="Message"
                      rows={3}
                      maxLength={MOST}
                      value={form.message}
                      onChange={event =>
                        setForm({ ...form, message: event.target.value })
                      }
                      message={`Optional. ${form.message.length} of ${MOST} characters.`}
                    />
                  </Column>
                  <Column size="full">
                    <Select
                      id={`${id}-send`}
                      label="Send it on"
                      isFullwidth
                      value={form.sendOn}
                      onChange={event =>
                        setForm({ ...form, sendOn: event.target.value })
                      }
                    >
                      {DAYS.map(day => (
                        <option key={day} value={day}>
                          {shortDay(day)}
                        </option>
                      ))}
                    </Select>
                  </Column>
                </Columns>
                <Button
                  type="submit"
                  color="primary"
                  size="medium"
                  isFullwidth
                  mb="3"
                >
                  <Icon name="gift" />
                  <span>
                    {right ? `Make the ${money(amount)} card` : 'Make the card'}
                  </span>
                </Button>
                <Paragraph textSize="7" textColor="grey">
                  This is a demo. Nothing is charged and no email is sent.
                </Paragraph>
              </form>
            </Box>
          )}
          <Balance />
        </Column>
      </Columns>
    </Band>
  );
}

/** The card as it will look, with its picture and what's written on it. */
function Card({
  picture,
  amount,
  to,
  from,
  message,
}: {
  picture: string;
  amount: string;
  to: string;
  from: string;
  message: string;
}) {
  const palette = PICTURES.find(each => each.id === picture)?.palette;
  return (
    <Box p="0" overflow="hidden" mb="5">
      {palette && (
        <div
          className="salon-picture"
          style={
            {
              '--salon-picture-height': '12rem',
              '--salon-picture-height-desktop': '15rem',
            } as CSSProperties
          }
        >
          <SpaStones fit="cover" palette={palette} still />
        </div>
      )}
      <Flex
        bgColor="primary"
        backgroundColorShade="20"
        textColor="white"
        justifyContent="space-between"
        alignItems="flex-end"
        gap="3"
        p="5"
      >
        <Block mb="0" overflow="hidden">
          <Title as="p" textSize="4" textColor="white" mb="1">
            {SALON.name}
          </Title>
          <Written>
            {to || from
              ? [to && `For ${to}`, from && `from ${from}`]
                  .filter(Boolean)
                  .join(', ')
              : 'A gift card'}
          </Written>
        </Block>
        <Title as="p" textSize="2" textColor="white" mb="0">
          {amount}
        </Title>
      </Flex>
      {message && (
        <Paragraph p="5" style={{ overflowWrap: 'anywhere' }}>
          "{message}"
        </Paragraph>
      )}
    </Box>
  );
}

/** A line of the card that a long name wraps in. */
const Written = ({ children }: { children: ReactNode }) => (
  <Span textSize="6" style={{ overflowWrap: 'anywhere' }}>
    {children}
  </Span>
);

function Made({
  card,
  email,
  onAgain,
}: {
  card: GiftCard;
  email: string;
  onAgain: () => void;
}) {
  return (
    <Box>
      <Title as="h2" textSize="4" mb="3" id="card-ready" tabIndex={-1}>
        {card.to}'s card is ready
      </Title>
      <Paragraph mb="4">
        {money(card.left)}, for {email.trim()}{' '}
        {card.sendOn && relativeDay(card.sendOn)}. The number is{' '}
        <Strong>{card.code}</Strong>, and it works below, to check what's left.
      </Paragraph>
      <Flex gap="3" flexWrap="wrap">
        <Button onClick={onAgain}>Make another</Button>
        <Button as={RouterLink} to="/book">
          Book a visit
        </Button>
      </Flex>
    </Box>
  );
}

function Balance() {
  const id = useId();
  const [code, setCode] = useState('');
  const [answer, setAnswer] = useState<{ ok: boolean; text: string }>();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const card = salon().cards.find(
      each => each.code === code.trim().toUpperCase()
    );
    setAnswer(
      card
        ? { ok: true, text: `$${card.left.toFixed(2)} is left on it.` }
        : {
            ok: false,
            text: 'We have no card with that number. It looks like RF-2204-7719.',
          }
    );
  };
  return (
    <Box>
      <Heading small>Already have one?</Heading>
      <form onSubmit={submit} noValidate aria-label="Check a card">
        <Input
          id={`${id}-code`}
          label="Card number"
          placeholder="RF-0000-0000"
          autoComplete="off"
          value={code}
          onChange={event => {
            setCode(event.target.value);
            setAnswer(undefined);
          }}
          message="Try the demo's own: RF-2204-7719."
        />
        <Button type="submit" mb="3">
          Check balance
        </Button>
        <Paragraph
          role="status"
          textColor={answer && !answer.ok ? 'danger' : undefined}
          colorShade={answer && !answer.ok ? 'on-scheme' : undefined}
        >
          {answer?.text}
        </Paragraph>
      </form>
    </Box>
  );
}
