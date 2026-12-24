/**
 * A donation form for a demo: how often and how much, who is giving, and a
 * card that takes test numbers only, in numbered sections beside a summary
 * of what the gift does and comes to. It takes no payment. The template gets
 * the gift in `onSubmit` and says thank you, with `GiftReceipt` if it likes.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Box,
  Button,
  Card,
  Checkbox,
  Column,
  Columns,
  DescriptionList,
  EmptyState,
  Flex,
  Icon,
  Input,
  ListItem,
  Media,
  Paragraph,
  RadioCard,
  Radios,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Tag,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../pale-tones';
import { BookingSection, isEmail, problemProps } from '../booking-form';
import { saveFile } from '../file-save';
import {
  TEST_CARDS,
  TestCardField,
  checkTestCard,
  lastFour,
  type CardValue,
} from '../test-card-field';
import {
  cardFee,
  formatCents,
  ordinal,
  parseAmount,
  receiptNumber,
  receiptRows,
  type Donation,
  type GiftAmount,
  type Often,
} from './gift';

export * from './gift';

/** The two test numbers this form has an answer for, worded for a gift. */
const CARDS = TEST_CARDS.filter(card => card.outcome !== 'check').map(card => ({
  ...card,
  label:
    card.outcome === 'approved'
      ? 'The gift goes through'
      : 'The card is declined',
}));

/** Says plainly that the form is a demo. `short` is the summary's own copy. */
export function DemoNotice({ short }: { short?: boolean }) {
  return (
    <Box
      hasShadow={false}
      bgColor="info"
      backgroundColorShade="soft"
      p={short ? '3' : '4'}
      mb={short ? '0' : '5'}
      textColor="info"
      colorShade="bold"
      textSize={short ? '7' : undefined}
    >
      <Flex gap="3">
        <Icon name="flask" />
        <div>
          <Strong textColor="inherit">Demo only. No payment is taken.</Strong>{' '}
          {short
            ? 'Nothing is charged.'
            : 'The card takes test numbers, and nothing you type here leaves your browser.'}
        </div>
      </Flex>
    </Box>
  );
}

export interface DonationFormProps {
  /** The amounts offered for a gift made once, and for a monthly one. */
  amounts: Record<Often, GiftAmount[]>;
  /** What a gift can go toward, as the Select's options. The first is picked. */
  toward: string[];
  /** The smallest gift taken, in whole dollars. */
  minimum?: number;
  /** The share of a gift the card costs, in percent, which a giver can add. */
  feePercent?: number;
  /** What the fee checkbox says the whole gift reaches, as "the trees". */
  reaches?: string;
  /**
   * What the picked gift does, in the summary, with its cents and how often.
   * Without it the summary says what the picked amount's card says, and
   * nothing for an amount the visitor typed.
   */
  does?: (gift: { cents: number; often: Often }) => ReactNode;
  /** The newsletter's checkbox. Left out, there is none. */
  newsletter?: string;
  /** The fine print under the give button. */
  note?: ReactNode;
  /** What sits under the summary, such as a campaign or other ways to give. */
  aside?: ReactNode;
  /** What starts a receipt's number, as the `RW` of `RW-26-04812`. */
  receiptPrefix?: string;
  /** What to start with, such as an amount picked on another page. */
  initial?: { often?: Often; dollars?: number; toward?: string };
  onSubmit: (donation: Donation) => void;
}

type Problem =
  | 'amount'
  | 'tributeName'
  | 'tributeEmail'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'card-number'
  | 'card-expiry'
  | 'card-code';

/** The fields in the order they come on the page. */
const ORDER: Problem[] = [
  'amount',
  'tributeName',
  'tributeEmail',
  'firstName',
  'lastName',
  'email',
  'card-number',
  'card-expiry',
  'card-code',
];

type Problems = Partial<Record<Problem, string>>;

/** A demo's card starts filled in, with the number that goes through. */
const demoCard = (): CardValue => ({
  number: CARDS[0].number,
  expiry: `12 / ${String(new Date().getFullYear() + 4).slice(-2)}`,
  code: '000',
});

