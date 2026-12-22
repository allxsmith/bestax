/**
 * A chat app's list of conversations, for an AppFrame's nav column: the
 * workspace, New chat, a search over every conversation's words, the
 * projects, and the conversations grouped by day, each with its project and
 * whether a reply is being written or waits for the user. Folded to the
 * rail, it's a column of icons. It holds no conversations: hand it the list
 * (useConvos holds one) and the words of each to search.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import './chat-sidebar.css';
import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';
import {
  Block,
  Button,
  Control,
  Divider,
  Field,
  Flex,
  Icon,
  IconButton,
  Input,
  Kbd,
  Menu,
  Paragraph,
  Popover,
  ScrollArea,
  Span,
  Strong,
  Tag,
  Tooltip,
  useAppFrame,
  useControlled,
} from '@allxsmith/bestax-bulma';

/** A Bulma color a project is drawn in. */
export type ProjectColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** A project the conversations belong to. */
export interface SidebarProject {
  id: string;
  name: string;
  /** A Font Awesome icon's name. */
  icon: string;
  color?: ProjectColor;
  /** How many conversations it holds. */
  count?: number;
  /**
   * Where it links, such as a project's page. A project with no page is a
   * button that holds the list to its chats, and shows them all again when
   * pressed a second time.
   */
  to?: string;
}

/** A conversation in the list. */
export interface SidebarConversation {
  id: string;
  title: string;
  /** Where it opens. */
  to: string;
  /** The project it belongs to, by id. */
  projectId?: string;
  /** When it last changed, in milliseconds since the epoch, which groups it. */
  updatedAt: number;
  /**
   * `writing` while a reply is on its way, and `waiting` while a reply waits
   * for the user, such as a command to approve.
   */
  status?: 'writing' | 'waiting';
  /** Its words, which the search reads: the messages' text, say. */
  text?: string;
}

/** The workspace at the top of the column. */
export interface SidebarWorkspace {
  name: string;
  /** A line under it, such as its plan or its count of projects. */
  detail?: string;
  /** Its tile's letter. @defaultValue the name's first letter */
  initial?: string;
}

/** The words the column draws, each with its English default. */
export interface ChatSidebarLabels {
  newChat?: string;
  search?: string;
  projects?: string;
  chats?: string;
  settings?: string;
  writing?: string;
  waiting?: string;
  allProjects?: string;
  noMatches?: string;
  /** Over the chats while the list is held to one project. */
  inProject?: (project: string) => string;
  /** The same, for a project with no chats. */
  noneInProject?: (project: string) => string;
  today?: string;
  yesterday?: string;
  earlierThisWeek?: string;
  older?: string;
  /** The search's count, `2 chats match`. */
  matches?: (count: number) => string;
  /** The hint under the results, after the keys. */
  moveHint?: string;
  openHint?: string;
}

const LABELS: Required<ChatSidebarLabels> = {
  newChat: 'New chat',
  search: 'Search chats',
  projects: 'Projects',
  chats: 'Chats',
  settings: 'Settings',
  writing: 'Writing',
  waiting: 'Needs you',
  allProjects: 'All projects',
  noMatches: 'No chats match',
  inProject: project => `Only chats in ${project}`,
  noneInProject: project => `No chats in ${project} yet`,
  today: 'Today',
  yesterday: 'Yesterday',
  earlierThisWeek: 'Earlier this week',
  older: 'Older',
  matches: count => `${count} ${count === 1 ? 'chat' : 'chats'} match`,
  moveHint: 'to move,',
  openHint: 'to open',
};

