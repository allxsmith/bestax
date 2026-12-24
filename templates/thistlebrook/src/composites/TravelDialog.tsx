// A travel notice: where, and the days there, so charges go through.
import { useRef, useState, type FormEvent } from 'react';
import {
  Block,
  Button,
  DateRangeInput,
  Paragraph,
  StatusRegion,
  Taginput,
  type DateRangeValue,
} from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import { Callout, useChange } from '../blocks/fintech-kit';
import { bankApi } from '../api';

const COUNTRIES = [
  'Argentina',
  'Canada',
  'Denmark',
  'Greece',
  'Iceland',
  'Japan',
  'Kenya',
  'Mexico',
  'Morocco',
  'New Zealand',
  'Portugal',
  'Vietnam',
];

/** A picked day as YYYY-MM-DD, on the visitor's own calendar. */
const isoDay = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

/** The `format` that shows a day as MM/DD/YYYY. */
const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};

/**
 * A day from what's typed, `01/15/2027` or `01152027`, or from a phone's own
 * field, `2027-01-15`. Null when it's none of them, or no such day.
 */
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

/** Why a typed day was refused, to say aloud. */
interface Said {
  id: string;
  end: 0 | 1;
  text: string;
}
const sayText = ({ text }: Said) => text;

export function TravelDialog({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: () => void;
}) {
  const { busy, error, run } = useChange();
  const [countries, setCountries] = useState<string[]>([]);
  const [[from, to], setDays] = useState<DateRangeValue>([null, null]);
  // What was typed for each day, when the field can't take it: it puts back the
  // day it had, so the line under it says why, and saving stops while either end
  // has one. An end's goes when that end is left with a day that reads, or takes
  // one, typed or picked, even the day it had. Nothing else clears it, such as
  // the other end, or the calendar closed with nothing picked.
  const [refused, setRefused] = useState<[string?, string?]>([]);
  // Each said once, soon after the end is left, unless it goes before then or an
  // alert gives it first.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const settle = (end: 0 | 1, why?: string) => {
    setRefused(([a, b]) => (end === 0 ? [why, b] : [a, why]));
    const id = String(++linesRef.current);
    setSaid(now => [
      ...now.filter(line => line.end !== end),
      ...(why ? [{ id, end, text: why }] : []),
    ]);
  };
  const wrong = refused[0] ?? refused[1];
  const readDay = (end: 0 | 1, text: string) => {
    const typed = text.trim();
    const day = parseDay(typed);
    settle(
      end,
      typed && !day
        ? `“${typed}” isn't a date`
        : day && end === 1 && from && day < from
          ? `${typed} comes before the first day`
          : undefined
    );
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const notice = {
      countries,
      from: from ? isoDay(from) : '',
      to: to ? isoDay(to) : '',
    };
    // The alert gives this one, and not the other end's.
    setSaid(now => now.filter(({ end }) => end !== (refused[0] ? 0 : 1)));
    const saved = await run(async () => {
      if (wrong) throw new Error(`${wrong}. Type that day again, then save.`);
      await bankApi.addTravel(notice);
    });
    if (saved) onSaved();
  };
  return (
    <AccountDialog
      icon="plane"
      title="Travel notice"
      intro="Say where and when, so charges there go through."
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="travel-notice"
            color="primary"
            isLoading={busy}
          >
            Save the notice
          </Button>
        </DialogActions>
      }
    >
      <form id="travel-notice" onSubmit={event => void save(event)}>
        {error && (
          <Callout
            color="danger"
            icon="circle-exclamation"
            title={error}
            role="alert"
          />
        )}
        <Taginput
          label="Where"
          data={COUNTRIES}
          openOnFocus
          placeholder="Add a country"
          value={countries}
          onChange={tags => setCountries(tags.map(String))}
        />
        {/* An Intl format makes each end plain text, read whole. The calendar
            opens from its button, since one that opened with the field would
            take the focus from anyone typing. A phone gets the same field,
            since its own two dates don't fit side by side, and with no icon
            on the left both days fit on the narrowest one. */}
        <Block
          mb="0"
          // Each day is read as its own input is left. The range's `onBlur`
          // waits until both are, and the first has gone back by then.
          onBlur={({ target, currentTarget }) => {
            // The start comes first, and the calendar's button isn't one.
            if (target instanceof HTMLInputElement)
              readDay(
                target === currentTarget.querySelector('input') ? 0 : 1,
                target.value
              );
          }}
        >
          <DateRangeInput
            label="When"
            format={DAY_FORMAT}
            locale="en-US"
            parse={parseDay}
            iconLeftName=""
            triggerIconName="calendar-day"
            openOnFocus={false}
            mobileNative={false}
            value={[from, to]}
            onChange={next => {
              setDays(next);
              // An end this left alone is the same Date, and a day picked again
              // is a new one.
              if (next[0] !== from) settle(0);
              if (next[1] !== to) settle(1);
            }}
            message={wrong ?? 'The first and last day, as MM/DD/YYYY'}
            messageColor={wrong ? 'danger' : undefined}
            aria-invalid={wrong ? true : undefined}
          />
          <StatusRegion items={said} describe={sayText} />
        </Block>
        <Paragraph textSize="7" textColor="grey">
          It covers the Everyday card and the virtual one.
        </Paragraph>
      </form>
    </AccountDialog>
  );
}
