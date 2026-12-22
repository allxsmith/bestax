// jsdom does no layout, so it can't show a page stretched by text that got
// out of the thread. These compile the kit's real Sass, both builds, load it
// into the page, and read which element holds what a message positions
// absolutely: the message, which scrolls, or something outside the thread's
// scroller, which doesn't.
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { render } from '@testing-library/react';
import { ConfigProvider, Span } from '@allxsmith/bestax-bulma';
import { ChatEntry } from '../ChatEntry';
import { ChatThread } from '../ChatThread';

/** The little of Sass's API these use. */
interface Sass {
  compile(path: string, options: Record<string, unknown>): { css: string };
  Logger: { silent: unknown };
}

const PACKAGE = join(__dirname, '..', '..', '..');
const SCSS = join(PACKAGE, 'src', 'scss');
const fromPackage = createRequire(join(PACKAGE, 'package.json'));
// Sass is bulma-ui's dev dependency, as in ChatEntry.styles.test.tsx.
const sass = createRequire(join(PACKAGE, '..', 'bulma-ui', 'package.json'))(
  'sass'
) as Sass;

const LIBRARY = '@allxsmith/bestax-bulma/scss/';
const libraryScss = {
  findFileUrl(url: string) {
    if (!url.startsWith(LIBRARY)) return null;
    const root = dirname(fromPackage.resolve('@allxsmith/bestax-bulma/scss'));
    return pathToFileURL(join(root, url.slice(LIBRARY.length)));
  },
};

const compile = (entry: string) =>
  sass.compile(join(SCSS, entry), {
    loadPaths: [SCSS, join(PACKAGE, 'node_modules')],
    importers: [libraryScss],
    quietDeps: true,
    logger: sass.Logger.silent,
  }).css;

/** The nearest positioned ancestor, which an absolute element is placed in. */
const holderOf = (element: Element): Element | null => {
  for (let at = element.parentElement; at; at = at.parentElement) {
    const { position } = getComputedStyle(at);
    if (position && position !== 'static') return at;
  }
  return null;
};

const BUILDS = [
  ['plain', 'bestax-ai.scss', ''],
  ['prefixed', 'versions/bestax-ai-prefixed.scss', 'bestax-'],
] as const;

describe.each(BUILDS)('ChatThread in the %s build', (_, entry, prefix) => {
  let style: HTMLStyleElement;

  beforeAll(() => {
    style = document.createElement('style');
    style.textContent = compile(entry);
    document.head.appendChild(style);
  });

  afterAll(() => style.remove());

  it("keeps a message's hidden text inside the message", () => {
    const { getByRole, getByText } = render(
      <ConfigProvider classPrefix={prefix}>
        <ChatThread>
          <ChatEntry sender="assistant">
            Hi <Span visibility="sr-only">there</Span>
          </ChatEntry>
        </ChatThread>
      </ConfigProvider>
    );
    const message = getByRole('article');
    const name = getByRole('heading');
    expect(getComputedStyle(name).position).toBe('absolute');
    expect(holderOf(name)).toBe(message);
    expect(holderOf(getByText('there'))).toBe(message);
  });

  it("leaves the part that scrolls and the log unpositioned, so a message's offsetTop counts from the thread", () => {
    const { getByRole } = render(
      <ConfigProvider classPrefix={prefix}>
        <ChatThread>
          <ChatEntry sender="assistant">Hi</ChatEntry>
        </ChatThread>
      </ConfigProvider>
    );
    const holder = holderOf(getByRole('article'));
    expect(holder).toHaveClass(`${prefix}chat-thread`);
  });

  it('gives way to a position an app sets on a child of the thread', () => {
    const own = document.createElement('style');
    own.textContent = '.today { position: sticky; }';
    // First, so only the rule's weight can make it lose.
    document.head.prepend(own);
    const { getByText } = render(
      <ConfigProvider classPrefix={prefix}>
        <ChatThread>
          <p className="today">Today</p>
        </ChatThread>
      </ConfigProvider>
    );
    expect(getComputedStyle(getByText('Today')).position).toBe('sticky');
    own.remove();
  });
});
