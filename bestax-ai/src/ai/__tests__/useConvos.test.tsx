import { useLayoutEffect, useState } from 'react';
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
