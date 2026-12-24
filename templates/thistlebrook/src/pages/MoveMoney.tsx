import { useState, type FormEvent, type ReactNode } from 'react';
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
  Button,
  Column,
  Columns,
  DescriptionList,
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
} from '@allxsmith/bestax-bulma';
import { StepUpDialog, withStepUp } from '../blocks/auth-kit';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import {
  Callout,
  ChoiceGrid,
  PageHeader,
  ending,
  money,
  shortDay,
  typedAmount,
  useChange,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { bankApi, type AccountId, type MoveData, type NewMove } from '../api';
import { AmountField } from '../composites/AmountField';
import { DayField } from '../composites/DayField';
import { PayeeDialog } from '../composites/PayeeDialog';
import { fullDay } from '../data/days';
import { TODAY, dayAfter } from '../data/moves';

export const moveLoader = () => bankApi.moves();

// Adding someone to pay, which the API answers with a check that it's you.
export const moveAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, ({ name, number }) => bankApi.addPayee({ name, number }));

const HOW_OFTEN = { once: 'Once', month: 'Every month' };

interface Draft {
  kind: NewMove['kind'];
  payee: string;
  from: AccountId;
  text: string;
  date: string;
  every: NewMove['every'];
  note: string;
}
const EMPTY: Draft = {
  kind: 'payee',
  payee: '',
  from: 'checking',
  text: '',
  date: TODAY,
  every: 'once',
  note: '',
};

