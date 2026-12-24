import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Link,
  useActionData,
  useLoaderData,
  useNavigate,
  useNavigation,
  useSubmit,
  type ActionFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Column,
  Columns,
  Flex,
  Icon,
  Numberinput,
  Paragraph,
  RadioCard,
  Radios,
  Select,
  Span,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import { StepUpDialog, withStepUp } from '../blocks/auth-kit';
import {
  Callout,
  Figure,
  PageHeader,
  PaymentRow,
  dollars,
  ending,
  money,
  shortDay,
  useChange,
  ChoiceGrid,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import {
  EMPTY_CARD,
  TEST_CARDS,
  TestCardField,
  checkTestCard,
  type CardProblems,
  type CardValue,
  type TestCard,
} from '../blocks/test-card-field';
import { bankApi, type AutopayData } from '../api';
import { nextPayment, type Plan } from '../data/autopay';

export async function autopayLoader() {
  return bankApi.autopay();
}

// Adding a debit card, which its bank may answer with a check that it's the
// owner. The card's fields are test numbers, so they can wait for the check.
export const autopayAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, ({ number, expiry, code }) =>
    bankApi.addDebit({ number, expiry, code })
  );

const samePlan = (a: Plan, b: Plan) =>
  (['on', 'amount', 'fixed', 'from', 'when'] as const).every(
    key => a[key] === b[key]
  );

const sourceOf = (plan: Plan, data: AutopayData) =>
  plan.from === 'debit' && data.autopay.debit
    ? `debit card ${ending(data.autopay.debit)}`
    : `Checking ${ending(data.checking.last4)}`;

/** Paying the card by itself each month: how much, from where, and when. */
export function Autopay() {
  const data = useLoaderData<typeof autopayLoader>();
  const { debit, ...saved } = data.autopay;
  const { busy, error, run } = useChange();
  const [plan, setPlan] = useState<Plan>(saved);
  const [said, setSaid] = useState('');
  const [adding, setAdding] = useState(false);
  // When what's saved changes behind the form, as Reset the data does, the
  // form takes it. The form's own save and a card just added keep the edits
  // made since.
  const [seen, setSeen] = useState<Plan>(saved);
  const [sent, setSent] = useState<Plan>();
  if (!samePlan(seen, saved)) {
    setSeen(saved);
    setSent(undefined);
    const own = sent && samePlan(sent, saved);
    const added = debit && saved.from === 'debit' && plan.from === 'debit';
    if (!own && !added && !samePlan(plan, saved)) {
      setPlan(saved);
      setSaid('');
    }
  }
  // A reset can take the debit card away and leave the saved plan as it was.
  const [hadDebit, setHadDebit] = useState(debit);
  if (hadDebit !== debit) {
    setHadDebit(debit);
    if (!debit) setPlan(was => ({ ...was, from: 'checking' }));
  }
  const editedRef = useRef(false);
  const next = nextPayment(plan, data);
  const navigate = useNavigate();
  const submit = useSubmit();
  const sending = useNavigation().state !== 'idle';
  const answer = useActionData<typeof autopayAction>();
  // Once a card is added, the plan pays from it and the dialog goes.
  const [heard, setHeard] = useState(answer);
  if (answer !== heard) {
    setHeard(answer);
    if (answer && 'done' in answer) {
      setAdding(false);
      setPlan(was => ({ ...was, from: 'debit' }));
    }
  }
  // The answer comes before the card does, so its words wait for it.
  const [told, setTold] = useState(answer);
  if (answer !== told && !sending) {
    setTold(answer);
    if (answer && 'done' in answer)
      setSaid('Card added. Autopay pays from it now.');
  }
  // Going to the page again forgets what the action answered.
  const close = () => {
    setAdding(false);
    void navigate('.', { replace: true, preventScrollReset: true });
  };
  const change = (more: Partial<Plan>) => {
    editedRef.current = true;
    setSaid('');
    setPlan(was => ({ ...was, ...more }));
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    editedRef.current = false;
    setSent(plan);
    if (!(await run(() => bankApi.saveAutopay(plan)))) setSent(undefined);
    // An edit made while it saved isn't saved yet.
    else if (!editedRef.current)
      setSaid(plan.on ? 'Autopay saved.' : 'Autopay is off.');
  };
  return (
    <>
      <PageHeader
        before={
          <Breadcrumb separator="arrow" aria-label="Breadcrumb" mb="2">
            <li>
              <Link to="/app/cards">Cards</Link>
            </li>
            <li className="is-active">
              <Link to="/app/cards/autopay" aria-current="page">
                Autopay
              </Link>
            </li>
          </Breadcrumb>
        }
        title="Autopay"
        description="Pay the card on time, every month, without thinking about it."
      />
      <Columns>
        <Column sizeDesktop="8">
          <Box>
            <form onSubmit={event => void save(event)}>
              <Flex
                justifyContent="space-between"
                alignItems="center"
                gap="4"
                mb="5"
              >
                <Block mb="0">
                  <Title as="h2" textSize="5" mb="1">
                    Autopay is {plan.on ? 'on' : 'off'}
                  </Title>
                  <Paragraph textColor="grey">
                    {next
                      ? `The next payment goes out on ${shortDay(next.date)}.`
                      : plan.on
                        ? 'There is nothing to pay right now.'
                        : 'Nothing is paid until you pay it.'}
                  </Paragraph>
                </Block>
                <Switch
                  aria-label="Autopay"
                  checked={plan.on}
                  onChange={event => change({ on: event.target.checked })}
                />
              </Flex>
              <Radios
                label="How much"
                name="amount"
                value={plan.amount}
                onChange={value => change({ amount: value as Plan['amount'] })}
              >
                <ChoiceGrid columns={3}>
                  {' '}
                  <RadioCard
                    value="statement"
                    title="Statement balance"
                    description={`${money(data.balance)}, no interest`}
                  />
                  <RadioCard
                    value="minimum"
                    title="Minimum due"
                    description={`${money(data.minimum)}, interest on the rest`}
                  />
                  <RadioCard
                    value="fixed"
                    title="A set amount"
                    description="The same figure each month"
                  />{' '}
                </ChoiceGrid>
              </Radios>
              {plan.amount === 'fixed' && (
                <Numberinput
                  label="Set amount, in dollars"
                  min={35}
                  max={data.limit}
                  step={5}
                  value={plan.fixed}
                  onChange={fixed => change({ fixed })}
                />
              )}
              <Columns>
                <Column sizeTablet="half">
                  <Select
                    label="Pay from"
                    value={plan.from}
                    onChange={event =>
                      change({ from: event.target.value as Plan['from'] })
                    }
                  >
                    <option value="checking">
                      Checking {ending(data.checking.last4)},{' '}
                      {money(data.checking.balance)}
                    </option>
                    {debit && (
                      <option value="debit">Debit card {ending(debit)}</option>
                    )}
                  </Select>
                </Column>
                <Column sizeTablet="half">
                  <Select
                    label="Pay on"
                    value={plan.when}
                    onChange={event =>
                      change({ when: event.target.value as Plan['when'] })
                    }
                  >
                    <option value="due">The due date</option>
                    <option value="early">Three days before</option>
                  </Select>
                </Column>
              </Columns>
              {error && (
                <Callout
                  color="danger"
                  icon="circle-exclamation"
                  title={error}
                  role="alert"
                />
              )}
              {said && (
                <Callout
                  color="success"
                  icon="check"
                  title={said}
                  role="status"
                />
              )}
              <Buttons mb="0">
                <Button type="submit" color="primary" isLoading={busy}>
                  Save autopay
                </Button>
                <Button type="button" onClick={() => setAdding(true)}>
                  <Icon name="credit-card" />
                  <Span>Add a demo debit card</Span>
                </Button>
              </Buttons>
            </form>
          </Box>
        </Column>
        <Column sizeDesktop="4">
          <Box>
            <Figure
              label="Next payment"
              value={next ? money(next.amount) : 'None'}
              size="3"
              note={
                next
                  ? `${shortDay(next.date)}, from ${sourceOf(plan, data)}`
                  : plan.on
                    ? 'Nothing to pay'
                    : 'Autopay is off'
              }
            />
          </Box>
          <SectionBox icon="clock-rotate-left" title="Past payments" flush>
            {data.past.map(({ date, amount }) => (
              <PaymentRow
                key={date}
                icon="check"
                title={shortDay(date)}
                detail="Paid"
                amount={money(amount)}
              />
            ))}
          </SectionBox>
        </Column>
      </Columns>
      <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="5">
        Amounts from {dollars(35)} up. No payment here moves real money.
      </Paragraph>
      {adding &&
        (answer && 'stepUp' in answer ? (
          <StepUpDialog
            {...answer.stepUp}
            error={answer.error}
            what="Adding this card"
            onClose={close}
          />
        ) : (
          <AddDebit
            busy={sending}
            error={answer && 'error' in answer ? answer.error : undefined}
            onClose={close}
            onAdd={card =>
              void submit(
                { ...card },
                { method: 'post', preventScrollReset: true }
              )
            }
          />
        ))}
    </>
  );
}

