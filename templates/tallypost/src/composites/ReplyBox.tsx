// The box under a conversation: a reply to whoever wrote, saved as a draft
// while it's written, or a note only the team sees.
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Flex,
  Icon,
  Paragraph,
  Span,
  Tabs,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import type { Conversation, Status } from '../data/seed';
import { savedAt as onDay } from '../dates';
import { SavedReplies } from './SavedReplies';
import { NoteForm } from './Notes';
import { useApp } from './useApp';
import { useDraft } from './useDraft';
import { useMail } from './useMail';
import { useSender } from './useSender';
import { isSendKey } from './useShortcuts';

export type Writing = 'reply' | 'note';

const subjectOf = (subject: string) =>
  /^re:/i.test(subject) ? subject : `Re: ${subject}`;

function ReplyForm({
  mail: one,
  focusOn,
}: {
  mail: Conversation;
  /** Changes when a key asks for the box. */
  focusOn: number;
}) {
  const { replyDraft } = useMail();
  const { send: run } = useApp();
  const kept = replyDraft(one.id);
  const {
    fields,
    change,
    send,
    savedAt,
    problem: unsaved,
  } = useDraft(
    kept?.id ?? `reply-${one.id}`,
    {
      conversation: one.id,
      to: [one.person.email],
      cc: [],
      subject: subjectOf(one.subject),
      text: '',
      files: [],
    },
    kept
  );
  const { problem, setProblem, isBusy, trySend } = useSender(send);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const firstRef = useRef(focusOn);
  useEffect(() => {
    if (focusOn !== firstRef.current) boxRef.current?.focus();
  }, [focusOn]);
  const submit = async (then?: Status) => {
    const went = await trySend(fields, then);
    if (went)
      // The mail is loaded by now. This says so.
      await run(
        () => Promise.resolve(),
        `Sent to ${one.person.name}. It’s a demo, so nothing left your browser.`
      );
    else boxRef.current?.focus();
  };
  // Said out loud where it was sent, and only shown in another tab.
  const isOurs = problem?.part === 'send';
  const failed = isOurs ? problem.words : kept?.failed;
  const isMissing = problem?.part === 'text';
  return (
    <form
      noValidate
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void submit();
      }}
    >
      {failed && (
        <PaleNotice
          key={isOurs ? 'ours' : 'kept'}
          color="danger"
          p="3"
          mb="2"
          role={isOurs ? 'alert' : undefined}
        >
          <strong>Not sent.</strong> {failed} We kept it as a draft, and you can
          try again.
        </PaleNotice>
      )}
      <TextArea
        ref={boxRef}
        rows={3}
        label={`Reply to ${one.person.name}`}
        labelProps={{ className: 'is-sr-only' }}
        placeholder={`Reply to ${one.person.name}`}
        value={fields.text}
        color={isMissing ? 'danger' : undefined}
        aria-invalid={isMissing || undefined}
        message={isMissing ? problem.words : undefined}
        messageColor="danger"
        onChange={event => {
          change({ text: event.target.value });
          setProblem(null);
        }}
        onKeyDown={event => {
          if (isSendKey(event)) void submit();
        }}
      />
      <Flex alignItems="center" flexWrap="wrap" gap="1" mt="2">
        <Button type="submit" size="small" color="primary" isLoading={isBusy}>
          <Icon name="paper-plane" />
          <Span>{failed ? 'Try again' : 'Send'}</Span>
        </Button>
        <Button
          type="button"
          size="small"
          isDisabled={isBusy}
          onClick={() => void submit('waiting')}
        >
          Send and mark waiting
        </Button>
        <SavedReplies
          onPick={text => {
            change({
              text: [fields.text.trimEnd(), text].filter(Boolean).join('\n\n'),
            });
            requestAnimationFrame(() => boxRef.current?.focus());
          }}
        />
        <Paragraph textSize="7" ml="auto" className="quiet">
          {unsaved || (savedAt ? `Draft saved ${onDay(savedAt)}` : '')}
        </Paragraph>
      </Flex>
    </form>
  );
}

export function ReplyBox({
  mail: one,
  writing,
  onWriting,
  focusOn,
}: {
  mail: Conversation;
  writing: Writing;
  onWriting: (writing: Writing) => void;
  focusOn: number;
}) {
  const id = useId();
  // A key pressed since this box was drawn, and not on the one before it.
  const [first] = useState(focusOn);
  return (
    <Box
      hasShadow={false}
      p="0"
      mb="0"
      className={writing === 'note' ? 'reply-box is-note' : 'reply-box'}
    >
      <Tabs
        id={id}
        value={writing === 'note' ? 1 : 0}
        onChange={index => onWriting(index ? 'note' : 'reply')}
      >
        <Tabs.List aria-label="What to write">
          <Tabs.Tab index={0}>Reply</Tabs.Tab>
          <Tabs.Tab index={1} icon="lock">
            Team note
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Content>
          <Tabs.Content.Item index={0}>
            <ReplyForm mail={one} focusOn={focusOn} />
          </Tabs.Content.Item>
          <Tabs.Content.Item index={1}>
            {writing === 'note' && (
              <NoteForm
                conversation={one.id}
                autoFocus={focusOn !== first}
                onDone={() => onWriting('reply')}
              />
            )}
          </Tabs.Content.Item>
        </Tabs.Content>
      </Tabs>
    </Box>
  );
}
