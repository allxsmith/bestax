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
import { Callout } from '../blocks/fintech-kit';
import { bankApi } from '../api';
import { useChange } from './useChange';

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
        <DateRangeInput label="When" value={[from, to]} onChange={setDays} />
        <Paragraph textSize="7" textColor="grey">
          It covers the Everyday card and the virtual one.
        </Paragraph>
      </form>
    </AccountDialog>
  );
}
