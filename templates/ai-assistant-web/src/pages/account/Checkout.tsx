import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import {
  Box,
  Button,
  Checkbox,
  Column,
  Columns,
  Dialog,
  Divider,
  Flex,
  Icon,
  IconText,
  Input,
  Media,
  Notification,
  Paragraph,
  Select,
  Span,
  StatusRegion,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../../blocks/auth-kit';
import {
  EMPTY_CARD,
  TEST_CARDS,
  TestCardField,
  checkTestCard,
  lastFour,
  type CardProblems,
  type TestCard,
} from '../../blocks/test-card-field';
import {
  isPlanId,
  money,
  paidOf,
  planById,
  priceOf,
  readPick,
  renewsOn,
  savePick,
  whoOf,
} from '../../account/plans.ts';
import { PERSON } from '../../chat/seed.ts';
import { SetupFrame } from '../../composites/SetupFrame.tsx';

/** The test numbers, worded for a subscription. */
const CARDS: TestCard[] = TEST_CARDS.map(card =>
  card.outcome === 'approved' ? { ...card, label: 'Subscribes' } : card
);

/** Invented places, so no real address is asked for. */
const COUNTRIES = ['Demoland', 'Samplestan', 'Placeholdia'];

/**
 * Paying for the plan picked. It is a demo: the card field takes only the
 * made-up test numbers, which start 0000, and nothing typed leaves the
 * browser. Each test number stands for an outcome: one subscribes, one is
 * declined, and one asks the visitor to confirm first.
 *
 * Billing's Update button opens the same form at `?card=change`, where it
 * changes the card on file and pays for nothing.
 */
export function Checkout() {
  const session = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const changing = params.get('card') === 'change';
  const [kept] = useState(() => {
    const chosen = readPick(whoOf(session));
    // A link can name the plan, as it can on the page that picks one.
    const asked = params.get('plan');
    return isPlanId(asked) ? { ...chosen, plan: asked } : chosen;
  });
  // Changing a card is for the plan already paid for, not the one being
  // chosen.
  const pick = changing ? paidOf(kept, session) : kept;
  const plan = planById(pick.plan);
  const price = priceOf(plan, pick.cycle);

  const [card, setCard] = useState(EMPTY_CARD);
  const [name, setName] = useState(session?.user.name ?? PERSON.name);
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [postcode, setPostcode] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [tried, setTried] = useState(false);
  // Each press of Pay that something held up sends focus to the first field
  // that needs a change, once the page marks it.
  const formRef = useRef<HTMLFormElement>(null);
  const [heldUp, setHeldUp] = useState(0);
  useEffect(() => {
    if (heldUp > 0)
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
  }, [heldUp]);
  const [problems, setProblems] = useState<CardProblems>({});
  // The card's last digits, and whether the one before was declined too.
  const [declined, setDeclined] = useState<{
    ending: string;
    isAgain: boolean;
  } | null>(null);
  const [checking, setChecking] = useState<string | null>(null);

  // A plan that is ending has no next payment for a new card to make.
  if (changing && paidOf(kept, session).isEnding)
    return <Navigate to="/app/settings/billing" replace />;
  // Free has nothing to pay for.
  if (plan.monthly === 0)
    return <Navigate to={`/plan?plan=${plan.id}`} replace />;

  const done = (number: string) => {
    // What was paid is written only here, once a card goes through. A
    // changed card keeps the plan it pays for.
    const paid = paidOf(kept, session);
    savePick(
      {
        ...kept,
        paid: {
          plan: pick.plan,
          cycle: pick.cycle,
          card: lastFour(number),
          // A changed card made no payment: the one before it did.
          paidWith: changing ? (paid.paidWith ?? paid.card) : undefined,
        },
      },
      whoOf(session)
    );
    // In this page's place, so Back never opens the form to pay again.
    navigate(changing ? '/app/settings/billing' : '/checkout/done', {
      replace: true,
    });
  };
  const pay = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    setDeclined(null);
    const checked = checkTestCard(card, CARDS);
    setProblems(checked.problems);
    if (!checked.card || !name.trim() || !postcode.trim() || !agreed) {
      setHeldUp(times => times + 1);
      return;
    }
    if (checked.card.outcome === 'declined') {
      setDeclined({
        ending: lastFour(card.number),
        isAgain: declined !== null,
      });
      setHeldUp(times => times + 1);
      setProblems({
        number: `Declined. Use ${CARDS[0].number.replace(/(.{4})(?=.)/g, '$1 ')} to see it go through.`,
      });
    } else if (checked.card.outcome === 'check') setChecking(card.number);
    else done(card.number);
  };

  return (
    <SetupFrame step={changing ? undefined : 2}>
      <Columns isDesktop gap={6}>
        <Column sizeDesktop={7}>
          <Title as="h1" tabIndex={-1} textSize="3" mb="2">
            {changing ? 'Change your card' : `Pay for ${plan.name}`}
          </Title>
          <Paragraph mb="4">
            {changing
              ? `Your next ${plan.name} payment comes from the new card. Nothing is charged today.`
              : 'Cancel any time from Settings.'}
          </Paragraph>
          <Box
            hasShadow={false}
            bgColor="warning"
            backgroundColorShade="soft"
            p="4"
            mb="4"
          >
            <Media>
              <Media.Left>
                <Icon name="flask" textColor="warning" colorShade="bold" />
              </Media.Left>
              <Media.Content>
                <Paragraph
                  textColor="warning"
                  colorShade="bold"
                  textWeight="semibold"
                >
                  Demo checkout: no real charges
                </Paragraph>
                <Paragraph textSize="7">
                  This form takes the test numbers below and nothing else.
                  Nothing you type leaves your browser.
                </Paragraph>
              </Media.Content>
            </Media>
          </Box>
          {declined && (
            <Notification
              color="danger"
              isLight
              hasDelete
              onDelete={() => setDeclined(null)}
              role="alert"
            >
              <Strong>Your card was declined</Strong>
              <Paragraph textSize="7">
                The issuer said no (test number ending {declined.ending}).
                Nothing was charged. Try another card.
              </Paragraph>
            </Notification>
          )}
          <Box>
            <form ref={formRef} onSubmit={pay} noValidate>
              <TestCardField
                id="checkout-card"
                value={card}
                onChange={next => {
                  setCard(next);
                  if (tried) setProblems(checkTestCard(next, CARDS).problems);
                }}
                problems={problems}
                cards={CARDS}
                notice={false}
              />
              <Input
                label="Name on card"
                autoComplete="off"
                required
                value={name}
                onChange={event => setName(event.target.value)}
                aria-invalid={tried && !name.trim() ? true : undefined}
                color={tried && !name.trim() ? 'danger' : undefined}
                message={tried && !name.trim() ? 'Enter a name' : undefined}
                messageColor="danger"
                fieldClassName="mt-4"
              />
              <Columns isMobile>
                <Column size="half">
                  <Select
                    label="Country"
                    isFullwidth
                    value={country}
                    onChange={event => setCountry(event.target.value)}
                  >
                    {COUNTRIES.map(place => (
                      <option key={place}>{place}</option>
                    ))}
                  </Select>
                </Column>
                <Column size="half">
                  <Input
                    label="Postal code"
                    autoComplete="off"
                    placeholder="00417"
                    required
                    value={postcode}
                    onChange={event => setPostcode(event.target.value)}
                    aria-invalid={tried && !postcode.trim() ? true : undefined}
                    color={tried && !postcode.trim() ? 'danger' : undefined}
                    message={
                      tried && !postcode.trim()
                        ? 'Enter any postal code'
                        : undefined
                    }
                    messageColor="danger"
                  />
                </Column>
              </Columns>
              <Checkbox
                checked={agreed}
                onChange={event => setAgreed(event.target.checked)}
                aria-invalid={tried && !agreed ? true : undefined}
              >
                I agree to the <Link to="/legal">terms</Link>. {plan.name}{' '}
                renews each {pick.cycle === 'yearly' ? 'year' : 'month'} until I
                cancel.
              </Checkbox>
              {tried && !agreed && (
                <Paragraph textColor="danger" textSize="7" role="alert">
                  Tick the box to go on
                </Paragraph>
              )}
              <Button type="submit" color="primary" isFullwidth mt="4">
                <Icon name="lock" />
                <Span>
                  {changing ? 'Save card (demo)' : `Pay ${money(price)} (demo)`}
                </Span>
              </Button>
            </form>
            {/* A press can leave the focus where it was, and says so here. The
                alert above speaks for a first decline, not for one after it. */}
            <StatusRegion
              items={heldUp > 0 ? [{ id: `held-up-${heldUp}` }] : []}
              describe={() =>
                !declined
                  ? 'Not sent yet. The fields that need a change are marked.'
                  : declined.isAgain
                    ? 'Your card was declined. Nothing was charged.'
                    : null
              }
            />
          </Box>
        </Column>
        <Column sizeDesktop={5}>
          <Box>
            <Title
              as="h2"
              textSize="7"
              textColor="grey"
              textTransform="uppercase"
              mb="3"
            >
              Your plan
            </Title>
            <Flex alignItems="center" gap="3">
              <Icon
                name={plan.icon}
                size="medium"
                bgColor="primary"
                textColor="primary"
                colorShade="invert"
                radius="normal"
              />
              <Flex flexDirection="column" flexGrow="1">
                <Strong>Skimstone {plan.name}</Strong>
                <Span textSize="7" textColor="grey">
                  {pick.cycle === 'yearly' ? 'Yearly' : 'Monthly'} · renews{' '}
                  {renewsOn(pick.cycle)}
                </Span>
              </Flex>
              {!changing && (
                <Button
                  as={Link}
                  to={`/plan?plan=${plan.id}`}
                  size="small"
                  color="ghost"
                >
                  Change
                </Button>
              )}
            </Flex>
            <Divider my="3" />
            <Flex justifyContent="space-between" mb="1">
              <Span>
                {changing
                  ? `Next payment, ${renewsOn(pick.cycle)}`
                  : `${plan.name}, 1 ${pick.cycle === 'yearly' ? 'year' : 'month'}`}
              </Span>
              <Span>{money(price)}</Span>
            </Flex>
            <Flex justifyContent="space-between">
              <Span>Tax (demo)</Span>
              <Span>{money(0)}</Span>
            </Flex>
            <Divider my="3" />
            <Flex justifyContent="space-between" mb="3">
              <Strong>Due today</Strong>
              <Strong>{money(changing ? 0 : price)}</Strong>
            </Flex>
            {plan.points.map(point => (
              <IconText
                key={point}
                iconProps={{ name: 'check', size: 'small' }}
                flexWrap="nowrap"
                textSize="7"
                display="flex"
                mb="1"
              >
                {point}
              </IconText>
            ))}
          </Box>
        </Column>
      </Columns>
      <Dialog
        isOpen={checking !== null}
        title="Confirm it's you"
        type="info"
        message="This test number stands for a card whose bank asks first. A real checkout would hand you to your bank here. In the demo, confirming is this button."
        confirmText={changing ? 'Confirm and save' : 'Confirm and pay'}
        cancelText="Not now"
        onConfirm={() => checking && done(checking)}
        onCancel={() => setChecking(null)}
      />
    </SetupFrame>
  );
}
