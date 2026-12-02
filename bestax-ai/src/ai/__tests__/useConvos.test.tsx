import { Suspense, startTransition, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { act, render, renderHook } from '@testing-library/react';
import {
  useConvos,
  type ChatConversation,
  type UseConvosResult,
} from '../useConvos';

const conversation = (
  id: string,
  extra: Partial<ChatConversation> = {}
): ChatConversation => ({
  id,
  title: id.toUpperCase(),
  createdAt: 1,
  ...extra,
});

/**
 * A page whose sidebar holds the list, with a search box and a view that
 * suspends while a route loads, so a change made in a transition waits
 * while the search box renders first. `typing` renders a keystroke, then
 * runs `then` before React tries the transition again.
 */
function transitionPage() {
  let release = () => {};
  const loading = new Promise<void>(resolve => {
    release = resolve;
  });
  let loaded = false;
  void loading.then(() => {
    loaded = true;
  });
  function Route() {
    if (!loaded) throw loading;
    return null;
  }
  const page = {
    api: undefined as unknown as UseConvosResult,
    changes: vi.fn(),
    /** The ids on screen, as the last commit left them. */
    shown: () => view.getByRole('list').textContent,
    search: (_query: string) => {},
    open: (_open: boolean) => {},
    typing: (then: () => void) =>
      act(() => {
        // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the keystroke must commit before React tries the transition again
        flushSync(() => page.search('pl'));
        then();
      }),
    release: async () => {
      release();
      await loading;
    },
  };
  function Page() {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    page.search = setQuery;
    page.open = setOpen;
    page.api = useConvos({
      defaultConversations: [conversation('a'), conversation('b')],
      defaultActiveId: 'a',
      generateId: () => 'n',
      onConversationsChange: page.changes,
    });
    return (
      <>
        <p>{query}</p>
        <ul>
          {page.api.conversations.map(c => (
            <li key={c.id}>{c.id}</li>
          ))}
        </ul>
        <Suspense fallback={null}>{open && <Route />}</Suspense>
      </>
    );
  }
  const view = render(<Page />);
  return page;
}

describe('useConvos', () => {
  it('starts empty, with nothing open', () => {
    const { result } = renderHook(() => useConvos());
    expect(result.current.conversations).toEqual([]);
    expect(result.current.activeId).toBeNull();
    expect(result.current.active).toBeUndefined();
  });

  it('creates a conversation first in the list, and opens it', () => {
    const onConversationsChange = vi.fn();
    const onActiveIdChange = vi.fn();
    const { result } = renderHook(() =>
      useConvos({
        defaultConversations: [conversation('a')],
        generateId: () => 'new',
        onConversationsChange,
        onActiveIdChange,
      })
    );
    let made!: ChatConversation;
    act(() => {
      made = result.current.create({ title: 'Plans', metadata: { tag: 1 } });
    });
    expect(made).toEqual({
      id: 'new',
      title: 'Plans',
      createdAt: expect.any(Number),
      metadata: { tag: 1 },
    });
    expect(result.current.conversations.map(c => c.id)).toEqual(['new', 'a']);
    expect(result.current.activeId).toBe('new');
    expect(result.current.active).toBe(made);
    expect(onConversationsChange).toHaveBeenCalledWith(
      result.current.conversations
    );
    expect(onActiveIdChange).toHaveBeenCalledWith('new');
  });

  it('creates one without opening it, untitled', () => {
    const { result } = renderHook(() => useConvos({ defaultActiveId: 'a' }));
    act(() => {
      result.current.create({ activate: false });
    });
    expect(result.current.conversations[0]).toMatchObject({ title: '' });
    expect(result.current.conversations[0]).not.toHaveProperty('metadata');
    expect(result.current.activeId).toBe('a');
  });

  it('renames, pins, unpins and updates, in one handler too', () => {
    const { result } = renderHook(() =>
      useConvos({
        defaultConversations: [conversation('a'), conversation('b')],
      })
    );
    act(() => {
      const made = result.current.create({ activate: false });
      result.current.rename(made.id, 'Fresh');
      result.current.pin('a');
      result.current.pin('b');
      result.current.pin('b', false);
      result.current.update('a', { metadata: { unread: 2 } });
    });
    const [fresh, a, b] = result.current.conversations;
    expect(fresh).toMatchObject({
      title: 'Fresh',
      updatedAt: expect.any(Number),
    });
    expect(a).toMatchObject({
      pinned: true,
      metadata: { unread: 2 },
      updatedAt: expect.any(Number),
    });
    expect(b).toMatchObject({ pinned: false });
  });

  it("doesn't open a conversation onConversationsChange removed as it was made", () => {
    let api!: UseConvosResult;
    const { result } = renderHook(() => {
      api = useConvos({
        defaultConversations: [conversation('a')],
        defaultActiveId: 'a',
        generateId: () => 'n',
        // An app that allows one untitled conversation at most.
        onConversationsChange: list => {
          if (list.filter(c => !c.title).length > 0) api.remove('n');
        },
      });
      return api;
    });
    act(() => {
      result.current.create();
    });
    expect(result.current.conversations.map(c => c.id)).toEqual(['a']);
    expect(result.current.activeId).toBe('a');
  });

  it('removes a conversation, and closes it when it was open', () => {
    const { result } = renderHook(() =>
      useConvos({
        defaultConversations: [conversation('a'), conversation('b')],
        defaultActiveId: 'a',
      })
    );
    act(() => result.current.remove('b'));
    expect(result.current.activeId).toBe('a');
    act(() => result.current.remove('a'));
    expect(result.current.conversations).toEqual([]);
    expect(result.current.activeId).toBeNull();
  });

  it('replaces the list, and opens another', () => {
    const { result } = renderHook(() =>
      useConvos({ defaultConversations: [conversation('a')] })
    );
    act(() =>
      result.current.setConversations(list => [...list, conversation('b')])
    );
    act(() => result.current.setActiveId('b'));
    expect(result.current.active?.id).toBe('b');
    act(() => result.current.setConversations([]));
    expect(result.current.active).toBeUndefined();
  });

  it('shows the list and the open id its caller holds, and reports changes', () => {
    let api!: UseConvosResult;
    const changes = vi.fn();
    const opened = vi.fn();
    function Sidebar({ follow }: { follow: boolean }) {
      const [conversations, setConversations] = useState([conversation('a')]);
      const [activeId, setActiveId] = useState<string | null>('a');
      api = useConvos({
        conversations,
        activeId,
        generateId: () => 'n',
        onConversationsChange: next => {
          changes(next);
          if (follow) setConversations(next);
        },
        onActiveIdChange: next => {
          opened(next);
          if (follow) setActiveId(next);
        },
      });
      return null;
    }
    const held = render(<Sidebar follow />);
    act(() => {
      api.create();
    });
    expect(api.conversations.map(c => c.id)).toEqual(['n', 'a']);
    expect(api.activeId).toBe('n');
    act(() => api.remove('n'));
    expect(api.activeId).toBeNull();
    held.unmount();

    render(<Sidebar follow={false} />);
    act(() => api.remove('a'));
    expect(api.conversations.map(c => c.id)).toEqual(['a']);
    expect(api.activeId).toBe('a');
    expect(changes).toHaveBeenLastCalledWith([]);
    expect(opened).toHaveBeenLastCalledWith(null);
  });

  it("builds on the caller's list, not on a change the caller didn't take", () => {
    let api!: UseConvosResult;
    const changes = vi.fn();
    const opened = vi.fn();
    function Sidebar() {
      const [conversations] = useState([conversation('a'), conversation('b')]);
      api = useConvos({
        conversations,
        activeId: 'a',
        generateId: () => 'n',
        onConversationsChange: changes,
        onActiveIdChange: opened,
      });
      return null;
    }
    const { rerender } = render(<Sidebar />);
    // Not taken, then the same list renders again.
    act(() => api.remove('a'));
    rerender(<Sidebar />);
    act(() => {
      api.create({ title: 'New', activate: false });
    });
    expect(changes).toHaveBeenLastCalledWith([
      expect.objectContaining({ id: 'n' }),
      expect.objectContaining({ id: 'a' }),
      expect.objectContaining({ id: 'b' }),
    ]);
    // Not taken either, with no render between.
    act(() => api.rename('b', 'Renamed'));
    expect(
      changes.mock.lastCall![0].map((c: ChatConversation) => c.id)
    ).toEqual(['a', 'b']);
    // The open id is the caller's too.
    act(() => api.setActiveId('b'));
    act(() => api.remove('a'));
    expect(opened).toHaveBeenLastCalledWith(null);
  });

  it('keeps a conversation made in a transition when an urgent render comes first', async () => {
    // A clock that moves on each read, so a change applied twice shows.
    let now = 0;
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => ++now);
    try {
      const page = transitionPage();
      // Made as the route for it starts loading, which suspends.
      await act(async () => {
        startTransition(() => {
          page.api.create({ title: 'New' });
          page.open(true);
        });
      });
      // Typing renders first, without the new conversation.
      page.typing(() => {
        expect(page.api.conversations.map(c => c.id)).toEqual(['a', 'b']);
        page.api.rename('n', 'Renamed');
        page.api.pin('a');
        page.api.remove('b');
      });
      // The keystroke's render has the changes made since, and the new
      // conversation still waits for its route.
      expect(page.shown()).toBe('a');
      expect(page.changes).toHaveBeenLastCalledWith([
        expect.objectContaining({ id: 'n', title: 'Renamed' }),
        expect.objectContaining({ id: 'a', pinned: true }),
      ]);
      await act(() => page.release());
      expect(page.shown()).toBe('na');
      expect(page.api.conversations).toEqual([
        expect.objectContaining({ id: 'n', title: 'Renamed' }),
        expect.objectContaining({ id: 'a', pinned: true }),
      ]);
      // What it reported is what it holds.
      expect(page.api.conversations).toEqual(page.changes.mock.lastCall![0]);
      expect(page.api.activeId).toBe('n');
    } finally {
      clock.mockRestore();
    }
  });

  it('closes a conversation made in a transition when it is removed', async () => {
    const page = transitionPage();
    await act(async () => {
      startTransition(() => {
        page.api.create();
        page.open(true);
      });
    });
    page.typing(() => {
      expect(page.api.activeId).toBe('a');
      page.api.remove('n');
    });
    await act(() => page.release());
    expect(page.api.conversations.map(c => c.id)).toEqual(['a', 'b']);
    expect(page.api.activeId).toBeNull();
  });

  it("never builds on the list of a render that hasn't committed", async () => {
    let release = () => {};
    const loading = new Promise<void>(resolve => {
      release = resolve;
    });
    let loaded = false;
    void loading.then(() => {
      loaded = true;
    });
    function Route() {
      if (!loaded) throw loading;
      return null;
    }
    const reported: string[][] = [];
    let api!: UseConvosResult;
    let load = () => {};
    function Sidebar() {
      const [conversations, setConversations] = useState([conversation('a')]);
      const [open, setOpen] = useState(false);
      load = () => {
        setConversations([conversation('b')]);
        setOpen(true);
      };
      api = useConvos({
        conversations,
        generateId: () => 'n',
        onConversationsChange: next => reported.push(next.map(c => c.id)),
      });
      return <Suspense fallback={null}>{open && <Route />}</Suspense>;
    }
    render(<Sidebar />);
    // Renders with another list, then suspends, so it doesn't commit.
    await act(async () => {
      startTransition(() => load());
    });
    act(() => {
      api.create({ activate: false });
    });
    expect(reported).toEqual([['n', 'a']]);
    await act(async () => {
      release();
      await loading;
    });
    // Once it commits, the next call builds on it.
    act(() => {
      api.create({ activate: false });
    });
    expect(reported).toEqual([
      ['n', 'a'],
      ['n', 'b'],
    ]);
  });

  it("builds on the caller's newest list in a child's layout effect", () => {
    const reported: string[][] = [];
    let replace = () => {};
    function Child({ api, first }: { api: UseConvosResult; first: string }) {
      // A child that acts as soon as the caller's list changes: its layout
      // effect runs before the parent's.
      useLayoutEffect(() => {
        if (first === 'b') api.create({ title: 'New', activate: false });
      }, [api, first]);
      return null;
    }
    function Sidebar() {
      const [conversations, setConversations] = useState([conversation('a')]);
      replace = () => setConversations([conversation('b')]);
      const api = useConvos({
        conversations,
        generateId: () => 'n',
        onConversationsChange: next => reported.push(next.map(c => c.id)),
      });
      return <Child api={api} first={conversations[0].id} />;
    }
    render(<Sidebar />);
    act(() => replace());
    expect(reported).toEqual([['n', 'b']]);
  });
});
