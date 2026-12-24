import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Checkbox,
  ContextMenu,
  DateRangeInput,
  Dialog,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  Input,
  Pagination,
  Paragraph,
  SegmentedControl,
  Span,
  StatusRegion,
  Tag,
  Toast,
  TreeSelect,
} from '@allxsmith/bestax-bulma';
import { whenLabel } from '../../blocks/chat-sidebar';
import { PROJECTS, type ProjectId } from '../../chat/seed.ts';
import { snippetOf, useChats, wordsOf, type Chat } from '../../chat/store.tsx';
import { pageOf, useAddress } from '../../composites/useAddress.ts';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import {
  DAY_FORMAT,
  parseDay,
  sayWhy,
  useRefused,
} from '../../composites/typedDay.ts';
import { MenuPopover } from '../../composites/MenuPopover.tsx';
import { ProjectTag } from '../../composites/ProjectTag.tsx';
import { DocPage, PageHead } from '../../composites/app/Page.tsx';

const FILTERS = ['all', 'pinned', 'project', 'archived'] as const;
type Range = [Date | null, Date | null];

const PER_PAGE = 8;
const NO_PROJECT = 'none';

/** Where a bulk move can send chats: out of every project, or into one. */
const DESTINATIONS = [
  { value: NO_PROJECT, label: 'No project' },
  {
    value: 'projects',
    label: 'Projects',
    children: PROJECTS.map(project => ({
      value: project.id,
      label: project.name,
      icon: <Icon name={project.icon} size="small" />,
    })),
  },
];

const stamp = (chat: Chat) => chat.updatedAt ?? chat.createdAt;

/** A date as the address has it, 2026-12-01, by the visitor's own calendar. */
const dayText = (date: Date | null) =>
  date
    ? [date.getFullYear(), date.getMonth() + 1, date.getDate()]
        .map((part, at) => String(part).padStart(at === 0 ? 4 : 2, '0'))
        .join('-')
    : '';
const dayOf = (text: string) => {
  const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text) ?? [];
  // Set in two steps, since a year typed digit by digit passes through 2 and
  // 20, which `new Date` takes for 1902 and 1920.
  const date = new Date(2000, 0, 1);
  date.setFullYear(Number(year), Number(month) - 1, Number(day));
  // A day no month has, such as February 30, is no date.
  return dayText(date) === text ? date : null;
};

/** Whether a chat was last touched inside the range, either end left open. */
function within(chat: Chat, [from, to]: Range) {
  const time = stamp(chat);
  if (from && time < from.getTime()) return false;
  // The range's last day counts whole, to the start of the next date, which
  // is 23 or 25 hours on when the clocks change.
  if (to) {
    const end = new Date(to);
    end.setDate(end.getDate() + 1);
    if (time >= end.getTime()) return false;
  }
  return true;
}

/**
 * Every chat: a search over titles and what was said, a filter, a range of
 * dates, and rows to pin, archive, move or delete, one at a time from a
 * row's menu or several at once from the bar that selecting them opens. What
 * is searched for and shown is in the address.
 */