/** Money between the customer's accounts, or to someone they know. */
export function MoveMoney() {
  const { accounts, payees, coming, sent } = useLoaderData<typeof moveLoader>();
  const [draft, setDraft] = useState(EMPTY);
  const [refused, setRefused] = useState<string>();
  const [tried, setTried] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [said, setSaid] = useState('');
  const navigate = useNavigate();
  const submit = useSubmit();
  const sending = useNavigation().state !== 'idle';
  const answer = useActionData<typeof moveAction>();
  const change = (more: Partial<Draft>) => {
    setSaid('');
    setDraft(was => ({ ...was, ...more }));
  };
  const [heard, setHeard] = useState(answer);
  const [picked, setPicked] = useState(draft.payee);
  if (answer !== heard) {
    setHeard(answer);
    setPicked(draft.payee);
    if (answer && 'done' in answer) setAdding(false);
  }
  // Someone just added is who the money goes to, once they're on the list,
  // which loads after the answer. Not if someone else was picked meanwhile, or
  // the move is being looked over.
  const [told, setTold] = useState(answer);
  if (answer !== told && !sending) {
    setTold(answer);
    if (answer && 'done' in answer) {
      if (draft.payee === picked && !reviewing)
        setDraft(was => ({ ...was, payee: answer.done.payee.id }));
      setSaid(`${answer.done.payee.name} is on your list.`);
    }
  }
  const stopAdding = () => {
    setAdding(false);
    void navigate('.', { replace: true, preventScrollReset: true });
  };

  // A reset can take away the person picked, and the first is picked again.
  const payee = payees.find(({ id }) => id === draft.payee) ?? payees[0];
  const from = accounts.find(({ id }) => id === draft.from)!;
  const other = accounts.find(({ id }) => id !== draft.from)!;
  const own = draft.kind === 'account';
  const to = own ? other : payee;
  const amount = typedAmount(draft.text);
  const problem = !(amount >= 0.01)
    ? 'Give an amount, such as 48.00.'
    : amount > from.balance
      ? `${from.name} holds ${money(from.balance)}.`
      : undefined;

  const review = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (problem) document.getElementById('move-amount')?.focus();
    else if (refused || !draft.date) {
      document.getElementById('move-day')?.focus();
    } else setReviewing(true);
  };
  const sentIt = () => {
    setReviewing(false);
    setTried(false);
    setDraft(was => ({ ...EMPTY, kind: was.kind, payee: payee.id }));
    setSaid(
      draft.date === TODAY
        ? `Sent ${money(amount)} to ${to.name}.`
        : `${money(amount)} goes to ${to.name} on ${shortDay(draft.date)}.`
    );
  };

  return (
    <>
      <PageHeader
        title="Move money"
        description="Between your accounts, or to someone you know."
      />
      {said && (
        <Callout color="success" icon="check" title={said} role="status" />
      )}
      <Columns>
        <Column sizeDesktop="7">
          <Box>
            <form noValidate onSubmit={review}>
              <Block mb="5">
                <SegmentedControl
                  aria-label="Where it goes"
                  value={draft.kind}
                  onChange={kind => change({ kind: kind as Draft['kind'] })}
                >
                  <SegmentedControl.Segment value="payee">
                    To someone
                  </SegmentedControl.Segment>
                  <SegmentedControl.Segment value="account">
                    My accounts
                  </SegmentedControl.Segment>
                </SegmentedControl>
              </Block>
              {!own && (
                <>
                  <Radios
                    label="Who to"
                    name="payee"
                    value={payee.id}
                    onChange={id => change({ payee: id })}
                  >
                    <ChoiceGrid columns={1}>
                      {payees.map(({ id, name, last4 }) => (
                        <RadioCard
                          key={id}
                          value={id}
                          title={name}
                          description={ending(last4)}
                        />
                      ))}
                    </ChoiceGrid>
                  </Radios>
                  <Block mb="5">
                    <Button
                      type="button"
                      size="small"
                      onClick={() => setAdding(true)}
                    >
                      <Icon name="user-plus" />
                      <Span>Someone new</Span>
                    </Button>
                  </Block>
                </>
              )}
              <Columns isMultiline mb="0">
                <Column sizeTablet="half">
                  <Select
                    label="From"
                    isExpanded
                    isFullwidth
                    value={draft.from}
                    onChange={event =>
                      change({ from: event.target.value as AccountId })
                    }
                    message={`Holds ${money(from.balance)}`}
                  >
                    {accounts.map(({ id, name, last4 }) => (
                      <option key={id} value={id}>
                        {name} {ending(last4)}
                      </option>
                    ))}
                  </Select>
                </Column>
                {own && (
                  <Column sizeTablet="half">
                    <Input
                      label="To"
                      readOnly
                      value={`${other.name} ${ending(other.last4)}`}
                      message={`Holds ${money(other.balance)}`}
                    />
                  </Column>
                )}
                <Column sizeTablet="half">
                  <AmountField
                    id="move-amount"
                    label="Amount"
                    value={draft.text}
                    onChange={text => change({ text })}
                    hint={`Up to ${money(from.balance)}`}
                    problem={tried ? problem : undefined}
                  />
                </Column>
                <Column sizeTablet="half">
                  <DayField
                    id="move-day"
                    label="When"
                    value={draft.date}
                    min={TODAY}
                    max={dayAfter(TODAY, 365)}
                    problem={
                      tried && !draft.date
                        ? 'Pick the day to send it.'
                        : undefined
                    }
                    onChange={date => change({ date })}
                    onRefused={setRefused}
                  />
                </Column>
                <Column sizeTablet="half">
                  <Select
                    label="How often"
                    isExpanded
                    isFullwidth
                    value={draft.every}
                    onChange={event =>
                      change({ every: event.target.value as Draft['every'] })
                    }
                  >
                    {Object.entries(HOW_OFTEN).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Column>
                {!own && (
                  <Column size="full">
                    <Input
                      label="What it's for"
                      maxLength={60}
                      value={draft.note}
                      onChange={event => change({ note: event.target.value })}
                      message="They'll see this. Leave it empty if you like."
                    />
                  </Column>
                )}
              </Columns>
              <Button type="submit" color="primary" isFullwidth>
                Review
              </Button>
            </form>
          </Box>
        </Column>
        <Column sizeDesktop="5">
          <Coming coming={coming} onSaid={setSaid} />
          <SectionBox
            icon="clock-rotate-left"
            title="Sent"
            note="The latest from Checking"
            flush
            pb="3"
          >
            {sent.map(({ id, date, title, icon, amount: gone, note }) => (
              <MoveRow
                key={id}
                icon={icon}
                title={title}
                detail={note ? `${shortDay(date)} · ${note}` : shortDay(date)}
                amount={money(gone)}
              />
            ))}
          </SectionBox>
        </Column>
      </Columns>

      {reviewing && (
        <ReviewDialog
          draft={draft}
          amount={amount}
          from={from}
          to={to}
          onClose={() => setReviewing(false)}
          onSent={sentIt}
        />
      )}
      {adding &&
        (answer && 'stepUp' in answer ? (
          <StepUpDialog
            {...answer.stepUp}
            error={answer.error}
            what="Paying someone new"
            onClose={stopAdding}
          />
        ) : (
          <PayeeDialog
            busy={sending}
            error={answer && 'error' in answer ? answer.error : undefined}
            onClose={stopAdding}
            onAdd={person =>
              void submit(person, { method: 'post', preventScrollReset: true })
            }
          />
        ))}
    </>
  );
}