export interface ChatSidebarProps {
  conversations: SidebarConversation[];
  /** The open conversation's id. */
  activeId?: string | null;
  projects?: SidebarProject[];
  workspace?: SidebarWorkspace;
  /**
   * What the workspace opens: a panel of the other workspaces and the
   * workspace's settings, say. The Popover it opens in pads it.
   */
  workspaceMenu?: ReactNode;
  /** Where New chat goes. */
  newChatTo: string;
  /** Where Settings goes, at the foot of the column. */
  settingsTo?: string;
  /** Whether Settings is the page open. */
  settingsActive?: boolean;
  /** What sits at the foot of the column, over Settings, such as a note. */
  footer?: ReactNode;
  /** The search, when you hold it. */
  query?: string;
  /** The search to start with, when the column holds it. */
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /**
   * The project the search is held to, by id, or null for all of them. One
   * with no `to` holds the list to its chats too.
   */
  projectFilter?: string | null;
  defaultProjectFilter?: string | null;
  onProjectFilterChange?: (projectId: string | null) => void;
  /**
   * The time the groups count back from, in milliseconds since the epoch.
   * @defaultValue when the column mounted
   */
  now?: number;
  /**
   * Whether Ctrl+K or ⌘K takes focus to the search. Turn it off where
   * something else on the page takes the same keys, such as app-shell's
   * SearchButton.
   * @defaultValue true
   */
  shortcut?: boolean;
  /**
   * The locale the times and days are written in.
   * @defaultValue 'en-US'
   */
  locale?: string;
  labels?: ChatSidebarLabels;
}

/** A group of conversations under a day's heading. */
export interface ConversationGroup {
  label: string;
  conversations: SidebarConversation[];
}

/** Local midnight, `days` calendar days before `time`'s, whatever their length. */
const midnight = (time: number, days = 0) => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - days);
  return date.getTime();
};

/** Which group a time falls in: 0 today, 1 yesterday, 2 this week, 3 older. */
const groupIndex = (time: number, now: number) =>
  time >= midnight(now)
    ? 0
    : time >= midnight(now, 1)
      ? 1
      : time >= midnight(now, 6)
        ? 2
        : 3;

/**
 * The conversations, newest first, under Today, Yesterday, Earlier this
 * week (the five days before) and Older, leaving out a group with none. Days
 * are calendar days, so a clock change doesn't move a chat between them.
 */
export function groupByDay(
  conversations: SidebarConversation[],
  now = Date.now(),
  labels: Pick<
    ChatSidebarLabels,
    'today' | 'yesterday' | 'earlierThisWeek' | 'older'
  > = {}
): ConversationGroup[] {
  const names = { ...LABELS, ...labels };
  const groups: ConversationGroup[] = [
    names.today,
    names.yesterday,
    names.earlierThisWeek,
    names.older,
  ].map(label => ({ label, conversations: [] }));
  for (const conversation of [...conversations].sort(
    (a, b) => b.updatedAt - a.updatedAt
  ))
    groups[groupIndex(conversation.updatedAt, now)].conversations.push(
      conversation
    );
  return groups.filter(group => group.conversations.length);
}

/**
 * When it last changed, as its line says it: a time today or yesterday, a
 * weekday this week, and a date before that.
 */
export function whenLabel(time: number, now = Date.now(), locale = 'en-US') {
  const index = groupIndex(time, now);
  return new Intl.DateTimeFormat(
    locale,
    index < 2
      ? { hour: 'numeric', minute: '2-digit' }
      : index === 2
        ? { weekday: 'short' }
        : { month: 'short', day: 'numeric' }
  ).format(time);
}

/** A search hit: the conversation and a stretch of its words around the match. */
export interface SearchHit {
  conversation: SidebarConversation;
  /** The words around the match, when the match isn't in the title. */
  snippet?: string;
}

/**
 * The conversations whose title or words hold the query, ignoring case, in
 * the order given, each with a snippet of its words around the first match.
 */
export function searchConversations(
  conversations: SidebarConversation[],
  query: string
): SearchHit[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return conversations.flatMap(conversation => {
    const text = (conversation.text ?? '').replace(/\s+/g, ' ');
    const at = text.toLowerCase().indexOf(needle);
    const inTitle = conversation.title.toLowerCase().includes(needle);
    if (at < 0 && !inTitle) return [];
    if (at < 0) return [{ conversation }];
    const end = at + needle.length;
    let from = Math.max(0, at - 32);
    let to = Math.min(text.length, end + 48);
    // Whole words at both edges. With no space between an edge and the
    // match, as in a long path or a language written without them, the cut
    // stays where it fell.
    if (from > 0) {
      const space = text.indexOf(' ', from - 1);
      if (space >= 0 && space < at) from = space + 1;
    }
    if (to < text.length) {
      const space = text.lastIndexOf(' ', to);
      if (space >= end) to = space;
    }
    const snippet = `${from > 0 ? '…' : ''}${text.slice(from, to).trim()}${to < text.length ? '…' : ''}`;
    return [{ conversation, snippet }];
  });
}

