import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { Button, Icon, TextArea } from '@allxsmith/bestax-bulma';
import { Gone } from '../composites/Gone';
import { keepFocus } from '../composites/keepFocus';
import { Card, Sky, Story } from '../composites/Page';
import { Paper } from '../composites/Paper';
import { useTitle } from '../hooks';
import type { Invoice as Sent } from '../office';
import {
  askedBy,
  customerOf,
  daysLate,
  dueOf,
  habitOf,
  personOf,
  spell,
  stateOf,
  totalOf,
} from '../reading';
import { useWork } from '../work';
import {
  capital,
  dayThe,
  firstName,
  fullMonthDay,
  money,
  monthDay,
  ordinal,
} from '../write';

/** A letter asking to be paid, ready to change and send. */
function Remind({ invoice }: { invoice: Sent }) {
  const { office, send } = useWork();
  const { contact } = customerOf(office, invoice.customer);
  const isLate = stateOf(office, invoice) === 'late';
  const due = fullMonthDay(dueOf(invoice)!);
  const you = personOf(office, office.you);
  const [words, setWords] = useState(
    () =>
      `Hello ${firstName(contact.name)},

Invoice ${invoice.n} for ${money(totalOf(invoice.lines))} ${
        isLate
          ? `was due on ${due}. Could you pay it by ${dayThe(askedBy(office))}?`
          : `is due on ${due}, so here it is again.`
      } If something’s wrong with the order, tell me and we’ll put it right.

${you.name}
${office.company.name}`
  );
  const [problem, setProblem] = useState('');
  const [isCalling, setIsCalling] = useState(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef(true);
  const today = office.now.date;
  const isSent = invoice.reminded.includes(today);
  const before = invoice.reminded.length;
  const nth = ['first', 'second', 'third'][before] ?? ordinal(before + 1);
  // Opening and closing the call takes the pressed button away.
  useEffect(() => {
    if (firstRef.current) firstRef.current = false;
    else boxRef.current?.querySelector<HTMLElement>('button, a')?.focus();
  }, [isCalling]);

  if (isSent)
    return (
      <Card title="Reminded today">
        <p className="card-words">
          It went to {contact.name}. {habitOf(office, invoice)}
        </p>
      </Card>
    );
  return (
    <Card
      title={isCalling ? `Call ${contact.name}` : 'Remind them'}
      note={
        isCalling
          ? undefined
          : before
            ? `The ${nth} one. Change anything you like.`
            : 'Change anything you like.'
      }
    >
      <div ref={boxRef}>
        {isCalling ? (
          <>
            <p className="big figure">
              <a href={`tel:${contact.phone}`}>{contact.phone}</a>
            </p>
            <p className="is-quiet card-words">
              Invoice {invoice.n}, {money(totalOf(invoice.lines))}, due {due}.
            </p>
            <div className="foot">
              <Button
                color="primary"
                onClick={event =>
                  void keepFocus(
                    event.currentTarget,
                    send(
                      to => to.note(invoice.n, `Called ${contact.name}`),
                      `The call to ${contact.name} is written down.`
                    )
                  ).then(went => went && setIsCalling(false))
                }
              >
                I called them
              </Button>
              <Button onClick={() => setIsCalling(false)}>Write instead</Button>
            </div>
          </>
        ) : (
          <>
            <TextArea
              ref={fieldRef}
              aria-label={`The reminder to ${contact.name}`}
              rows={9}
              value={words}
              color={problem ? 'danger' : undefined}
              aria-invalid={problem ? true : undefined}
              aria-describedby="remind-note"
              onChange={event => {
                setWords(event.target.value);
                setProblem('');
              }}
            />
            <p
              id="remind-note"
              className={problem ? 'help is-danger' : 'remind-note is-quiet'}
            >
              {problem || (
                <>
                  <Icon name="paperclip" size="small" />
                  The invoice goes with it
                </>
              )}
            </p>
            <div className="foot">
              <Button
                color="primary"
                onClick={event => {
                  if (!words.trim()) {
                    setProblem('Write something first');
                    fieldRef.current?.focus();
                    return;
                  }
                  void keepFocus(
                    event.currentTarget,
                    send(
                      to => to.remind(invoice.n, words.trim()),
                      `The reminder went to ${contact.name}.`
                    )
                  );
                }}
              >
                <Icon name="envelope" />
                <span>Send it</span>
              </Button>
              <Button onClick={() => setIsCalling(true)}>Call instead</Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

export function Invoice() {
  const { office, send } = useWork();
  const { n } = useParams();
  const invoice = office.invoices.find(each => String(each.n) === n);
  useTitle(invoice ? `Invoice ${invoice.n}` : 'Nothing here');
  const back = { to: '/invoices', name: 'All invoices' };
  if (!invoice)
    return (
      <Gone
        title={`There’s no invoice ${n}`}
        words="The number may have a digit wrong."
        back={{ ...back, name: 'See all invoices' }}
      />
    );
  const { name, contact } = customerOf(office, invoice.customer);
  const state = stateOf(office, invoice);
  const total = money(totalOf(invoice.lines));
  const isOwed = state !== 'paid' && state !== 'draft';
  const paidToday = invoice.paid === office.now.date;
  const pay = (isPaid: boolean) => (event: { currentTarget: Element }) =>
    void keepFocus(
      event.currentTarget,
      send(
        to => to.setPaid(invoice.n, isPaid),
        isPaid
          ? `Invoice ${invoice.n} is paid, and ${total} is in the bank.`
          : `Invoice ${invoice.n} isn’t paid after all.`
      )
    );
  let title: string;
  let lead: ReactNode;
  if (state === 'draft') {
    title = `${name}, not sent yet`;
    lead = `${total}, started by ${firstName(personOf(office, invoice.startedBy).name)}.`;
  } else if (state === 'paid') {
    title = `${name} paid you ${total}`;
    lead = `${paidToday ? 'Today' : monthDay(invoice.paid!)}. It was due ${monthDay(dueOf(invoice)!)}.`;
  } else {
    title = `${name} owes you ${total}`;
    lead =
      state === 'late'
        ? `${capital(spell(daysLate(office, invoice)))} late. ${habitOf(office, invoice)}`
        : `Due ${dayThe(dueOf(invoice)!)}. ${invoice.seen ? `${contact.name} has seen it.` : 'Nobody has opened it yet.'}`;
  }
  return (
    <>
      <Sky
        back={back}
        title={title}
        lead={lead}
        actions={
          state === 'draft' ? (
            <Button
              as={Link}
              color="primary"
              to={`/invoices/${invoice.n}/edit`}
            >
              Finish it
            </Button>
          ) : (
            <>
              <Button onClick={() => window.print()}>
                <Icon name="print" />
                <span>Print</span>
              </Button>
              {isOwed ? (
                <Button onClick={pay(true)}>
                  <Icon name="check" />
                  <span>It’s been paid</span>
                </Button>
              ) : paidToday ? (
                <Button onClick={pay(false)}>Not paid after all</Button>
              ) : null}
            </>
          )
        }
      />
      <div className="page invoice">
        <Paper invoice={invoice} />
        <div className="piled invoice-side">
          {isOwed ? <Remind key={invoice.n} invoice={invoice} /> : null}
          <Card title="What’s happened to it">
            <Story entries={invoice.story} />
          </Card>
        </div>
      </div>
    </>
  );
}
