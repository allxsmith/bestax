import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Button,
  Command,
  EmptyState,
  Group,
  Icon,
  Kbd,
  Menu,
  Paragraph,
  Span,
  Tag,
} from '@allxsmith/bestax-bulma';
import { browserPath } from './folder.ts';
import type { PageGroup } from './handle.ts';
import { groupPages, type ViewerPage } from './pages.ts';

const GROUP_ICONS: Record<PageGroup, string> = {
  Public: 'globe',
  App: 'table-columns',
  Account: 'key',
  Errors: 'triangle-exclamation',
};

// Whether the visitor can open the page as they are: no for a page behind
// sign-in while signed out, or for one some roles only may open.
function barred(page: ViewerPage, signedIn: boolean, role?: string) {
  if (!page.access) return false;
  if (!signedIn) return true;
  return page.access !== 'signed-in' && !page.access.role.includes(role ?? '');
}

// The part of `text` the search matched, marked.
function marked(text: string, query: string): ReactNode {
  const at = query ? text.toLowerCase().indexOf(query) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <Span
        bgColor="warning"
        backgroundColorShade="soft"
        textColor="warning"
        colorShade="bold"
      >
        {text.slice(at, at + query.length)}
      </Span>
      {text.slice(at + query.length)}
    </>
  );
}

// What a page's row says beside its title: a lock while sign-in stands in
// the way, and the roles that may open it.
function Marks({
  page,
  signedIn,
  role,
}: {
  page: ViewerPage;
  signedIn: boolean;
  role?: string;
}) {
  const locked = page.access !== undefined && !signedIn;
  return (
    <>
      {locked && (
        <Icon
          name="lock"
          size="small"
          textColor="grey"
          ariaLabel="Sign in to open it"
        />
      )}
      {page.access && page.access !== 'signed-in' && (
        <Tag isRounded size="normal">
          <Icon name="user-group" size="small" />
          <Span>
            {page.access.role.join(', ')}
            {signedIn && barred(page, signedIn, role) ? ' only' : ''}
          </Span>
        </Tag>
      )}
    </>
  );
}

export function PagesTab({
  active,
  pages,
  current,
  signedIn,
  role,
  onPick,
}: {
  // Whether the tab is showing, when `/` moves to its search.
  active: boolean;
  pages: readonly ViewerPage[];
  current?: ViewerPage;
  signedIn: boolean;
  role?: string;
  onPick(page: ViewerPage): void;
}) {
  const [query, setQuery] = useState('');
  const fieldRef = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const hits = term
    ? pages.filter(
        page =>
          page.title.toLowerCase().includes(term) ||
          page.path.toLowerCase().includes(term)
      )
    : [];
  const grouped = groupPages(pages);

  // `/` moves to the search, as its hint says, unless the visitor is typing.
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '');
      if (event.key !== '/' || typing || event.metaKey || event.ctrlKey) {
        return;
      }
      event.preventDefault();
      fieldRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active]);
  const clear = () => {
    setQuery('');
    fieldRef.current?.focus();
  };
  const pick = (path: string) => {
    const page = pages.find(entry => entry.path === path);
    if (page) onPick(page);
  };

  return (
    <div data-testid="pages">
      <Command
        label="Search the pages"
        query={query}
        onQueryChange={setQuery}
        onSelect={pick}
      >
        <Command.Input
          ref={fieldRef}
          placeholder="Search pages by title or path"
          iconLeftName="magnifying-glass"
          iconRight={term ? undefined : <Kbd>/</Kbd>}
          onKeyDown={event => {
            // Escape clears a search before it closes the panel.
            if (event.key === 'Escape' && query) {
              event.preventDefault();
              event.stopPropagation();
              setQuery('');
            }
          }}
        />
        {term &&
          (hits.length ? (
            <Command.List>
              {groupPages(hits).map(([group, list]) => (
                <Command.Group key={group ?? 'pages'} label={group ?? 'Pages'}>
                  {list.map(page => (
                    <Command.Item
                      key={page.path}
                      value={page.path}
                      icon={
                        <Icon
                          name={group ? GROUP_ICONS[group] : 'file-lines'}
                        />
                      }
                      hint={
                        <Span fontFamily="code" textSize="7">
                          {marked(page.path, term)}
                        </Span>
                      }
                    >
                      {marked(page.title, term)}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>
          ) : (
            <Command.Empty>
              <EmptyState
                icon="magnifying-glass"
                title={`No page matches “${query.trim()}”`}
                titleAs="h3"
                description="Search by a page’s title or its path, like “sign” or “/app”."
                size="small"
              >
                <Button size="small" onClick={clear}>
                  <Icon name="xmark" />
                  <span>Clear the search</span>
                </Button>
              </EmptyState>
            </Command.Empty>
          ))}
      </Command>
      {term && hits.length > 0 && (
        <Group gap="3" pt="3" textSize="7" textColor="grey">
          <Span>
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move
          </Span>
          <Span>
            <Kbd>↵</Kbd> to open
          </Span>
          <Span>
            <Kbd>esc</Kbd> to clear
          </Span>
        </Group>
      )}
      {!term && (
        <nav aria-label="Pages">
          <Menu pt="4">
            {grouped.map(([group, list]) => {
              const items = (
                <Menu.List>
                  {list.map(page => (
                    <Menu.Item
                      key={page.path}
                      href={browserPath(page.path)}
                      active={page === current}
                      onClick={event => {
                        // A click with a modifier opens a tab, as a link does.
                        if (event.metaKey || event.ctrlKey || event.shiftKey) {
                          return;
                        }
                        event.preventDefault();
                        onPick(page);
                      }}
                    >
                      <Group gap="2" alignItems="center" flexWrap="nowrap">
                        <Span>{page.title}</Span>
                        <Marks page={page} signedIn={signedIn} role={role} />
                        <Span
                          ml="auto"
                          pl="2"
                          fontFamily="code"
                          textSize="7"
                          textColor={page === current ? undefined : 'grey'}
                        >
                          {page.path}
                        </Span>
                      </Group>
                    </Menu.Item>
                  ))}
                </Menu.List>
              );
              if (!group) return <Fragment key="pages">{items}</Fragment>;
              return (
                <Menu.Section
                  key={group}
                  icon={<Icon name={GROUP_ICONS[group]} />}
                  label={
                    <>
                      {group}{' '}
                      <Tag isRounded ml="1">
                        {list.length}
                      </Tag>
                    </>
                  }
                  defaultOpen={
                    group !== 'Errors' || current?.group === 'Errors'
                  }
                >
                  {items}
                </Menu.Section>
              );
            })}
          </Menu>
        </nav>
      )}
      {pages.length === 0 && (
        <Paragraph textColor="grey">
          No page of this template has a title its viewer can list.
        </Paragraph>
      )}
    </div>
  );
}
