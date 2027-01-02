import { useRef } from 'react';
import { Link, useParams } from 'react-router';
import {
  Button,
  Icon,
  NumberInput,
  SegmentedControl,
  Select,
} from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useKeptFocus } from '../composites/useKeptFocus';
import { useTake } from '../composites/useTake';
import { Unsent } from '../composites/Unsent';
import { useOpenedBill, useTicket } from '../composites/useTicket';
import { useTitle } from '../composites/useTitle';
import {
  EVENLY,
  money,
  MOST_PEOPLE,
  personName,
  piecesOf,
  setPeople,
  setSplit,
  sharesOf,
  splitText,
  wayOf,
  type How,
} from '../lunch';
import { NotFound } from './NotFound';

export function SplitBill() {
  const { place = '' } = useParams();
  return <SplitFor key={place} place={place} />;
}

function SplitFor({ place }: { place: string }) {
  const id = useOpenedBill(place);
  return id === undefined ? <NotFound /> : <SplitAt place={place} id={id} />;
}

const WAYS: { how: How; name: string; icon: string }[] = [
  { how: 'cash', name: 'Cash', icon: 'money-bill-1' },
  { how: 'card', name: 'Card', icon: 'credit-card' },
];

function SplitAt({ place, id }: { place: string; id: string }) {
  const { tab, bill, room } = useTicket(place, id);
  const { waiting, take } = useTake(tab.id);
  const split = tab.split ?? EVENLY;
  const shares = sharesOf(tab, bill, room.taken);
  const { title, text = undefined } = !bill.lines.length
    ? { title: `${tab.name} has ordered nothing` }
    : !bill.owed && shares.every(({ how }) => !how)
      ? { title: `${tab.name} has paid` }
      : splitText(shares, split.isEven, bill.paid);
  useTitle(title);
  // Nor does it change who pays what while a payment is under way.
  const hasStarted = waiting !== undefined || shares.some(({ how }) => how);
  const sharesRef = useRef<HTMLUListElement>(null);
  const doneRef = useRef<HTMLAnchorElement>(null);
  // Paying takes both of somebody's buttons away.
  useKeptFocus(
    shares.map(({ person, how }) => `${person} ${how ?? 'owes'}`),
    () =>
      sharesRef.current?.querySelector<HTMLElement>('button:enabled') ??
      doneRef.current
  );
  return (
    <div className="page">
      <PageHead
        back={{ to: `/pay/${place}`, name: tab.name }}
        title={title}
        text={text}
      />
      <Unsent tab={tab} />
      <div className="split-ways">
        <SegmentedControl
          aria-label="How to split it"
          className="toggle"
          hasAddons={false}
          color="primary"
          value={split.isEven ? 'even' : 'had'}
          onChange={value =>
            setSplit(place, { ...split, isEven: value === 'even' })
          }
        >
          <SegmentedControl.Segment value="even" disabled={hasStarted}>
            Evenly
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="had" disabled={hasStarted}>
            By what they had
          </SegmentedControl.Segment>
        </SegmentedControl>
        <NumberInput
          label="People"
          min={1}
          max={MOST_PEOPLE}
          value={tab.people}
          disabled={hasStarted}
          labels={{ decrease: 'One less', increase: 'One more' }}
          onChange={(people: number) => setPeople(place, people)}
        />
      </div>
      {!split.isEven && (
        <Sheet title="Who had what?" className="whose">
          <ul>
            {piecesOf(bill.lines).map(({ key, name, line, cents }) => {
              const way = wayOf(line);
              const whose = split.whose[key];
              return (
                <li key={key}>
                  <span className="line-name">
                    <strong>{name}</strong>
                    {way && <span>{way}</span>}
                  </span>
                  <span className="line-cents">{money(cents)}</span>
                  <Select
                    aria-label={`Who had ${name}${way ? `, ${way}` : ''}`}
                    disabled={hasStarted}
                    value={
                      whose === undefined || whose >= tab.people
                        ? 'all'
                        : String(whose)
                    }
                    onChange={({ target }) => {
                      const { [key]: _, ...rest } = split.whose;
                      setSplit(place, {
                        isEven: false,
                        whose:
                          target.value === 'all'
                            ? rest
                            : { ...rest, [key]: Number(target.value) },
                      });
                    }}
                  >
                    <option value="all">Shared</option>
                    {shares.map(({ person }) => (
                      <option key={person} value={person}>
                        {personName(person)}
                      </option>
                    ))}
                  </Select>
                </li>
              );
            })}
          </ul>
        </Sheet>
      )}
      <ul className="shares" ref={sharesRef}>
        {shares.map(({ person, cents, how }) => (
          <li key={person}>
            <Sheet
              title={personName(person)}
              aside={<strong className="share-cents">{money(cents)}</strong>}
            >
              {how ? (
                <p className="has-paid">
                  <Icon name="check" />
                  Paid {how === 'cash' ? 'in cash' : 'by card'}
                </p>
              ) : cents ? (
                <div className="share-ways">
                  {WAYS.map(({ how: way, name, icon }) => (
                    <Button
                      key={way}
                      aria-label={`${personName(person)}: ${name}`}
                      isLoading={waiting === person}
                      disabled={
                        tab.draft.length > 0 ||
                        (waiting !== undefined && waiting !== person)
                      }
                      onClick={() => void take(cents, way, person)}
                    >
                      <Icon name={icon} variant="regular" />
                      <span>{name}</span>
                    </Button>
                  ))}
                </div>
              ) : (
                <p className="has-paid is-quiet">Nothing to pay</p>
              )}
            </Sheet>
          </li>
        ))}
      </ul>
      <Sheet className="still-to-pay">
        <span>Still to pay</span>
        <strong>{money(bill.owed)}</strong>
      </Sheet>
      {bill.owed === 0 && (
        <Button
          as={Link}
          ref={doneRef}
          to="/tables"
          color="primary"
          className="split-done"
        >
          Back to the tables
        </Button>
      )}
    </div>
  );
}
