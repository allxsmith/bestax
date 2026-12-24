import { useState } from 'react';
import {
  Block,
  Checkbox,
  Flex,
  Input,
  Paragraph,
  SegmentedControl,
  Select,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import {
  lasts,
  longDay,
  relativeDay,
  shortDay,
  span,
  time,
} from '../data/dates';
import { SERVICES, personOf, serviceOf } from '../data/salon';
import {
  blockBreak,
  book,
  byEmail,
  canChange,
  clientOf,
  isFree,
  removeVisit,
  useSalon,
  type Opened,
} from '../data/store';
import type { Visit } from '../data/visits';
import { Face } from './Parts';
import { VisitDialog } from './VisitDialog';
import { isEmail, isPhone, problemProps } from './check';

/** Who and when a dialog is about, at its top. */
function Where({ where }: { where: Opened }) {
  const person = personOf(where.who);
  return (
    <Flex
      alignItems="center"
      gap="3"
      className="salon-muted"
      radius="normal"
      p="3"
      mb="4"
    >
      <Face person={person} size="32x32" />
      <Block flexGrow="1" mb="0">
        <Strong display="block">{person.name}</Strong>
        <Span textSize="7">{shortDay(where.day)}</Span>
      </Block>
      <Strong>{time(where.at)}</Strong>
    </Flex>
  );
}

/** Not a name a client's id could be made from. */
const NEW = '+new';

export function AddDialog({
  where,
  onClose,
  onAdded,
}: {
  where: Opened;
  onClose: () => void;
  onAdded: (visit: Visit) => void;
}) {
  const salon = useSalon();
  const person = personOf(where.who);
  const theirs = SERVICES.filter(service => service.by.includes(person.id));
  const fits = theirs.filter(service =>
    isFree(salon, where.who, where.day, where.at, service.slots)
  );
  const [client, setClient] = useState('');
  const [service, setService] = useState(fits[0]?.id ?? '');
  // The one picked, when a booking made since has left it no room.
  const lost = fits.some(each => each.id === service)
    ? undefined
    : serviceOf(service);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });
  const [note, setNote] = useState('');
  const [showing, setShowing] = useState(false);
  const [gone, setGone] = useState(false);
  const same =
    client === NEW && form.email.trim()
      ? byEmail(salon, form.email)
      : undefined;
  // How long they're free for, which is why a service may not be offered.
  let until = where.at;
  while (isFree(salon, where.who, where.day, until, 1)) until += 1;
  const short = theirs.filter(each => !fits.includes(each));
  const problems = showing
    ? {
        client: client ? undefined : 'Pick a client, or add a new one.',
        name: form.name.trim() ? undefined : 'Enter their name.',
        phone: isPhone(form.phone) ? undefined : 'Enter a phone number.',
        email:
          form.email.trim() && !isEmail(form.email)
            ? 'Enter a whole address, or leave it empty.'
            : same &&
              `That's ${same.name}'s address. Pick them in the list above.`,
      }
    : {};
  const submit = () => {
    const wrong = !client
      ? 'add-client'
      : client !== NEW
        ? undefined
        : !form.name.trim()
          ? 'add-name'
          : !isPhone(form.phone)
            ? 'add-phone'
            : same || (form.email.trim() && !isEmail(form.email))
              ? 'add-email'
              : undefined;
    if (wrong) {
      setShowing(true);
      document.getElementById(wrong)?.focus();
      return;
    }
    if (lost) {
      document.getElementById('add-service')?.focus();
      return;
    }
    const picked = serviceOf(service);
    const visit =
      picked &&
      book(
        { ...where, service: picked, note: note.trim() },
        client === NEW
          ? {
              name: form.name.trim(),
              phone: form.phone.trim(),
              email: form.email.trim(),
              reminder: Boolean(form.email.trim()),
            }
          : client
      );
    if (visit) onAdded(visit);
    else setGone(true);
  };
  const clients = [...salon.clients].sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  return (
    <VisitDialog
      title="Add an appointment"
      action={`Book ${time(where.at)}`}
      onClose={onClose}
      onSubmit={submit}
    >
      <Where where={where} />
      <Block role="alert" mb="0">
        {(gone || !fits.length) && (
          <Paragraph textColor="danger" colorShade="on-scheme" mb="4">
            Someone booked this time while the dialog was open. Close it and
            pick another.
          </Paragraph>
        )}
      </Block>
      <Block role="alert" mb="0">
        {lost && fits.length > 0 && (
          <Paragraph textColor="danger" colorShade="on-scheme" mb="4">
            There's no room for {lost.name.toLowerCase()} any more: someone
            booked {person.first} at {time(until)}. Pick another service, or
            close this and pick another time.
          </Paragraph>
        )}
      </Block>
      <Select
        id="add-client"
        label="Client"
        isFullwidth
        value={client}
        onChange={event => setClient(event.target.value)}
        {...problemProps(problems.client)}
      >
        <option value="">Pick a client</option>
        <option value={NEW}>Someone new</option>
        {clients.map(each => (
          <option key={each.id} value={each.id}>
            {each.name}
          </option>
        ))}
      </Select>
      {client === NEW && (
        <>
          <Input
            id="add-name"
            label="Name"
            autoComplete="off"
            value={form.name}
            onChange={event => setForm({ ...form, name: event.target.value })}
            {...problemProps(problems.name)}
          />
          <Input
            id="add-phone"
            label="Phone"
            type="tel"
            autoComplete="off"
            value={form.phone}
            onChange={event => setForm({ ...form, phone: event.target.value })}
            {...problemProps(problems.phone)}
          />
          <Input
            id="add-email"
            label="Email"
            type="email"
            autoComplete="off"
            value={form.email}
            onChange={event => setForm({ ...form, email: event.target.value })}
            {...problemProps(problems.email, 'Optional, for a reminder.')}
          />
        </>
      )}
      <Select
        id="add-service"
        label="Service"
        isFullwidth
        value={service}
        onChange={event => setService(event.target.value)}
        message={
          short.length
            ? `${person.first} is free until ${time(until)}, so there's no room for: ${short
                .map(
                  each => `${each.name.toLowerCase()} (${lasts(each.slots)})`
                )
                .join(', ')}.`
            : `${person.first} is free until ${time(until)}.`
        }
      >
        {lost && (
          <option value={lost.id} disabled>
            {lost.name}, no room
          </option>
        )}
        {fits.map(each => (
          <option key={each.id} value={each.id}>
            {each.name}, {lasts(each.slots)}, {`$${each.price}`}
          </option>
        ))}
      </Select>
      <Input
        id="add-note"
        label="Note"
        placeholder="Optional"
        autoComplete="off"
        value={note}
        onChange={event => setNote(event.target.value)}
      />
    </VisitDialog>
  );
}

