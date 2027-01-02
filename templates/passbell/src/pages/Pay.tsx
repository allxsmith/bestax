import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  Button,
  Icon,
  Input,
  SegmentedControl,
  Title,
} from '@allxsmith/bestax-bulma';
import { Lines, Sums } from '../composites/Lines';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useTake } from '../composites/useTake';
import { Unsent } from '../composites/Unsent';
import { useOpenedBill, useTicket } from '../composites/useTicket';
import { useTitle } from '../composites/useTitle';
import { centsOf, changeText, likelyCash, money, type How } from '../lunch';
import { NotFound } from './NotFound';

export function Pay() {
  const { place = '' } = useParams();
  return <PayFor key={place} place={place} />;
}

function PayFor({ place }: { place: string }) {
  const id = useOpenedBill(place);
  return id === undefined ? <NotFound /> : <PayAt place={place} id={id} />;
}

function PayAt({ place, id }: { place: string; id: string }) {
  const navigate = useNavigate();
  const { tab, bill } = useTicket(place, id);
  const isHereRef = useRef(false);
  useEffect(() => {
    isHereRef.current = true;
    return () => {
      isHereRef.current = false;
    };
  }, []);
  const { waiting, take } = useTake(tab.id);
  const [how, setHow] = useState<How>('cash');
  const notes = likelyCash(bill.owed);
  const [given, setGiven] = useState<string>();
  const [other, setOther] = useState('');
  const { owed } = bill;
  const title = !bill.lines.length
    ? `${tab.name} has ordered nothing`
    : owed
      ? `${tab.name} owes ${money(owed)}`
      : `${tab.name} has paid`;
  useTitle(title);
  const picked = given ?? String(notes[0] ?? 'exact');
  const handed =
    picked === 'exact'
      ? owed
      : picked === 'other'
        ? centsOf(other)
        : Number(picked);
  const back = handed - owed;
  const isEnough = back >= 0;
  const pay = async () => {
    const isPaid = await take(owed, how);
    if (!isPaid) return;
    say(
      `${tab.name} has paid.${how === 'cash' && back > 0 ? ` Give back ${money(back)}.` : ''}`
    );
    if (isHereRef.current) void navigate('/tables');
  };
  const close = bill.isComing ? 'Paid' : 'Paid, and close the table';
  return (
    <div className="page">
      <PageHead back={{ to: '/tables', name: 'Tables' }} title={title} />
      <Unsent tab={tab} />
      <div className="pay">
        <Sheet title="The bill" className="bill">
          <Lines lines={bill.lines} />
          <Sums bill={bill} discount={tab.discount} />
        </Sheet>
        {owed > 0 ? (
          <Sheet className="paying">
            <div className="ways">
              <SegmentedControl
                aria-label="How they pay"
                className="toggle"
                color="primary"
                hasAddons={false}
                value={how}
                onChange={value => setHow(value as How)}
              >
                <SegmentedControl.Segment value="cash">
                  <Icon name="money-bill-1" variant="regular" />
                  <span>Cash</span>
                </SegmentedControl.Segment>
                <SegmentedControl.Segment value="card">
                  <Icon name="credit-card" variant="regular" />
                  <span>Card</span>
                </SegmentedControl.Segment>
              </SegmentedControl>
              <Button as={Link} to={`/pay/${place}/split`}>
                <Icon name="arrows-split-up-and-left" />
                <span>Split it</span>
              </Button>
            </div>
            {how === 'cash' ? (
              <>
                <Title as="h2" id="given">
                  What did they give you?
                </Title>
                <SegmentedControl
                  aria-labelledby="given"
                  color="primary"
                  hasAddons={false}
                  className="toggle notes"
                  value={picked}
                  onChange={setGiven}
                >
                  <SegmentedControl.Segment value="exact">
                    Exact
                  </SegmentedControl.Segment>
                  {notes.map(note => (
                    <SegmentedControl.Segment key={note} value={String(note)}>
                      {money(note).replace(/\.00$/, '')}
                    </SegmentedControl.Segment>
                  ))}
                  <SegmentedControl.Segment value="other">
                    Other
                  </SegmentedControl.Segment>
                </SegmentedControl>
                {picked === 'other' && (
                  <Input
                    label="How much?"
                    inputMode="decimal"
                    autoComplete="off"
                    value={other}
                    onChange={event => setOther(event.target.value)}
                    color={other && !isEnough ? 'danger' : undefined}
                    message={
                      other && !isEnough
                        ? Number.isNaN(handed)
                          ? 'Write it like 52.50'
                          : `That’s ${money(-back)} too little`
                        : undefined
                    }
                  />
                )}
                <div role="status">
                  {isEnough && (
                    <>
                      <p className="give-back">
                        <span>Give back</span> <strong>{money(back)}</strong>
                      </p>
                      <p className="is-quiet">{changeText(back)}</p>
                    </>
                  )}
                </div>
              </>
            ) : (
              <p className="machine" role="status">
                {waiting !== undefined
                  ? 'Waiting for the card machine.'
                  : `The machine will ask for ${money(owed)}.`}
              </p>
            )}
            <Button
              color="primary"
              isFullwidth
              className="is-tall"
              isLoading={waiting !== undefined}
              disabled={tab.draft.length > 0 || (how === 'cash' && !isEnough)}
              onClick={() => void pay()}
            >
              {how === 'cash' ? close : `Ask for ${money(owed)}`}
            </Button>
            <p className="is-quiet">
              A card goes in the card machine on the counter. Passbell only
              hears that it’s paid.
            </p>
          </Sheet>
        ) : (
          <Sheet title="Nothing to pay">
            <Button as={Link} to="/tables" color="primary" isFullwidth>
              Back to the tables
            </Button>
          </Sheet>
        )}
      </div>
    </div>
  );
}
