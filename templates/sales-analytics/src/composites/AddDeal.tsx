// Adding a deal, in a modal card: who it's with, what it's for, who owns
// it, its stage, its amount and when it should close.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Block,
  Button,
  Buttons,
  Column,
  Columns,
  DateInput,
  Input,
  Modal,
  Select,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { errorMessage } from '../blocks/auth-kit';
import { OPEN_STAGES, REPS, TODAY, addDays } from '../data/seed';
import { salesApi, type Stage } from '../api';

// A `YYYY-MM-DD` day as the date the field works with, and back again.
const dayOf = (date: string) => new Date(`${date}T00:00`);
const isoOf = (day: Date) =>
  [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, '0'),
    String(day.getDate()).padStart(2, '0'),
  ].join('-');
// A day from what's typed: `01/15/2027`, `01152027` or `2027-01-15`. Null when
// it's none of them, or no such day.
const parseDay = (typed: string) => {
  // The year goes last, so one check covers both orders.
  const words = typed.trim().replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$2/$3/$1');
  const parts = /^(?=\d{8}$|\d+\/\d+\/)(\d{1,2})\/?(\d{1,2})\/?(\d{4})$/.exec(
    words
  );
  if (!parts) return null;
  const [month, date, year] = parts.slice(1).map(Number);
  const day = new Date(year, month - 1, date);
  return day.getMonth() === month - 1 && day.getDate() === date ? day : null;
};
const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};
const EARLIEST = dayOf(TODAY);
const USUAL = dayOf(addDays(TODAY, 30));

const PRODUCTS = [
  'Growth plan',
  'Scale plan',
  'Enterprise plan',
  'Invoicing',
  'Terminals',
  'Payroll add-on',
];

/** What the form says aloud, with a new `id` each time. */
interface Said {
  id: string;
  text: string;
}
const sayText = ({ text }: Said) => text;

export function AddDeal({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  // Kept here rather than read from the form: the field's own text is
  // MM/DD/YYYY, or YYYY-MM-DD from a phone's date picker.
  const [close, setClose] = useState<Date | null>(USUAL);
  const [typing, setTyping] = useState(false);
  const [closeProblem, setCloseProblem] = useState<string>();
  // Why a date was refused, said as its field is left, since the focus has gone
  // by then. A send that takes the focus to the day reads it out,
  // so that clears this.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const say = (text: string) =>
    setSaid([{ id: String(++linesRef.current), text }]);
  const closeRef = useRef<HTMLInputElement>(null);
  // The modal stays mounted while it's closed, so each opening starts a
  // fresh form, with no last entry and no last error.
  const [opening, setOpening] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOpening(n => n + 1);
      setClose(USUAL);
      setCloseProblem(undefined);
      setSaid([]);
      setError(undefined);
    }
  }
  // Which opening is showing, read when a request answers: one sent from a
  // form since cancelled leaves the form opened after it alone.
  const openingRef = useRef(opening);
  useEffect(() => {
    openingRef.current = opening;
  }, [opening]);
  const pickClose = (day: Date | null) => {
    setClose(day);
    setCloseProblem(undefined);
    setSaid([]);
  };
  // The day as focus leaves its text, on the way to the calendar's button
  // too, which the field itself doesn't read.
  const readClose = (typed: string) => {
    const day = parseDay(typed);
    if (day && day.getTime() === close?.getTime()) return;
    pickClose(day);
    if (typed.trim() && !day) {
      setCloseProblem('Use MM/DD/YYYY');
      say('Use MM/DD/YYYY');
    }
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!close) return;
    setSaid([]);
    if (close < EARLIEST) {
      setCloseProblem(
        `${EARLIEST.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} or later`
      );
      closeRef.current?.focus();
      return;
    }
    const sentFrom = opening;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await salesApi.addDeal({
        company: String(form.get('company')),
        product: String(form.get('product')),
        owner: String(form.get('owner')),
        stage: String(form.get('stage')) as Stage,
        amount: Number(form.get('amount')),
        close: isoOf(close),
      });
      onAdded();
      if (openingRef.current === sentFrom) onClose();
    } catch (problem) {
      if (openingRef.current === sentFrom) setError(errorMessage(problem));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      type="card"
      active={open}
      onClose={onClose}
      modalCardTitle="Add a deal"
      modalCardFoot={
        <Buttons>
          <Button
            color="primary"
            type="submit"
            form="add-deal"
            isLoading={busy}
          >
            Add the deal
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Buttons>
      }
    >
      <form id="add-deal" key={opening} onSubmit={submit}>
        <StatusRegion items={said} describe={sayText} />
        {error && (
          <PaleNotice color="danger" role="alert">
            {error}
          </PaleNotice>
        )}
        <Input
          label="Company"
          name="company"
          required
          iconLeftName="building"
        />
        <Columns>
          <Column>
            <Select
              label="For"
              name="product"
              isFullwidth
              defaultValue="Growth plan"
            >
              {PRODUCTS.map(product => (
                <option key={product}>{product}</option>
              ))}
            </Select>
          </Column>
          <Column>
            <Select
              label="Owner"
              name="owner"
              isFullwidth
              defaultValue={REPS[0].id}
            >
              {REPS.map(rep => (
                <option key={rep.id} value={rep.id}>
                  {rep.name}
                </option>
              ))}
            </Select>
          </Column>
        </Columns>
        <Columns>
          <Column>
            <Select
              label="Stage"
              name="stage"
              isFullwidth
              defaultValue="Qualified"
            >
              {OPEN_STAGES.map(stage => (
                <option key={stage}>{stage}</option>
              ))}
            </Select>
          </Column>
          <Column>
            <Input
              label="Amount, in dollars"
              name="amount"
              type="number"
              min={500}
              step={500}
              required
              iconLeftName="dollar-sign"
            />
          </Column>
          <Column>
            {/* A phone gets the same field as a laptop. An Intl format makes
                it plain text, read whole as it's left, so a leap day isn't
                checked before its year. The earliest day holds for the
                calendar and lifts for typing, since the field would put back
                the last day without a word. Adding the deal checks it. */}
            <Block
              mb="0"
              // The text alone, since the field's own `onBlur` waits until
              // its calendar is left as well.
              onFocus={({ target }) => {
                if (target instanceof HTMLInputElement) setTyping(true);
              }}
              onBlur={({ target }) => {
                if (!(target instanceof HTMLInputElement)) return;
                setTyping(false);
                readClose(target.value);
              }}
            >
              <DateInput
                label="Expected to close"
                ref={closeRef}
                format={DAY_FORMAT}
                locale="en-US"
                parse={parseDay}
                iconLeftName="handshake"
                triggerIconName="calendar-day"
                openOnFocus={false}
                mobileNative={false}
                appendToBody
                min={typing ? undefined : EARLIEST}
                value={close}
                onChange={pickClose}
                // Always a line here, and short enough to stay one: a line that
                // came as the field is left would move the button out from under
                // the click that left it.
                message={closeProblem ?? 'MM/DD/YYYY'}
                messageColor={closeProblem ? 'danger' : undefined}
                color={closeProblem ? 'danger' : undefined}
                aria-invalid={closeProblem ? true : undefined}
                required
              />
            </Block>
          </Column>
        </Columns>
      </form>
    </Modal>
  );
}
