// One conversation in a list: who, what about, how it starts, its labels and
// who has it. The whole row is its link, or its checkbox while picking.
import type { MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Checkbox,
  ContextMenu,
  Flex,
  Icon,
  Kbd,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import type { Conversation } from '../data/seed';
import { back, when } from '../dates';
import { Face, LabelTag } from './Bits';
import { useApp } from './useApp';
import { newestAt, useMail } from './useMail';

/** The words of a search, marked where they are. */
export function Marked({ text, sought }: { text: string; sought?: string }) {
  const at = sought ? text.toLowerCase().indexOf(sought.toLowerCase()) : -1;
  if (!sought || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + sought.length)}</mark>
      {text.slice(at + sought.length)}
    </>
  );
}

/** The line a row shows: the newest, or the one a search found. */
function lineOf(one: Conversation, sought?: string) {
  const has = (text: string) =>
    text.toLowerCase().includes(sought!.toLowerCase());
  if (sought && !has(one.subject)) {
    const lines = [
      ...one.messages.flatMap(m => m.text),
      ...one.notes.map(n => n.text),
    ];
    const found = lines.find(has);
    // From the sentence it's in, since a row shows only the start of a line.
    if (found) return found.split(/(?<=[.?!]) /).find(has) ?? found;
  }
  return one.messages.at(-1)!.text.join(' ');
}