/** The query's matches in a line, marked. */
function Marked({ text, query }: { text: string; query: string }) {
  const needle = query.trim();
  if (!needle) return <>{text}</>;
  const pattern = new RegExp(
    `(${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`,
    'gi'
  );
  return (
    <>
      {text.split(pattern).map((piece, index) =>
        index % 2 ? (
          <Span
            key={index}
            bgColor="warning"
            backgroundColorShade="soft"
            textColor="warning"
            colorShade="on-scheme"
            textWeight="semibold"
            radius="small"
          >
            {piece}
          </Span>
        ) : (
          <Fragment key={index}>{piece}</Fragment>
        )
      )}
    </>
  );
}

// No helper clips a line with an ellipsis, so a title that runs long is
// clipped by these.
const ONE_LINE = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  minWidth: 0,
} as const;

/** The small dot in a project's color on a conversation's line. */
function ProjectDot({ color = 'primary' }: { color?: ProjectColor }) {
  return (
    <Span
      display="inline-block"
      bgColor={color}
      radius="rounded"
      aria-hidden="true"
      style={{ width: '0.375rem', height: '0.375rem', flexShrink: 0 }}
    />
  );
}

/** A project's icon on a soft tile in its color. */
export function ProjectIcon({
  project,
  size = 'small',
}: {
  project: SidebarProject;
  size?: 'small' | 'normal';
}) {
  const color = project.color ?? 'primary';
  return (
    <Icon
      name={project.icon}
      size={size === 'small' ? 'small' : undefined}
      bgColor={color}
      backgroundColorShade="soft"
      textColor={color}
      colorShade="on-scheme"
      radius="normal"
      textSize="7"
      aria-hidden="true"
    />
  );
}

/** A conversation's line: its title, its status, and its project and time. */
function ConversationItem({
  conversation,
  project,
  active,
  now,
  labels,
  query,
  snippet,
  locale,
}: {
  conversation: SidebarConversation;
  project?: SidebarProject;
  active: boolean;
  now: number;
  locale: string;
  labels: Required<ChatSidebarLabels>;
  query?: string;
  snippet?: string;
}) {
  return (
    <Menu.Item
      as={Link}
      to={conversation.to}
      data-chat-item=""
      active={active}
      aria-current={active ? 'page' : undefined}
    >
      <Flex alignItems="center" gap="2">
        <Span textWeight="medium" flexGrow="1" style={ONE_LINE}>
          {query ? (
            <Marked text={conversation.title} query={query} />
          ) : (
            conversation.title
          )}
        </Span>
        {conversation.status === 'writing' && (
          <Icon
            name="circle-notch"
            features="fa-spin"
            size="small"
            textSize="7"
            aria-label={labels.writing}
            role="img"
          />
        )}
        {conversation.status === 'waiting' && (
          <Tag isRounded color="warning" isLight size="normal" mb="0">
            <Icon name="hand" size="small" />
            <span>{labels.waiting}</span>
          </Tag>
        )}
      </Flex>
      {snippet && query && (
        <Span display="block" textSize="7" mt="1">
          <Marked text={snippet} query={query} />
        </Span>
      )}
      <Flex
        alignItems="center"
        gap="2"
        textSize="7"
        textColor="grey"
        mt="1"
        style={{ lineHeight: 1.2 }}
      >
        {project && <ProjectDot color={project.color} />}
        <Span style={ONE_LINE}>
          {project ? `${project.name} · ` : ''}
          {whenLabel(conversation.updatedAt, now, locale)}
        </Span>
      </Flex>
    </Menu.Item>
  );
}

/**
 * Moves focus up or down the list's chats, from the arrow keys, when the key
 * came from one of them. Keys from anything else in the list, such as the
 * project filter and its options, are left to it. The chats carry
 * `data-chat-item`, which no class prefix changes.
 */
