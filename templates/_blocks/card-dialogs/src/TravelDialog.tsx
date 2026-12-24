// A travel notice: where, and the days there. It starts from the saved one,
// when there is one, to change or take back.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Block,
  Button,
  DateRangeInput,
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Taginput,
  type DateRangeValue,
} from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../auth-kit/components/AccountDialog.tsx';
import { Callout, useChange } from '../fintech-kit';
import { DAY_FORMAT, isoDay, localDay, parseDay } from './days';

/** Where a card's holder is going, and the first and last day, as YYYY-MM-DD. */
export interface TravelNotice {
  countries: string[];
  from: string;
  to: string;
}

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

// The most countries a notice takes, and what the field says once it has them.
const MOST = 12;
const LETTERS = 40;
const FULL = {
  id: 'full',
  text: `That's ${MOST} countries, the most a notice takes. Remove one to add another.`,
};

/** Why a typed day was refused, to say aloud. */
interface Said {
  id: string;
  end?: 0 | 1;
  text: string;
}
const sayText = ({ text }: Said) => text;

export function TravelDialog({
  notice,
  countries: known = COUNTRIES,
  intro = 'Say where and when, so charges there go through.',
  covers,
  onSave,
  onRemove,
  onSaved,
  onClose,
}: {
  /** The saved notice, to change it. Without one the dialog starts empty. */
  notice?: TravelNotice;
  /** The countries offered as the visitor types. */
  countries?: string[];
  intro?: ReactNode;
  /** The line under the days: which cards the notice covers. */
  covers?: ReactNode;
  /** Saves the notice, and rejects with what to say when it can't. */
  onSave: (notice: TravelNotice) => Promise<unknown>;
  /** Takes the saved notice back. Without it the dialog doesn't offer to. */
  onRemove?: () => Promise<unknown>;
  /** Called once it's saved or removed and the page's figures have loaded again. */
  onSaved: () => void;
  onClose: () => void;
}) {
  const { busy, error, run } = useChange();
  const [countries, setCountries] = useState(notice?.countries ?? []);
  // A country typed and not yet made a tag, which a save takes too.
  const [typed, setTyped] = useState('');
  const [[from, to], setDays] = useState<DateRangeValue>(
    notice ? [localDay(notice.from), localDay(notice.to)] : [null, null]
  );
  const [removing, setRemoving] = useState(false);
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
  const isFull = countries.length >= MOST;
  const readDay = (end: 0 | 1, text: string) => {
    const asked = text.trim();
    const day = parseDay(asked);
    settle(
      end,
      asked && !day
        ? `“${asked}” isn't a date`
        : day && end === 1 && from && day < from
          ? `${asked} comes before the first day`
          : undefined
    );
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const last = typed.trim();
    const isNew =
      last &&
      !countries.some(name => name.toLowerCase() === last.toLowerCase());
    const next = {
      countries: isNew ? [...countries, last] : countries,
      from: from ? isoDay(from) : '',
      to: to ? isoDay(to) : '',
    };
    // The alert gives this one, and not the other end's.
    setSaid(now => now.filter(({ end }) => end !== (refused[0] ? 0 : 1)));
    const saved = await run(async () => {
      if (wrong) throw new Error(`${wrong}. Type that day again, then save.`);
      // A name pasted in as a tag doesn't meet the field's own limit.
      if (next.countries.some(name => name.length > LETTERS))
        throw new Error(`Name each country in ${LETTERS} letters at most.`);
      await onSave(next);
    });
    if (saved) onSaved();
  };
  const remove = async () => {
    setRemoving(true);
    if (onRemove && (await run(onRemove))) onSaved();
    setRemoving(false);
  };
  return (
    <AccountDialog
      icon="plane"
      title="Travel notice"
      intro={intro}
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="travel-notice"
            color="primary"
            isLoading={busy && !removing}
            disabled={removing}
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
          data={known}
          openOnFocus
          placeholder="Add a country"
          value={countries}
          onChange={tags => setCountries(tags.map(String))}
          onTyping={setTyped}
          onAdd={() => setTyped('')}
          maxTags={MOST}
          maxlength={LETTERS}
          hasCounter={false}
          message={isFull ? FULL.text : undefined}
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
          <StatusRegion
            items={isFull ? [...said, FULL] : said}
            describe={sayText}
          />
        </Block>
        {covers && (
          <Paragraph textSize="7" textColor="grey">
            {covers}
          </Paragraph>
        )}
        {notice && onRemove && (
          <Button
            type="button"
            size="small"
            mt="4"
            isLoading={removing}
            disabled={busy}
            onClick={() => void remove()}
          >
            <Icon name="trash" />
            <Span>Remove the notice</Span>
          </Button>
        )}
      </form>
    </AccountDialog>
  );
}
