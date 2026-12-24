// What the team says among themselves about a conversation.
import { useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Dropdown,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import { PEOPLE, type Conversation, type Note } from '../data/seed';
import { whenInFull } from '../dates';
import { Face } from './Bits';
import { useApp } from './useApp';
import { useMail } from './useMail';
import { isSendKey } from './useShortcuts';

/** A note's words, with each "@name" in it standing out. */
function Words({ text }: { text: string }) {
  const { me, personName } = useMail();
  const names = PEOPLE.map(who => `@${personName(who)}`);
  const parts = text
    .replaceAll('@you', `@${me}`)
    .split(
      new RegExp(
        `(${names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`
      )
    );
  return parts.map((part, k) =>
    names.includes(part) ? (
      <Strong key={k} textColor="inherit" className="mention">
        {part}
      </Strong>
    ) : (
      part
    )
  );
}

export function TeamNote({ note }: { note: Note }) {
  const { personName } = useMail();
  return (
    <Box
      hasShadow={false}
      p="3"
      mb="0"
      bgColor="warning"
      backgroundColorShade="soft"
      textColor="warning"
      colorShade="bold"
      role="group"
      aria-label={`Team note from ${personName(note.by)}`}
    >
      <Flex alignItems="center" gap="1" mb="1">
        <Face who={note.by} />
        <Strong textColor="inherit">{personName(note.by)}</Strong>
        <Span textSize="7" ml="auto">
          {whenInFull(note.at)}
        </Span>
      </Flex>
      <Paragraph>
        <Words text={note.text} />
      </Paragraph>
    </Box>
  );
}

/** Notes begun and not added, by conversation, while the page is open. */
const begun = new Map<string, string>();

/** Writes a note. The @ menu puts a teammate's name in it. */
export function NoteForm({
  conversation,
  autoFocus,
  onDone,
}: {
  conversation: string;
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  const { personName } = useMail();
  const { send } = useApp();
  const id = useId();
  const [text, setHeld] = useState(begun.get(conversation) ?? '');
  const setText = (next: string) => {
    begun.set(conversation, next);
    setHeld(next);
  };
  const [isMissing, setMissing] = useState(false);
  const [isBusy, setBusy] = useState(false);
  const box = () => document.getElementById(id) as HTMLTextAreaElement | null;
  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (isBusy) return;
    if (!text.trim()) {
      setMissing(true);
      box()?.focus();
      return;
    }
    setBusy(true);
    const went = await send(
      () => mailApi.addNote(conversation, text),
      'Note added. Only your team sees it.'
    );
    setBusy(false);
    if (!went) return;
    setText('');
    onDone?.();
  };
  return (
    <form onSubmit={submit} noValidate>
      <TextArea
        id={id}
        rows={2}
        autoFocus={autoFocus}
        label="Team note"
        labelProps={{ className: 'is-sr-only' }}
        placeholder="Add a note, or @ someone"
        value={text}
        readOnly={isBusy}
        color={isMissing ? 'danger' : undefined}
        message={isMissing ? 'Write a few words first.' : undefined}
        messageColor="danger"
        aria-invalid={isMissing || undefined}
        onChange={event => {
          setText(event.target.value);
          setMissing(false);
        }}
        onKeyDown={event => {
          if (isSendKey(event)) void submit();
        }}
      />
      <Flex gap="1" alignItems="center" mt="2">
        <Button type="submit" size="small" color="primary" isLoading={isBusy}>
          <Icon name="lock" />
          <Span>Add note</Span>
        </Button>
        <Dropdown
          up
          icon="at"
          label="Name a teammate"
          className="is-small"
          disabled={isBusy}
        >
          {PEOPLE.filter(who => who !== 'me').map(who => (
            <Dropdown.Item
              key={who}
              as="button"
              onClick={() => {
                setText(
                  `${text}${text && !/\s$/.test(text) ? ' ' : ''}@${personName(who)} `
                );
                setMissing(false);
                requestAnimationFrame(() => box()?.focus());
              }}
            >
              {personName(who)}
            </Dropdown.Item>
          ))}
        </Dropdown>
      </Flex>
    </form>
  );
}

export function Notes({ mail: one }: { mail: Conversation }) {
  return (
    <Flex flexDirection="column" gap="2">
      <Paragraph textSize="7">
        <Icon name="lock" size="small" /> Only your team sees these
      </Paragraph>
      {one.notes.map(note => (
        <TeamNote key={note.id} note={note} />
      ))}
      <NoteForm key={one.id} conversation={one.id} />
    </Flex>
  );
}
