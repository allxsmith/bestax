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
  Notification,
  Numberinput,
  Paragraph,
  RadioCard,
  Radios,
  Select,
  Span,
  Switch,
  Tag,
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
import { bankApi, type AutopayData, type AutopayState } from '../api';
import { useChange } from '../composites/useChange';

export async function autopayLoader() {
  return bankApi.autopay();
}

// Adding a debit card, which its bank may answer with a check that it's the
// owner. The card's fields are test numbers, so they can wait for the check.
export const autopayAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, ({ number, expiry, code }) =>
    bankApi.addDebit({ number, expiry, code })
  );

type Plan = Omit<AutopayState, 'debit'>;

/** What the next payment comes to, on a plan. */
const nextAmount = (plan: Plan, { balance, minimum }: AutopayData) =>
  plan.amount === 'statement'
    ? balance
    : Math.min(balance, plan.amount === 'minimum' ? minimum : plan.fixed);

/** When it goes out: the due date, or three days before. */
function nextDay({ when }: Plan, due: string) {
  const day = new Date(`${due}T12:00:00Z`);
  if (when === 'early') day.setUTCDate(day.getUTCDate() - 3);
  return shortDay(day.toISOString().slice(0, 10));
}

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
  const [adding, setAdding] = useState(false);
  const [said, setSaid] = useState('');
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
      setSaid('Card added. Autopay pays from it now.');
    }
  }
  // Going to the page again forgets what the action answered.
  const close = () => {
    setAdding(false);
    void navigate('.', { replace: true, preventScrollReset: true });
  };
  const change = (more: Partial<Plan>) => {
    setSaid('');
    setPlan(was => ({ ...was, ...more }));
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => bankApi.saveAutopay(plan)))
      setSaid(plan.on ? 'Autopay saved.' : 'Autopay is off.');
  };
  return (
    <>
      <PageHeader
        before={
          <Breadcrumb aria-label="Breadcrumb" mb="2">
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
                    {plan.on
                      ? `The next payment goes out on ${nextDay(plan, data.due)}.`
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
                />
              </Radios>
              {plan.amount === 'fixed' && (
                <Numberinput
                  label="Set amount, in dollars"
                  min={35}
                  max={7000}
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
                <Notification color="success" isLight role="status">
                  {said}
                </Notification>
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
              value={plan.on ? money(nextAmount(plan, data)) : 'None'}
              size="3"
              note={
                plan.on
                  ? `${nextDay(plan, data.due)}, from ${sourceOf(plan, data)}`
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
                amount={money(amount)}
                tag={
                  <Tag color="success" isLight>
                    Paid
                  </Tag>
                }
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
            onAdd={card => void submit({ ...card }, { method: 'post' })}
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