export function History() {
  const store = useChats();
  const [chosenBy, choose] = useAddress('q', 'show', 'from', 'to', 'page');
  const { q: query, from, to } = chosenBy;
  const filter = FILTERS.find(each => each === chosenBy.show) ?? 'all';
  const range = useMemo<Range>(() => [dayOf(from), dayOf(to)], [from, to]);
  const { refused, settle, said, onBlur } = useRefused(
    parseDay,
    range,
    (date, end) =>
      end === 1 && range[0] && date < range[0]
        ? 'The last day comes before the first'
        : undefined
  );
  const [picked, setPicked] = useState<string[]>([]);
  const [toast, setToast] = useState<{ key: number; text: string }>();
  const [deleting, setDeleting] = useState<string[]>();

  const say = (text: string) =>
    setToast(shown => ({ key: (shown?.key ?? 0) + 1, text }));

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return store.chats
      .filter(chat => {
        const meta = chat.metadata ?? {};
        if (filter === 'archived' ? !meta.archived : meta.archived)
          return false;
        if (filter === 'pinned' && !meta.pinned) return false;
        if (filter === 'project' && !meta.projectId) return false;
        if (!within(chat, range)) return false;
        if (!words) return true;
        return (
          chat.title.toLowerCase().includes(words) ||
          wordsOf(store.threadOf(chat.id)).toLowerCase().includes(words)
        );
      })
      .sort((a, b) => stamp(b) - stamp(a));
  }, [store, query, filter, range]);

  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const current = Math.min(pageOf(chosenBy.page), pages);
  const rows = shown.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  // Only what the list still shows stays picked.
  const chosen = picked.filter(id => shown.some(chat => chat.id === id));
  const allOnPage = rows.length > 0 && rows.every(r => chosen.includes(r.id));

  const toggle = (id: string) =>
    setPicked(list =>
      list.includes(id) ? list.filter(other => other !== id) : [...list, id]
    );
  const toggleAll = () =>
    setPicked(
      allOnPage
        ? chosen.filter(id => !rows.some(row => row.id === id))
        : [...new Set([...chosen, ...rows.map(row => row.id)])]
    );
  const count = (ids: string[]) =>
    ids.length === 1 ? '1 chat' : `${ids.length} chats`;

  const keepFocus = useKeepFocus();
  /** After the rows are changed: one of them if it's still listed, else the nearest that is, else the search. */
  const stayNear = (ids: string[]) => {
    const at = shown.findIndex(chat => ids.includes(chat.id));
    const near = [...shown.slice(at), ...shown.slice(0, at).reverse()];
    keepFocus(...near.map(chat => `#chat-${chat.id}`), '#search-chats');
  };

  const archive = (ids: string[], archived = true) => {
    store.patch(ids, { archived });
    setPicked([]);
    stayNear(ids);
    say(`${count(ids)} ${archived ? 'archived' : 'put back'}`);
  };
  const move = (ids: string[], to: string | null) => {
    if (!to || to === 'projects') return;
    const project = PROJECTS.find(p => p.id === to);
    store.patch(ids, { projectId: project?.id as ProjectId | undefined });
    setPicked([]);
    stayNear(ids);
    say(
      project
        ? `${count(ids)} moved to ${project.name}`
        : `${count(ids)} moved out of projects`
    );
  };
  const pin = (chat: Chat) => {
    const pinned = !chat.metadata?.pinned;
    store.patch([chat.id], { pinned });
    stayNear([chat.id]);
    say(pinned ? 'Pinned' : 'Unpinned');
  };
  const remove = () => {
    if (!deleting) return;
    store.remove(deleting);
    stayNear(deleting);
    say(`${count(deleting)} deleted`);
    setPicked([]);
    setDeleting(undefined);
  };

  /** A row's actions, for its options menu and its right-click menu alike. */
  const actions = (chat: Chat) => [
    {
      label: chat.metadata?.pinned ? 'Unpin' : 'Pin',
      run: () => pin(chat),
    },
    {
      label: chat.metadata?.archived ? 'Put back' : 'Archive',
      run: () => archive([chat.id], !chat.metadata?.archived),
    },
    { label: 'Delete', run: () => setDeleting([chat.id]) },
  ];

  const filtered =
    query.trim() !== '' || filter !== 'all' || range[0] || range[1];

  return (
    <DocPage width="54rem">
      <PageHead
        title="Chats"
        text={`${count(store.chats.map(chat => chat.id))} in all`}
        actions={
          <Button as={Link} to="/app" color="primary">
            <Icon name="plus" />
            <span>New chat</span>
          </Button>
        }
      />

      <Input
        type="search"
        id="search-chats"
        aria-label="Search every chat"
        placeholder="Search titles and what was said"
        iconLeftName="magnifying-glass"
        value={query}
        onChange={event => choose({ q: event.target.value, page: '' })}
      />

      <Flex
        justifyContent="space-between"
        alignItems="flex-start"
        flexWrap="wrap"
        gap="3"
        mb="4"
      >
        <SegmentedControl
          aria-label="Which chats"
          size="small"
          value={filter}
          onChange={value =>
            choose({ show: value === 'all' ? '' : String(value), page: '' })
          }
        >
          <SegmentedControl.Segment value="all">All</SegmentedControl.Segment>
          <SegmentedControl.Segment value="pinned">
            Pinned
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="project">
            In a project
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="archived">
            Archived
          </SegmentedControl.Segment>
        </SegmentedControl>
        <Block mb="0" onBlur={onBlur}>
          <DateRangeInput
            aria-label="Last active between"
            placeholder="Any date"
            format={DAY_FORMAT}
            locale="en-US"
            parse={parseDay}
            // The calendar opens from its button, since one that opened with
            // the field would take the focus from anyone typing.
            openOnFocus={false}
            mobileNative={false}
            iconLeftName=""
            triggerIconName="calendar-day"
            // Always a line here, so one that comes as the field is left
            // doesn't move what's being pressed.
            message={refused?.why ?? 'Last active, as MM/DD/YYYY'}
            messageColor={refused ? 'danger' : undefined}
            aria-invalid={refused ? true : undefined}
            size="small"
            controlSize="small"
            value={range}
            position="bottom-right"
            onChange={next => {
              choose({
                from: dayText(next[0]),
                to: dayText(next[1]),
                page: '',
              });
            }}
          />
          <StatusRegion items={said} describe={sayWhy} />
        </Block>
      </Flex>

      {chosen.length > 0 && (
        <Box className="is-outlined" bgColor="scheme-main-bis" p="3" mb="3">
          <Flex alignItems="center" flexWrap="wrap" gap="3">
            <Paragraph textWeight="semibold" mb="0" aria-live="polite">
              {chosen.length} selected
            </Paragraph>
            <TreeSelect
              aria-label="Move to project"
              placeholder="Move to project"
              size="small"
              data={DESTINATIONS}
              defaultExpanded={['projects']}
              value={null}
              onChange={(to: string | null) => move(chosen, to)}
            />
            <Buttons mb="0" ml="auto">
              <Button
                size="small"
                onClick={() => archive(chosen, filter !== 'archived')}
              >
                <Icon name="box-archive" size="small" />
                <span>{filter === 'archived' ? 'Put back' : 'Archive'}</span>
              </Button>
              <Button
                size="small"
                color="danger"
                isOutlined
                onClick={() => setDeleting(chosen)}
              >
                <Icon name="trash" size="small" />
                <span>Delete</span>
              </Button>
              <Button
                size="small"
                onClick={() => {
                  setPicked([]);
                  stayNear(chosen);
                }}
              >
                Clear
              </Button>
            </Buttons>
          </Flex>
        </Box>
      )}

      {rows.length === 0 ? (
        <Box className="is-outlined">
          {filtered ? (
            <EmptyState
              icon="magnifying-glass"
              title="No chats match"
              description="Try fewer words, another filter or a wider range of dates."
            >
              <Button
                onClick={() => {
                  settle();
                  choose({ q: '', show: '', from: '', to: '', page: '' });
                  keepFocus('#search-chats');
                }}
              >
                Clear the search
              </Button>
            </EmptyState>
          ) : (
            <EmptyState
              icon="comments"
              title="No chats yet"
              description="Everything you ask Skimstone is kept here, to search and pick up again."
            >
              <Button as={Link} to="/app" color="primary">
                Start a chat
              </Button>
            </EmptyState>
          )}
        </Box>
      ) : (
        <Box className="is-outlined" p="0" overflow="hidden">
          <Flex
            alignItems="center"
            gap="3"
            px="4"
            py="2"
            style={{ background: 'var(--bulma-scheme-main-bis)' }}
          >
            <Checkbox
              checked={allOnPage}
              indeterminate={
                !allOnPage && rows.some(r => chosen.includes(r.id))
              }
              onChange={toggleAll}
            >
              <Span textSize="7" textColor="grey" ml="2">
                Select this page
              </Span>
            </Checkbox>
          </Flex>
          {rows.map(chat => {
            const project = PROJECTS.find(
              p => p.id === chat.metadata?.projectId
            );
            const list = actions(chat);
            return (
              <ContextMenu
                key={chat.id}
                aria-label={`Actions for ${chat.title}`}
                trigger={
                  <Flex
                    alignItems="flex-start"
                    gap="3"
                    px="4"
                    py="3"
                    style={{ borderTop: '1px solid var(--bulma-border-weak)' }}
                  >
                    <Checkbox
                      aria-label={`Select ${chat.title}`}
                      checked={chosen.includes(chat.id)}
                      onChange={() => toggle(chat.id)}
                    />
                    <Block mb="0" style={{ flex: '1 1 0', minWidth: 0 }}>
                      <Flex alignItems="center" gap="2">
                        {chat.metadata?.pinned && (
                          <Icon
                            name="thumbtack"
                            size="small"
                            textColor="primary"
                            ariaLabel="Pinned"
                          />
                        )}
                        <Link
                          id={`chat-${chat.id}`}
                          to={`/app/chats/${chat.id}`}
                          className="has-text-weight-semibold has-text-current is-clipped"
                          style={{
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {chat.title}
                        </Link>
                      </Flex>
                      <Paragraph
                        textSize="7"
                        textColor="grey"
                        mb="1"
                        overflow="hidden"
                        style={{
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {snippetOf(store.threadOf(chat.id)) ||
                          'Nothing said yet'}
                      </Paragraph>
                      <Flex alignItems="center" flexWrap="wrap" gap="2">
                        {project && <ProjectTag project={project} />}
                        {chat.metadata?.share && (
                          <Link
                            to={`/s/${chat.id}`}
                            aria-label={`Open the shared copy of ${chat.title}`}
                          >
                            <Tag isRounded isHoverable mb="0">
                              <Icon name="link" size="small" />
                              <span>Shared</span>
                            </Tag>
                          </Link>
                        )}
                        <Span textSize="7" textColor="grey">
                          {whenLabel(stamp(chat))}
                        </Span>
                      </Flex>
                    </Block>
                    <MenuPopover
                      label={`Options for ${chat.title}`}
                      trigger={
                        <IconButton
                          icon={<Icon name="ellipsis" />}
                          aria-label={`Options for ${chat.title}`}
                        />
                      }
                      choices={list.map(({ label, run }) => ({
                        label,
                        onPick: run,
                      }))}
                    />
                  </Flex>
                }
              >
                {list.map(action => (
                  <ContextMenu.Item
                    key={action.label}
                    as="button"
                    onClick={action.run}
                  >
                    {action.label}
                  </ContextMenu.Item>
                ))}
              </ContextMenu>
            );
          })}
        </Box>
      )}

      {pages > 1 && (
        <Pagination
          mt="4"
          size="small"
          align="centered"
          total={pages}
          current={current}
          onPageChange={next => choose({ page: String(next) }, true)}
        />
      )}

      <Dialog
        isOpen={deleting !== undefined}
        type="danger"
        title={`Delete ${count(deleting ?? [])}?`}
        message="They go for good, with any link you shared to them. This can't be undone."
        confirmText="Delete"
        onConfirm={remove}
        onCancel={() => setDeleting(undefined)}
      />
      {toast && (
        <Toast
          key={toast.key}
          message={toast.text}
          position="bottom-center"
          duration={3000}
          onClose={() => setToast(undefined)}
        />
      )}
    </DocPage>
  );
}
