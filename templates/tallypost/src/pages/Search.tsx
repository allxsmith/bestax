// Finds conversations by their words, and narrows them by month, status,
// label, who has them and whether they hold a file. All of it is in the
// address, so Back, a reload and a saved search open it as it was.
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  Block,
  Button,
  Dropdown,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Input,
  Paragraph,
  ScrollArea,
  Span,
  Strong,
  Title,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import {
  PEOPLE,
  STATUSES,
  type Conversation,
  type PersonId,
} from '../data/seed';
import { monthName } from '../dates';
import { STATUS, howMany } from '../composites/Bits';
import { MailRow } from '../composites/MailRow';
import { useNarrow } from '../composites/media';
import { Place, Reader } from '../composites/Reader';
import { useApp } from '../composites/useApp';
import { useKept } from '../composites/useKept';
import { useListPlace } from '../composites/useListPlace';
import { newestAt, useMail } from '../composites/useMail';
import { useMenuSide } from '../composites/useMenuSide';
import { useShortcuts } from '../composites/useShortcuts';
import { useTitle } from '../composites/useTitle';

const hasFile = (one: Conversation) => one.messages.some(m => m.files?.length);

function Filter({
  icon,
  name,
  value,
  choices,
  onPick,
}: {
  icon: string;
  name: string;
  value: string;
  choices: [value: string, name: ReactNode][];
  onPick: (value: string) => void;
}) {
  const chosen = choices.find(([one]) => one === value)?.[1];
  const side = useMenuSide();
  return (
    <Dropdown
      {...side}
      className={
        chosen ? 'is-small is-sided filter is-on' : 'is-small is-sided filter'
      }
      label={
        <>
          <Icon name={icon} />
          <Span>
            {chosen ? (
              <>
                <Span visibility="sr-only">{name}: </Span>
                {chosen}
              </>
            ) : (
              name
            )}
          </Span>
        </>
      }
    >
      <Dropdown.Item as="button" active={!chosen} onClick={() => onPick('')}>
        Any
      </Dropdown.Item>
      <Dropdown.Divider />
      {choices.map(([one, words]) => (
        <Dropdown.Item
          key={one}
          as="button"
          active={one === value}
          onClick={() => onPick(one)}
        >
          {words}
        </Dropdown.Item>
      ))}
    </Dropdown>
  );
}

