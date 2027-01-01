// Logs a note, a call, an email or a meeting on a contact's page, with a
// follow-up task when it's wanted, and an Undo for a slip.
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import {
  Box,
  Checkbox,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  SegmentedControl,
  Select,
  Span,
  TextArea,
  Toast,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { crmApi } from '../api';
import type { Contact, Kind } from '../data/seed';
import { KIND } from './Tags';
import { useCrm } from './useCrm';
import { useSend } from './useSend';

const KINDS: Kind[] = ['call', 'email', 'meeting', 'note'];

const WORDS: Record<Kind, { did: string; outcomes?: string[] }> = {
  call: {
    did: 'Called',
    outcomes: ['Connected', 'Left a voicemail', 'No answer'],
  },
  email: { did: 'Emailed' },
  meeting: { did: 'Met with', outcomes: ['In person', 'Video call'] },
  note: { did: 'Left a note on' },
};

const schema = z.object({
  outcome: z.string(),
  length: z.string().trim(),
  deal: z.string(),
  detail: z
    .string()
    .trim()
    .min(1, 'Write a line, so the team knows what was said.'),
  follow: z.boolean(),
});

export function Composer({ contact }: { contact: Contact }) {
  const { deals } = useCrm();
  const [send, problem] = useSend();
  const [kind, setKind] = useState<Kind>('call');
  /** The kind picked now, for a send that began under another one. */
  const pickedRef = useRef<Kind>(kind);
  const [logged, setLogged] = useState<{ undo: string; label: string }>();
  const words = useRef<HTMLTextAreaElement>(null);
  const about = deals.filter(d => d.company === contact.company && !d.lost);
  /** The form with nothing in it, for one kind of activity. */
  const blank = (one: Kind) => ({
    outcome: WORDS[one].outcomes?.[0] ?? '',
    length: '',
    deal: about[0]?.id ?? '',
    detail: '',
    follow: true,
  });
  const form = useForm({
    schema,
    defaultValues: blank(kind),
    shouldFocusError: false,
  });
  // Once the message is on the page, so a screen reader reads it with the field.
  const { submitCount } = form.formState;
  useEffect(() => {
    if (submitCount && form.getFieldState('detail').invalid)
      words.current?.focus();
  }, [form, submitCount]);
  const { did, outcomes } = WORDS[kind];

  const submit = async ({
    outcome,
    length,
    deal,
    detail,
    follow,
  }: z.output<typeof schema>) => {
    const extra = [length, outcome.toLowerCase()].filter(Boolean);
    const done = await send(async () => {
      const { undo } = await crmApi.log({
        contact: contact.id,
        deal: deal || undefined,
        kind,
        title: [`${did} ${contact.name}`, ...extra].join(', '),
        detail,
        followUp: follow,
      });
      setLogged({ undo, label: KIND[kind].label });
    });
    if (done) form.reset(blank(pickedRef.current));
  };

  return (
    <Box role="region" aria-label="Log activity" mb="5">
      <SegmentedControl
        aria-label="What to log"
        value={kind}
        onChange={value => {
          const next = value as Kind;
          setKind(next);
          pickedRef.current = next;
          // Each kind has its own outcomes, and some have none and no length.
          const { outcome, length } = blank(next);
          form.setValue('outcome', outcome);
          if (!outcome) form.setValue('length', length);
          form.clearErrors();
        }}
        size="small"
        mb="4"
      >
        {KINDS.map(one => (
          <SegmentedControl.Segment key={one} value={one}>
            {KIND[one].label}
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      <Form form={form} onSubmit={submit}>
        <Columns mb="0">
          {outcomes && (
            <>
              <Column>
                <Select
                  label="Outcome"
                  bind={form.field('outcome')}
                  isFullwidth
                >
                  {outcomes.map(outcome => (
                    <option key={outcome}>{outcome}</option>
                  ))}
                </Select>
              </Column>
              <Column>
                <Input
                  label="How long"
                  bind={form.field('length')}
                  placeholder="Such as 15 min"
                />
              </Column>
            </>
          )}
          <Column>
            <Select label="About" bind={form.field('deal')} isFullwidth>
              {about.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
              <option value="">Nothing in particular</option>
            </Select>
          </Column>
        </Columns>
        <TextArea
          ref={words}
          label="What you talked about"
          bind={form.field('detail')}
          rows={3}
          placeholder="And what happens next"
        />
        <Flex
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap="2"
        >
          <Checkbox bind={form.field('follow')}>
            Add a follow-up for Friday
          </Checkbox>
          <FormSubmit color="primary">
            <Icon name="check" />
            <Span>Log the {KIND[kind].label.toLowerCase()}</Span>
          </FormSubmit>
        </Flex>
      </Form>
      {logged && (
        <Toast
          key={logged.undo}
          message={`${logged.label} logged on ${contact.name}’s timeline.`}
          type="success"
          duration={8000}
          pauseOnHover
          actionText="Undo"
          onAction={() => {
            void send(() => crmApi.undoLog(logged.undo));
            // The button goes with the toast, so focus moves to the box, to
            // log it again.
            words.current?.focus();
            setLogged(undefined);
          }}
          onClose={() => setLogged(undefined)}
        />
      )}
      {problem}
    </Box>
  );
}
