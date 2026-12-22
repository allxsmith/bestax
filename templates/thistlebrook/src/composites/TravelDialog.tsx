// A travel notice: where, and the days there, so charges go through.
import { useState, type FormEvent } from 'react';
import {
  Button,
  DateRangeInput,
  Paragraph,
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
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const notice = {
      countries,
      from: from ? isoDay(from) : '',
      to: to ? isoDay(to) : '',
    };
    if (await run(() => bankApi.addTravel(notice))) onSaved();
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
          onChange={setDays}
          message="The first and last day, as MM/DD/YYYY"
        />
        <Paragraph textSize="7" textColor="grey">
          It covers the Everyday card and the virtual one.
        </Paragraph>
      </form>
    </AccountDialog>
  );
}