export function Search() {
  const mail = useMail();
  const { conversations, labels, searches, personName, find } = mail;
  const { act, ask, send } = useApp();
  const { id } = useParams();
  const { search, state } = useLocation();
  const navigate = useNavigate();
  const isNarrow = useNarrow();
  const kept = useKept();
  const params = new URLSearchParams(search);
  // The message being written isn't part of the search.
  params.delete('compose');
  const get = (key: string) => params.get(key) ?? '';
  // Held here as well, since a box that waited for the address would lose
  // letters typed fast.
  const [typed, setTyped] = useState(get('q'));
  const [seen, setSeen] = useState(get('q'));
  if (seen !== get('q')) {
    setSeen(get('q'));
    if (get('q') !== typed.trim()) setTyped(get('q'));
  }

  const change = (part: Record<string, string>) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(part))
      if (value) next.set(key, value);
      else next.delete(key);
    void navigate(
      { pathname: '/app/search', search: next.toString() },
      { replace: true, preventScrollReset: true }
    );
  };

  const q = get('q').trim();
  const sought = q.toLowerCase();
  const isAsked = [...params.values()].some(Boolean);
  const results = !isAsked
    ? []
    : conversations
        .filter(one => {
          const words = [
            one.subject,
            one.person.name,
            one.person.email,
            ...one.messages.flatMap(m => m.text),
            ...one.notes.map(n => n.text),
          ]
            .join(' ')
            .toLowerCase();
          return (
            words.includes(sought) &&
            (!get('month') || newestAt(one).startsWith(get('month'))) &&
            (!get('status') || one.status === get('status')) &&
            (!get('label') || one.labels.includes(get('label'))) &&
            (!get('who') ||
              (get('who') === 'nobody'
                ? !one.who
                : one.who === (get('who') as PersonId))) &&
            (!get('file') || hasFile(one))
          );
        })
        .sort((a, b) => newestAt(b).localeCompare(newestAt(a)));
  const months = [
    ...new Set(conversations.map(one => newestAt(one).slice(0, 7))),
  ]
    .sort()
    .reverse();

  const placeRef = useListPlace(`search ${params}${id ? ' away' : ''}`);
  const open = find(id);
  const at = open ? results.indexOf(open) : -1;
  useTitle(open?.subject);
  const step = (by: 1 | -1) => {
    const to = results[at + by];
    if (to)
      void navigate(`/app/search/${to.id}${search}`, { replace: true, state });
  };
  const leave = () =>
    (state as { fromList?: boolean } | null)?.fromList
      ? navigate(-1)
      : navigate(`/app/search${search}`, { replace: true });
  const markUnread = () => {
    void act([open!.id], { unread: true }, 'Marked unread');
    void leave();
  };
  useShortcuts(
    open
      ? {
          j: () => step(1),
          k: () => step(-1),
          Escape: () => void leave(),
          e: () => act([open.id], { status: 'done' }, 'Marked done'),
          a: () => ask('assign', [open.id]),
          l: () => ask('label', [open.id]),
          h: () => ask('snooze', [open.id]),
          u: markUnread,
        }
      : {}
  );

  if (open)
    return (
      <div className="screen">
        <Reader
          mail={open}
          isAlone
          onUnread={markUnread}
          trail={
            !isNarrow && (
              <Flex alignItems="center" px="4" py="1" className="trail">
                <Button color="text" size="small" onClick={() => void leave()}>
                  <Icon name="arrow-left" />
                  <Span>Search results</Span>
                </Button>
                <Place at={at} of={results.length} onStep={step} />
              </Flex>
            )
          }
          start={
            isNarrow && (
              <IconButton
                icon="arrow-left"
                color="text"
                aria-label="Back to the results"
                onClick={() => void leave()}
              />
            )
          }
        />
      </div>
    );

  const query = new URLSearchParams(
    [...params].filter(([, value]) => value)
  ).toString();
  const isSaved = searches.some(one => one.query === query);
  const nameNow = [
    q && `“${q}”`,
    get('month') && monthName(get('month')),
    get('status') && STATUS[get('status') as 'open']?.name,
    labels.find(l => l.id === get('label'))?.name,
    get('who') === 'nobody'
      ? 'Unassigned'
      : PEOPLE.filter(who => who === get('who')).map(personName)[0],
    get('file') && 'With a file',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Flex flexDirection="column" className="screen pane">
      <Block
        px={isNarrow ? '3' : '5'}
        pt="4"
        pb="3"
        mb="0"
        className="list-head"
      >
        <Title as="h1" visibility="sr-only">
          Search
        </Title>
        <Flex alignItems="center" gap="1" mb="3">
          {isNarrow && (
            <IconButton
              as={Link}
              to="/app/inbox"
              icon="arrow-left"
              color="text"
              aria-label="Back to the inbox"
            />
          )}
          <Block mb="0" flexGrow="1">
            <Input
              type="search"
              aria-label="Search the mail"
              placeholder="Words, a name or an address"
              iconLeftName="magnifying-glass"
              autoFocus
              value={typed}
              onChange={event => {
                setTyped(event.target.value);
                change({ q: event.target.value.trim() });
              }}
            />
          </Block>
        </Flex>
        <Flex flexWrap="wrap" gap="1">
          <Filter
            icon="calendar"
            name="Month"
            value={get('month')}
            choices={months.map(month => [month, monthName(month)])}
            onPick={month => change({ month })}
          />
          <Filter
            icon="circle-dot"
            name="Status"
            value={get('status')}
            choices={STATUSES.map(one => [one, STATUS[one].name])}
            onPick={status => change({ status })}
          />
          <Filter
            icon="tag"
            name="Label"
            value={get('label')}
            choices={labels.map(one => [one.id, one.name])}
            onPick={label => change({ label })}
          />
          <Filter
            icon="user"
            name="Assigned to"
            value={get('who')}
            choices={[
              ...PEOPLE.map((who): [string, string] => [who, personName(who)]),
              ['nobody', 'Nobody'],
            ]}
            onPick={who => change({ who })}
          />
          <ToggleButton
            size="small"
            color="primary"
            isRounded
            pressed={Boolean(get('file'))}
            onPressedChange={on => change({ file: on ? 'yes' : '' })}
          >
            <Icon name="paperclip" />
            <Span>Has a file</Span>
          </ToggleButton>
        </Flex>
      </Block>
      {isAsked && (
        <Flex
          px={isNarrow ? '3' : '5'}
          py="2"
          justifyContent="space-between"
          alignItems="center"
          className="list-head"
        >
          <Paragraph role="status">
            <Strong>{howMany(results.length)}</Strong>
            {q && <> with “{q}”</>}
          </Paragraph>
          <Button
            color="ghost"
            size="small"
            isDisabled={isSaved}
            onClick={() =>
              send(
                () =>
                  mailApi.save('searches', {
                    id: crypto.randomUUID(),
                    name: nameNow,
                    query,
                  }),
                'Saved. It’s under your labels.'
              )
            }
          >
            {isSaved ? 'Saved' : 'Save this search'}
          </Button>
        </Flex>
      )}
      <ScrollArea
        ref={placeRef}
        height="100%"
        orientation="vertical"
        aria-label="Results"
        className="fills"
      >
        {results.length ? (
          <ul role="list" className="mail-list">
            {results.map(one => (
              <li key={one.id} data-mail={one.id}>
                <MailRow
                  mail={one}
                  to={`/app/search/${one.id}${search}`}
                  state={{ fromList: true }}
                  sought={q}
                />
              </li>
            ))}
          </ul>
        ) : (
          <Block p="6">
            <EmptyState
              icon="magnifying-glass"
              title={isAsked ? 'Nothing fits all of that' : 'Search every box'}
              description={
                isAsked
                  ? 'Try fewer words, or take a filter off.'
                  : 'Subjects, messages, the team’s notes, names and addresses.'
              }
            >
              {isAsked && (
                <Button
                  onClick={() => {
                    setTyped('');
                    void navigate(kept('/app/search'), { replace: true });
                  }}
                >
                  Start again
                </Button>
              )}
            </EmptyState>
          </Block>
        )}
      </ScrollArea>
    </Flex>
  );
}