function moveFocus(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const list = event.currentTarget.closest('[data-chat-list]');
  if (!list) return;
  const links = [...list.querySelectorAll<HTMLElement>('[data-chat-item]')];
  const index = links.indexOf(event.target as HTMLElement);
  if (index < 0) return;
  const next =
    event.key === 'ArrowDown'
      ? links[Math.min(index + 1, links.length - 1)]
      : links[index - 1];
  if (next) {
    event.preventDefault();
    next.focus();
  }
}

// Every button in the rail is a square of one size. A menu's items fill
// their menu, which centered in the column would be only as wide as its
// icons, so the menus take the square's width.
const RAIL_SQUARE = '2.5rem';

/** The column folded to its rail: the workspace, and a Menu of icons. */
function Rail({
  workspace,
  newChatTo,
  settingsTo,
  settingsActive,
  labels,
  onSearch,
}: {
  workspace?: SidebarWorkspace;
  newChatTo: string;
  settingsTo?: string;
  settingsActive?: boolean;
  labels: Required<ChatSidebarLabels>;
  onSearch: () => void;
}) {
  const frame = useAppFrame();
  const expand = () => frame?.setNavCollapsed(false);
  return (
    <Flex
      flexDirection="column"
      alignItems="center"
      py="3"
      gap="1"
      style={{ minHeight: '100%' }}
    >
      {workspace && (
        // The tile is a button that opens the column, so a keyboard reaches
        // the workspace's name too, and its tooltip on focus. The rule sets
        // the workspace apart from the rest.
        <>
          <Tooltip label={workspace.name} position="right">
            <Button
              color="ghost"
              p="0"
              aria-label={workspace.name}
              onClick={expand}
              style={{ width: RAIL_SQUARE, height: RAIL_SQUARE }}
            >
              <WorkspaceTile workspace={workspace} />
            </Button>
          </Tooltip>
          <Divider my="0" style={{ width: '2rem' }} />
        </>
      )}
      <Tooltip label={labels.newChat} position="right">
        <IconButton
          as={Link}
          to={newChatTo}
          icon={<Icon name="pen-to-square" />}
          aria-label={labels.newChat}
          color="primary"
        />
      </Tooltip>
      <Menu style={{ width: RAIL_SQUARE }}>
        <Menu.List display="flex" flexDirection="column" rowGap="1">
          <Menu.Item
            as="button"
            icon={<Icon name="magnifying-glass" />}
            onClick={onSearch}
          >
            {labels.search}
          </Menu.Item>
          <Menu.Item as="button" icon={<Icon name="folder" />} onClick={expand}>
            {labels.projects}
          </Menu.Item>
          <Menu.Item
            as="button"
            icon={<Icon name="comments" />}
            onClick={expand}
            active={!settingsActive}
          >
            {labels.chats}
          </Menu.Item>
        </Menu.List>
      </Menu>
      {settingsTo && (
        <Menu mt="auto" style={{ width: RAIL_SQUARE }}>
          <Menu.List>
            <Menu.Item
              as={Link}
              to={settingsTo}
              icon={<Icon name="gear" />}
              active={settingsActive}
            >
              {labels.settings}
            </Menu.Item>
          </Menu.List>
        </Menu>
      )}
    </Flex>
  );
}

/**
 * The workspace's tile: its letter on the text's strongest shade, which
 * turns over with the scheme. No helper paints a background from that
 * variable, so the colors are a style.
 */
function WorkspaceTile({ workspace }: { workspace: SidebarWorkspace }) {
  return (
    <Span
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      textWeight="bold"
      radius="normal"
      aria-hidden="true"
      style={{
        width: '2rem',
        height: '2rem',
        flexShrink: 0,
        background: 'var(--bulma-text-strong)',
        color: 'var(--bulma-scheme-main)',
      }}
    >
      {workspace.initial ?? workspace.name.slice(0, 1)}
    </Span>
  );
}

/**
 * The conversation list, for an AppFrame's nav column (app-shell's
 * `navContent`). The search keeps its own state unless you hold it, and
 * Ctrl+K or ⌘K takes you to it, opening the column first when it's folded
 * or a drawer.
 */