export function DonationForm({
  amounts,
  toward,
  minimum = 1,
  feePercent = 3,
  reaches = 'the work',
  does,
  newsletter,
  note,
  aside,
  receiptPrefix = 'GIFT',
  initial,
  onSubmit,
}: DonationFormProps) {
  const id = useId();
  const [often, setOften] = useState<Often>(initial?.often ?? 'month');
  // An amount handed in that isn't one of those offered is typed for them.
  const offered = (when: Often, dollars?: number) =>
    amounts[when].some(tier => tier.dollars === dollars);
  const [picked, setPicked] = useState<number | null>(() =>
    initial?.dollars && offered(often, initial.dollars) ? initial.dollars : null
  );
  const [other, setOther] = useState(() =>
    initial?.dollars && !offered(often, initial.dollars)
      ? String(initial.dollars)
      : ''
  );
  const [cause, setCause] = useState(
    initial?.toward && toward.includes(initial.toward)
      ? initial.toward
      : (toward[0] ?? '')
  );
  const [giver, setGiver] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });
  const [hasTribute, setHasTribute] = useState(false);
  const [kind, setKind] = useState<'honor' | 'memory'>('honor');
  const [tribute, setTribute] = useState({ tributeName: '', tributeEmail: '' });
  const [letter, setLetter] = useState(false);
  const [coversFee, setCoversFee] = useState(false);
  const [card, setCard] = useState(demoCard);
  const [problems, setProblems] = useState<Problems>({});

  const tier = amounts[often].find(one => one.dollars === picked);
  const typed = other.trim() ? parseAmount(other) : null;
  const enough = typed !== null && typed >= minimum * 100;
  const gift = tier ? tier.dollars * 100 : enough ? typed : 0;
  const cost = cardFee(gift, feePercent);
  const fee = coversFee ? cost : 0;
  const total = gift + fee;
  const monthly = often === 'month';
  const chosen = Boolean(tier || other.trim());

  // The box of problems takes focus once it's drawn, each time a send finds
  // any, so a screen reader hears what's wrong and a keyboard is beside the
  // links to each field.
  const foundRef = useRef(false);
  useEffect(() => {
    if (!foundRef.current) return;
    foundRef.current = false;
    document.getElementById(`${id}-problems`)?.focus();
  }, [problems, id]);

  const clear = (...keys: Problem[]) =>
    setProblems(current => {
      const next = { ...current };
      for (const key of keys) delete next[key];
      return next;
    });
  const field = (key: Problem) => problemProps(`${id}-${key}`, problems[key]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found: Problems = {};
    if (!gift)
      found.amount =
        typed !== null
          ? `The smallest gift we can take is ${formatCents(minimum * 100, true)}`
          : 'Enter an amount in dollars, such as 25';
    if (hasTribute) {
      if (!tribute.tributeName.trim())
        found.tributeName = 'Enter the name to put on the card';
      if (!isEmail(tribute.tributeEmail))
        found.tributeEmail = 'Enter the email address the card goes to';
    }
    if (!giver.firstName.trim()) found.firstName = 'Enter your first name';
    if (!giver.lastName.trim()) found.lastName = 'Enter your last name';
    if (!isEmail(giver.email)) found.email = 'Enter an email for your receipt';
    const checked = checkTestCard(card, CARDS);
    if (checked.problems.number) found['card-number'] = checked.problems.number;
    if (checked.problems.expiry) found['card-expiry'] = checked.problems.expiry;
    if (checked.problems.code) found['card-code'] = checked.problems.code;
    if (checked.card?.outcome === 'declined')
      found['card-number'] =
        'This card was declined, so nothing was given. Try another number.';
    if (Object.keys(found).length) {
      foundRef.current = true;
      setProblems(found);
      return;
    }
    setProblems({});
    const date = new Date();
    onSubmit({
      receipt: receiptNumber(receiptPrefix, date),
      often,
      gift,
      fee,
      total,
      toward: cause,
      tribute: hasTribute
        ? {
            kind,
            name: tribute.tributeName.trim(),
            email: tribute.tributeEmail.trim(),
          }
        : null,
      firstName: giver.firstName.trim(),
      lastName: giver.lastName.trim(),
      email: giver.email.trim(),
      newsletter: letter,
      cardEnding: lastFour(card.number),
      date,
    });
  };

  const listed = ORDER.filter(key => problems[key]);
  const detailsDone =
    Boolean(giver.firstName.trim() && giver.lastName.trim()) &&
    isEmail(giver.email);
  const today = new Date().getDate();
  const what = gift
    ? does
      ? does({ cents: gift, often })
      : tier?.does
    : undefined;

  return (
    <form onSubmit={submit} noValidate aria-label="Give">
      <Columns isDesktop gap="5">
        <Column>
          <DemoNotice />
          {listed.length > 0 && (
            <Box
              id={`${id}-problems`}
              tabIndex={-1}
              role="group"
              aria-labelledby={`${id}-problems-title`}
              hasShadow={false}
              bgColor="danger"
              backgroundColorShade="soft"
              textColor="danger"
              colorShade="bold"
              p="4"
              mb="5"
            >
              <Flex gap="3">
                <Icon name="circle-exclamation" />
                <div>
                  <Paragraph id={`${id}-problems-title`} textWeight="semibold">
                    {listed.length === 1
                      ? 'One thing needs a look before you give'
                      : `${listed.length} things need a look before you give`}
                  </Paragraph>
                  <UnorderedList mt="2">
                    {listed.map(key => (
                      <ListItem key={key}>
                        <a
                          href={`#${id}-${key}`}
                          onClick={event => {
                            // Focus alone: a template may route on the hash.
                            event.preventDefault();
                            document.getElementById(`${id}-${key}`)?.focus();
                          }}
                        >
                          <Span
                            textColor="danger"
                            colorShade="bold"
                            textTransform="underlined"
                          >
                            {problems[key]}
                          </Span>
                        </a>
                      </ListItem>
                    ))}
                  </UnorderedList>
                </div>
              </Flex>
            </Box>
          )}

          <BookingSection n={1} title="Your gift" done={gift > 0}>
            <SegmentedControl
              aria-label="How often"
              color="primary"
              value={often}
              onChange={value => {
                const next = value as Often;
                setOften(next);
                // Each list has its own amounts, so one the other list
                // lacks is no longer picked.
                if (picked !== null && !offered(next, picked)) setPicked(null);
              }}
            >
              <SegmentedControl.Segment value="once" flexGrow="1">
                <Icon name="hand-holding-heart" />
                <span>Once</span>
              </SegmentedControl.Segment>
              <SegmentedControl.Segment value="month" flexGrow="1">
                <Icon name="rotate" />
                <span>Monthly</span>
              </SegmentedControl.Segment>
            </SegmentedControl>
            <Block mt="4" mb="4">
              <Radios
                name={`${id}-tier`}
                value={picked === null ? '' : String(picked)}
                onChange={value => {
                  setPicked(Number(value));
                  setOther('');
                  clear('amount');
                }}
                label="Amount"
                labelProps={{ className: 'is-sr-only' }}
              >
                <Columns isMultiline gap="3">
                  {amounts[often].map(one => (
                    <Column key={one.dollars} sizeTablet="half" display="flex">
                      <RadioCard
                        value={String(one.dollars)}
                        color="primary"
                        flexGrow="1"
                        title={
                          <Span
                            display="flex"
                            flexWrap="wrap"
                            alignItems="center"
                            justifyContent="space-between"
                            columnGap="2"
                          >
                            <span>
                              <Span textSize="4" textWeight="bold">
                                {formatCents(one.dollars * 100, true)}
                              </Span>
                              {monthly && (
                                <Span textSize="6" textColor="grey">
                                  {' '}
                                  / month
                                </Span>
                              )}
                            </span>
                            {one.popular && (
                              <Tag color="primary" isRounded>
                                Most given
                              </Tag>
                            )}
                          </Span>
                        }
                        description={
                          <Span display="flex" gap="1">
                            {one.icon && (
                              <Icon
                                name={one.icon}
                                textColor="success"
                                colorShade="on-scheme"
                              />
                            )}
                            <span>{one.does}</span>
                          </Span>
                        }
                      />
                    </Column>
                  ))}
                </Columns>
              </Radios>
            </Block>
            <Columns isMultiline gap="4">
              <Column sizeTablet="half">
                <Input
                  label="Or another amount"
                  iconLeftName="dollar-sign"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Any amount"
                  value={other}
                  onChange={event => {
                    setOther(event.target.value);
                    if (event.target.value.trim()) setPicked(null);
                    clear('amount');
                  }}
                  {...field('amount')}
                />
              </Column>
              <Column sizeTablet="half">
                <Select
                  label="Put it toward"
                  isExpanded
                  isFullwidth
                  value={cause}
                  onChange={event => setCause(event.target.value)}
                >
                  {toward.map(option => (
                    <option key={option}>{option}</option>
                  ))}
                </Select>
              </Column>
              <Column size="full">
                <Checkbox
                  checked={hasTribute}
                  onChange={event => {
                    setHasTribute(event.target.checked);
                    clear('tributeName', 'tributeEmail');
                  }}
                >
                  {' '}
                  Give in honor or memory of someone, and we'll send a card
                </Checkbox>
              </Column>
              {hasTribute && (
                <>
                  <Column size="full">
                    <SegmentedControl
                      aria-label="What the card says"
                      color="primary"
                      value={kind}
                      onChange={value => setKind(value as 'honor' | 'memory')}
                    >
                      <SegmentedControl.Segment value="honor">
                        In honor of
                      </SegmentedControl.Segment>
                      <SegmentedControl.Segment value="memory">
                        In memory of
                      </SegmentedControl.Segment>
                    </SegmentedControl>
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      label="Their name"
                      iconLeftName="user"
                      autoComplete="off"
                      required
                      value={tribute.tributeName}
                      onChange={event => {
                        const tributeName = event.target.value;
                        setTribute(now => ({ ...now, tributeName }));
                        clear('tributeName');
                      }}
                      {...field('tributeName')}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      label="Email the card to"
                      type="email"
                      iconLeftName="envelope"
                      autoComplete="off"
                      required
                      value={tribute.tributeEmail}
                      onChange={event => {
                        const tributeEmail = event.target.value;
                        setTribute(now => ({ ...now, tributeEmail }));
                        clear('tributeEmail');
                      }}
                      {...field('tributeEmail')}
                    />
                  </Column>
                </>
              )}
            </Columns>
          </BookingSection>

          <BookingSection n={2} title="Your details" done={detailsDone}>
            <Paragraph textColor="grey" mb="4">
              For your receipt.
            </Paragraph>
            <Columns isMultiline gap="4">
              {(
                [
                  ['firstName', 'First name', 'given-name'],
                  ['lastName', 'Last name', 'family-name'],
                ] as const
              ).map(([key, label, autoComplete]) => (
                <Column key={key} sizeTablet="half">
                  <Input
                    label={label}
                    iconLeftName="user"
                    autoComplete={autoComplete}
                    required
                    value={giver[key]}
                    onChange={event => {
                      const { value } = event.target;
                      setGiver(now => ({ ...now, [key]: value }));
                      clear(key);
                    }}
                    {...field(key)}
                  />
                </Column>
              ))}
              <Column size="full">
                <Input
                  label="Email"
                  type="email"
                  iconLeftName="envelope"
                  autoComplete="email"
                  required
                  value={giver.email}
                  onChange={event => {
                    const { value } = event.target;
                    setGiver(now => ({ ...now, email: value }));
                    clear('email');
                  }}
                  {...field('email')}
                />
              </Column>
              {newsletter && (
                <Column size="full">
                  <Checkbox
                    checked={letter}
                    onChange={event => setLetter(event.target.checked)}
                  >
                    {' '}
                    {newsletter}
                  </Checkbox>
                </Column>
              )}
            </Columns>
          </BookingSection>

          <BookingSection
            n={3}
            title="Payment"
            done={
              // A declined card checks out as a card, but pays for nothing.
              checkTestCard(card, CARDS).card?.outcome === 'approved'
            }
          >
            <Flex
              flexWrap="wrap"
              alignItems="center"
              justifyContent="space-between"
              gap="2"
              mb="4"
            >
              <Paragraph textColor="grey">
                A demo: the fields start with test values, and no card is
                charged.
              </Paragraph>
              <PaleTag color="info" isRounded>
                <Icon name="flask" />
                <span>Test values</span>
              </PaleTag>
            </Flex>
            <TestCardField
              id={`${id}-card`}
              value={card}
              onChange={next => {
                setCard(next);
                // Only the field that changed: the others are still wrong.
                if (next.number !== card.number) clear('card-number');
                if (next.expiry !== card.expiry) clear('card-expiry');
                if (next.code !== card.code) clear('card-code');
              }}
              problems={{
                number: problems['card-number'],
                expiry: problems['card-expiry'],
                code: problems['card-code'],
              }}
              cards={CARDS}
              notice={false}
            />
            {feePercent > 0 && (
              <Block mt="4">
                <Checkbox
                  checked={coversFee}
                  onChange={event => setCoversFee(event.target.checked)}
                >
                  {' '}
                  Add{' '}
                  {gift
                    ? `${formatCents(cost)}${monthly ? ' a month' : ''}`
                    : `${feePercent}%`}{' '}
                  to cover the card fee, so all of my gift reaches {reaches}
                </Checkbox>
              </Block>
            )}
          </BookingSection>
        </Column>

        <Column sizeDesktop="4">
          <Card mb="5">
            <Card.Content>
              <Title as="h2" textSize="5" textWeight="semibold" mb="2">
                {monthly ? 'Your monthly gift' : 'Your gift'}
              </Title>
              {gift ? (
                <>
                  <Title as="p" textSize="2" mb="4">
                    {formatCents(total)}
                    {monthly && (
                      <Span textSize="6" textWeight="normal" textColor="grey">
                        {' '}
                        / month
                      </Span>
                    )}
                  </Title>
                  {what && (
                    <Box
                      hasShadow={false}
                      bgColor="success"
                      backgroundColorShade="soft"
                      textColor="success"
                      colorShade="bold"
                      p="3"
                      mb="4"
                    >
                      <Media>
                        <Media.Left>
                          <Icon name={tier?.icon ?? 'heart'} />
                        </Media.Left>
                        <Media.Content>{what}</Media.Content>
                      </Media>
                    </Box>
                  )}
                  <DescriptionList orientationMobile="horizontal">
                    <DescriptionList.Item
                      label="Gift"
                      value={formatCents(gift)}
                    />
                    {fee > 0 && (
                      <DescriptionList.Item
                        label="Card fee"
                        value={formatCents(fee)}
                      />
                    )}
                    <DescriptionList.Item label="Toward" value={cause} />
                    {hasTribute && tribute.tributeName.trim() && (
                      <DescriptionList.Item
                        label={
                          kind === 'honor' ? 'In honor of' : 'In memory of'
                        }
                        value={tribute.tributeName.trim()}
                      />
                    )}
                    {monthly && (
                      <DescriptionList.Item
                        label="Given"
                        value={`Today, then every month on the ${ordinal(today)}${today > 28 ? ' or its last day' : ''}`}
                      />
                    )}
                  </DescriptionList>
                </>
              ) : (
                <EmptyState
                  size="small"
                  icon={<Icon name="hand-holding-heart" />}
                  title="Pick an amount"
                  description="What it does and what it comes to show here."
                />
              )}
              <Button
                type="submit"
                color="primary"
                size="medium"
                isFullwidth
                mt="4"
                disabled={!chosen}
              >
                <Icon name="heart" />
                <span>
                  Give{gift ? ` ${formatCents(total)}` : ''}
                  {monthly ? ' monthly' : ''}
                </span>
              </Button>
              {note && (
                <Paragraph
                  textSize="7"
                  textColor="grey"
                  textAlign="centered"
                  mt="3"
                >
                  {note}
                </Paragraph>
              )}
              <Block mt="4">
                <DemoNotice short />
              </Block>
            </Card.Content>
          </Card>
          {aside}
        </Column>
      </Columns>
    </form>
  );
}

