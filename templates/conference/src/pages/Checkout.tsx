import { useEffect, useRef, useState } from 'react';
import { useWatch, type FieldErrors } from 'react-hook-form';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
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
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Band, SoftTag } from '../blocks/marketing-kit';
import {
  EMPTY_CARD,
  TestCardField,
  checkTestCard,
  lastFour,
} from '../blocks/test-card-field';
import { Numbered } from '../composites/Numbered';
import { OrderSummary } from '../composites/OrderSummary';
import { PageHead } from '../composites/PageHead';
import { useListed } from '../composites/useListed';
import { DISCOUNT, TIERS, WORKSHOPS, clashOf, money } from '../content';
import { saveOrder, totals } from '../order';

export const CHECKOUT_STEPS = ['Tickets', 'Attendees', 'Payment', 'Done'].map(
  label => ({ label })
);

const DIETS = ['Vegetarian', 'Vegan', 'Gluten-free', 'Halal'];

/** What the form has to hold before it pays, with what to say when it doesn't. */
const schema = z
  .object({
    tickets: z.record(z.string(), z.number()),
    workshops: z.array(z.string()),
    name: z.string().trim().min(1, 'Enter the name for your badge and receipt'),
    // Trimmed first, since a phone can fill in an address with a space after it.
    email: z
      .string()
      .trim()
      .pipe(
        z.email({
          error: ({ input }) =>
            String(input).includes('@')
              ? 'Add the part after the @, like maya@larchway.example'
              : 'Enter your email address, like maya@larchway.example',
        })
      ),
    badge: z.string(),
    company: z.string(),
    diets: z.array(z.string()),
    needs: z.string(),
    ownDetails: z.boolean(),
    guest: z.string().trim(),
    card: z.object({
      number: z.string(),
      expiry: z.string(),
      code: z.string(),
    }),
    invoice: z.boolean(),
    conduct: z
      .boolean()
      .refine(
        yes => yes,
        'Please agree to the code of conduct: everyone who comes does'
      ),
  })
  // The checks that read more than one field, or a whole card.
  .superRefine(({ tickets, workshops, ownDetails, guest, card }, context) => {
    const wrong = (path: string[], message: string) =>
      context.addIssue({ code: 'custom', path, message });
    const { seats } = totals({ tickets, workshops, code: '' });
    if (seats === 0 && workshops.length === 0)
      wrong(['tickets'], 'Add at least one ticket or workshop');
    else if (seats <= 1 && workshops.some(id => clashOf(id, workshops)))
      wrong(
        ['tickets'],
        'Two of your workshops run at the same time, so keep one, or add a ticket for someone else'
      );
    if (seats > 1 && ownDetails && !z.email().safeParse(guest).success)
      wrong(['guest'], 'Enter the email we should send the link to');
    for (const [part, message] of Object.entries(checkTestCard(card).problems))
      if (message) wrong(['card', part], message);
  });

type Buyer = z.output<typeof schema>;

/** Each problem with the id of the field it's about, for the summary's links. */
const listed = (
  errors: FieldErrors<Buyer>
): Array<[id: string, text: string]> =>
  (
    [
      ['ticket-early', errors.tickets],
      ['attendee-name', errors.name],
      ['attendee-email', errors.email],
      ['guest-email', errors.guest],
      ['card-number', errors.card?.number],
      ['card-expiry', errors.card?.expiry],
      ['card-code', errors.card?.code],
      ['conduct', errors.conduct],
    ] as const
  ).flatMap(([id, error]) =>
    typeof error?.message === 'string' ? [[id, error.message]] : []
  );

