// A new message, or a draft picked up again: docked over the page's corner on
// a wide window, in a pane of the drafts, or the whole page on a phone.
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Block,
  Button,
  Flex,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Span,
  Taginput,
  TextArea,
  type TaginputTag,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { isAddress } from '../api';
import { savedAt as onDay } from '../dates';
import { FileCard } from './Thread';
import { SavedReplies } from './SavedReplies';
import { useApp } from './useApp';
import { useContacts } from './useContacts';
import { useDraft } from './useDraft';
import { useMail } from './useMail';
import { useSender } from './useSender';
import { isSendKey } from './useShortcuts';

const EMPTY = { to: [], cc: [], subject: '', text: '', files: [] };

function People({
  id: given,
  label,
  value,
  onChange,
  onTyping,
  problem,
  isFirst,
  onLeave,
}: {
  id?: string;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  onTyping: (text: string) => void;
  problem?: string;
  isFirst?: boolean;
  /** Focus has gone from the field and its tags. */
  onLeave: () => void;
}) {
  const contacts = useContacts();
  const toTag = (address: string): TaginputTag => ({
    value: address,
    label: contacts.get(address) ?? address,
  });
  const madeId = useId();
  const id = given ?? madeId;
  useEffect(() => {
    if (isFirst) document.getElementById(id)?.focus();
  }, [id, isFirst]);
  return (
    <Taginput
      id={id}
      label={label}
      value={value.map(toTag)}
      data={[...contacts]
        .filter(([address]) => !value.includes(address))
        .map(([address, name]) => `${name} <${address}>`)}
      createTag={typed => toTag(addressIn(typed))}
      onChange={tags =>
        onChange(tags.map(tag => (typeof tag === 'string' ? tag : tag.value)))
      }
      onTyping={onTyping}
      onBlur={onLeave}
      tagTemplate={tag => {
        const address = typeof tag === 'string' ? tag : tag.value;
        return (
          <span title={address}>
            {!isAddress(address) && (
              <Icon
                name="circle-exclamation"
                size="small"
                textColor="danger"
                colorShade="on-scheme"
                mr="1"
                ariaLabel="Not a whole address:"
              />
            )}
            {contacts.get(address) ?? address}
          </span>
        );
      }}
      hasCounter={false}
      keepOpen={false}
      placeholder={value.length ? 'Add' : 'A name or an address'}
      color={problem ? 'danger' : undefined}
      message={problem}
      messageColor="danger"
    />
  );
}

/** The address in "Hattie Vance <hattie.vance@example.com>", or as typed. */
const addressIn = (typed: string) =>
  (/<([^>]+)>\s*$/.exec(typed)?.[1] ?? typed).trim();