export function MailRow({
  mail: one,
  to,
  state,
  isOpen = false,
  isPicked = false,
  isPicking = false,
  sought,
  onPick,
  onFollow,
}: {
  mail: Conversation;
  to: string;
  /** Goes with the link, so Back knows there's a list behind it. */
  state?: unknown;
  isOpen?: boolean;
  isPicked?: boolean;
  isPicking?: boolean;
  sought?: string;
  /** Leave it out for a list nobody picks from. */
  onPick?: () => void;
  onFollow?: (event: MouseEvent) => void;
}) {
  const { label, replyDraft } = useMail();
  const { act, ask } = useApp();
  const { unread, subject, person } = one;
  const weight = unread ? 'bold' : undefined;
  const files = one.messages.some(m => m.files?.length);
  const row = (
    <Flex
      // A press anywhere on the row picks it. The checkbox's label does its own.
      onClick={
        isPicking
          ? event => {
              if (!(event.target as Element).closest('label')) onPick?.();
            }
          : undefined
      }
      gap="1"
      py="3"
      pr="4"
      pl="2"
      className={`mail-row ${isPicking ? (isPicked ? 'is-picked' : '') : isOpen ? 'is-open' : ''}`}
      bgColor={!isPicking && isOpen ? 'primary' : undefined}
      backgroundColorShade={!isPicking && isOpen ? 'soft' : undefined}
    >
      <Flex justifyContent="center" flexShrink="0" className="mail-lead">
        {isPicking ? (
          <Checkbox checked={isPicked} onChange={onPick}>
            <Span visibility="sr-only">
              {person.name}: {subject}
            </Span>
          </Checkbox>
        ) : (
          unread && <span className="unread" />
        )}
      </Flex>
      <Block mb="0" flexGrow="1" className="shrinks">
        <Flex justifyContent="space-between" alignItems="baseline" gap="2">
          <Span className="one-line" textWeight={weight ?? 'medium'}>
            <Strong textWeight={weight ?? 'medium'}>{person.name}</Strong>
            {one.messages.length > 1 && (
              <Span textSize="7" textWeight="normal" ml="1">
                {one.messages.length}
                <Span visibility="sr-only"> messages</Span>
              </Span>
            )}
          </Span>
          <Span textSize="7" flexShrink="0" textWeight={weight}>
            {when(newestAt(one))}
          </Span>
        </Flex>
        {isPicking ? (
          <Span display="block" className="one-line" textWeight={weight}>
            {subject}
          </Span>
        ) : (
          <Link
            to={to}
            state={state}
            onClick={onFollow}
            preventScrollReset
            className="mail-link one-line"
            id={`mail-${one.id}`}
            aria-current={isOpen ? 'page' : undefined}
          >
            <Span textWeight={weight}>
              <Marked text={subject} sought={sought} />
            </Span>
            {unread && <Span visibility="sr-only">, unread</Span>}
          </Link>
        )}
        <Span display="block" className="one-line quiet mail-line">
          {replyDraft(one.id) && (
            <Strong textColor="danger" colorShade="on-scheme">
              Draft{' '}
            </Strong>
          )}
          <Marked text={lineOf(one, sought)} sought={sought} />
        </Span>
        <Flex alignItems="center" gap="1" mt="2">
          <Flex flexWrap="wrap" gap="1" className="shrinks">
            {one.labels.map(id => {
              const found = label(id);
              return found && <LabelTag key={id} label={found} />;
            })}
            {one.until && (
              <Span textSize="7">
                <Icon name="clock" size="small" />
                Back {back(one.until)}
              </Span>
            )}
          </Flex>
          <Flex alignItems="center" gap="1" ml="auto" flexShrink="0">
            {files && (
              <Icon name="paperclip" size="small" ariaLabel="Has a file" />
            )}
            {one.notes.length > 0 && (
              <Span textSize="7">
                <Icon name="note-sticky" size="small" />
                {one.notes.length}
                <Span visibility="sr-only"> team notes</Span>
              </Span>
            )}
            {one.who ? (
              <Face who={one.who} isNamed />
            ) : (
              <Span className="nobody" title="Nobody has this">
                <Icon name="user-plus" ariaLabel="Nobody has this" />
              </Span>
            )}
          </Flex>
        </Flex>
      </Block>
    </Flex>
  );
  const ids = [one.id];
  return (
    <ContextMenu aria-label={`Actions for ${subject}`} trigger={row}>
      <ContextMenu.Item
        as="button"
        onClick={() =>
          act(
            ids,
            { status: one.status === 'done' ? 'open' : 'done' },
            one.status === 'done' ? 'Opened again' : 'Marked done'
          )
        }
      >
        <Entry icon="circle-check" keyName="E">
          {one.status === 'done' ? 'Open again' : 'Mark done'}
        </Entry>
      </ContextMenu.Item>
      <ContextMenu.Item
        as="button"
        onClick={() =>
          act(
            ids,
            { unread: !unread },
            unread ? 'Marked read' : 'Marked unread'
          )
        }
      >
        <Entry icon="envelope" keyName={unread ? undefined : 'U'}>
          {unread ? 'Mark read' : 'Mark unread'}
        </Entry>
      </ContextMenu.Item>
      <ContextMenu.Item as="button" onClick={() => ask('snooze', ids)}>
        <Entry icon="clock" keyName="H">
          Snooze
        </Entry>
      </ContextMenu.Item>
      <ContextMenu.Item as="button" onClick={() => ask('assign', ids)}>
        <Entry icon="user-plus" keyName="A">
          Assign
        </Entry>
      </ContextMenu.Item>
      <ContextMenu.Item as="button" onClick={() => ask('label', ids)}>
        <Entry icon="tag" keyName="L">
          Label
        </Entry>
      </ContextMenu.Item>
      {onPick && (
        <ContextMenu.Item as="button" onClick={onPick}>
          <Entry icon="square-check" keyName="X">
            {isPicked ? 'Take out of the picks' : 'Pick'}
          </Entry>
        </ContextMenu.Item>
      )}
      <ContextMenu.Divider />
      <ContextMenu.Item
        as="button"
        onClick={() => act(ids, { deleted: true }, 'Deleted')}
      >
        <Entry icon="trash" isDanger>
          Delete
        </Entry>
      </ContextMenu.Item>
    </ContextMenu>
  );
}

const Entry = ({
  icon,
  keyName,
  isDanger,
  children,
}: {
  icon: string;
  keyName?: string;
  isDanger?: boolean;
  children: ReactNode;
}) => (
  <Span
    display="flex"
    textColor={isDanger ? 'danger' : undefined}
    colorShade={isDanger ? 'on-scheme' : undefined}
    alignItems="center"
    gap="1"
  >
    <Icon name={icon} />
    <Span flexGrow="1">{children}</Span>
    {keyName && <Kbd aria-hidden>{keyName}</Kbd>}
  </Span>
);
