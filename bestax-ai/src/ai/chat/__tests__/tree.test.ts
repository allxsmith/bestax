import { childrenOf, linkTo, parentsOf, ROOT, visiblePath } from '../tree';
import type { ChatMessage } from '../types';

const message = (id: string, parentId?: string | null): ChatMessage => ({
  id,
  role: 'user',
  status: 'done',
  parts: [],
  ...(parentId !== undefined ? { parentId } : {}),
});

const none = new Map();

describe('the branch tree', () => {
  it('reads a plain array as a thread', () => {
    const list = [message('a'), message('b'), message('c')];
    expect([...parentsOf(list)]).toEqual([
      ['a', ROOT],
      ['b', 'a'],
      ['c', 'b'],
    ]);
    expect(visiblePath(list, none).map(m => m.id)).toEqual(['a', 'b', 'c']);
  });

  it('starts the conversation at null, or at a parent that is not in the list', () => {
    const list = [message('a'), message('b', null), message('c', 'gone')];
    expect([...parentsOf(list).values()]).toEqual([ROOT, ROOT, ROOT]);
    expect(
      childrenOf(list)
        .get(ROOT)!
        .map(m => m.id)
    ).toEqual(['a', 'b', 'c']);
  });

  it('shows the newest branch at a fork, or the one selected', () => {
    // a → b → c, and a → d (an edit of b) → e.
    const list = [
      message('a'),
      message('b'),
      message('c'),
      message('d', 'a'),
      message('e'),
    ];
    expect(visiblePath(list, none).map(m => m.id)).toEqual(['a', 'd', 'e']);
    expect(visiblePath(list, new Map([['a', 'b']])).map(m => m.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(
      visiblePath(list, new Map([['a', 'missing']])).map(m => m.id)
    ).toEqual(['a', 'd', 'e']);
    expect(visiblePath([], none)).toEqual([]);
  });

  it('never reaches a parent cycle', () => {
    const list = [message('a', null), message('b', 'c'), message('c', 'b')];
    expect(visiblePath(list, none).map(m => m.id)).toEqual(['a']);
  });

  it("keeps a message whose id is '' apart from the start", () => {
    // Its reply names it as parent; the start is not ''.
    const list = [message(''), message('reply', ''), message('other', null)];
    expect([...parentsOf(list)]).toEqual([
      ['', ROOT],
      ['reply', ''],
      ['other', ROOT],
    ]);
    expect(visiblePath(list, new Map([[ROOT, '']])).map(m => m.id)).toEqual([
      '',
      'reply',
    ]);
    expect(
      childrenOf(list)
        .get('')!
        .map(m => m.id)
    ).toEqual(['reply']);
  });

  it('writes a parent only when the array order does not say it', () => {
    const list = [message('a'), message('b')];
    expect(linkTo(list, 'b')).toEqual({});
    expect(linkTo(list, 'a')).toEqual({ parentId: 'a' });
    expect(linkTo(list, ROOT)).toEqual({ parentId: null });
    expect(linkTo([], ROOT)).toEqual({});
    expect(linkTo([], 'x')).toEqual({ parentId: 'x' });
  });
});
