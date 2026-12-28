import { useId, useState, type FormEvent } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Checkbox,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  Paragraph,
  Span,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { BookingStep } from '../composites/BookingStep';
import { Face, Heading, bookPath } from '../composites/Parts';
import { isEmail, isPhone, problemProps } from '../composites/check';
import {
  DAYS,
  TODAY,
  longDay,
  relativeDay,
  shortDay,
  slotFrom,
  span,
  time,
} from '../data/dates';
import {
  dropDetails,
  keepDetails,
  keptDetails,
  type Details,
} from '../data/details';
import { SALON, SERVICES, doers, personOf, serviceOf } from '../data/salon';
import {
  book,
  byEmail,
  firstOpen,
  inTime,
  isFree,
  useSalon,
} from '../data/store';

type Field = 'name' | 'phone' | 'email';

const check = (form: Record<Field, string>) => {
  const problems: Partial<Record<Field, string>> = {};
  if (!form.name.trim()) problems.name = 'Tell us who to expect.';
  if (!isPhone(form.phone))
    problems.phone = 'Enter a number we can call, such as (555) 014-7720.';
  if (!isEmail(form.email))
    problems.email = form.email.trim()
      ? 'Add the whole address, with its ending, such as .com'
      : 'Enter an email, for your confirmation.';
  return problems;
};

