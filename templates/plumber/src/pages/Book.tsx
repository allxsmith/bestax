import { useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import {
  Box,
  Container,
  Input,
  Link,
  Paragraph,
  Select,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { Bill } from '../composites/Bill.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { Panel } from '../composites/Panel.tsx';
import { Problem } from '../composites/Problem.tsx';
import { Times } from '../composites/Times.tsx';
import { between, dayName } from '../format.ts';
import { usePicks, type Draft } from '../picks.tsx';
import { firstName, PHONE, plumberOf, townProblem, TOWNS } from '../site.ts';
import { useLoaded } from '../useLoaded.ts';
import { visits } from '../visits/index.ts';
import { TimeGone, type Slot } from '../visits/types.ts';

const EMPTY: Draft = {
  slotId: '',
  name: '',
  phone: '',
  address: '',
  town: '',
  note: '',
};

/** What a booking has to have. A visit with no job picked needs a word about it. */
const schemaFor = (slots: Slot[] | undefined, hasJobs: boolean) =>
  z
    .object({
      slotId: z.string().min(1, 'Pick a time'),
      name: z.string().trim().min(1, 'Tell us who to ask for'),
      phone: z
        .string()
        .trim()
        .refine(
          value => value.replace(/\D/g, '').length >= 7,
          'Give us a number we can call, like 555-0178'
        ),
      address: z.string().trim().min(1, 'Tell us which door to knock on'),
      town: z.string(),
      note: hasJobs
        ? z.string().trim()
        : z.string().trim().min(1, 'Tell us what’s wrong'),
    })
    .superRefine(({ slotId, town }, check) => {
      const slot = slots?.find(({ id }) => id === slotId);
      // A time kept from before can't be booked until the diary has it too.
      if (slotId && !slot)
        check.addIssue({
          code: 'custom',
          path: ['slotId'],
          message: 'Pick a time',
        });
      const message = townProblem(town, slot?.start);
      if (message) check.addIssue({ code: 'custom', path: ['town'], message });
    });

/** A time, where you are, and the price again. */
export function Book() {
  const navigate = useNavigate();
  const { picks, bill, draft, keepDraft } = usePicks();
  const [search] = useSearchParams();
  const asked = search.get('time');
  const { value, hasFailed, failures, reload } = useLoaded(visits.times);
  // After a reading that failed, the times from the one before can't be relied on.
  const slots = hasFailed ? undefined : value;
  const [problem, setProblem] = useState<{ text: string; count: number }>();
  /** Says what stopped a booking, again when it's the same as before. */
  const tell = (text: string) =>
    setProblem(before => ({ text, count: (before?.count ?? 0) + 1 }));
  const schema = useMemo(
    () => schemaFor(slots, picks.length > 0),
    [slots, picks.length]
  );
  const form = useForm({
    schema,
    defaultValues: draft ?? EMPTY,
  });
  const { isSubmitted, isSubmitSuccessful } = form.formState;
  const slotId = useWatch({ control: form.control, name: 'slotId' });
  const town = useWatch({ control: form.control, name: 'town' });
  const slot = slots?.find(({ id }) => id === slotId);
  const plumber = slot && plumberOf(slot.plumber);

  // The time the link asked for, or the soonest, is picked until the visitor
  // picks one, and the soonest again when the one they had has gone.
  const askedRef = useRef(asked);
  useEffect(() => {
    if (!slots) return;
    const isFree = (id: string | null) => slots.some(each => each.id === id);
    if (isFree(askedRef.current))
      form.setValue('slotId', askedRef.current ?? '');
    else if (!isFree(form.getValues('slotId')))
      form.setValue('slotId', slots[0]?.id ?? '');
    askedRef.current = null;
  }, [form, slots]);

  // A town's answer depends on the day, so either one changing asks again.
  useEffect(() => {
    if (town || isSubmitted) void form.trigger('town');
  }, [form, town, slotId, isSubmitted]);

  // Leaving the page to pick what's wrong keeps what was typed.
  const isBookedRef = useRef(false);
  useEffect(
    () => () => {
      keepDraft(isBookedRef.current ? null : form.getValues());
    },
    [keepDraft, form]
  );

  const pickTime = (id: string) => {
    setProblem(undefined);
    form.setValue('slotId', id, { shouldDirty: true });
  };

  const book = async (values: z.output<typeof schema>) => {
    setProblem(undefined);
    try {
      const { id } = await visits.book({ ...values, jobs: picks });
      isBookedRef.current = true;
      await navigate(`/visit/${id}`, { state: { isNew: true } });
    } catch (error) {
      const isGone = error instanceof TimeGone;
      const left = isGone ? await reload() : undefined;
      tell(
        isGone
          ? left?.length
            ? 'Somebody has just taken that time. We’ve picked our next free one, so look at it before you book.'
            : left
              ? `Somebody has just taken that time, and we have no other to show you. Call ${PHONE}.`
              : `Somebody has just taken that time, and we can’t see the others right now. Try again, or call ${PHONE}.`
          : `That didn’t go through, and nothing is booked. Try again, or call ${PHONE}.`
      );
      // Nothing was booked, so the button goes back to work.
      form.reset(values, { keepValues: true, keepIsSubmitted: true });
    }
  };

  // Until the diary answers there may still be a time to pick.
  const stop = () => {
    if (hasFailed || slots?.length === 0)
      tell(`We need a time before we can book it. Call ${PHONE}.`);
  };

  return (
    <Container className="plain">
      <PageHead title="When can we come?" />
      <Form form={form} onSubmit={book} onInvalid={stop} className="book">
        <div>
          <Box>
            {problem && <Problem key={problem.count} text={problem.text} />}
            <Times
              slots={slots}
              hasFailed={hasFailed}
              failures={failures}
              onRetry={() => {
                setProblem(undefined);
                void reload();
              }}
              value={slotId}
              onChange={pickTime}
              label="When can we come?"
            />
          </Box>
          <Panel title="Where are you?">
            <div className="where">
              <Input
                bind={form.field('name')}
                label="Your name"
                autoComplete="name"
              />
              <Input
                bind={form.field('phone')}
                label="Phone"
                type="tel"
                autoComplete="tel"
              />
              <Input
                bind={form.field('address')}
                label="Address"
                autoComplete="street-address"
              />
              <Select bind={form.field('town')} label="Town" isFullwidth>
                <option value="">Pick one</option>
                {TOWNS.map(({ name }) => (
                  <option key={name}>{name}</option>
                ))}
              </Select>
              <Input
                bind={form.field('note')}
                label={
                  picks.length ? 'Anything we should know?' : 'What’s wrong?'
                }
                placeholder={
                  picks.length
                    ? 'A dog, a gate code, where to park'
                    : 'What it does, and since when'
                }
                autoComplete="off"
              />
            </div>
          </Panel>
        </div>
        <Panel title="Your visit" className="summary">
          <Paragraph>
            {slot && plumber
              ? `${dayName(slot.start)}, ${between(slot)}, with ${firstName(plumber)}`
              : 'Pick a time'}
          </Paragraph>
          <Bill {...bill} />
          {!picks.length && (
            <Link as={RouterLink} to="/" className="more">
              Pick what’s wrong
            </Link>
          )}
          <Paragraph className="quiet">
            You pay after it’s fixed. If it’ll cost more,{' '}
            {plumber ? firstName(plumber) : 'we'} ask{plumber && 's'} first.
          </Paragraph>
          <FormSubmit
            color="primary"
            isFullwidth
            isLoading={form.formState.isSubmitting || isSubmitSuccessful}
          >
            Book it
          </FormSubmit>
        </Panel>
      </Form>
    </Container>
  );
}