const LABELS = {
  approved: 'Adds the card',
  declined: 'Declined by its bank',
  check: 'Asks for a fresh check first',
};
const CARDS: TestCard[] = TEST_CARDS.map(card => ({
  ...card,
  label: LABELS[card.outcome],
}));

/** The one card form in the bank: it takes the demo's test numbers only. */
function AddDebit({
  busy,
  error,
  onClose,
  onAdd,
}: {
  busy: boolean;
  error?: string;
  onClose: () => void;
  onAdd: (card: CardValue) => void;
}) {
  const [card, setCard] = useState(EMPTY_CARD);
  const [problems, setProblems] = useState<CardProblems>({});
  // The first field with a problem takes the focus once its words are drawn.
  const checkedRef = useRef(false);
  useEffect(() => {
    if (!checkedRef.current) return;
    checkedRef.current = false;
    const first = (['number', 'expiry', 'code'] as const).find(
      name => problems[name]
    );
    if (first) document.getElementById(`debit-${first}`)?.focus();
  }, [problems]);
  const add = (event: FormEvent) => {
    event.preventDefault();
    const { problems: found, card: test } = checkTestCard(card);
    checkedRef.current = true;
    setProblems(found);
    if (test) onAdd(card);
  };
  return (
    <AccountDialog
      icon="credit-card"
      title="Add a demo debit card"
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="add-debit"
            color="primary"
            isLoading={busy}
          >
            Add card
          </Button>
        </DialogActions>
      }
    >
      <form id="add-debit" noValidate onSubmit={add}>
        {error && (
          <Callout
            color="danger"
            icon="circle-exclamation"
            title={error}
            role="alert"
          />
        )}
        <TestCardField
          id="debit"
          value={card}
          onChange={setCard}
          problems={problems}
          cards={CARDS}
        />
      </form>
    </AccountDialog>
  );
}
