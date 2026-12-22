import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Checkbox,
  Column,
  Columns,
  Icon,
  Input,
  Paragraph,
  Select,
  Strong,
} from '@allxsmith/bestax-bulma';
import {
  downloadCalendarFile,
  formatDay,
  isEmail,
  isPhone,
  problemProps,
} from '../blocks/booking-form';
import { EventList, SignUpDialog } from '../blocks/event-list';
import { DAYS, ORG } from '../content';
import { asEvent, dateOf, dayById, signUpFor, useSignUps } from '../days';
import type { ProgramKey } from '../types';

const EMPTY = { name: '', email: '', phone: '', people: '1' };

type Field = 'name' | 'email' | 'phone' | 'people';
type Problems = Partial<Record<Field, string>>;

const FIELDS: Field[] = ['name', 'email', 'phone', 'people'];

/**
 * The next volunteer days, each with the spots left and a sign-up that opens
 * a dialog. `kind` keeps one program's, and `limit` the first few.
 */
export function VolunteerDays({
  kind,
  limit,
  level = 'h2',
}: {
  kind?: ProgramKey;
  limit?: number;
  level?: 'h2' | 'h3';
}) {
  const signUps = useSignUps();
  const [open, setOpen] = useState<string>();
  const [who, setWho] = useState(EMPTY);
  const [minor, setMinor] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const [sent, setSent] = useState(false);
  // A day signed up for loses its button, which the dialog would hand the
  // focus back to, so the list takes it.
  const listRef = useRef<HTMLDivElement>(null);
  const signedRef = useRef(false);
  useEffect(() => {
    if (open || !signedRef.current) return;
    signedRef.current = false;
    listRef.current?.focus();
  }, [open]);

  const day = dayById(open);
  const event = day && asEvent(day, signUps[day.id]);
  const full = day ? day.taken >= day.cap : false;
  const count = Object.values(problems).filter(Boolean).length;

  const pick = (id: string) => {
    setProblems({});
    setSent(false);
    setOpen(id);
  };

  const field = (key: Field) => ({
    value: who[key],
    onChange: (change: { target: { value: string } }) => {
      setWho(all => ({ ...all, [key]: change.target.value }));
      setProblems(all => ({ ...all, [key]: undefined }));
    },
    ...problemProps(`day-${key}`, problems[key]),
  });

  const submit = () => {
    if (!day) return;
    const left = day.cap - day.taken;
    const found: Problems = {
      name: who.name.trim() ? undefined : 'Enter your name',
      email: isEmail(who.email)
        ? undefined
        : 'Enter an email address, such as jordan@example.com',
      phone: isPhone(who.phone)
        ? undefined
        : 'Enter a phone number, such as (555) 010-4471',
      people:
        full || Number(who.people) <= left
          ? undefined
          : left === 1
            ? 'Only 1 spot is left that day'
            : `Only ${left} spots are left that day`,
    };
    setProblems(found);
    if (FIELDS.some(key => found[key])) return;
    signUpFor(day.id, Number(who.people));
    setSent(true);
    signedRef.current = true;
  };

  const shown = DAYS.filter(one => !kind || one.program === kind);
  const firstName = who.name.trim().split(/\s+/)[0];
  const when = day && formatDay(dateOf(day));

  return (
    <>
      <div ref={listRef} tabIndex={-1}>
        <EventList
          label="Volunteer days"
          level={level}
          items={shown
            .slice(0, limit)
            .map(one => asEvent(one, signUps[one.id]))}
          signUp={{
            label: 'Sign up',
            icon: 'hand-holding-heart',
            onSelect: ({ id }) => pick(id),
            whenFull: { label: 'Join the waitlist', icon: 'list' },
            for: ({ id }) => !signUps[id],
          }}
        />
      </div>
      <SignUpDialog
        event={event}
        onClose={() => setOpen(undefined)}
        title={full ? 'Join the waitlist' : 'Sign up'}
        submit={
          full
            ? { label: 'Join the waitlist', icon: 'list' }
            : { label: 'Sign me up', icon: 'hand-holding-heart' }
        }
        onSubmit={submit}
        error={
          count
            ? {
                title:
                  count === 1
                    ? 'One thing needs a look'
                    : `${count} things need a look`,
                text: 'Each is marked below.',
              }
            : undefined
        }
        sent={
          sent && day
            ? {
                title: full ? 'You’re on the waitlist' : 'You’re on the list',
                children: full ? (
                  <Paragraph className="grove-break">
                    Thank you, {firstName}. We’ll write to{' '}
                    <Strong>{who.email}</Strong> if a spot opens on {when}.
                  </Paragraph>
                ) : (
                  <>
                    <Paragraph mb="2">
                      See you on <Strong>{when}</Strong>, {firstName}.
                    </Paragraph>
                    <Paragraph className="grove-break">
                      The details are on their way to {who.email}. If the
                      weather calls it off, we text {who.phone} by 7 AM.
                    </Paragraph>
                  </>
                ),
                actions: full ? undefined : (
                  <Button
                    onClick={() =>
                      downloadCalendarFile(
                        {
                          id: day.id,
                          day: dateOf(day),
                          time: day.start,
                          reason: { minutes: day.minutes },
                        },
                        {
                          title: `${day.title}, with ${ORG.name}`,
                          location: day.place,
                          uid: `${day.id}@rootward.example`,
                          fileName: 'rootward-volunteer-day.ics',
                        }
                      )
                    }
                  >
                    <Icon name="calendar-plus" />
                    <span>Add to calendar</span>
                  </Button>
                ),
              }
            : undefined
        }
      >
        <Columns isMultiline>
          <Column sizeTablet="half">
            <Input
              label="Name"
              iconLeftName="user"
              autoComplete="name"
              {...field('name')}
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label="Email"
              type="email"
              iconLeftName="envelope"
              autoComplete="email"
              {...field('email')}
            />
          </Column>
          <Column sizeTablet="half">
            <Input
              label="Cell phone, for weather calls"
              type="tel"
              iconLeftName="phone"
              autoComplete="tel"
              {...field('phone')}
            />
          </Column>
          <Column sizeTablet="half">
            <Select
              label="How many of you?"
              iconLeftName="users"
              isFullwidth
              {...field('people')}
            >
              <option value="1">Just me</option>
              {[2, 3, 4, 5, 6].map(people => (
                <option key={people} value={people}>
                  {people} of us
                </option>
              ))}
            </Select>
          </Column>
          <Column size="full">
            <Checkbox
              checked={minor}
              onChange={change => setMinor(change.target.checked)}
            >
              I’m under 18, and an adult is coming with me
            </Checkbox>
          </Column>
        </Columns>
      </SignUpDialog>
    </>
  );
}