export function BreakDialog({
  where,
  onClose,
  onBlocked,
}: {
  where: Opened;
  onClose: () => void;
  onBlocked: (words: string) => void;
}) {
  const salon = useSalon();
  const person = personOf(where.who);
  const [slots, setSlots] = useState(1);
  const [what, setWhat] = useState('Break');
  const [week, setWeek] = useState(false);
  const free = isFree(salon, where.who, where.day, where.at, slots);
  return (
    <VisitDialog
      title="Block a break"
      action={`Block ${time(where.at)}`}
      onClose={onClose}
      onSubmit={() => {
        if (!free) return;
        const days = blockBreak(where, slots, what, week);
        // Taken in another tab a moment ago, which the line above now says.
        if (!days) return;
        onBlocked(
          days > 1
            ? `${person.first} has ${span(where.at, slots)} blocked on ${days} days.`
            : `${person.first} has ${span(where.at, slots)} blocked.`
        );
      }}
    >
      <Where where={where} />
      <Paragraph textWeight="semibold" mb="2" id="break-long">
        For how long
      </Paragraph>
      <SegmentedControl
        aria-labelledby="break-long"
        color="primary"
        value={String(slots)}
        onChange={value => setSlots(Number(value))}
        mb="2"
      >
        <SegmentedControl.Segment value="1">30 min</SegmentedControl.Segment>
        <SegmentedControl.Segment value="2">1 hour</SegmentedControl.Segment>
        <SegmentedControl.Segment value="3">1.5 hours</SegmentedControl.Segment>
      </SegmentedControl>
      <Paragraph
        role="status"
        textSize="7"
        textColor={free ? 'success' : 'danger'}
        colorShade="on-scheme"
        mb="4"
      >
        {free
          ? `Nobody is booked from ${span(where.at, slots)}.`
          : `${person.first} isn't free for all of ${span(where.at, slots)}. Make it shorter.`}
      </Paragraph>
      <Select
        id="break-what"
        label="What for"
        value={what}
        onChange={event => setWhat(event.target.value)}
      >
        {['Break', 'Lunch', 'Training', 'Supplies', 'Leaving early'].map(
          each => (
            <option key={each}>{each}</option>
          )
        )}
      </Select>
      <Checkbox
        checked={week}
        onChange={event => setWeek(event.target.checked)}
      >
        Every day left this week that has the room
      </Checkbox>
      <Paragraph textSize="7" textColor="grey" mt="3">
        Clients see the time as taken, not why.
      </Paragraph>
    </VisitDialog>
  );
}

export function CancelDialog({
  visit,
  onClose,
  onCanceled,
}: {
  visit: Visit;
  onClose: () => void;
  /** `gone` is false for a visit that started meanwhile, and so stays. */
  onCanceled: (words: string, gone: boolean) => void;
}) {
  const salon = useSalon();
  const client = clientOf(salon, visit.client);
  const service = serviceOf(visit.service);
  const [tell, setTell] = useState(true);
  const what = client
    ? `${client.name}, ${service?.name.toLowerCase()}`
    : (visit.what ?? 'Break');
  return (
    <VisitDialog
      title={client ? 'Cancel this visit?' : 'Remove this break?'}
      role="alertdialog"
      action={client ? 'Cancel the visit' : 'Remove the break'}
      danger
      back="Keep it"
      onClose={onClose}
      onSubmit={() => {
        const gone = removeVisit(visit.id);
        onCanceled(
          !gone
            ? `${client?.name} is already checked in, so the visit stays.`
            : client
              ? `${client.name}'s visit is canceled.${tell && client.email ? ' The demo would email them now.' : ''}`
              : `${time(visit.at)} is open again.`,
          gone
        );
      }}
    >
      <Paragraph mb="4">
        <Strong display="block">{what}</Strong>
        {longDay(visit.day)}, {span(visit.at, visit.slots)} with{' '}
        {personOf(visit.who).name}
      </Paragraph>
      {client?.email && (
        <Checkbox
          checked={tell}
          onChange={event => setTell(event.target.checked)}
        >
          Email {client.name.split(' ')[0]} that it's canceled
        </Checkbox>
      )}
      <Paragraph textSize="7" textColor="grey" mt="3">
        {client
          ? canChange(visit)
            ? `There's no charge before ${time(visit.at - 4)} ${relativeDay(visit.day)}. `
            : "It's too late for them to cancel this online. "
          : ''}
        The time opens to everyone right away.
      </Paragraph>
    </VisitDialog>
  );
}
