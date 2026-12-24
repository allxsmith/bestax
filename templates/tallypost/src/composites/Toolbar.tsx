// What can be done to the open conversation, over it.
import type { ReactNode } from 'react';
import { Button, Dropdown, Flex, Icon, Span } from '@allxsmith/bestax-bulma';
import { PEOPLE, STATUSES, type Conversation } from '../data/seed';
import { Face, STATUS } from './Bits';
import { useApp } from './useApp';
import { useMail } from './useMail';

const SAYS = {
  open: 'Opened again',
  waiting: 'Marked waiting',
  done: 'Marked done',
};

export function Toolbar({
  mail: one,
  isTight,
  start,
  end,
  onUnread,
}: {
  mail: Conversation;
  /** No room for more than an icon on most buttons. */
  isTight: boolean;
  start?: ReactNode;
  end?: ReactNode;
  onUnread: () => void;
}) {
  const { openFor, personName } = useMail();
  const { act, ask } = useApp();
  const ids = [one.id];
  const isDone = one.status === 'done';
  const status = STATUS[one.status];
  return (
    <Flex
      alignItems="center"
      flexWrap="wrap"
      gap="1"
      px="2"
      py="2"
      className="toolbar"
    >
      {start}
      <Button
        size="small"
        onClick={() =>
          act(
            ids,
            { status: isDone ? 'open' : 'done' },
            isDone ? SAYS.open : SAYS.done
          )
        }
      >
        <Icon name={isDone ? 'rotate-left' : 'circle-check'} />
        <Span>{isDone ? 'Open again' : isTight ? 'Done' : 'Mark done'}</Span>
      </Button>
      {!isTight && (
        <>
          <Button size="small" onClick={() => ask('snooze', ids)}>
            <Icon name="clock" />
            <Span>Snooze</Span>
          </Button>
          <Button size="small" onClick={() => ask('label', ids)}>
            <Icon name="tag" />
            <Span>Label</Span>
          </Button>
        </>
      )}
      <Flex alignItems="center" gap="1" ml="auto">
        <Dropdown
          right
          className={`is-small status is-${one.status}`}
          label={
            <>
              <Icon name={status.icon} />
              <Span>
                <Span visibility="sr-only">Status: </Span>
                <span className="status-name">{status.name}</span>
              </Span>
            </>
          }
        >
          {STATUSES.map(name => (
            <Dropdown.Item
              key={name}
              as="button"
              active={name === one.status}
              onClick={() => act(ids, { status: name }, SAYS[name])}
            >
              <Icon name={STATUS[name].icon} mr="2" />
              {STATUS[name].name}
            </Dropdown.Item>
          ))}
        </Dropdown>
        <Dropdown
          right
          className="is-small"
          label={
            one.who ? (
              <>
                <Face who={one.who} size={20} />
                <Span visibility={isTight ? 'sr-only' : undefined} ml="1">
                  <Span visibility="sr-only">Assigned to </Span>
                  {personName(one.who).split(' ')[0]}
                </Span>
              </>
            ) : (
              <>
                <Icon name="user-plus" />
                <Span visibility={isTight ? 'sr-only' : undefined}>Assign</Span>
              </>
            )
          }
        >
          {PEOPLE.map(who => (
            <Dropdown.Item
              key={who}
              as="button"
              active={one.who === who}
              onClick={() =>
                act(ids, { who }, `Assigned to ${personName(who)}`)
              }
            >
              <Span display="flex" alignItems="center" gap="1">
                <Face who={who} />
                <Span flexGrow="1">
                  {personName(who)}
                  {who === 'me' && ' (you)'}
                </Span>
                <Span textSize="7" ml="3" className="open-count">
                  {openFor(who)} open
                </Span>
              </Span>
            </Dropdown.Item>
          ))}
          <Dropdown.Divider />
          <Dropdown.Item
            as="button"
            onClick={() => act(ids, { who: null }, 'Given back to the team')}
          >
            <Icon name="user-xmark" mr="2" />
            Nobody
          </Dropdown.Item>
        </Dropdown>
        <Dropdown right icon="ellipsis" label="More" className="is-small">
          {isTight && (
            <>
              <Dropdown.Item as="button" onClick={() => ask('snooze', ids)}>
                <Icon name="clock" mr="2" />
                Snooze
              </Dropdown.Item>
              <Dropdown.Item as="button" onClick={() => ask('label', ids)}>
                <Icon name="tag" mr="2" />
                Label
              </Dropdown.Item>
            </>
          )}
          <Dropdown.Item as="button" onClick={onUnread}>
            <Icon name="envelope" mr="2" />
            Mark unread
          </Dropdown.Item>
          <Dropdown.Item
            as="button"
            onClick={() => act(ids, { deleted: true }, 'Deleted')}
          >
            <Span textColor="danger" colorShade="on-scheme">
              <Icon name="trash" mr="2" />
              Delete
            </Span>
          </Dropdown.Item>
        </Dropdown>
        {end}
      </Flex>
    </Flex>
  );
}