export function ChatSidebar({
  conversations,
  activeId,
  projects = [],
  workspace,
  workspaceMenu,
  newChatTo,
  settingsTo,
  settingsActive,
  footer,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  projectFilter: filterProp,
  defaultProjectFilter = null,
  onProjectFilterChange,
  now: nowProp,
  shortcut = true,
  locale = 'en-US',
  labels: labelsProp,
}: ChatSidebarProps) {
  const labels = { ...LABELS, ...labelsProp };
  // Without a time to count back from, the column counts from when it
  // mounted.
  const [mountedAt] = useState(() => Date.now());
  const now = nowProp ?? mountedAt;
  const frame = useAppFrame();
  const rail = Boolean(frame?.navCollapsed && !frame.isDrawer);
  const [query, setOwnQuery] = useControlled(queryProp, defaultQuery);
  const setQuery = (next: string) => {
    setOwnQuery(next);
    onQueryChange?.(next);
  };
  const [filter, setOwnFilter] = useControlled(
    filterProp,
    defaultProjectFilter
  );
  const setFilter = (next: string | null) => {
    setOwnFilter(next);
    onProjectFilterChange?.(next);
  };
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const byId = new Map(projects.map(project => [project.id, project]));

  // Opens the column if it's folded or a drawer, then takes focus to the
  // search once it's there.
  const goToSearch = () => {
    if (frame?.isDrawer) frame.setNavOpen(true);
    else frame?.setNavCollapsed(false);
    requestAnimationFrame(() => searchRef.current?.focus());
  };
  const goToSearchRef = useRef(goToSearch);
  useEffect(() => {
    goToSearchRef.current = goToSearch;
  });
  useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      // Autofill sends keydowns with no key, and a handler before this one
      // may have taken the keys already.
      if (
        !event.defaultPrevented &&
        (event.key === 'k' || event.key === 'K') &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey
      ) {
        event.preventDefault();
        goToSearchRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut]);
  // The open chat stays in view. One opened from a link or a search can sit
  // below the list's fold, so when the open chat changes, or the column
  // unfolds, the list scrolls it to the middle. Only the list moves, never
  // the page, and a chat already in view stays where it is.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const open = list?.querySelector<HTMLElement>(
      '[data-chat-item][aria-current="page"]'
    );
    if (!list || !open) return;
    const box = list.getBoundingClientRect();
    const item = open.getBoundingClientRect();
    if (item.top >= box.top && item.bottom <= box.bottom) return;
    list.scrollTop += item.top - box.top - (box.height - item.height) / 2;
  }, [activeId, rail]);
  // A project with a page opens it, so only one without holds the list, and
  // its row, pressed, is the way back to every chat.
  const chosen = byId.get(filter ?? '');
  const heldTo = chosen && !chosen.to ? chosen : undefined;
  // Opening a chat from outside that project, such as one just started, shows
  // every chat again, so the open one is always in the list.
  const openChat = conversations.find(c => c.id === activeId);
  const openedRef = useRef(openChat?.id);
  useEffect(() => {
    if (openedRef.current === openChat?.id) return;
    openedRef.current = openChat?.id;
    if (openChat && heldTo && openChat.projectId !== heldTo.id) setFilter(null);
  });
  // The modifier the hint shows: ⌘ on a Mac, Ctrl everywhere else, as
  // app-shell's SearchButton shows it.
  const mac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad/.test(navigator.userAgent);

  if (rail) {
    return (
      <Rail
        workspace={workspace}
        newChatTo={newChatTo}
        settingsTo={settingsTo}
        settingsActive={settingsActive}
        labels={labels}
        onSearch={goToSearch}
      />
    );
  }

  const searching = query.trim() !== '';
  const hits = searching
    ? searchConversations(
        filter
          ? conversations.filter(c => c.projectId === filter)
          : conversations,
        query
      )
    : [];
  const listed = heldTo
    ? conversations.filter(c => c.projectId === heldTo.id)
    : conversations;
  const hint = shortcut && !query;

  return (
    // In the column, the list scrolls between the top and the foot, which
    // stay put. The drawer has its close button over the list, so there the
    // whole column scrolls, as the frame's drawer does on its own.
    <Flex
      flexDirection="column"
      style={
        frame?.isDrawer
          ? { minHeight: '100%' }
          : { height: '100%', minHeight: 0 }
      }
    >
      <Block pb="1" mb="0">
        {workspace && (
          <Popover
            display="block"
            mb="2"
            ariaLabel={workspace.name}
            trigger={
              // A ghost button takes the link's color, and the workspace
              // reads as text: Bulma's strongest text color, from its
              // variable, which no helper sets.
              <Button
                isFullwidth
                color="ghost"
                display="flex"
                justifyContent="flex-start"
                px="2"
                style={{ height: 'auto', color: 'var(--bulma-text-strong)' }}
              >
                <Flex
                  alignItems="center"
                  gap="3"
                  flexGrow="1"
                  style={{ minWidth: 0 }}
                >
                  <WorkspaceTile workspace={workspace} />
                  <Span textAlign="left" flexGrow="1" style={{ minWidth: 0 }}>
                    <Strong display="block" textSize="7" style={ONE_LINE}>
                      {workspace.name}
                    </Strong>
                    {workspace.detail && (
                      <Span display="block" textSize="7" textColor="grey">
                        {workspace.detail}
                      </Span>
                    )}
                  </Span>
                  <Icon name="chevron-down" size="small" textColor="grey" />
                </Flex>
              </Button>
            }
          >
            <Popover.Body>{workspaceMenu}</Popover.Body>
          </Popover>
        )}
        <Button as={Link} to={newChatTo} color="primary" isFullwidth mb="2">
          <Icon name="pen-to-square" />
          <span>{labels.newChat}</span>
        </Button>
        <Field>
          <Control iconLeftName="magnifying-glass" iconLeftSize="small">
            <Input
              ref={searchRef}
              id={searchId}
              type="search"
              size="small"
              className={`chat-sidebar-search${hint ? ' has-hint' : ''}`}
              value={query}
              placeholder={labels.search}
              aria-label={labels.search}
              aria-controls={`${searchId}-list`}
              aria-keyshortcuts={shortcut ? 'Control+K Meta+K' : undefined}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault();
                  setQuery('');
                }
                if (event.key === 'ArrowDown') {
                  const first = document
                    .getElementById(`${searchId}-list`)
                    ?.querySelector<HTMLElement>('[data-chat-item]');
                  if (first) {
                    event.preventDefault();
                    first.focus();
                  }
                }
              }}
            />
            {hint && (
              // The input's aria-keyshortcuts says it to a screen reader.
              <Span className="chat-sidebar-hint" aria-hidden="true">
                {mac ? (
                  <Kbd label="Command K">⌘K</Kbd>
                ) : (
                  <Kbd label="Control K">Ctrl K</Kbd>
                )}
              </Span>
            )}
          </Control>
        </Field>
      </Block>
      <ScrollArea
        orientation="vertical"
        hasFade
        flexGrow="1"
        aria-label={labels.chats}
        style={{ minHeight: 0 }}
        ref={listRef}
      >
        <Block
          pt="3"
          pb="3"
          mb="0"
          id={`${searchId}-list`}
          data-chat-list=""
          onKeyDown={moveFocus}
        >
          {searching ? (
            <>
              <Flex
                alignItems="center"
                justifyContent="space-between"
                px="2"
                mb="1"
                textSize="7"
              >
                <Span textColor="grey" role="status">
                  {hits.length ? labels.matches(hits.length) : labels.noMatches}
                </Span>
                {projects.length > 0 && (
                  <Popover
                    position="bottom-right"
                    ariaLabel={labels.allProjects}
                    trigger={
                      <Button size="small" color="ghost" px="1">
                        <Span textColor="primary" colorShade="on-scheme">
                          {byId.get(filter ?? '')?.name ?? labels.allProjects}
                        </Span>
                        <Icon
                          name="chevron-down"
                          size="small"
                          textColor="primary"
                          colorShade="on-scheme"
                        />
                      </Button>
                    }
                  >
                    <Popover.Body>
                      <Menu>
                        <Menu.List>
                          <Menu.Item
                            as="button"
                            active={!filter}
                            onClick={() => setFilter(null)}
                          >
                            {labels.allProjects}
                          </Menu.Item>
                          {projects.map(project => (
                            <Menu.Item
                              key={project.id}
                              as="button"
                              icon={<ProjectIcon project={project} />}
                              active={filter === project.id}
                              onClick={() => setFilter(project.id)}
                            >
                              {project.name}
                            </Menu.Item>
                          ))}
                        </Menu.List>
                      </Menu>
                    </Popover.Body>
                  </Popover>
                )}
              </Flex>
              <Menu>
                <Menu.List>
                  {hits.map(hit => (
                    <ConversationItem
                      key={hit.conversation.id}
                      conversation={hit.conversation}
                      project={byId.get(hit.conversation.projectId ?? '')}
                      active={hit.conversation.id === activeId}
                      now={now}
                      labels={labels}
                      query={query}
                      snippet={hit.snippet}
                      locale={locale}
                    />
                  ))}
                </Menu.List>
              </Menu>
              {hits.length > 0 && (
                <Paragraph textSize="7" textColor="grey" px="2" mt="3">
                  <Kbd>↑</Kbd> <Kbd>↓</Kbd> {labels.moveHint} <Kbd>Enter</Kbd>{' '}
                  {labels.openHint}
                </Paragraph>
              )}
            </>
          ) : (
            <Menu>
              {projects.length > 0 && (
                <>
                  <Menu.Label>{labels.projects}</Menu.Label>
                  <Menu.List>
                    {projects.map(project => {
                      const held = project === heldTo;
                      const label = (
                        <>
                          {project.count !== undefined && (
                            <Span
                              textSize="7"
                              textColor={held ? undefined : 'grey'}
                              float="right"
                              mt="1"
                            >
                              {project.count}
                            </Span>
                          )}
                          <Span>{project.name}</Span>
                        </>
                      );
                      const icon = <ProjectIcon project={project} />;
                      return project.to ? (
                        <Menu.Item
                          key={project.id}
                          as={Link}
                          to={project.to}
                          icon={icon}
                        >
                          {label}
                        </Menu.Item>
                      ) : (
                        <Menu.Item
                          key={project.id}
                          as="button"
                          icon={icon}
                          active={held}
                          aria-current={false}
                          aria-pressed={held}
                          onClick={() => setFilter(held ? null : project.id)}
                        >
                          {label}
                        </Menu.Item>
                      );
                    })}
                  </Menu.List>
                </>
              )}
              {/* Mounted before it has words, so a screen reader hears them
                  when a project is pressed. */}
              <Block role="status" mb="0" textSize="7">
                {heldTo && (
                  <Paragraph textColor="grey" mt="3">
                    {listed.length
                      ? labels.inProject(heldTo.name)
                      : labels.noneInProject(heldTo.name)}
                  </Paragraph>
                )}
              </Block>
              {groupByDay(listed, now, labels).map(group => (
                <Fragment key={group.label}>
                  <Menu.Label>{group.label}</Menu.Label>
                  <Menu.List>
                    {group.conversations.map(conversation => (
                      <ConversationItem
                        key={conversation.id}
                        conversation={conversation}
                        project={byId.get(conversation.projectId ?? '')}
                        active={conversation.id === activeId}
                        now={now}
                        labels={labels}
                        locale={locale}
                      />
                    ))}
                  </Menu.List>
                </Fragment>
              ))}
            </Menu>
          )}
        </Block>
      </ScrollArea>
      {(footer || settingsTo) && (
        // A rule over the foot, in Bulma's border color: no helper draws one
        // side of a border.
        <Block
          pt="3"
          mb="0"
          style={{ borderTop: '1px solid var(--bulma-border)' }}
        >
          {footer}
          {settingsTo && (
            <Menu mt={footer ? '2' : undefined}>
              <Menu.List>
                <Menu.Item
                  as={Link}
                  to={settingsTo}
                  icon={<Icon name="gear" />}
                  active={settingsActive}
                  aria-current={settingsActive ? 'page' : undefined}
                >
                  {labels.settings}
                </Menu.Item>
              </Menu.List>
            </Menu>
          )}
        </Block>
      )}
    </Flex>
  );
}
