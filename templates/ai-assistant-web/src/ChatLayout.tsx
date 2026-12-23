import { useEffect, useState } from 'react';
import {
  Link,
  Outlet,
  matchPath,
  useLocation,
  useNavigate,
  useSubmit,
} from 'react-router';
import type { ChatMessage } from '@allxsmith/bestax-ai';
import {
  Box,
  Button,
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  Span,
  Strong,
  Tag,
  Tooltip,
} from '@allxsmith/bestax-bulma';
import { AccountMenu, AppShell } from './blocks/app-shell';
import { useSession } from './blocks/auth-kit';
import { ChatPanel, type PanelFile } from './blocks/chat-panel';
import { ChatSidebar } from './blocks/chat-sidebar';
import { SchemeToggle } from './blocks/color-scheme';
import { planById, usePaid } from './account/plans.ts';
import type { DocumentData } from './chat/parts.ts';
import { PERSON, PROJECTS } from './chat/seed.ts';
import { statusOf, useChats, wordsOf } from './chat/store.tsx';
import { Brand } from './composites/Brand.tsx';
import { ChatTitle } from './composites/ChatTitle.tsx';
import { readerFor } from './composites/DocumentReader.tsx';
import { MenuPopover } from './composites/MenuPopover.tsx';
import { ShareDialog } from './composites/ShareDialog.tsx';
import { useDrawer, usePhone, useWide } from './composites/useWide.ts';

/** What a page can ask of the frame: open a document beside the chat, or share the chat. */
export interface FrameControls {
  openDocument: (path: string) => void;
  /** The document the panel shows, while it's open. */
  showing?: string;
  share: (chatId: string) => void;
}

/** The documents a chat's replies wrote, each at its latest, for the side panel. */
function documentsOf(messages: ChatMessage[]): PanelFile[] {
  const byPath = new Map<string, PanelFile>();
  for (const message of messages)
    for (const part of message.parts)
      if (part.type === 'data' && part.name === 'document') {
        const document = part.data as DocumentData;
        // The Read tab shows the document's latest words, under its path.
        byPath.set(document.path, { ...document, preview: document.path });
      }
  return [...byPath.values()];
}

/**
 * The foot of the column: every chat on one page, the pinned chats in a menu
 * beside it, and the note that everything here is made up. It stays
 * short, so the list of chats above it keeps the column's height.
 */
function ColumnFoot({ pathname }: { pathname: string }) {
  const store = useChats();
  const inDrawer = useDrawer();
  const pinned = store.chats.filter(
    chat => chat.metadata?.pinned && !chat.metadata.archived
  );
  return (
    <>
      <Flex gap="2" mb="2" alignItems="center">
        <Button
          as={Link}
          to="/app/chats"
          size="small"
          isFullwidth
          aria-current={pathname === '/app/chats' ? 'page' : undefined}
          color={pathname === '/app/chats' ? 'primary' : undefined}
          isLight={pathname === '/app/chats'}
        >
          <Icon name="comments" />
          <Span>All chats</Span>
        </Button>
        {pinned.length > 0 && (
          <MenuPopover
            label="Pinned chats"
            isInDrawer={inDrawer}
            trigger={
              <Button size="small">
                <Icon name="thumbtack" />
                <Span>Pinned</Span>
              </Button>
            }
            choices={pinned.map(chat => ({
              label: chat.title,
              to: `/app/chats/${chat.id}`,
            }))}
          />
        )}
      </Flex>
      <Box
        hasShadow={false}
        bgColor="primary"
        backgroundColorShade="soft"
        px="3"
        py="2"
        mb="0"
      >
        <Paragraph textSize="7">
          <Icon name="flask" size="small" mr="1" />
          <Strong textColor="primary" colorShade="on-scheme">
            Scripted demo.
          </Strong>{' '}
          Every chat is made up and nothing is sent anywhere.
        </Paragraph>
      </Box>
    </>
  );
}

