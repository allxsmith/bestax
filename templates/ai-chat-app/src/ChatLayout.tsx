import { useState } from 'react';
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
  Dropdown,
  Flex,
  Icon,
  IconButton,
  Menu,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { AccountMenu, AppShell } from './blocks/app-shell';
import { useSession } from './blocks/auth-kit';
import { ChatPanel, type PanelFile, type PanelTab } from './blocks/chat-panel';
import { ChatSidebar } from './blocks/chat-sidebar';
import { SchemeToggle } from './blocks/color-scheme';
import { FOCUS_ON } from './chat/focus.ts';
import type { FileChangeData } from './chat/parts.ts';
import { PROJECTS, WORKSPACE } from './chat/seed.ts';
import {
  ChatStoreProvider,
  statusOf,
  useChats,
  wordsOf,
} from './chat/store.tsx';
import { Brand } from './composites/Brand.tsx';
import { ChatTitle } from './composites/ChatTitle.tsx';
import { PREVIEWS } from './composites/previews.tsx';
import { useWide } from './composites/useWide.ts';

/** What a chat's page can ask of the frame: open a file in the side panel. */
export interface PanelControls {
  openFile: (path: string) => void;
  /** The file the panel shows, while it's open. */
  showing?: string;
}

/** The files a chat's replies wrote, each at its latest, for the side panel. */
function filesOf(messages: ChatMessage[]): PanelFile[] {
  const byPath = new Map<string, PanelFile>();
  for (const message of messages)
    for (const part of message.parts)
      if (part.type === 'data' && part.name === 'file-change') {
        const change = part.data as FileChangeData;
        byPath.set(change.path, {
          path: change.path,
          language: change.language,
          versions: change.versions,
          isNew: change.isNew,
          preview: change.preview,
        });
      }
  return [...byPath.values()];
}

/** The note at the foot of the column: everything here is made up. */
function DemoNote() {
  return (
    <Box
      hasShadow={false}
      bgColor="primary"
      backgroundColorShade="soft"
      p="3"
      mb="0"
    >
      <Flex alignItems="center" gap="1" mb="1">
        <Icon name="flask" textColor="primary" colorShade="on-scheme" />
        <Strong textColor="primary" colorShade="on-scheme" textSize="7">
          Scripted demo
        </Strong>
      </Flex>
      <Paragraph textSize="7">
        Every chat here is made up and runs in your browser. Nothing is sent
        anywhere.
      </Paragraph>
    </Box>
  );
}

/** The workspace's menu: the one workspace in the demo, and its settings. */
function WorkspaceMenu() {
  return (
    <Menu>
      <Menu.Label>Workspaces</Menu.Label>
      <Menu.List>
        <Menu.Item
          as={Link}
          to="/app"
          icon={<Icon name="check" />}
          active
          aria-current="true"
        >
          {WORKSPACE.name}
        </Menu.Item>
        <Menu.Item as={Link} to="/app/settings" icon={<Icon name="sliders" />}>
          Workspace settings
        </Menu.Item>
      </Menu.List>
    </Menu>
  );
}

/**
 * The signed-in frame: the app shell with the conversation list in its
 * column, the open chat's title and the panel's switch in its header, the
 * page filling the frame, and the side panel beside it. Opening the panel
 * on a window under about 1440px folds the column to its rail, and closing
 * it puts the column back as it was.
 */
function Frame() {
  const store = useChats();
  const session = useSession();
  const { pathname } = useLocation();
  // The seeded chats have routes of their own and a new one a parameter, so
  // the address says which chat is open, whichever route took it.
  const id = matchPath('/app/chats/:id', pathname)?.params.id;
  const navigate = useNavigate();
  const submit = useSubmit();
  const wide = useWide();
  const chat = store.chats.find(c => c.id === id);
  const messages = chat ? store.messagesOf(chat.id) : [];
  const files = filesOf(messages);
  const project = PROJECTS.find(p => p.id === chat?.metadata?.projectId);

  const [collapsed, setCollapsed] = useState(false);
  const [beforePanel, setBeforePanel] = useState<boolean | null>(null);
  const [panel, setPanel] = useState<{
    chat?: string;
    open: boolean;
    path?: string;
    tab: PanelTab;
  }>({ open: false, tab: 'code' });
  // The panel belongs to the chat it opened in.
  const panelOpen = panel.open && panel.chat === chat?.id && files.length > 0;

  const openPanel = (path?: string, tab: PanelTab = 'code') => {
    if (!panelOpen && !wide) {
      setBeforePanel(collapsed);
      setCollapsed(true);
    }
    setPanel({ chat: chat?.id, open: true, path, tab });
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
    : pathname.startsWith('/app/settings')
      ? 'Settings'
      : pathname.startsWith('/app/account')
        ? 'Account'
        : 'New chat';

  return (
    <AppShell
      brand={<Brand />}
      home="/app"
      navLabel="Chats"
      navContent={
        <ChatSidebar
          conversations={store.chats.map(c => {
            const list = store.messagesOf(c.id);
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
            ...p,
            count: store.chats.filter(c => c.metadata?.projectId === p.id)
              .length,
          }))}
          workspace={WORKSPACE}
          workspaceMenu={<WorkspaceMenu />}
          newChatTo="/app"
          settingsTo="/app/settings"
          settingsActive={pathname.startsWith('/app/settings')}
          footer={<DemoNote />}
        />
      }
      search={
        <ChatTitle
          key={chat?.id ?? title}
          title={title}
          // The auth kit's account pages have their own.
          isHeading={!pathname.startsWith('/app/account')}
          project={project}
          onRename={chat ? next => store.rename(chat.id, next) : undefined}
          onDelete={
            chat
              ? () => {
                  store.remove(chat.id);
                  navigate('/app', { state: FOCUS_ON });
                }
              : undefined
          }
        />
      }
      actions={
        <>
          {files.length > 0 && (
            <IconButton
              icon={<Icon name="table-columns" />}
              aria-label="Side panel"
              aria-pressed={panelOpen}
              color={panelOpen ? 'primary' : 'ghost'}
              isLight={panelOpen}
              textColor={panelOpen ? undefined : 'grey'}
              onClick={() => (panelOpen ? closePanel() : openPanel())}
            />
          )}
          <SchemeToggle />
          <AccountMenu
            name={session?.user.name ?? 'Signed in'}
            detail={WORKSPACE.name}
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
          files={files}
          file={
            panel.path && files.some(f => f.path === panel.path)
              ? panel.path
              : files[0]?.path
          }
          onFileChange={path => setPanel(current => ({ ...current, path }))}
          tab={panel.tab}
          onTabChange={tab => setPanel(current => ({ ...current, tab }))}
          previews={PREVIEWS}
        />
      }
    >
      <Outlet
        context={
          {
            openFile: path =>
              openPanel(
                path,
                files.find(f => f.path === path)?.preview ? 'preview' : 'code'
              ),
            showing: panelOpen ? (panel.path ?? files[0]?.path) : undefined,
          } satisfies PanelControls
        }
      />
    </AppShell>
  );
}

/** The chats' store round the frame, so a chat keeps its place between pages. */
export function ChatLayout() {
  return (
    <ChatStoreProvider>
      <Frame />
    </ChatStoreProvider>
  );
}