/** The last step: who is coming. */
export function BookConfirm() {
  const id = useId();
  const salon = useSalon();
  const session = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const service = serviceOf(params.get('service')) ?? SERVICES[0];
  // A link here with no time in it takes the first one open.
  const asked = doers(service).find(each => each.id === params.get('who'));
  const [first] = useState(() =>
    firstOpen(salon, asked ? [asked] : doers(service), service.slots)
  );
  // The whole of what the link names, or the first time open: never one's day
  // with the other's hour.
  const wanted = params.get('day');
  const linkedAt = slotFrom(params.get('at'));
  const chosen =
    asked && linkedAt && wanted !== null && DAYS.includes(wanted)
      ? { who: asked.id, day: wanted, at: linkedAt }
      : (first ?? { who: service.by[0], day: TODAY, at: 18 });
  const { day, at } = chosen;
  const person = personOf(chosen.who);
  const known = session ? byEmail(salon, session.user.email) : undefined;
  const by = session?.user.email ?? '';
  const [form, setTyped] = useState<Details>(
    () =>
      keptDetails(by) ?? {
        name: session?.user.name ?? '',
        phone: known?.phone ?? '',
        email: by,
        note: '',
        reminder: !known || !salon.quiet.includes(known.id),
        card: false,
      }
  );
  const setForm = (next: Details) => {
    setTyped(next);
    keepDetails(by, next);
  };
  const [showing, setShowing] = useState(false);
  const problems = showing ? check(form) : {};
  const free =
    DAYS.includes(day) && isFree(salon, person.id, day, at, service.slots);
  // Too close to change online, or to be reminded of.
  const soon = !inTime({ day, at });
  const [sent, setSent] = useState(false);
  const again = bookPath(service, { day });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = Object.keys(check(form)) as Field[];
    if (found.length) {
      setShowing(true);
      document.getElementById(`${id}-${found[0]}`)?.focus();
      return;
    }
    const note = [form.note.trim(), form.card ? 'Has a gift card.' : '']
      .filter(Boolean)
      .join(' ');
    setSent(true);
    const visit = book(
      { who: person.id, day, at, service, note },
      {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        reminder: form.reminder,
      },
      {
        mine: true,
        signedIn:
          session?.user.email.toLowerCase() === form.email.trim().toLowerCase(),
      }
    );
    if (!visit) {
      setSent(false);
      return;
    }
    dropDetails();
    void navigate('/book/booked', { replace: true });
  };
  const text = (field: Field, hint?: string) => ({
    id: `${id}-${field}`,
    value: form[field],
    onChange: (event: { target: { value: string } }) =>
      setForm({ ...form, [field]: event.target.value }),
    ...problemProps(problems[field], hint),
  });

  return (
    <BookingStep
      step={2}
      title="Nearly there"
      lead="Tell us who's coming and we'll save the time."
      rows={[
        ['Service', service.name],
        ['With', person.name],
        ['When', `${shortDay(day)}, ${time(at)}`],
        ['Until', time(at + service.slots)],
        ['Price', `$${service.price}`],
      ]}
      action={full => (
        <Button
          isFullwidth={full}

          type="submit"
          form={`${id}-form`}
          color="primary"
          flexShrink="0"
          disabled={!free || sent}
        >
          Book it
        </Button>
      )}
      note={
        soon
          ? `You pay at the salon. It's less than two hours away, so call ${SALON.phone} to change it.`
          : `You pay at the salon. Move or cancel free until ${time(at - 4)} ${relativeDay(day)}.`
      }
      bar={
        <>
          <Strong display="block">
            {time(at)} with {person.first}
          </Strong>
          <Span textSize="7">Pay {`$${service.price}`} at the salon</Span>
        </>
      }
    >
      <Box>
        <Flex alignItems="center" gap="3" flexWrap="wrap">
          <Face person={person} />
          <Block flexGrow="1" mb="0">
            <Strong display="block">
              {service.name} with {person.name}
            </Strong>
            <Span textSize="7">
              {longDay(day)}, {span(at, service.slots)}
            </Span>
          </Block>
          <Button
            as={RouterLink}
            to={bookPath(service, { day, who: person.id, at: String(at) })}
            size="small"
          >
            <Icon name="pen" />
            <span>Change the time</span>
          </Button>
        </Flex>
        <Block role="alert" mb="0">
          {!free && !sent && (
            <Paragraph textColor="danger" colorShade="on-scheme" mt="4">
              Someone took this time while you were here.{' '}
              <RouterLink to={again}>Pick another one</RouterLink>, and we'll
              carry on.
            </Paragraph>
          )}
        </Block>
      </Box>
      <Box>
        <Flex
          justifyContent="space-between"
          alignItems="baseline"
          flexWrap="wrap"
        >
          <Heading small>Your details</Heading>
          {!session && (
            <Paragraph textSize="7">
              Been before?{' '}
              <RouterLink
                to={`/sign-in?${new URLSearchParams({
                  next: `/book/confirm?${params}`,
                })}`}
              >
                Sign in
              </RouterLink>
            </Paragraph>
          )}
        </Flex>
        <form
          id={`${id}-form`}
          onSubmit={submit}
          noValidate
          aria-label="Your details"
        >
          <Columns isMultiline>
            <Column sizeTablet="half">
              <Input
                label="Name"
                iconLeftName="user"
                autoComplete="name"
                {...text('name')}
              />
            </Column>
            <Column sizeTablet="half">
              <Input
                label="Phone"
                type="tel"
                iconLeftName="phone"
                autoComplete="tel"
                {...text('phone')}
              />
            </Column>
            <Column size="full">
              <Input
                label="Email"
                type="email"
                iconLeftName="envelope"
                autoComplete="email"
                {...text('email')}
              />
            </Column>
            <Column size="full">
              <TextArea
                id={`${id}-note`}
                label="Anything we should know?"
                rows={3}
                value={form.note}
                onChange={event =>
                  setForm({ ...form, note: event.target.value })
                }
                message="Optional. Allergies, a style you like, or how you'd rather not chat."
              />
            </Column>
          </Columns>
          {!soon && (
            <Block mb="2">
              <Checkbox
                checked={form.reminder}
                onChange={event =>
                  setForm({ ...form, reminder: event.target.checked })
                }
              >
                Email me a reminder two hours before
              </Checkbox>
            </Block>
          )}
          <Checkbox
            checked={form.card}
            onChange={event => setForm({ ...form, card: event.target.checked })}
          >
            I have a gift card, and I'll bring it
          </Checkbox>
        </form>
      </Box>
    </BookingStep>
  );
}