export function Checkout() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const askedTicket = params.get('ticket');
  const askedWorkshop = params.get('workshop');
  const form = useForm({
    schema,
    defaultValues: {
      tickets: {
        early: askedTicket === 'team' ? 0 : askedWorkshop ? 0 : 1,
        standard: 0,
        team: askedTicket === 'team' ? 1 : 0,
      },
      workshops: WORKSHOPS.some(w => w.id === askedWorkshop && w.left > 0)
        ? [askedWorkshop as string]
        : [],
      name: '',
      email: '',
      badge: '',
      company: '',
      diets: [],
      needs: '',
      ownDetails: true,
      guest: '',
      card: EMPTY_CARD,
      invoice: false,
      conduct: false,
    },
    // The list of what to fix takes the focus, not the first field.
    shouldFocusError: false,
  });
  const { errors, submitCount } = form.formState;
  const [tickets, workshops, name, email, ownDetails, card, invoice] = useWatch(
    {
      control: form.control,
      name: [
        'tickets',
        'workshops',
        'name',
        'email',
        'ownDetails',
        'card',
        'invoice',
      ],
    }
  );
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState('');
  const [codeNote, setCodeNote] = useState('');
  const [outcome, setOutcome] = useState<'declined' | 'check' | null>(null);
  const [tries, setTries] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);

  // Each try that finds something to fix takes focus to the list, so a screen
  // reader starts there.
  useEffect(() => {
    if (submitCount === 0) return;
    // A frame later, since Safari doesn't scroll to what was only just added.
    const frame = requestAnimationFrame(() => summaryRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [submitCount]);

  const order = { tickets, workshops, code: applied };
  const { seats, workshopPrice, total } = totals(order);
  const wrong = listed(errors);
  const names = useListed(
    wrong.map(([id]) => id),
    submitCount
  );
  const found = wrong.filter(([id]) => names.includes(id));
  const empty = seats === 0 && workshops.length === 0;
  const isReached =
    schema.shape.name.safeParse(name).success &&
    schema.shape.email.safeParse(email).success;
  const step = empty ? 0 : isReached ? 2 : 1;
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

  const finish = (buyer: Buyer) => {
    saveOrder({
      id: 'GP27-4821',
      tickets: buyer.tickets,
      workshops: buyer.workshops,
      code: applied,
      name: buyer.name,
      email: buyer.email,
      guest: seats > 1 && buyer.ownDetails ? buyer.guest : undefined,
      card: lastFour(buyer.card.number),
    });
    void navigate('/tickets/confirmed');
  };

  /**
   * Pays, once the form has nothing to fix. `confirmed` is the buyer's answer
   * to the bank's check, which is asked again of the form as it now stands.
   */
  const pay = (buyer: Buyer, confirmed: boolean) => {
    setTries(count => count + 1);
    const result = checkTestCard(buyer.card).card?.outcome ?? 'declined';
    if (result === 'approved' || (result === 'check' && confirmed)) {
      setOutcome(null);
      finish(buyer);
    } else setOutcome(result);
  };
  const refuse = () => setOutcome(null);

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
        <Form
          form={form}
          onSubmit={buyer => pay(buyer, false)}
          onInvalid={refuse}
        >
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
                <FormField
                  name="tickets"
                  control={form.control}
                  render={({ field: { value, onChange, onBlur, message } }) => (
                    <>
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
                              value={value[tier.id] ?? 0}
                              onChange={count => {
                                onChange({
                                  ...value,
                                  [tier.id]: Math.round(count),
                                });
                                // Who gets the link is asked for two or more,
                                // so its problem goes until the next try.
                                form.clearErrors('guest');
                              }}
                              onBlur={onBlur}
                            />
                          </Flex>
                        </Block>
                      ))}
                      {message && (
                        <Paragraph
                          textColor="danger"
                          colorShade="on-scheme"
                          textSize="7"
                          mt="2"
                        >
                          {message}
                        </Paragraph>
                      )}
                    </>
                  )}
                />
                <Divider my="4" />
                <Checkboxes
                  // Two at one time is a problem the tickets show.
                  bind={form.field('workshops', {
                    rules: { deps: ['tickets'] },
                  })}
                  label="Add a workshop"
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
                      bind={form.field('name')}
                      label="Full name"
                      autoComplete="name"
                      required
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      id="attendee-email"
                      bind={form.field('email')}
                      type="email"
                      label="Email"
                      iconLeftName="envelope"
                      autoComplete="email"
                      required
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      bind={form.field('badge')}
                      label="Name on your badge"
                      message="Up to 20 letters"
                      maxLength={20}
                    />
                  </Column>
                  <Column sizeTablet="half">
                    <Input
                      bind={form.field('company')}
                      label="Company (optional)"
                      autoComplete="organization"
                    />
                  </Column>
                </Columns>
                <Checkboxes bind={form.field('diets')} label="Food">
                  {DIETS.map(diet => (
                    <Checkbox key={diet} value={diet}>
                      {' '}
                      {diet}
                    </Checkbox>
                  ))}
                </Checkboxes>
                <TextArea
                  bind={form.field('needs')}
                  label="Anything that would make the day easier? (optional)"
                  message="Access needs, a quiet space, a seat near the front. Only the access team reads this."
                  rows={2}
                  placeholder="Tell us here"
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
                      bind={form.field('ownDetails')}
                      color="primary"
                      onChange={() => form.clearErrors('guest')}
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
                        bind={form.field('guest')}
                        type="email"
                        label={
                          seats === 2 ? 'Their email' : 'Who gets the link'
                        }
                        iconLeftName="envelope"
                      />
                    )}
                  </Box>
                )}
              </Numbered>

              <Numbered number={3} title="Payment">
                <TestCardField
                  id="card"
                  value={card}
                  // Each part is a field of its own, so once the form has been
                  // sent, fixing one keeps what's wrong with the others.
                  onChange={next => {
                    for (const part of ['number', 'expiry', 'code'] as const)
                      if (next[part] !== card[part])
                        form.setValue(`card.${part}`, next[part], {
                          shouldDirty: true,
                          shouldValidate: submitCount > 0,
                        });
                  }}
                  problems={{
                    number: errors.card?.number?.message,
                    expiry: errors.card?.expiry?.message,
                    code: errors.card?.code?.message,
                  }}
                />
                <Block mt="4">
                  <Switch bind={form.field('invoice')} color="primary">
                    I need an invoice
                  </Switch>
                  <Paragraph textSize="7" textColor="grey">
                    {invoice
                      ? 'We’ll ask for a company name, address and tax ID in your confirmation email.'
                      : 'Add a company name, address and tax ID to the receipt.'}
                  </Paragraph>
                </Block>
                <Divider my="4" />
                <Checkbox id="conduct" bind={form.field('conduct')}>
                  {' '}
                  I’ve read the{' '}
                  <Link as={RouterLink} to="/conduct" target="_blank">
                    code of conduct (opens in a new tab)
                  </Link>{' '}
                  and will follow it.
                </Checkbox>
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
                          onClick={() =>
                            void form.handleSubmit(
                              buyer => pay(buyer, true),
                              refuse
                            )()
                          }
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
                  <FormSubmit color="primary" size="medium">
                    <Icon name="lock" />
                    <span>Pay {money(total)}</span>
                  </FormSubmit>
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
        </Form>
      </Band>
    </>
  );
}