/** A gift's receipt, for the page that says thank you, with a copy to save. */
export function GiftReceipt({
  donation,
  organization,
  taxId,
}: {
  donation: Donation;
  /** Who the gift went to, at the head of the saved copy. */
  organization: string;
  /** The line a tax return needs, such as `EIN 00-0000000`. */
  taxId?: string;
}) {
  const rows = receiptRows(donation, taxId);
  return (
    <Card fullHeight>
      <Card.Content>
        <Title as="h2" textSize="5" textWeight="semibold" mb="4">
          Your receipt
        </Title>
        <DescriptionList hasDividers orientationMobile="horizontal">
          {rows.map(([label, value]) => (
            <DescriptionList.Item key={label} label={label} value={value} />
          ))}
        </DescriptionList>
        <Button
          isFullwidth
          mt="5"
          onClick={() =>
            saveFile(
              `${donation.receipt}.txt`,
              [
                `${organization}: a demo receipt. No payment was taken.`,
                '',
                ...rows.map(([label, value]) => `${label}: ${value}`),
                `Given by: ${donation.firstName} ${donation.lastName}`,
                '',
              ].join('\n'),
              'text/plain'
            )
          }
        >
          <Icon name="download" />
          <span>Download the receipt</span>
        </Button>
      </Card.Content>
    </Card>
  );
}
