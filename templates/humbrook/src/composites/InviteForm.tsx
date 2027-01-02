import { useEffect, useId, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  Icon,
  Input,
  Paragraph,
  RadioCard,
  Radios,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  ApiError,
  DemoInbox,
  demoApi,
  errorMessage,
  teamApi,
  type OutboxMessage,
} from '../blocks/auth-kit';
import { useMyTimeZone, useTeam } from '../blocks/scripted-team';
import { addressesIn } from '../data/channels';
import { asLocal } from './days';
import { FormDialog } from './FormDialog';

const MOST = 10;
const ROLES = ['member', 'admin'] as const;

const isEmail = (address: string) => z.email().safeParse(address).success;

const schema = z.object({
  emails: z.string().superRefine((typed, { addIssue }) => {
    const all = addressesIn(typed);
    const wrong = all.filter(one => !isEmail(one));
    if (!all.length) addIssue('Enter an email, like nell@example.com');
    else if (wrong.length)
      addIssue(
        `${wrong.join(' and ')} ${wrong.length === 1 ? 'isn’t an email' : 'aren’t emails'} we can send to`
      );
    else if (all.length > MOST)
      addIssue(`Invite ${MOST} at a time. This is ${all.length}.`);
  }),
  role: z.enum(ROLES),
  note: z.string().trim().max(300, 'Keep the note to 300 characters'),
});

const countOf = (people: string[]) =>
  people.length === 1 ? '1 invitation' : `${people.length} invitations`;

/** Why one wasn't sent, in words that hold on this form. */
function reasonFor(email: string, problem: unknown) {
  const code = problem instanceof ApiError ? problem.code : '';
  if (code === 'member') return `${email} is already on the team.`;
  if (code === 'invited') return `${email} already has an invitation.`;
  return errorMessage(problem);
}

/** Invites people to the team by email, through the account kit's own API. */
export function InviteForm({ onClose }: { onClose: () => void }) {
  const formId = useId();
  const { getTime } = useTeam();
  const timeZone = useMyTimeZone();
  const form = useForm({
    schema,
    defaultValues: { emails: '', role: 'member', note: '' },
  });
  const { isSubmitting } = form.formState;
  const typed = addressesIn(
    useWatch({ control: form.control, name: 'emails' })
  );
  const [sent, setSent] = useState<string[]>([]);
  // The emails that went, from the demo's inbox.
  const [inbox, setInbox] = useState<OutboxMessage[]>([]);
  const [isDone, setIsDone] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);
  // The button that sent them is gone.
  useEffect(() => {
    if (isDone) doneRef.current?.focus();
  }, [isDone]);

  const emailsSent = sent.length > 0 && (
    <div className="invite-emails">
      <DemoInbox messages={inbox} limit={sent.length} />
    </div>
  );

  return (
    <FormDialog
      title={isDone ? 'Invitations sent' : 'Invite people'}
      about={
        isDone
          ? undefined
          : 'Each gets an email with a link that works once, for seven days.'
      }
      cancel={sent.length ? 'Done' : undefined}
      isBusy={isSubmitting}
      focusFirst={() => form.setFocus('emails')}
      onClose={onClose}
      submit={
        !isDone && (
          <FormSubmit color="primary" control={form.control} form={formId}>
            {typed.length ? `Send ${countOf(typed)}` : 'Send the invitation'}
          </FormSubmit>
        )
      }
    >
      {isDone ? (
        <>
          <div ref={doneRef} tabIndex={-1} className="invite-done">
            <Icon name="circle-check" size="small" />
            <Paragraph>
              {countOf(sent)} on the way to {sent.join(', ')}.
            </Paragraph>
          </div>
          {emailsSent}
        </>
      ) : (
        <>
          <Form
            id={formId}
            form={form}
            aria-label="Invite people"
            onSubmit={async ({ emails, role, note }) => {
              const gone: string[] = [];
              const problems: { email: string; text: string }[] = [];
              for (const email of addressesIn(emails)) {
                try {
                  await teamApi.invite(email, role, note || undefined);
                  gone.push(email);
                } catch (problem) {
                  problems.push({ email, text: reasonFor(email, problem) });
                }
              }
              const all = [...sent, ...gone];
              setSent(all);
              const received = await Promise.all(
                gone.map(email => demoApi.outbox(email))
              ).catch(() => []);
              // They went at the time it is here, not at the browser's.
              const sentAt = asLocal(getTime(), timeZone);
              setInbox(before => [
                ...before,
                ...received.flatMap(each =>
                  (each ?? []).slice(0, 1).map(email => ({ ...email, sentAt }))
                ),
              ]);
              if (problems.length) {
                // Those that went leave the field, so a second try is for the rest.
                form.setValue(
                  'emails',
                  problems.map(({ email }) => email).join(', ')
                );
                form.setError(
                  'emails',
                  {
                    message: [
                      ...(gone.length ? [`${countOf(gone)} sent.`] : []),
                      ...new Set(problems.map(({ text }) => text)),
                    ].join(' '),
                  },
                  { shouldFocus: true }
                );
                return;
              }
              setIsDone(true);
            }}
          >
            <Input
              bind={form.field('emails')}
              label="Emails"
              iconLeftName="envelope"
              message="Up to ten, with a comma between."
              inputMode="email"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              required
            />
            <Radios
              bind={form.field('role')}
              label="They join as"
              fieldClassName="join-as"
            >
              <RadioCard
                value="member"
                color="primary"
                title="Member"
                description="Reads and writes in the channels they’re in"
              />
              <RadioCard
                value="admin"
                color="primary"
                title="Admin"
                description="Can also invite people"
              />
            </Radios>
            <TextArea
              bind={form.field('note')}
              label="A note"
              placeholder="Optional"
              rows={2}
            />
          </Form>
          {emailsSent}
        </>
      )}
    </FormDialog>
  );
}