const TITLES: [prefix: string, title: string][] = [
  ['/app/chats', 'All chats'],
  ['/app/settings', 'Settings'],
  ['/app/account', 'Account'],
  ['/app/loading', 'Loading'],
];

/**
 * The signed-in frame: the app shell with the conversation list in its
 * column, the open chat's title, Share and New chat in its header, the page
 * filling the frame, and the side panel for a document a reply wrote.
 */
export function ChatLayout() {
  const store = useChats();
  const session = useSession();
  const paid = usePaid();
  const { pathname } = useLocation();
  // The seeded chats have routes of their own and a new one a parameter, so
  // the address says which chat is open, whichever route took it.
  const id = matchPath('/app/chats/:id', pathname)?.params.id;
  const projectId = matchPath('/app/projects/:id', pathname)?.params.id;
  const navigate = useNavigate();
  const submit = useSubmit();
  const wide = useWide();
  const phone = usePhone();
  const chat = store.chats.find(c => c.id === id);
  const messages = chat ? store.threadOf(chat.id) : [];
  const documents = documentsOf(messages);
  const readers = Object.fromEntries(
    documents.map(file => [file.path, readerFor(file.versions.at(-1) ?? '')])
  );
  const project = PROJECTS.find(
    p => p.id === (chat?.metadata?.projectId ?? projectId)
  );

  // A temporary chat leaves the list once it's no longer the one open.
  const { remove } = store;
  const over = store.chats
    .filter(c => c.metadata?.temporary && c.id !== id)
    .map(c => c.id);
  useEffect(() => {
    if (over.length) remove(over);
  });

  const [collapsed, setCollapsed] = useState(false);
  const [beforePanel, setBeforePanel] = useState<boolean | null>(null);
  const [panel, setPanel] = useState<{
    chat?: string;
    open: boolean;
    path?: string;
  }>({ open: false });
  const [sharing, setSharing] = useState<string | null>(null);
  // The panel belongs to the chat it opened in.
  const panelOpen =
    panel.open && panel.chat === chat?.id && documents.length > 0;

  const openPanel = (path?: string) => {
    if (!panelOpen && !wide) {
      setBeforePanel(collapsed);
      setCollapsed(true);
    }
    setPanel({ chat: chat?.id, open: true, path });
  };
  const closePanel = () => setPanel(current => ({ ...current, open: false }));
  // However the panel goes, by its button or by leaving its chat, it stays
  // closed, and the column goes back as it was before the panel folded it.
  // Set as the page renders, as React suggests for state that follows other
  // state.
  if (panel.open && !panelOpen) {
    setPanel(current => ({ ...current, open: false }));
  }
  if (!panelOpen && beforePanel !== null) {
    setCollapsed(beforePanel);
    setBeforePanel(null);
  }

  const title = chat
    ? chat.title
    : (project?.name ??
      TITLES.find(([prefix]) => pathname.startsWith(prefix))?.[1] ??
      'New chat');
  const listed = store.chats.filter(c => !c.metadata?.archived);

  return (
    <>
      <AppShell
        brand={<Brand compact />}
        home="/app"
        navLabel="Chats"
        navContent={
          <ChatSidebar
            conversations={listed.map(c => {
              const list = store.threadOf(c.id);
              return {
                id: c.id,
                title: c.title,
                to: `/app/chats/${c.id}`,
                projectId: c.metadata?.projectId,
                updatedAt: c.updatedAt ?? c.createdAt,
                status: statusOf(list),
                text: wordsOf(list),
              };
            })}
            activeId={chat?.id ?? null}
            projects={PROJECTS.map(p => ({
              id: p.id,
              name: p.name,
              icon: p.icon,
              color: p.color,
              to: `/app/projects/${p.id}`,
              count: listed.filter(c => c.metadata?.projectId === p.id).length,
            }))}
            newChatTo="/app"
            settingsTo="/app/settings"
            settingsActive={pathname.startsWith('/app/settings')}
            footer={<ColumnFoot pathname={pathname} />}
            labels={{ writing: 'Thinking' }}
          />
        }
        search={
          <ChatTitle
            key={chat?.id ?? title}
            title={title}
            project={chat ? project : undefined}
            pinned={chat?.metadata?.pinned}
            onPin={
              chat
                ? () => store.patch(chat.id, { pinned: !chat.metadata?.pinned })
                : undefined
            }
            onRename={chat ? next => store.rename(chat.id, next) : undefined}
            onDelete={
              chat
                ? () => {
                    store.remove(chat.id);
                    navigate('/app');
                    // The menu it was pressed in is gone with the chat.
                    document.querySelector<HTMLElement>('main')?.focus();
                  }
                : undefined
            }
          />
        }
        actions={
          <>
            {chat && (
              <Button
                size="small"
                onClick={() => setSharing(chat.id)}
                aria-label={
                  chat.metadata?.share ? 'Shared: manage the link' : 'Share'
                }
              >
                <Icon name="share-nodes" />
                {/* Out of the button on a phone, so the icon centers alone. */}
                {!phone && <Span>Share</Span>}
                {!phone && chat.metadata?.share && (
                  <Tag color="success" isLight isRounded mb="0" ml="1">
                    On
                  </Tag>
                )}
              </Button>
            )}
            {documents.length > 0 && (
              <Tooltip label="Documents">
                <IconButton
                  icon={<Icon name="table-columns" />}
                  aria-label="Documents"
                  aria-pressed={panelOpen}
                  color={panelOpen ? 'primary' : 'ghost'}
                  isLight={panelOpen}
                  textColor={panelOpen ? undefined : 'grey'}
                  onClick={() => (panelOpen ? closePanel() : openPanel())}
                />
              </Tooltip>
            )}
            <SchemeToggle />
            <AccountMenu
              name={session?.user.name ?? PERSON.name}
              detail={`${planById(paid.plan).name} plan`}
            >
              <Dropdown.Item
                as="button"
                onClick={() => navigate('/app/settings')}
              >
                <Icon name="sliders" mr="2" />
                Settings
              </Dropdown.Item>
              <Dropdown.Item
                as="button"
                onClick={() => navigate('/app/settings/usage')}
              >
                <Icon name="gauge" mr="2" />
                Usage
              </Dropdown.Item>
              <Dropdown.Item
                as="button"
                onClick={() => navigate('/app/account/security')}
              >
                <Icon name="shield-halved" mr="2" />
                Security
              </Dropdown.Item>
              <Dropdown.Divider />
              <Dropdown.Item
                as="button"
                onClick={() =>
                  submit(null, { method: 'post', action: '/sign-out' })
                }
              >
                <Icon name="right-from-bracket" mr="2" />
                Sign out
              </Dropdown.Item>
            </AccountMenu>
          </>
        }
        fill
        resizable
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        aside={
          <ChatPanel
            key={chat?.id}
            open={panelOpen}
            onClose={closePanel}
            files={documents}
            file={
              panel.path && documents.some(f => f.path === panel.path)
                ? panel.path
                : documents[0]?.path
            }
            onFileChange={path => setPanel(current => ({ ...current, path }))}
            previews={readers}
            defaultTab="preview"
            labels={{
              panel: 'Documents',
              code: 'Text',
              preview: 'Read',
              files: 'Documents',
              wholeFile: 'Whole document',
              copyPatch: 'Copy changes',
              download: 'Download the document',
              copyFile: 'Copy the document',
              copyCode: 'Copy text',
              sandboxed: 'The latest version, as it reads',
              original: 'The document as it was before this chat changed it.',
            }}
          />
        }
      >
        <Outlet
          context={
            {
              openDocument: openPanel,
              showing: panelOpen
                ? (panel.path ?? documents[0]?.path)
                : undefined,
              share: setSharing,
            } satisfies FrameControls
          }
        />
      </AppShell>
      <ShareDialog chatId={sharing} onClose={() => setSharing(null)} />
    </>
  );
}