/** What's about to be sent, in full, before it goes. */
function ReviewDialog({
  draft,
  amount,
  from,
  to,
  onClose,
  onSent,
}: {
  draft: Draft;
  amount: number;
  from: MoveData['accounts'][number];
  to: { id: string; name: string; last4: string };
  onClose: () => void;
  onSent: () => void;
}) {
  const { busy, error, run } = useChange();
  const { kind, date, every } = draft;
  const note = kind === 'payee' ? draft.note.trim() : '';
  const send = async () => {
    const move = { kind, from: from.id, to: to.id, amount, date, every, note };
    if (await run(() => bankApi.move(move))) onSent();
  };
  return (
    <AccountDialog
      icon="paper-plane"
      title={`Send ${money(amount)}?`}
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions cancel="Go back" onCancel={busy ? undefined : onClose}>
          <Button color="primary" isLoading={busy} onClick={() => void send()}>
            Send {money(amount)}
          </Button>
        </DialogActions>
      }
    >
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      <DescriptionList hasDividers orientation="horizontal" mb="4">
        <DescriptionList.Item
          label="To"
          value={`${to.name} ${ending(to.last4)}`}
        />
        <DescriptionList.Item
          label="From"
          value={`${from.name} ${ending(from.last4)}`}
        />
        <DescriptionList.Item
          label="When"
          value={
            date === TODAY ? 'Today, as soon as you send it' : fullDay(date)
          }
        />
        <DescriptionList.Item label="How often" value={HOW_OFTEN[every]} />
        {note && <DescriptionList.Item label="For" value={note} />}
        <DescriptionList.Item
          label={`Left in ${from.name}`}
          value={money(from.balance - amount)}
        />
      </DescriptionList>
      <Paragraph textSize="7" textColor="grey">
        {date === TODAY
          ? "It can't be called back once it's sent."
          : `You can cancel it until the end of ${shortDay(dayAfter(date, -1))}.`}
      </Paragraph>
    </AccountDialog>
  );
}

/** What's on its way, which can be called off until it's sent. */
function Coming({
  coming,
  onSaid,
}: {
  coming: MoveData['coming'];
  onSaid: (words: string) => void;
}) {
  const { busy, error, run } = useChange();
  const cancel = async ({ id, title, amount }: MoveData['coming'][number]) => {
    if (!(await run(() => bankApi.cancelMove(id)))) return;
    onSaid(`Canceled: ${title}, ${money(-amount)}.`);
    // The button pressed is gone, so the list it was in takes the focus.
    document.getElementById('on-its-way')?.focus();
  };
  return (
    <SectionBox
      id="on-its-way"
      tabIndex={-1}
      icon="clock"
      title="On its way"
      note="Soonest first"
      flush
      pb="3"
      mb="5"
    >
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      {coming.length === 0 && (
        <Paragraph px="5" textColor="grey">
          Nothing is set to leave.
        </Paragraph>
      )}
      {coming.map(item => {
        const when = `${shortDay(item.date)} · ${item.every === 'month' ? 'monthly' : 'once'}`;
        return (
          <MoveRow
            key={item.id}
            icon={item.tag === 'Autopay' ? 'rotate' : 'calendar-day'}
            title={item.title}
            detail={
              item.tag === 'Autopay' ? (
                <>
                  {when} ·{' '}
                  <Link
                    to={
                      item.id === 'card' ? '/app/cards/autopay' : '/app/bills'
                    }
                  >
                    on autopay
                  </Link>
                </>
              ) : (
                when
              )
            }
            amount={money(item.amount)}
          >
            {item.tag === 'Scheduled' && (
              <Button
                size="small"
                disabled={busy}
                aria-label={`Cancel ${money(-item.amount)}, ${item.title}, on ${shortDay(item.date)}`}
                onClick={() => void cancel(item)}
              >
                Cancel
              </Button>
            )}
          </MoveRow>
        );
      })}
    </SectionBox>
  );
}

/** One payment here: the amount drops under a long name on a narrow phone. */
function MoveRow({
  icon,
  title,
  detail,
  amount,
  children,
}: {
  icon: string;
  title: string;
  detail: ReactNode;
  amount: string;
  /** What can be done about it, after the amount. */
  children?: ReactNode;
}) {
  return (
    <Flex alignItems="center" flexWrap="wrap" gap="2" px="5" py="2">
      <Icon name={icon} textColor="grey" />
      <Block mb="0" flexGrow="1" style={{ flexBasis: '8rem' }}>
        <Paragraph textWeight="medium">{title}</Paragraph>
        <Paragraph textSize="7" textColor="grey">
          {detail}
        </Paragraph>
      </Block>
      <Flex alignItems="center" gap="2" ml="auto">
        <Strong
          style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
        >
          {amount}
        </Strong>
        {children}
      </Flex>
    </Flex>
  );
}
