// A box of mail: its list, and the conversation picked from it. Wide windows
// show both, a phone shows one at a time, and either can show a conversation
// on its own.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  type To,
} from 'react-router';
import {
  Block,
  Button,
  Buttons,
  Dropdown,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Kbd,
  Paragraph,
  ScrollArea,
  SegmentedControl,
  Span,
  Splitter,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { SkimLake } from '../scenes/skim-lake';
import { mailApi } from '../api';
import { BOXES, inBox, labelBox, type Box } from '../boxes';
import { STATUSES, type Conversation, type Status } from '../data/seed';
import { STATUS, howMany } from '../composites/Bits';
import { keep, readKept } from '../composites/keep';
import { MailRow } from '../composites/MailRow';
import { useNarrow } from '../composites/media';
import { PhoneBar, WriteButton } from '../composites/PhoneBar';
import { Place, Reader } from '../composites/Reader';
import { useApp } from '../composites/useApp';
import { useListPlace } from '../composites/useListPlace';
import { useMail } from '../composites/useMail';
import { useShortcuts } from '../composites/useShortcuts';
import { useTitle } from '../composites/useTitle';

/** The row to go back to, once a phone shows the list again. */
const lastRead = { id: '' };
const remember = (id: string) => {
  lastRead.id = id;
};
const focusRow = (id: string) =>
  document.getElementById(`mail-${id}`)?.focus({ preventScroll: true });

function Clear({ box, status }: { box: Box; status: Status }) {
  const { conversations } = useMail();
  const waiting = inBox(conversations, box, 'waiting').length;
  if (status !== 'open')
    return (
      <EmptyState
        icon={STATUS[status].icon}
        title={status === 'done' ? 'Nothing done yet' : 'Nobody to wait on'}
        titleAs="h2"
        description={`What you mark ${STATUS[status].name.toLowerCase()} shows here.`}
      />
    );
  return (
    <Flex
      flexDirection="column"
      alignItems="center"
      textAlign="centered"
      className="clear"
    >
      <Block mb="5" radius="large" overflow="hidden" className="clear-art">
        <SkimLake label="" />
      </Block>
      <Title as="h2" textSize="4" mb="2">
        All clear
      </Title>
      <Paragraph mb="4">
        Nobody is waiting on you.
        {waiting > 0 &&
          ` ${howMany(waiting)} ${waiting === 1 ? 'is' : 'are'} waiting on someone else.`}
      </Paragraph>
      {waiting > 0 && (
        <Button as={Link} to={{ search: '?status=waiting' }}>
          <Icon name="hourglass-half" />
          <Span>See what’s waiting</Span>
        </Button>
      )}
    </Flex>
  );
}

function PickedPane({ count }: { count: number }) {
  return (
    <Flex
      alignItems="center"
      justifyContent="center"
      p="5"
      className="pane tint"
    >
      <EmptyState
        icon="layer-group"
        color="primary"
        title={count ? `${howMany(count)} selected` : 'Pick a few'}
        titleAs="h2"
        description="Use the buttons over the list, or a key."
      >
        <Paragraph textSize="7">
          <Kbd>X</Kbd> picks one,{' '}
          <Kbd.Group>
            <Kbd>Shift</Kbd>
            <Kbd>J</Kbd>
          </Kbd.Group>{' '}
          adds the next, <Kbd>Esc</Kbd> clears
        </Paragraph>
      </EmptyState>
    </Flex>
  );
}

/** What to do with the ones picked, in the place of the list's heading. */
function PickedBar({ ids, onClear }: { ids: string[]; onClear: () => void }) {
  const { act, ask } = useApp();
  const none = !ids.length;
  return (
    <Block px="4" py="3" mb="0" className="list-head">
      <Flex justifyContent="space-between" alignItems="center" mb="2">
        <Strong role="status">{ids.length} selected</Strong>
        <Button color="ghost" size="small" onClick={onClear}>
          Clear
        </Button>
      </Flex>
      <Buttons size="small" mb="0">
        <Button
          isDisabled={none}
          onClick={() =>
            act(ids, { status: 'done' }, `${howMany(ids.length)} marked done`)
          }
        >
          <Icon name="circle-check" />
          <Span>Done</Span>
        </Button>
        <Button isDisabled={none} onClick={() => ask('assign', ids)}>
          <Icon name="user-plus" />
          <Span>Assign</Span>
        </Button>
        <Button isDisabled={none} onClick={() => ask('label', ids)}>
          <Icon name="tag" />
          <Span>Label</Span>
        </Button>
        <Dropdown
          right
          icon="ellipsis"
          label="More for these"
          className="is-small"
          disabled={none}
        >
          <Dropdown.Item as="button" onClick={() => ask('snooze', ids)}>
            <Icon name="clock" mr="2" />
            Snooze
          </Dropdown.Item>
          <Dropdown.Item
            as="button"
            onClick={() => act(ids, { unread: true }, 'Marked unread')}
          >
            <Icon name="envelope" mr="2" />
            Mark unread
          </Dropdown.Item>
          <Dropdown.Item
            as="button"
            onClick={() =>
              act(ids, { deleted: true }, `${howMany(ids.length)} deleted`)
            }
          >
            <Span textColor="danger" colorShade="on-scheme">
              <Icon name="trash" mr="2" />
              Delete
            </Span>
          </Dropdown.Item>
        </Dropdown>
      </Buttons>
    </Block>
  );
}

export function Mailbox({ kind }: { kind?: keyof typeof BOXES }) {
  const { label: labelId, id } = useParams();
  const { label } = useMail();
  const found = kind ? BOXES[kind] : undefined;
  const named = label(labelId);
  const box = found ?? (named && labelBox(named));
  if (!box)
    return (
      <Flex justifyContent="center" p="6">
        <EmptyState
          icon="tag"
          title="That label is gone"
          titleAs="h1"
          description="Someone deleted it. Its mail is still in the inbox."
        >
          <Button as={Link} to="/app/inbox">
            Go to the inbox
          </Button>
        </EmptyState>
      </Flex>
    );
  return <Shown key={box.path} box={box} id={id} />;
}

function Shown({ box, id }: { box: Box; id?: string }) {
  const { conversations, find, moves } = useMail();
  const { act, ask } = useApp();
  const isNarrow = useNarrow();
  const navigate = useNavigate();
  const { search, state } = useLocation();
  const params = new URLSearchParams(search);
  const asked = params.get('status') as Status | null;
  const status = asked && STATUSES.includes(asked) ? asked : 'open';
  const isOldest = params.get('sort') === 'oldest';
  const isAlone = params.get('view') === 'full';
  const list = inBox(conversations, box, status, isOldest);

  // The one last open, and where in the list it was. `isLeft` is one that
  // another tab took out of the list, which stays open here all the same.
  const view = `${id ?? ''} ${status} ${isOldest}`;
  const [was, setWas] = useState({
    view: '',
    id: '',
    at: -1,
    moves,
    isLeft: false,
  });
  const shown = find(id ?? (was.view === view ? was.id : ''));
  const isIn = shown ? list.includes(shown) : false;
  // Taken out of the list by something done in this tab.
  const isMoved =
    was.id === (id ?? was.id) &&
    !isIn &&
    moves !== was.moves &&
    !(was.isLeft && shown);
  // With room for both, the newest shows before anything is picked, and stays
  // while other tabs change the list.
  const open = id
    ? shown
    : isNarrow || isAlone
      ? undefined
      : shown && !isMoved
        ? shown
        : list[0];
  const at = open ? list.indexOf(open) : -1;
  useTitle(id && open ? open.subject : box.name);

  const queryWith = (part: Record<string, string | null>) => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(part))
      if (value === null) next.delete(key);
      else next.set(key, value);
    return next.toString();
  };
  const pathOf = (one: Conversation | undefined, query = search): To => ({
    pathname: one ? `${box.path}/${one.id}` : box.path,
    search: query,
  });
  const fromList = (state as { fromList?: boolean } | null)?.fromList === true;
  /** Out of a conversation to its list, as Back does where Back leads there. */
  const leave = (gone = '') => {
    remember(gone);
    if (fromList) void navigate(-1);
    else
      void navigate(pathOf(undefined, queryWith({ view: null })), {
        replace: true,
      });
  };
  const goTo = (one: Conversation, replace: boolean) =>
    navigate(pathOf(one), { replace, state, preventScrollReset: true });

  // Once the open one leaves the list, as one marked done does, the next takes
  // its place, or a phone goes back to the list.
  const now =
    open && at >= 0
      ? { view, id: open.id, at, moves, isLeft: false }
      : open && open.id === was.id && !isMoved
        ? { ...was, moves, isLeft: true }
        : was;
  if (JSON.stringify(now) !== JSON.stringify(was)) setWas(now);
  const isGone = Boolean(id) && isMoved;
  const next = list[Math.min(was.at, list.length - 1)];
  // An address with a conversation nobody has.
  const isLost = Boolean(id) && !open && !isGone;
  const moveOnRef = useRef(() => {});
  useEffect(() => {
    moveOnRef.current = () => {
      if (isNarrow || !next) leave(next?.id);
      else void goTo(next, true);
    };
  });
  useEffect(() => {
    if (isGone) moveOnRef.current();
  }, [isGone]);

  // ---- picking several
  const [picks, setPicks] = useState<string[] | null>(null);
  const isPicking = picks !== null && !isAlone && !(isNarrow && id);
  const picked = (picks ?? []).filter(one => list.some(m => m.id === one));
  // Once what was picked has left the list, the picking is over.
  if (picks?.length && !picked.length) setPicks(null);
  // Its buttons went with it, so focus lands on the list.
  const wasPickingRef = useRef(false);
  useEffect(() => {
    if (
      wasPickingRef.current &&
      !isPicking &&
      document.activeElement === document.body
    )
      document
        .querySelector<HTMLElement>('.mail-link, .list-head button')
        ?.focus();
    wasPickingRef.current = isPicking;
  }, [isPicking]);
  // Where J and K are while picking, as long as that one is in the list.
  const [pointed, setCursor] = useState('');
  const cursor = list.some(m => m.id === pointed) ? pointed : '';
  const toggle = (one: string) => {
    setCursor(one);
    setPicks(now =>
      now?.includes(one) ? now.filter(p => p !== one) : [...(now ?? []), one]
    );
  };
  const stopPicking = useCallback(() => {
    setPicks(null);
    setCursor('');
  }, []);
  useEffect(() => {
    if (picks === null || !cursor) return;
    const input = document.querySelector<HTMLElement>(
      `[data-mail="${CSS.escape(cursor)}"] input`
    );
    input?.focus();
  }, [cursor, picks]);

  /** Out of the view on its own, with the same one open beside the list. */
  const showList = () =>
    navigate(pathOf(open, queryWith({ view: null })), { replace: true });

  // ---- keys
  /** The one a key is about: on a phone's list, the row with the focus. */
  const here = () =>
    cursor ||
    open?.id ||
    document.activeElement?.closest<HTMLElement>('[data-mail]')?.dataset.mail;
  const step = (by: 1 | -1, adds = false) => {
    if (isPicking || adds) {
      const from = list.findIndex(m => m.id === here());
      const to = list[Math.max(0, Math.min(list.length - 1, from + by))];
      if (!to) return;
      setCursor(to.id);
      if (adds)
        setPicks(now => [
          ...new Set([
            ...(now ?? list.slice(from, from + 1).map(m => m.id)),
            to.id,
          ]),
        ]);
      return;
    }
    if (isNarrow && !id) {
      const rows = list.map(m => document.getElementById(`mail-${m.id}`));
      const on = rows.indexOf(document.activeElement as HTMLElement);
      rows[Math.max(0, Math.min(rows.length - 1, on + by))]?.focus();
      return;
    }
    // One that isn't in the list any more is between the two it was between.
    const from = at < 0 && open?.id === was.id ? was.at - (by > 0 ? 1 : 0) : at;
    const to = list[from + by];
    if (to) {
      void goTo(to, Boolean(id));
      requestAnimationFrame(() =>
        document
          .getElementById(`mail-${to.id}`)
          ?.scrollIntoView({ block: 'nearest' })
      );
    }
  };
  const targets = isPicking ? picked : open ? [open.id] : [];
  const each = (run: (ids: string[]) => void) =>
    targets.length ? () => run(targets) : undefined;
  useShortcuts({
    j: () => step(1),
    k: () => step(-1),
    'Shift+J': isNarrow && id ? undefined : () => step(1, true),
    'Shift+K': isNarrow && id ? undefined : () => step(-1, true),
    x: () => {
      const one = here() ?? list[0]?.id;
      if (one && !(isNarrow && id)) toggle(one);
    },
    Escape: isPicking
      ? stopPicking
      : isNarrow && id
        ? () => leave(id)
        : isAlone
          ? showList
          : undefined,
    Enter:
      !isPicking && open && !isAlone && !isNarrow
        ? () => navigate(pathOf(open, queryWith({ view: 'full' })))
        : undefined,
    e: each(ids =>
      act(
        ids,
        { status: 'done' },
        ids.length > 1 ? `${howMany(ids.length)} marked done` : 'Marked done'
      )
    ),
    a: each(ids => ask('assign', ids)),
    l: each(ids => ask('label', ids)),
    h: each(ids => ask('snooze', ids)),
    u: each(ids => act(ids, { unread: true }, 'Marked unread')),
  });

  const unread = list.filter(m => m.unread).length;
  const placeRef = useListPlace(
    `${box.path} ${status}${isOldest ? ' oldest' : ''}${isAlone || (isNarrow && id) ? ' away' : ''}`
  );
  // A phone comes back to the row it opened.
  useEffect(() => {
    if (!isNarrow || id || !lastRead.id) return;
    focusRow(lastRead.id);
    remember('');
  }, [id, isNarrow]);
  useEffect(() => {
    if (isNarrow && id) remember(id);
  }, [id, isNarrow]);

  const counts = unread
    ? `${unread} unread of ${list.length}`
    : list.length
      ? howMany(list.length)
      : '';
  const theList = (
    <Flex flexDirection="column" className="pane">
      {isPicking ? (
        <PickedBar ids={picked} onClear={stopPicking} />
      ) : (
        <Block px="4" py="3" mb="0" className="list-head">
          {!isNarrow && (
            <Flex justifyContent="space-between" alignItems="baseline" mb="2">
              <Title as="h1" textSize="5" mb="0">
                {box.name}
              </Title>
              <Span textSize="7">{counts}</Span>
            </Flex>
          )}
          <Flex justifyContent="space-between" alignItems="center">
            <SegmentedControl
              size="small"
              color="primary"
              aria-label="Which conversations"
              value={status}
              onChange={value =>
                navigate(
                  {
                    pathname: box.path,
                    search: queryWith({
                      status: value === 'open' ? null : value,
                      view: null,
                    }),
                  },
                  { replace: true, preventScrollReset: true }
                )
              }
            >
              {STATUSES.map(one => (
                <SegmentedControl.Segment key={one} value={one}>
                  {STATUS[one].name}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
            <Flex alignItems="center">
              <IconButton
                icon={
                  isOldest ? 'arrow-up-short-wide' : 'arrow-down-wide-short'
                }
                color="text"
                size="small"
                aria-label={isOldest ? 'Newest first' : 'Oldest first'}
                title={isOldest ? 'Newest first' : 'Oldest first'}
                onClick={() =>
                  navigate(
                    pathOf(
                      id ? open : undefined,
                      queryWith({ sort: isOldest ? null : 'oldest' })
                    ),
                    { replace: true, preventScrollReset: true, state }
                  )
                }
              />
              <IconButton
                icon="square-check"
                color="text"
                size="small"
                aria-label="Pick several"
                title="Pick several"
                isDisabled={!list.length}
                onClick={() => setPicks([])}
              />
              <CheckButton />
            </Flex>
          </Flex>
        </Block>
      )}
      <ScrollArea
        ref={placeRef}
        height="100%"
        orientation="vertical"
        aria-label={`${box.name}, ${STATUS[status].name.toLowerCase()}`}
        className="fills"
      >
        {list.length ? (
          <ul role="list" className="mail-list">
            {list.map(one => (
              <li key={one.id} data-mail={one.id}>
                <MailRow
                  mail={one}
                  to={`${box.path}/${one.id}${search}`}
                  state={{ fromList: isNarrow }}
                  isOpen={!isNarrow && one === open}
                  isPicking={isPicking}
                  isPicked={picked.includes(one.id)}
                  onPick={() => toggle(one.id)}
                />
              </li>
            ))}
          </ul>
        ) : isNarrow ? (
          <Flex justifyContent="center" p="5">
            <Clear box={box} status={status} />
          </Flex>
        ) : (
          <Paragraph p="5" textAlign="centered">
            No {STATUS[status].name.toLowerCase()} conversations
          </Paragraph>
        )}
      </ScrollArea>
    </Flex>
  );

  const lost = isLost && (
    <Flex alignItems="center" justifyContent="center" p="5" className="pane">
      <EmptyState
        icon="envelope-open"
        title="That conversation is gone"
        titleAs="h2"
        description="Someone on the team deleted it."
      >
        <Button as={Link} to={box.path}>
          Back to {box.name}
        </Button>
      </EmptyState>
    </Flex>
  );
  const reader = open && (
    <Reader
      mail={open}
      isAlone={isAlone || isNarrow}
      isPreview={!id}
      onUnread={() => {
        void act([open.id], { unread: true }, 'Marked unread');
        if (isNarrow) leave(open.id);
      }}
      trail={
        isAlone &&
        !isNarrow && (
          <Flex alignItems="center" px="4" py="1" className="trail">
            <Button color="text" size="small" onClick={showList}>
              <Icon name="arrow-left" />
              <Span>{box.name}</Span>
            </Button>
            <Place at={at} of={list.length} onStep={step} />
          </Flex>
        )
      }
      start={
        isNarrow && (
          <IconButton
            icon="arrow-left"
            color="text"
            aria-label={`Back to ${box.name}`}
            onClick={() => leave(open.id)}
          />
        )
      }
      end={
        !isNarrow &&
        !isAlone && (
          <IconButton
            icon="expand"
            color="text"
            size="small"
            aria-label="Open on its own"
            title="Open on its own"
            onClick={() => navigate(pathOf(open, queryWith({ view: 'full' })))}
          />
        )
      }
    />
  );

  if (isNarrow)
    return id && (open || isLost) ? (
      <div className="screen">{lost || reader}</div>
    ) : (
      <div className="screen">
        {!isPicking && <PhoneBar title={box.name} note={counts} />}
        {theList}
        {!isPicking && <WriteButton />}
      </div>
    );
  if (isAlone && reader) return <div className="screen">{reader}</div>;
  return (
    <div className="screen">
      <Panes
        list={theList}
        reader={
          isPicking ? (
            <PickedPane count={picked.length} />
          ) : (
            ((lost || reader) ?? (
              <Flex
                alignItems="center"
                justifyContent="center"
                p="5"
                className="pane"
              >
                <Clear box={box} status={status} />
              </Flex>
            ))
          )
        }
      />
    </div>
  );
}

/** Looks for new mail, which the team's rules sort as it comes in. */
function CheckButton() {
  const { send } = useApp();
  const [isBusy, setBusy] = useState(false);
  return (
    <IconButton
      icon="rotate"
      color="text"
      size="small"
      isLoading={isBusy}
      aria-label="Look for new mail"
      title="Look for new mail"
      onClick={async () => {
        setBusy(true);
        let words = '';
        await send(
          async () => {
            const { came } = await mailApi.check();
            words = came.length
              ? 'New mail, sorted by your rules'
              : 'No new mail';
          },
          () => words
        );
        setBusy(false);
      }}
    />
  );
}

/** The list and what's picked from it, with the split someone last set. */
export function Panes({
  list,
  reader,
}: {
  list: ReactNode;
  reader: ReactNode;
}) {
  const [sizes, setSizes] = useState(() => readKept('split', [32, 68]));
  return (
    <Splitter
      height="100%"
      sizes={sizes}
      onSizesChange={next => {
        setSizes(next);
        keep('split', next);
      }}
    >
      <Splitter.Pane label="List" minSize="18rem" maxSize={50}>
        {list}
      </Splitter.Pane>
      <Splitter.Pane label="Conversation">{reader}</Splitter.Pane>
    </Splitter>
  );
}

/** The boxes with a route of their own. */
export const Inbox = () => <Mailbox kind="inbox" />;
export const Mine = () => <Mailbox kind="mine" />;
export const Unassigned = () => <Mailbox kind="unassigned" />;
