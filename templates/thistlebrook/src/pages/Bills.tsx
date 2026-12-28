import { useState } from 'react';
import {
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
  Calendar,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { StepUpDialog, withStepUp } from '../blocks/auth-kit';
import {
  Callout,
  Figure,
  PageHeader,
  StatusTag,
  money,
  shortDay,
} from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { bankApi, type Bill, type BillsData } from '../api';
import {
  AutopayDialog,
  BillerDialog,
  PayDialog,
} from '../composites/BillDialogs';
import { isoDay, localDay } from '../data/days';

export const billsLoader = () => bankApi.bills();

// Adding a company to pay, which the API answers with a check that it's you.
export const billsAction = ({ request }: ActionFunctionArgs) =>
  withStepUp(request, ({ name, number, amount, due }) =>
    bankApi.addBiller({ name, number, amount: Number(amount), due })
  );

const count = (bills: number) => `${bills} ${bills === 1 ? 'bill' : 'bills'}`;
const total = (list: { amount: number }[]) =>
  list.reduce((sum, { amount }) => sum + amount, 0);

/** How a bill stands, in words, with an icon where the color says more. */
function BillTag({ bill }: { bill: Bill }) {
  switch (bill.status) {
    case 'paid':
      return (
        <StatusTag color="success" icon="check">
          Paid
        </StatusTag>
      );
    case 'scheduled':
      return (
        <StatusTag color="info" icon="calendar-day">
          Scheduled
        </StatusTag>
      );
    case 'autopay':
      return (
        <StatusTag color="primary" icon="rotate">
          On autopay
        </StatusTag>
      );
    default:
      return bill.days <= 7 ? (
        <StatusTag color="warning" icon="clock">
          {bill.days === 0
            ? 'Due today'
            : `Due in ${bill.days} ${bill.days === 1 ? 'day' : 'days'}`}
        </StatusTag>
      ) : (
        <StatusTag>To pay</StatusTag>
      );
  }
}

const WHEN = {
  paid: 'Paid',
  scheduled: 'Goes out',
  autopay: 'Goes out',
  due: 'Due',
};

/** Every company the customer pays, what's due, and what's been paid. */
export function Bills() {
  const data = useLoaderData<typeof billsLoader>();
  const { bills, paid, accounts, today } = data;
  const [open, setOpen] = useState<{ id: string; pay: boolean }>();
  const [adding, setAdding] = useState(false);
  const [said, setSaid] = useState('');
  const navigate = useNavigate();
  const submit = useSubmit();
  const sending = useNavigation().state !== 'idle';
  const answer = useActionData<typeof billsAction>();
  const [heard, setHeard] = useState(answer);
  if (answer !== heard) {
    setHeard(answer);
    if (answer && 'done' in answer) setAdding(false);
  }
  // The answer comes before the new list does, so its words wait for it.
  const [told, setTold] = useState(answer);
  if (answer !== told && !sending) {
    setTold(answer);
    if (answer && 'done' in answer)
      setSaid(`${answer.done.biller} is on your list.`);
  }
  const stopAdding = () => {
    setAdding(false);
    void navigate('.', { replace: true, preventScrollReset: true });
  };
  const month = today.slice(0, 7);
  // What's still to go out this month: what no one has paid or scheduled yet,
  // and what's scheduled and hasn't gone.
  const dueNow = bills.filter(
    ({ due, left }) => left > 0 && due.startsWith(month)
  );
  const waiting = data.scheduled.filter(({ date }) => date.startsWith(month));
  const toGo = new Set([
    ...dueNow.map(({ id }) => id),
    ...waiting.map(({ biller }) => biller),
  ]).size;
  const toGoAmount =
    dueNow.reduce((sum, { left }) => sum + left, 0) + total(waiting);
  const paidNow = paid.filter(({ date }) => date.startsWith(month));
  const automatic = bills.filter(({ autopay }) => autopay).length;
  const shown = bills.find(({ id }) => id === open?.id);
  const close = () => setOpen(undefined);
  const done = (words: string) => {
    close();
    setSaid(words);
  };
  return (
    <>
      <PageHeader
        title="Pay bills"
        description={
          toGo
            ? `${count(toGo)} still to go out before the new year.`
            : 'Every bill is paid until the new year.'
        }
        actions={
          <Button color="primary" onClick={() => setAdding(true)}>
            <Icon name="plus" />
            <Span>Add a biller</Span>
          </Button>
        }
      />
      {said && (
        <Callout color="success" icon="check" title={said} role="status" />
      )}
      <Columns>
        <Column>
          <Box style={{ height: '100%' }}>
            <Figure
              label="Left this month"
              value={money(toGoAmount)}
              size="3"
              note={count(toGo)}
            />
          </Box>
        </Column>
        <Column>
          <Box style={{ height: '100%' }}>
            <Figure
              label="On autopay"
              value={`${automatic} of ${bills.length}`}
              size="3"
              note="billers"
            />
          </Box>
        </Column>
        <Column>
          <Box style={{ height: '100%' }}>
            <Figure
              label="Paid this month"
              value={money(total(paidNow))}
              size="3"
              note={count(paidNow.length)}
            />
          </Box>
        </Column>
      </Columns>
      <Columns isMultiline>
        <Column size="full" sizeWidescreen="7">
          <SectionBox
            icon="file-invoice"
            title="Your billers"
            note="Soonest first"
          >
            <Block role="list" mb="0">
              {bills.map((bill, at) => (
                <Block key={bill.id} role="listitem" mb="0">
                  {at > 0 && <Divider my="3" />}
                  <BillRow
                    bill={bill}
                    onOpen={pay => {
                      setSaid('');
                      setOpen({ id: bill.id, pay });
                    }}
                  />
                </Block>
              ))}
            </Block>
          </SectionBox>
        </Column>
        <Column size="full" sizeWidescreen="5">
          <BillCalendar data={data} />
        </Column>
      </Columns>
      {shown && open?.pay && (
        <PayDialog
          bill={shown}
          accounts={accounts}
          today={today}
          onClose={close}
          onSaved={done}
        />
      )}
      {shown && !open?.pay && (
        <AutopayDialog bill={shown} onClose={close} onSaved={done} />
      )}
      {adding &&
        (answer && 'stepUp' in answer ? (
          <StepUpDialog
            {...answer.stepUp}
            error={answer.error}
            what="Adding a biller"
            onClose={stopAdding}
          />
        ) : (
          <BillerDialog
            busy={sending}
            error={answer && 'error' in answer ? answer.error : undefined}
            today={today}
            onClose={stopAdding}
            onAdd={biller =>
              void submit(
                { ...biller },
                { method: 'post', preventScrollReset: true }
              )
            }
          />
        ))}
    </>
  );
}

function BillRow({
  bill,
  onOpen,
}: {
  bill: Bill;
  onOpen: (pay: boolean) => void;
}) {
  const due = bill.status === 'due';
  return (
    <Flex alignItems="center" flexWrap="wrap" gap="2">
      <Icon name={bill.icon} textColor="grey" />
      <Block mb="0" flexGrow="1" style={{ flexBasis: '9rem' }}>
        <Paragraph textWeight="medium">{bill.name}</Paragraph>
        <Paragraph textSize="7" textColor="grey">
          {WHEN[bill.status]} {shortDay(bill.when)}
          {bill.left > 0 &&
            bill.left < bill.amount &&
            `, ${money(bill.amount - bill.left)} paid or on its way`}
        </Paragraph>
      </Block>
      <BillTag bill={bill} />
      <Flex alignItems="center" gap="2" ml="auto">
        <Strong
          style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
        >
          {money(bill.left || bill.amount)}
        </Strong>
        <Button
          size="small"
          color={due ? 'primary' : undefined}
          aria-label={`${due ? 'Pay' : 'Change'} ${bill.name}`}
          onClick={() => onOpen(due)}
        >
          {due ? 'Pay' : 'Change'}
        </Button>
      </Flex>
    </Flex>
  );
}

const MARKS = {
  paid: { icon: 'check', color: 'success', word: 'paid' },
  coming: { icon: 'clock', color: 'primary', word: 'coming' },
} as const;

interface Marked {
  mark: keyof typeof MARKS;
  names: string[];
}

/** Each day with a bill, what's on it, and whether it's all paid. */
function markDays({ paid, scheduled, bills }: BillsData) {
  const all = [
    ...paid.map(({ date, title }) => ({ date, title, mark: 'paid' as const })),
    ...scheduled.map(({ date, title }) => ({
      date,
      title,
      mark: 'coming' as const,
    })),
    ...bills
      .filter(({ left }) => left > 0)
      .map(({ due, name }) => ({
        date: due,
        title: name,
        mark: 'coming' as const,
      })),
  ];
  const days = new Map<string, Marked>();
  for (const { date, title, mark } of all) {
    const day = days.get(date);
    days.set(date, {
      // A day with both is still waiting for one.
      mark: day?.mark === 'coming' ? 'coming' : mark,
      names: [...(day?.names ?? []), title],
    });
  }
  return days;
}

/** The month with its bills on their days: a check for paid, a clock for not. */
function BillCalendar({ data }: { data: BillsData }) {
  const days = markDays(data);
  return (
    <SectionBox
      icon="calendar"
      title="When they fall"
      note="A mark on each day with a bill"
      flush
    >
      {/* No frame of its own inside the box's, so a week fits at 320px. */}
      <Calendar
        readOnly
        isFullwidth
        mx="2"
        style={{ padding: 0, border: 0 }}
        locale="en-US"
        aria-label="Bills by day"
        defaultMonth={localDay(data.today)}
        value={localDay(data.today)}
        dayTemplate={date => {
          const day = days.get(isoDay(date));
          return day ? <Icon name={MARKS[day.mark].icon} size="small" /> : null;
        }}
        getDayLabel={(date, label) => {
          const day = days.get(isoDay(date));
          return day
            ? `${label}, ${day.names.join(' and ')}, ${MARKS[day.mark].word}`
            : label;
        }}
      />
      <Flex gap="4" px="5" pt="3" pb="5">
        {Object.values(MARKS).map(({ icon, color, word }) => (
          <Flex key={word} alignItems="center" gap="1">
            <Icon
              name={icon}
              size="small"
              textColor={color}
              colorShade="on-scheme"
            />
            <Span textSize="7">
              {word === 'paid' ? 'Paid' : 'Still to go out'}
            </Span>
          </Flex>
        ))}
      </Flex>
    </SectionBox>
  );
}
