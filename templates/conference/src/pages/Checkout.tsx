import { useRef, useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Checkbox,
  CheckboxCard,
  Checkboxes,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  IconText,
  Input,
  Link,
  ListItem,
  Message,
  Numberinput,
  Paragraph,
  Span,
  Steps,
  Strong,
  Switch,
  TextArea,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Band, SoftTag } from '../blocks/marketing-kit';
import {
  EMPTY_CARD,
  TestCardField,
  checkTestCard,
  lastFour,
  type CardProblems,
  type CardValue,
} from '../blocks/test-card-field';
import { Numbered } from '../composites/Numbered';
import { OrderSummary } from '../composites/OrderSummary';
import { PageHead } from '../composites/PageHead';
import { DISCOUNT, TIERS, WORKSHOPS, clashOf, money } from '../content';
import { saveOrder, totals } from '../order';

export const CHECKOUT_STEPS = ['Tickets', 'Attendees', 'Payment', 'Done'].map(
  label => ({ label })
);

const DIETS = ['Vegetarian', 'Vegan', 'Gluten-free', 'Halal'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Problems {
  tickets?: string;
  name?: string;
  email?: string;
  guest?: string;
  conduct?: string;
  card: CardProblems;
}

/** Each problem with the id of the field it's about, for the summary's links. */
const listed = (problems: Problems): Array<[id: string, text: string]> =>
  (
    [
      ['ticket-early', problems.tickets],
      ['attendee-name', problems.name],
      ['attendee-email', problems.email],
      ['guest-email', problems.guest],
      ['card-number', problems.card.number],
      ['card-expiry', problems.card.expiry],
      ['card-code', problems.card.code],
      ['conduct', problems.conduct],
    ] as Array<[string, string | undefined]>
  ).filter((each): each is [string, string] => Boolean(each[1]));

export function Checkout() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const askedTicket = params.get('ticket');
  const askedWorkshop = params.get('workshop');
  const [tickets, setTickets] = useState<Record<string, number>>(() => ({
    early: askedTicket === 'team' ? 0 : askedWorkshop ? 0 : 1,
    standard: 0,
    team: askedTicket === 'team' ? 1 : 0,
  }));
  const [workshops, setWorkshops] = useState<string[]>(() =>
    WORKSHOPS.some(w => w.id === askedWorkshop && w.left > 0)
      ? [askedWorkshop as string]
      : []
  );
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState('');
  const [codeNote, setCodeNote] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [badge, setBadge] = useState('');
  const [company, setCompany] = useState('');
  const [diets, setDiets] = useState<string[]>([]);
  const [needs, setNeeds] = useState('');
  const [ownDetails, setOwnDetails] = useState(true);
  const [guest, setGuest] = useState('');
  const [card, setCard] = useState<CardValue>(EMPTY_CARD);
  const [invoice, setInvoice] = useState(false);
  const [conduct, setConduct] = useState(false);
  const [problems, setProblems] = useState<Problems>({ card: {} });
  const [outcome, setOutcome] = useState<'declined' | 'check' | null>(null);
  const [tries, setTries] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);

  const order = { tickets, workshops, code: applied };
  const { seats, workshopPrice, total } = totals(order);
  const found = listed(problems);
  const empty = seats === 0 && workshops.length === 0;
  const step = empty ? 0 : name.trim() && EMAIL.test(email.trim()) ? 2 : 1;
  // Two people can take a workshop each at one time, and one person can't.
  const alone = seats <= 1;

  const applyCode = () => {
    const typed = code.trim().toUpperCase();
    if (typed === DISCOUNT.code) {
      setApplied(typed);
      setCodeNote('');
    } else {
      setApplied('');
      setCodeNote(typed ? 'That code isn’t one we know' : 'Enter a code first');
    }
  };

  const finish = () => {
    saveOrder({
      id: 'GP27-4821',
      tickets,
      workshops,
      code: applied,
      name: name.trim(),
      email: email.trim(),
      guest: seats > 1 && ownDetails ? guest.trim() : undefined,
      card: lastFour(card.number),
    });
    void navigate('/tickets/confirmed');
  };

  /**
   * Checks the whole form and pays. `confirmed` is the buyer's answer to the
   * bank's check, which is asked again of the form as it now stands.
   */
  const pay = (confirmed: boolean) => {
    setOutcome(null);
    setTries(tries + 1);
    const checked = checkTestCard(card);
    const next: Problems = {
      tickets: empty
        ? 'Add at least one ticket or workshop'
        : alone && workshops.some(id => clashOf(id, workshops))
          ? 'Two of your workshops run at the same time, so keep one, or add a ticket for someone else'
          : undefined,
      name: name.trim()
        ? undefined
        : 'Enter the name for your badge and receipt',
      email: EMAIL.test(email.trim())
        ? undefined
        : email.includes('@')
          ? 'Add the part after the @, like maya@larchway.example'
          : 'Enter your email address, like maya@larchway.example',
      guest:
        seats > 1 && ownDetails && !EMAIL.test(guest.trim())
          ? 'Enter the email we should send the link to'
          : undefined,
      conduct: conduct
        ? undefined
        : 'Please agree to the code of conduct: everyone who comes does',
      card: checked.problems,
    };
    setProblems(next);
    if (listed(next).length) {
      // The summary takes the focus, so a screen reader starts at what to fix.
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    const result = checked.card?.outcome ?? 'declined';
    if (result === 'approved' || (result === 'check' && confirmed)) finish();
    else setOutcome(result);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    pay(false);
  };

  const invalid = (text?: string) => ({
    message: text,
    messageColor: text ? ('danger' as const) : undefined,
    color: text ? ('danger' as const) : undefined,
    'aria-invalid': text ? true : undefined,
  });

  return (
    <>
      <PageHead
        crumbs={[['Tickets', '/tickets'], ['Checkout']]}
        title="Checkout"
      >
        <Block mt="5" mb="0">
          <Steps value={step} items={CHECKOUT_STEPS} size="small" />
        </Block>
      </PageHead>
      <Band>
        <form noValidate onSubmit={submit}>
          <Columns isDesktop gap="6">
            <Column>
              {found.length > 0 && (
                <div ref={summaryRef} tabIndex={-1} role="alert">
                  <Message
                    color="danger"
                    mb="5"
                    title={
                      found.length === 1
                        ? 'One thing to fix before you pay'
                        : `${found.length} things to fix before you pay`
                    }
                  >
                    <UnorderedList>
                      {found.map(([id, text]) => (
                        <ListItem key={id}>
                          <Link href={`#${id}`} textColor="inherit">
                            <Span textTransform="underlined">{text}</Span>
                          </Link>
                        </ListItem>
                      ))}
                    </UnorderedList>
                  </Message>
                </div>
              )}

              <Numbered
                number={1}
                title="Tickets"
                text="Early bird until January 31."
              >
                {TIERS.map((tier, index) => (
                  <Block key={tier.id} mb="0">
                    {index > 0 && <Divider my="3" />}
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      gap="4"
                    >
                      <Block mb="0">
                        <Strong display="block">{tier.name}</Strong>
                        <Span textSize="7">
                          {tier.soon
                            ? tier.note
                            : `${money(tier.price)} ${tier.unit}${tier.left ? ` · ${tier.left[0]} left` : ''}`}
                        </Span>
                      </Block>
                      <Numberinput
                        id={`ticket-${tier.id}`}
                        aria-label={`${tier.name} tickets`}
                        min={0}
                        max={tier.left ? Math.min(10, tier.left[0]) : 10}
                        compact
                        disabled={tier.soon}
                        value={tickets[tier.id] ?? 0}
                        onChange={count =>
                          setTickets(all => ({
                            ...all,
                            [tier.id]: Math.round(count),
                          }))
                        }
                      />
                    </Flex>
                  </Block>
                ))}
                {problems.tickets && (
                  <Paragraph
                    textColor="danger"
                    colorShade="on-scheme"
                    textSize="7"
                    mt="2"
                  >
                    {problems.tickets}
                  </Paragraph>
                )}
                <Divider my="4" />
                <Checkboxes
                  label="Add a workshop"
                  value={workshops}
                  onChange={setWorkshops}
                >
                  <Columns isMultiline flexGrow="1">
                    {WORKSHOPS.map(workshop => {
                      // One already picked stays free to be taken off.
                      const clash =
                        alone && !workshops.includes(workshop.id)
                          ? clashOf(workshop.id, workshops)
                          : undefined;
                      return (
                        <Column key={workshop.id} sizeTablet="half">
                          <CheckboxCard
                            value={workshop.id}
                            color="primary"
                            disabled={workshop.left === 0 || Boolean(clash)}
                            title={workshop.title}
                            description={
                              workshop.left === 0
                                ? `${workshop.starts} · sold out`
                                : clash
                                  ? `${workshop.starts} · same time as ${clash.title}`
                                  : `${workshop.starts} · ${workshop.left} seats left · ${money(workshopPrice)}`
                            }
                          />
                        </Column>
                      );
                    })}
                  </Columns>
                </Checkboxes>
              </Numbered>

              <Numbered
                number={2}
                title="Attendees"
                text="Badges are printed from these. Each person gets their own ticket by email."
              >
                <Flex alignItems="center" gap="2" mb="3">
                  <Avatar name={name || 'You'} size={24} />
                  <Strong>Ticket 1 · you</Strong>
                </Flex>
                <Columns isMultiline>
                  <Column sizeTablet="half">
                    <Input
                      id="attendee-name"
                      label="Full name"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={event => setName(event.target.value)}
                      {...invalid(problems.name)}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      id="attendee-email"
                      type="email"
                      label="Email"
                      iconLeftName="envelope"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={event => setEmail(event.target.value)}
                      {...invalid(problems.email)}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      label="Name on your badge"
                      message="Up to 20 letters"
                      maxLength={20}
                      value={badge}
                      onChange={event => setBadge(event.target.value)}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      label="Company (optional)"
                      autoComplete="organization"
                      value={company}
                      onChange={event => setCompany(event.target.value)}
                    />
                  </Column>
                </Columns>
                <Checkboxes label="Food" value={diets} onChange={setDiets}>
                  {DIETS.map(diet => (
                    <Checkbox key={diet} value={diet}>
                      {' '}
                      {diet}
                    </Checkbox>
                  ))}
                </Checkboxes>
                <TextArea
                  label="Anything that would make the day easier? (optional)"
                  message="Access needs, a quiet space, a seat near the front. Only the access team reads this."
                  rows={2}
                  placeholder="Tell us here"
                  value={needs}
                  onChange={event => setNeeds(event.target.value)}
                />
                {seats > 1 && (
                  <Box
                    bgColor="scheme-main-bis"
                    shadow="shadowless"
                    mt="4"
                    mb="0"
                  >
                    <Flex alignItems="center" gap="2" mb="3">
                      <Avatar
                        name="Ticket Two"
                        initials="2"
                        size={24}
                        color="info"
                      />
                      <Strong>
                        {seats === 2 ? 'Ticket 2' : `Tickets 2 to ${seats}`}
                      </Strong>
                    </Flex>
                    <Switch
                      color="primary"
                      checked={ownDetails}
                      onChange={event => setOwnDetails(event.target.checked)}
                    >
                      Let them fill in their own details
                    </Switch>
                    <Paragraph textSize="7" textColor="grey" mb="4">
                      {ownDetails
                        ? seats === 2
                          ? 'We email them a link to fill in their own details.'
                          : `We email one person a link where all ${seats - 1} can add their details.`
                        : 'You can add their names from the link in your confirmation email.'}
                    </Paragraph>
                    {ownDetails && (
                      <Input
                        id="guest-email"
                        type="email"
                        label={
                          seats === 2 ? 'Their email' : 'Who gets the link'
                        }
                        iconLeftName="envelope"
                        value={guest}
                        onChange={event => setGuest(event.target.value)}
                        {...invalid(problems.guest)}
                      />
                    )}
                  </Box>
                )}
              </Numbered>

              <Numbered number={3} title="Payment">
                <TestCardField
                  id="card"
                  value={card}
                  onChange={setCard}
                  problems={problems.card}
                />
                <Block mt="4">
                  <Switch
                    color="primary"
                    checked={invoice}
                    onChange={event => setInvoice(event.target.checked)}
                  >
                    I need an invoice
                  </Switch>
                  <Paragraph textSize="7" textColor="grey">
                    {invoice
                      ? 'We’ll ask for a company name, address and tax ID in your confirmation email.'
                      : 'Add a company name, address and tax ID to the receipt.'}
                  </Paragraph>
                </Block>
                <Divider my="4" />
                <Checkbox
                  id="conduct"
                  checked={conduct}
                  aria-invalid={problems.conduct ? true : undefined}
                  aria-describedby={
                    problems.conduct ? 'conduct-problem' : undefined
                  }
                  onChange={event => setConduct(event.target.checked)}
                >
                  {' '}
                  I’ve read the{' '}
                  <Link as={RouterLink} to="/conduct" target="_blank">
                    code of conduct (opens in a new tab)
                  </Link>{' '}
                  and will follow it.
                </Checkbox>
                {problems.conduct && (
                  <Paragraph
                    id="conduct-problem"
                    textColor="danger"
                    colorShade="on-scheme"
                    textSize="7"
                    mt="1"
                  >
                    {problems.conduct}
                  </Paragraph>
                )}
                {outcome && (
                  <Message
                    // New each time, so a second refusal is read out too.
                    key={tries}
                    color={outcome === 'declined' ? 'danger' : 'warning'}
                    title={
                      outcome === 'declined'
                        ? 'The card was declined'
                        : 'Your bank wants to check it’s you'
                    }
                    mt="5"
                    mb="0"
                    role="alert"
                  >
                    {outcome === 'declined' ? (
                      'This test number stands for a card its issuer turns down. Nothing was charged. Try the number that goes through.'
                    ) : (
                      <>
                        <Paragraph mb="3">
                          This test number stands for a card whose bank asks for
                          a fresh check. A real checkout would hand you to your
                          bank here.
                        </Paragraph>
                        <Button
                          type="button"
                          color="warning"
                          onClick={() => pay(true)}
                        >
                          I’ve confirmed it’s me
                        </Button>
                      </>
                    )}
                  </Message>
                )}
                <Flex
                  flexWrap="wrap"
                  alignItems="center"
                  justifyContent="space-between"
                  gap="3"
                  mt="5"
                >
                  <Button type="submit" color="primary" size="medium">
                    <Icon name="lock" />
                    <span>Pay {money(total)}</span>
                  </Button>
                  <IconText
                    display="inline-flex"
                    flexWrap="nowrap"
                    textSize="7"
                    textColor="grey"
                    gap="1"
                    iconProps={{ name: 'shield-halved' }}
                  >
                    Demo only: nothing is charged
                  </IconText>
                </Flex>
              </Numbered>
            </Column>
            <Column size="4">
              <OrderSummary order={order}>
                <Flex alignItems="flex-end" gap="2">
                  <Block mb="0" flexGrow="1">
                    <Input
                      label="Discount code"
                      placeholder={DISCOUNT.code}
                      value={code}
                      onChange={event => setCode(event.target.value)}
                      onKeyDown={event => {
                        if (event.key !== 'Enter') return;
                        event.preventDefault();
                        applyCode();
                      }}
                    />
                  </Block>
                  <Button type="button" onClick={applyCode}>
                    Apply
                  </Button>
                </Flex>
                <Paragraph textSize="7" mt="2" role="status">
                  {applied ? (
                    <>
                      <SoftTag color="success" icon="tag">
                        {applied}
                      </SoftTag>{' '}
                      {DISCOUNT.label}
                    </>
                  ) : (
                    codeNote ||
                    `Try ${DISCOUNT.code}, for people who came last year.`
                  )}
                </Paragraph>
              </OrderSummary>
            </Column>
          </Columns>
        </form>
      </Band>
    </>
  );
}
