// What a customer does with a bill: pay it, leave it to autopay, or add a
// company to the list.
import { useState, type FormEvent } from 'react';
import {
  Button,
  Column,
  Columns,
  Input,
  RadioCard,
  Radios,
  Select,
  Switch,
} from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import {
  Callout,
  ChoiceGrid,
  ending,
  money,
  shortDay,
  typedAmount,
  useChange,
} from '../blocks/fintech-kit';
import { bankApi, type AccountChoice, type AccountId, type Bill } from '../api';
import { fullDay } from '../data/days';
import { dayAfter } from '../data/moves';
import { AccountNumber, numberProblem } from './AccountNumber';
import { AmountField } from './AmountField';
import { DayField } from './DayField';

function Problem({ text }: { text?: string }) {
  return text ? (
    <Callout
      color="danger"
      icon="circle-exclamation"
      title={text}
      role="alert"
    />
  ) : null;
}

/** Pays one bill, whole or in part, on a day up to the one it's due. */
export function PayDialog({
  bill,
  accounts,
  today,
  onClose,
  onSaved,
}: {
  bill: Bill;
  accounts: AccountChoice[];
  today: string;
  onClose: () => void;
  onSaved: (words: string) => void;
}) {
  const { busy, error, run } = useChange();
  const [how, setHow] = useState('whole');
  const [text, setText] = useState('');
  const [from, setFrom] = useState<AccountId>('checking');
  const [date, setDate] = useState(today);
  const [auto, setAuto] = useState(bill.autopay);
  const [refused, setRefused] = useState<string>();
  const [tried, setTried] = useState(false);
  const amount = how === 'whole' ? bill.left : typedAmount(text);
  const holds = accounts.find(({ id }) => id === from)!.balance;
  const problem =
    how === 'part' && !(amount >= 0.01)
      ? 'Give an amount, such as 20.00.'
      : how === 'part' && amount > bill.left
        ? `The bill is ${money(bill.left)}.`
        : undefined;
  const pay = async (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (problem) {
      document.getElementById('bill-amount')?.focus();
      return;
    }
    const paid = await run(async () => {
      if (refused) throw new Error(`${refused}. Type that day again.`);
      if (!date) throw new Error('Pick the day to pay it.');
      await bankApi.payBill({
        id: bill.id,
        from,
        amount,
        date,
        autopay: auto,
      });
    });
    if (paid) {
      onSaved(
        date === today
          ? `Paid ${money(amount)} to ${bill.name}.`
          : `${money(amount)} goes to ${bill.name} on ${shortDay(date)}.`
      );
    }
  };
  return (
    <AccountDialog
      icon={bill.icon}
      title={`Pay ${bill.name}`}
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="pay-bill"
            color="primary"
            isLoading={busy}
          >
            {amount >= 0.01 ? `Pay ${money(amount)}` : 'Pay'}
          </Button>
        </DialogActions>
      }
    >
      <form id="pay-bill" noValidate onSubmit={event => void pay(event)}>
        <Problem text={error} />
        <Radios label="How much" name="how" value={how} onChange={setHow}>
          <ChoiceGrid>
            <RadioCard
              value="whole"
              title="The whole bill"
              description={`${money(bill.left)}, due ${shortDay(bill.due)}`}
            />
            <RadioCard
              value="part"
              title="Another amount"
              description="The rest stays due"
            />
          </ChoiceGrid>
        </Radios>
        {how === 'part' && (
          <AmountField
            id="bill-amount"
            label="Amount"
            value={text}
            onChange={setText}
            hint={`Up to ${money(bill.left)}`}
            problem={tried ? problem : undefined}
          />
        )}
        <Columns mb="0">
          <Column sizeTablet="half">
            <Select
              label="Pay from"
              isExpanded
              isFullwidth
              value={from}
              onChange={event => setFrom(event.target.value as AccountId)}
              message={`Holds ${money(holds)}`}
            >
              {accounts.map(({ id, name, last4 }) => (
                <option key={id} value={id}>
                  {name} {ending(last4)}
                </option>
              ))}
            </Select>
          </Column>
          <Column sizeTablet="half">
            <DayField
              id="bill-day"
              label="On"
              value={date}
              min={today}
              max={bill.due}
              onChange={setDate}
              onRefused={setRefused}
            />
          </Column>
        </Columns>
        <Switch
          checked={auto}
          onChange={event => setAuto(event.target.checked)}
        >
          Pay it by itself from now on
        </Switch>
      </form>
    </AccountDialog>
  );
}