export function Composer({
  id,
  actions,
  onClose,
  onSent,
  titleAs = 'strong',
  closesOnEscape = false,
}: {
  id: string;
  /** Buttons beside the title, such as the one that shrinks it. */
  actions?: ReactNode;
  onClose: () => void;
  onSent: () => void;
  titleAs?: 'strong' | 'h1' | 'h2';
  closesOnEscape?: boolean;
}) {
  const { drafts } = useMail();
  const { send: run } = useApp();
  const kept = drafts.find(d => d.id === id);
  // Whether there was something here already, which is worth a word.
  const [found, setFound] = useState(kept?.failed ? undefined : kept?.savedAt);
  const {
    fields,
    change,
    clear,
    send,
    savedAt,
    problem: unsaved,
  } = useDraft(id, EMPTY, kept);
  const { problem, setProblem, isBusy, trySend } = useSender(send);
  const [hasCc, setCc] = useState(fields.cc.length > 0);
  const typedRef = useRef({ to: '', cc: '' });
  const filesRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  // Each typed address made a tag draws its field again, empty.
  const [round, setRound] = useState(0);
  const toId = useId();
  const ccId = useId();
  const [startsFilled] = useState(fields.to.length > 0);
  useEffect(() => {
    if (startsFilled) textRef.current?.focus();
  }, [startsFilled]);
  // It may be closed, and another opened, while this one is still going out.
  const isHereRef = useRef(false);
  useEffect(() => {
    isHereRef.current = true;
    return () => {
      isHereRef.current = false;
    };
  }, []);
  const Heading = titleAs;

  /** Adds an address that's typed and has no tag yet, and returns it all. */
  const addTyped = () => {
    const more = (part: 'to' | 'cc') => {
      const last = addressIn(typedRef.current[part]);
      return last && !fields[part].includes(last)
        ? [...fields[part], last]
        : fields[part];
    };
    const whole = { ...fields, to: more('to'), cc: more('cc') };
    if (typedRef.current.to || typedRef.current.cc) {
      typedRef.current = { to: '', cc: '' };
      change(whole);
      setRound(round + 1);
    }
    return whole;
  };
  // What's wrong gets the focus, and its field says why.
  useEffect(() => {
    if (problem?.part === 'to') document.getElementById(toId)?.focus();
    if (problem?.part === 'cc') document.getElementById(ccId)?.focus();
    if (problem?.part === 'text') textRef.current?.focus();
  }, [problem, toId, ccId]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const whole = addTyped();
    if (!(await trySend(whole))) return;
    await run(
      () => Promise.resolve(),
      'Sent. It’s a demo, so nothing left your browser.'
    );
    if (isHereRef.current) onSent();
  };
  // Said out loud where it was sent, and only shown in another tab.
  const isOurs = problem?.part === 'send';
  const failed = isOurs ? problem.words : kept?.failed;

  return (
    <form
      className="composer"
      onSubmit={submit}
      noValidate
      onKeyDown={event => {
        if (isSendKey(event)) {
          event.preventDefault();
          void submit();
        }
        if (
          event.key === 'Escape' &&
          closesOnEscape &&
          !event.defaultPrevented
        ) {
          event.stopPropagation();
          addTyped();
          onClose();
        }
      }}
    >
      <Flex alignItems="center" px="3" py="1" className="composer-head">
        <Heading className="composer-title">
          {fields.subject || 'New message'}
        </Heading>
        {actions}
        <IconButton
          icon="xmark"
          color="text"
          aria-label="Close and keep the draft"
          onClick={onClose}
        />
      </Flex>
      <div className="composer-body">
        {failed && (
          <PaleNotice
            key={isOurs ? 'ours' : 'kept'}
            color="danger"
            p="3"
            mb="3"
            role={isOurs ? 'alert' : undefined}
          >
            <Icon name="triangle-exclamation" size="small" />{' '}
            <strong>Not sent.</strong> {failed} We kept it as a draft, and you
            can try again.
          </PaleNotice>
        )}
        {!failed && found && (
          <PaleNotice color="primary" p="3" mb="3">
            <Flex alignItems="center" flexWrap="wrap" gap="2">
              <Span flexGrow="1">
                Picked up where you left off {onDay(found)}.
              </Span>
              <Button
                type="button"
                size="small"
                onClick={async () => {
                  setFound(undefined);
                  await clear();
                }}
              >
                Start over
              </Button>
            </Flex>
          </PaleNotice>
        )}
        <Block className="to-field" mb="3">
          <People
            key={`to-${round}`}
            id={toId}
            label="To"
            onLeave={addTyped}
            value={fields.to}
            isFirst={!startsFilled && !round}
            onTyping={now => {
              typedRef.current.to = now;
            }}
            problem={problem?.part === 'to' ? problem.words : undefined}
            onChange={to => {
              typedRef.current.to = '';
              change({ to });
              setProblem(null);
            }}
          />
          {!hasCc && (
            <Button
              type="button"
              color="ghost"
              size="small"
              className="add-cc"
              onClick={() => setCc(true)}
            >
              Add Cc
            </Button>
          )}
        </Block>
        {hasCc && (
          <Block mb="3">
            <People
              key={`cc-${round}`}
              id={ccId}
              label="Cc"
              problem={problem?.part === 'cc' ? problem.words : undefined}
              onLeave={addTyped}
              value={fields.cc}
              onTyping={now => {
                typedRef.current.cc = now;
              }}
              onChange={cc => {
                typedRef.current.cc = '';
                change({ cc });
                setProblem(null);
              }}
            />
          </Block>
        )}
        <Input
          label="Subject"
          value={fields.subject}
          onChange={event => change({ subject: event.target.value })}
        />
        <TextArea
          ref={textRef}
          label="Message"
          rows={8}
          value={fields.text}
          color={problem?.part === 'text' ? 'danger' : undefined}
          aria-invalid={problem?.part === 'text' || undefined}
          message={problem?.part === 'text' ? problem.words : undefined}
          messageColor="danger"
          onChange={event => {
            change({ text: event.target.value });
            setProblem(null);
          }}
        />
        {fields.files.length > 0 && (
          <Flex flexWrap="wrap" gap="1" mt="3">
            {fields.files.map(file => (
              <Flex key={file.name} alignItems="center">
                <FileCard file={file} />
                <IconButton
                  icon="xmark"
                  color="text"
                  size="small"
                  aria-label={`Take ${file.name} off`}
                  onClick={() =>
                    change({ files: fields.files.filter(f => f !== file) })
                  }
                />
              </Flex>
            ))}
          </Flex>
        )}
      </div>
      <Flex alignItems="center" gap="1" p="3" className="composer-foot">
        <Button type="submit" color="primary" isLoading={isBusy}>
          <Icon name="paper-plane" />
          <Span>{failed ? 'Try again' : 'Send'}</Span>
        </Button>
        <IconButton
          icon="paperclip"
          color="text"
          aria-label="Attach a file"
          onClick={() => filesRef.current?.click()}
        />
        {/* Only a file's name and size are kept. Its content isn't read. */}
        <input
          ref={filesRef}
          type="file"
          multiple
          hidden
          aria-label="Files to attach"
          onChange={event => {
            const added = [...(event.target.files ?? [])].map(file => ({
              name: file.name,
              size: Math.max(1, Math.round(file.size / 1024)),
            }));
            const names = added.map(file => file.name);
            change({
              files: [
                ...fields.files.filter(f => !names.includes(f.name)),
                ...added,
              ],
            });
            event.target.value = '';
          }}
        />
        <SavedReplies
          onPick={saved => {
            change({
              text: [fields.text.trimEnd(), saved].filter(Boolean).join('\n\n'),
            });
            requestAnimationFrame(() => textRef.current?.focus());
          }}
        />
        <Paragraph
          textSize="7"
          ml="auto"
          className="quiet composer-saved"
          aria-live="polite"
        >
          {unsaved || (savedAt ? `Draft saved ${onDay(savedAt)}` : '')}
        </Paragraph>
        <IconButton
          icon="trash"
          color="text"
          aria-label="Delete the draft"
          onClick={async () => {
            onClose();
            await run(clear, 'Draft deleted');
          }}
        />
      </Flex>
    </form>
  );
}