/** Whether a biller is paid by itself. */
export function AutopayDialog({
  bill,
  onClose,
  onSaved,
}: {
  bill: Bill;
  onClose: () => void;
  onSaved: (words: string) => void;
}) {
  const { busy, error, run } = useChange();
  const [on, setOn] = useState(bill.autopay);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => bankApi.setBillAutopay(bill.id, on))) {
      onSaved(
        on
          ? `${bill.name} is on autopay.`
          : `${bill.name} is off autopay, so its next bill is yours to pay.`
      );
    }
  };
  return (
    <AccountDialog
      icon={bill.icon}
      title={bill.name}
      intro={
        bill.status === 'paid'
          ? `Paid ${shortDay(bill.when)}.`
          : bill.status === 'scheduled'
            ? `The rest goes out ${fullDay(bill.when)}.`
            : `${money(bill.left)}, due ${fullDay(bill.due)}.`
      }
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="bill-autopay"
            color="primary"
            isLoading={busy}
          >
            Save
          </Button>
        </DialogActions>
      }
    >
      <form id="bill-autopay" onSubmit={event => void save(event)}>
        <Problem text={error} />
        <Switch checked={on} onChange={event => setOn(event.target.checked)}>
          Pay the whole bill from Checking on the day it&apos;s due
        </Switch>
      </form>
    </AccountDialog>
  );
}

export interface NewBiller {
  name: string;
  number: string;
  amount: string;
  due: string;
}

/** A company to pay, which asks for a check that it's you before it's added. */
export function BillerDialog({
  busy,
  error,
  today,
  onAdd,
  onClose,
}: {
  busy: boolean;
  error?: string;
  today: string;
  onAdd: (biller: NewBiller) => void;
  onClose: () => void;
}) {
  const [biller, setBiller] = useState<NewBiller>({
    name: '',
    number: '',
    amount: '',
    due: dayAfter(today, 14),
  });
  const [refused, setRefused] = useState<string>();
  const [tried, setTried] = useState(false);
  const [stopped, setStopped] = useState<string>();
  const change = (more: Partial<NewBiller>) =>
    setBiller(was => ({ ...was, ...more }));
  const number = numberProblem(biller.number);
  const amount =
    typedAmount(biller.amount) >= 0.01
      ? undefined
      : 'Give an amount, such as 20.00.';
  const add = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    const wrong = number ? 'biller-number' : amount ? 'biller-amount' : null;
    const day = refused
      ? `${refused}. Type that day again.`
      : biller.due
        ? undefined
        : 'Pick the day the bill is due.';
    setStopped(wrong ? undefined : day);
    if (wrong) document.getElementById(wrong)?.focus();
    else if (!day) {
      onAdd({
        ...biller,
        name: biller.name.trim(),
        amount: String(typedAmount(biller.amount)),
      });
    }
  };
  return (
    <AccountDialog
      icon="file-invoice"
      title="Add a biller"
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="new-biller"
            color="primary"
            isLoading={busy}
          >
            Check it&apos;s me
          </Button>
        </DialogActions>
      }
    >
      <form id="new-biller" onSubmit={add}>
        <Problem text={stopped ?? error} />
        <Input
          id="biller-name"
          label="Company"
          autoComplete="off"
          maxLength={40}
          required
          pattern=".*\S.*"
          value={biller.name}
          onChange={event => change({ name: event.target.value })}
        />
        <AccountNumber
          id="biller-number"
          label="Your account number with them"
          value={biller.number}
          onChange={digits => change({ number: digits })}
          problem={tried ? number : undefined}
        />
        <Columns mb="0">
          <Column sizeTablet="half">
            <AmountField
              id="biller-amount"
              label="This bill"
              value={biller.amount}
              onChange={text => change({ amount: text })}
              problem={tried ? amount : undefined}
            />
          </Column>
          <Column sizeTablet="half">
            <DayField
              id="biller-due"
              label="Due"
              value={biller.due}
              min={today}
              max={dayAfter(today, 365)}
              onChange={due => change({ due })}
              onRefused={setRefused}
            />
          </Column>
        </Columns>
      </form>
    </AccountDialog>
  );
}
