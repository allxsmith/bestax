import React from 'react';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import {
  CodeBlock,
  ConfigProvider,
  type CodeBlockTokenize,
} from '@allxsmith/bestax-bulma';
import {
  Markdown,
  type MarkdownCodeBlockProps,
  type MarkdownComponents,
  type MarkdownProps,
} from '../Markdown';

const renderMarkdown = (content: string, props: Partial<MarkdownProps> = {}) =>
  render(<Markdown content={content} {...props} />);

/** The text a React node renders, read from its elements' children. */
function textOf(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return textOf(node.props.children);
  }
  return '';
}

/** A rendered link's `href`, or `null` for none, and the text around it. */
const hrefOf = (content: string, props: Partial<MarkdownProps> = {}) => {
  const { container, unmount } = renderMarkdown(content, props);
  const link = container.querySelector('a');
  const href = link?.getAttribute('href') ?? null;
  const text = container.textContent;
  unmount();
  return { href, text };
};

describe('Markdown', () => {
  describe('elements', () => {
    it('renders prose in Bulma content, as elements', () => {
      const { container } = renderMarkdown(
        'Some **bold**, *emphasis*, ~~gone~~ and `code`.\n\n---\n\n> quoted'
      );
      const root = container.firstElementChild!;
      expect(root).toHaveClass('content');
      expect(root.querySelector('strong')).toHaveTextContent('bold');
      expect(root.querySelector('em')).toHaveTextContent('emphasis');
      expect(root.querySelector('del')).toHaveTextContent('gone');
      expect(root.querySelector('code')).toHaveTextContent('code');
      expect(root.querySelector('hr')).toBeInTheDocument();
      expect(root.querySelector('blockquote')).toHaveTextContent('quoted');
    });

    it('renders lists with their start, and tight items without paragraphs', () => {
      const { container } = renderMarkdown('3. three\n4. four\n\n- a\n\n- b');
      const ordered = container.querySelector('ol')!;
      expect(ordered).toHaveAttribute('start', '3');
      expect(ordered.querySelector('p')).toBeNull();
      expect(container.querySelector('ul')!.querySelectorAll('p')).toHaveLength(
        2
      );
      expect(container.querySelector('ol[start]')).toBe(ordered);
      const { container: plain } = renderMarkdown('1. one');
      expect(plain.querySelector('ol')).not.toHaveAttribute('start');
    });

    it('renders hard breaks, and soft breaks as line breaks in the text', () => {
      const { container } = renderMarkdown('one  \ntwo\nthree');
      expect(container.querySelectorAll('br')).toHaveLength(1);
      expect(container.querySelector('p')!.textContent).toBe('onetwo\nthree');
    });
  });

  describe('headings', () => {
    it('renders a top-level heading as an h2 by default, shifting the rest', () => {
      renderMarkdown('# One\n## Two\n###### Six');
      expect(screen.getByRole('heading', { name: 'One' }).tagName).toBe('H2');
      expect(screen.getByRole('heading', { name: 'Two' }).tagName).toBe('H3');
      expect(screen.getByRole('heading', { name: 'Six' }).tagName).toBe('H6');
    });

    it('starts where topHeadingAs says', () => {
      renderMarkdown('# One\n## Two', { topHeadingAs: 'h1' });
      expect(screen.getByRole('heading', { name: 'One' }).tagName).toBe('H1');
      expect(screen.getByRole('heading', { name: 'Two' }).tagName).toBe('H2');
    });

    it('gives no heading an id, whatever it says', () => {
      const { container } = renderMarkdown('# main\n\n## <a id="x">');
      expect(container.querySelectorAll('[id]')).toHaveLength(0);
    });

    it('falls back to h2 for a value outside the list', () => {
      renderMarkdown('# One', {
        topHeadingAs: 'h9' as MarkdownProps['topHeadingAs'],
      });
      expect(screen.getByRole('heading', { name: 'One' }).tagName).toBe('H2');
    });
  });

  describe('links', () => {
    it('opens links in a new tab, with rel and a hidden note that says so', () => {
      renderMarkdown('See [the guide](https://example.com/guide "Guide").');
      const link = screen.getByRole('link', {
        name: /^the guide ?\(opens in a new tab\)$/,
      });
      expect(link).toHaveAttribute('href', 'https://example.com/guide');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link).toHaveAttribute('title', 'Guide');
      // Told apart from the text around it by more than color.
      expect(link).toHaveClass('is-underlined');
      expect(link.querySelector('.is-sr-only')).toHaveTextContent(
        '(opens in a new tab)'
      );
    });

    it('opens links in place with linkTarget _self, still with rel', () => {
      renderMarkdown('[here](https://example.com)', { linkTarget: '_self' });
      const link = screen.getByRole('link', { name: 'here' });
      expect(link).toHaveAttribute('target', '_self');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('translates the new-tab note, keeping the default for an empty one', () => {
      const { rerender } = renderMarkdown('[a](https://example.com)', {
        labels: { newTab: '(neues Fenster)' },
      });
      expect(
        screen.getByRole('link', { name: /^a ?\(neues Fenster\)$/ })
      ).toBeInTheDocument();
      rerender(
        <Markdown content="[a](https://example.com)" labels={{ newTab: '' }} />
      );
      expect(
        screen.getByRole('link', { name: /^a ?\(opens in a new tab\)$/ })
      ).toBeInTheDocument();
    });

    it('never nests a link, an autolink in link text included', () => {
      const { container } = renderMarkdown(
        '[visit <https://example.com>](https://example.org) and [mail <me@example.com>](https://example.org)',
        { linkTarget: '_self' }
      );
      expect(container.querySelector('a a')).toBeNull();
      expect(
        [...container.querySelectorAll('a')].map(link =>
          link.getAttribute('href')
        )
      ).toEqual([
        'https://example.com/',
        'https://example.org/',
        'mailto:me@example.com',
        'https://example.org/',
      ]);
    });

    it('links bare URLs and email addresses', () => {
      renderMarkdown('Go to https://example.com or mail me@example.com.', {
        linkTarget: '_self',
      });
      expect(
        screen.getByRole('link', { name: 'https://example.com' })
      ).toHaveAttribute('href', 'https://example.com/');
      expect(
        screen.getByRole('link', { name: 'me@example.com' })
      ).toHaveAttribute('href', 'mailto:me@example.com');
    });
  });

  describe('addresses from a reply', () => {
    it.each([
      ['[x](javascript:alert(1))'],
      ['[x](JaVaScRiPt:alert(1))'],
      ['[x](&#106;avascript:alert(1))'],
      ['[x](&#x6A;avascript&#58;alert(1))'],
      ['[x](<java\tscript:alert(1)>)'],
      ['[x](<\x01javascript:alert(1)>)'],
      ['[x](  javascript:alert(1))'],
      ['[x](vbscript:msgbox(1))'],
      ['[x](data:text/html;base64,PHNjcmlwdD4=)'],
      ['[x](file:///etc/passwd)'],
      ['[x](blob:https://example.com/id)'],
      ['<javascript:alert(1)>'],
      ['[x][ref]\n\n[ref]: javascript:alert(1)'],
    ])('never links %j', content => {
      const { href } = hrefOf(content);
      expect(href).toBeNull();
    });

    it('renders a refused link as its text', () => {
      expect(hrefOf('[click me](javascript:alert(1))').text).toBe('click me');
      expect(hrefOf('<javascript:alert(1)>').text).toBe('javascript:alert(1)');
    });

    it('refuses a blocked scheme even when allowedProtocols lists it', () => {
      expect(
        hrefOf('[x](javascript:alert(1))', {
          allowedProtocols: ['javascript', 'https'],
        }).href
      ).toBeNull();
    });

    it('takes other schemes from allowedProtocols, however they are written', () => {
      expect(
        hrefOf('[call](tel:+15550100)', { allowedProtocols: ['TEL:'] }).href
      ).toBe('tel:+15550100');
      expect(
        hrefOf('[site](https://example.com)', { allowedProtocols: ['tel'] })
          .href
      ).toBeNull();
      expect(hrefOf('[call](tel:+15550100)').href).toBeNull();
    });

    it('drops relative, protocol-relative and fragment links by default', () => {
      expect(hrefOf('[home](/settings)').href).toBeNull();
      expect(hrefOf('[evil](//evil.example)').href).toBeNull();
      expect(hrefOf('[top](#top)').href).toBeNull();
      expect(hrefOf('[x](https://[broken)').href).toBeNull();
    });

    it('lets allowUrl admit relative links, resolved against the page', () => {
      const allowUrl = vi.fn((url: URL) => url.pathname.startsWith('/docs'));
      expect(hrefOf('[docs](</docs/a b>)', { allowUrl }).href).toBe(
        '/docs/a%20b'
      );
      expect(allowUrl).toHaveBeenCalledWith(expect.any(URL), 'link');
      expect(allowUrl.mock.calls[0]![0].origin).toBe(window.location.origin);
      expect(hrefOf('[app](/admin)', { allowUrl }).href).toBeNull();
      expect(hrefOf('[x](https://[broken)', { allowUrl }).href).toBeNull();
    });

    it('lets allowUrl narrow absolute links', () => {
      const allowUrl = (url: URL) => url.hostname === 'example.com';
      expect(hrefOf('[ok](https://example.com/a)', { allowUrl }).href).toBe(
        'https://example.com/a'
      );
      expect(
        hrefOf('[no](https://evil.example/a)', { allowUrl }).href
      ).toBeNull();
    });
  });

  describe('relative addresses, as the element will use them', () => {
    /** Serves the page from an https address, through a <base> element. */
    const onHttpsPage = () => {
      const base = document.createElement('base');
      base.href = 'https://app.example/chat/';
      document.head.appendChild(base);
      return () => base.remove();
    };
    const imageOf = (content: string, allowUrl: MarkdownProps['allowUrl']) => {
      const { container, unmount } = renderMarkdown(content, {
        showImages: true,
        allowUrl,
      });
      const src = container.querySelector('img')?.getAttribute('src') ?? null;
      unmount();
      return src;
    };
    const imagesOnly = (url: URL) =>
      url.origin === 'https://app.example' && url.pathname.startsWith('/img/');

    it('renders what allowUrl saw, so a backslash and dots load nothing else', () => {
      const leave = onHttpsPage();
      const allowUrl = vi.fn(imagesOnly);
      const src = imageOf(
        String.raw`![a](/img/a\b\c/../../../api/logout)`,
        allowUrl
      );
      const seen = allowUrl.mock.calls[0]![0];
      expect(src).toBe('/img/api/logout');
      expect(new URL(src!, document.baseURI).href).toBe(seen.href);
      leave();
    });

    it.each([
      ['//attacker.example/img/x.png?d=SECRET'],
      [String.raw`/\attacker.example/img/x.png`],
      [String.raw`\\\\attacker.example/img/x.png`],
    ])('refuses %j, which resolves to another site', address => {
      const leave = onHttpsPage();
      const allowUrl = vi.fn(() => true);
      expect(imageOf(`![a](${address})`, allowUrl)).toBeNull();
      const { container, unmount } = renderMarkdown(`[a](${address})`, {
        allowUrl,
      });
      expect(container.querySelector('a')).toBeNull();
      unmount();
      expect(allowUrl).not.toHaveBeenCalled();
      leave();
    });

    it('loads a relative image only on a page served over https', () => {
      const allowUrl = () => true;
      expect(window.location.protocol).toBe('http:');
      expect(imageOf('![a](/img/a.png)', allowUrl)).toBeNull();
      const leave = onHttpsPage();
      expect(imageOf('![a](/img/a.png)', allowUrl)).toBe('/img/a.png');
      leave();
    });

    it('keeps a fragment on its own, as written', () => {
      const allowUrl = () => true;
      expect(hrefOf('[top](#top)', { allowUrl }).href).toBe('#top');
      expect(hrefOf('[here](#)', { allowUrl }).href).toBe('#');
    });

    it('refuses a query on its own, which resolves against whatever page the browser is on later', () => {
      const leave = onHttpsPage();
      const allowUrl = vi.fn(() => true);
      for (const address of ['?action=delete-account&confirm=1', '?', '?x#y']) {
        expect(hrefOf(`[this](${address})`, { allowUrl }).href).toBeNull();
        expect(imageOf(`![this](${address})`, allowUrl)).toBeNull();
      }
      expect(allowUrl).not.toHaveBeenCalled();
      leave();
    });

    it('refuses a path relative to the page, which the server would resolve elsewhere', () => {
      const allowUrl = vi.fn(() => true);
      for (const address of ['docs/x', '../x', './x', 'x.png']) {
        expect(hrefOf(`[a](${address})`, { allowUrl }).href).toBeNull();
      }
      expect(allowUrl).not.toHaveBeenCalled();
      expect(hrefOf('[a](/docs/../x)', { allowUrl }).href).toBe('/x');
    });

    it.each([
      ['/.//attacker.example/x.png?d=SECRET'],
      ['/%2e//attacker.example/x'],
      ['/%2E//attacker.example/x'],
      ['/a/..//attacker.example/x'],
      [String.raw`\.//attacker.example`],
      [String.raw`/.\\attacker.example/x`],
      ['/.//'],
    ])('never sends %j to another host', address => {
      const leave = onHttpsPage();
      const sameSite = (url: URL) => url.origin === 'https://app.example';
      // Refused, or a path on the page's own site: never `//host`.
      for (const rendered of [
        imageOf(`![a](<${address}>)`, sameSite),
        hrefOf(`[a](<${address}>)`, { allowUrl: sameSite }).href,
      ]) {
        if (rendered !== null) {
          expect(new URL(rendered, document.baseURI).origin).toBe(
            'https://app.example'
          );
        }
      }
      leave();
    });
  });

  describe('raw HTML', () => {
    it.each([
      '<script>alert(1)</script>',
      '<img src=x onerror="alert(1)">',
      '<svg onload="alert(1)"></svg>',
      'text <iframe src="https://evil.example"></iframe>',
      'a <a href="javascript:alert(1)">link</a>',
      '<style>body { display: none }</style>',
    ])('shows %j as text', content => {
      const { container } = renderMarkdown(content);
      const elements = container.querySelectorAll(
        'script, img, svg, iframe, a, style'
      );
      expect(elements).toHaveLength(0);
      expect(container.textContent).toContain(
        content.replace(/^text |^a /, '')
      );
    });

    it('breaks the line for a bare <br>, written any way', () => {
      const { container } = renderMarkdown(
        '| a |\n| - |\n| one<br>two<BR/>three<br />four |'
      );
      expect(
        container.querySelector('td')!.querySelectorAll('br')
      ).toHaveLength(3);
    });

    it("doesn't take a <br> with attributes", () => {
      const { container } = renderMarkdown('a <br class="x"> b');
      expect(container.querySelector('br')).toBeNull();
      expect(container.textContent).toBe('a <br class="x"> b');
    });

    it('shows an HTML block as text, its lines kept', () => {
      const { container } = renderMarkdown('<div>\n  <b>hi</b>\n</div>');
      const p = container.querySelector('p')!;
      expect(p.querySelectorAll('br')).toHaveLength(2);
      expect(p.textContent).toBe('<div>  <b>hi</b></div>');
      expect(container.querySelector('.content div, b')).toBeNull();
    });

    it('renders a block of bare <br> lines as breaks', () => {
      const { container } = renderMarkdown('one\n\n<br>\n<br/>\n\ntwo');
      expect(container.querySelectorAll('br')).toHaveLength(2);
    });

    it('uses no dangerouslySetInnerHTML, innerHTML or HTML parser anywhere', () => {
      // The package's source; the suite runs from the package's folder.
      const root = join(process.cwd(), 'src');
      const sources = readdirSync(root, { recursive: true, encoding: 'utf8' })
        .filter(path => /\.tsx?$/.test(path) && !path.includes('__tests__'))
        .map(path => readFileSync(join(root, path), 'utf8'));
      expect(sources.length).toBeGreaterThan(3);
      for (const source of sources) {
        expect(source).not.toMatch(
          /dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|DOMParser|createContextualFragment|document\.write/
        );
      }
    });
  });

  describe('images', () => {
    it('shows an image as a link with its description by default', () => {
      const { container } = renderMarkdown(
        '![A chart](https://example.com/chart.png)'
      );
      expect(container.querySelector('img')).toBeNull();
      expect(
        screen.getByRole('link', { name: /^A chart ?\(opens in a new tab\)$/ })
      ).toHaveAttribute('href', 'https://example.com/chart.png');
    });

    it('names a link to an image with no description', () => {
      renderMarkdown('![](https://example.com/a.png)', {
        labels: { image: 'Bild' },
      });
      expect(
        screen.getByRole('link', { name: /^Bild ?\(opens in a new tab\)$/ })
      ).toBeInTheDocument();
    });

    it('shows a refused image address as its description', () => {
      const { container } = renderMarkdown('![leak](javascript:alert(1))');
      expect(container.querySelector('a, img')).toBeNull();
      expect(container.textContent).toBe('leak');
    });

    it('loads https images with no referrer when showImages is set', () => {
      renderMarkdown('![A chart](https://example.com/c.png "Chart")', {
        showImages: true,
      });
      const image = screen.getByRole('img', { name: 'A chart' });
      expect(image).toHaveAttribute('src', 'https://example.com/c.png');
      expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
      expect(image).toHaveAttribute('title', 'Chart');
    });

    it('loads https images only, and only what allowUrl passes', () => {
      const allowUrl = vi.fn(
        (url: URL, kind: string) =>
          kind === 'image' && url.hostname === 'cdn.example.com'
      );
      const { container } = renderMarkdown(
        '![a](http://cdn.example.com/a.png) ![b](https://cdn.example.com/b.png) ![c](https://evil.example/c.png?d=secret)',
        { showImages: true, allowUrl }
      );
      const images = container.querySelectorAll('img');
      expect(images).toHaveLength(1);
      expect(images[0]).toHaveAttribute('alt', 'b');
      expect(container.textContent).toContain('a');
      expect(container.textContent).toContain('c');
    });

    it("doesn't nest a link to an image inside a link", () => {
      const { container } = renderMarkdown(
        '[![logo](https://example.com/l.png)](https://example.com)'
      );
      expect(container.querySelectorAll('a')).toHaveLength(1);
      expect(container.querySelector('a a')).toBeNull();
    });

    it('draws an image inside a link when images are on', () => {
      const { container } = renderMarkdown(
        '[![logo](https://example.com/l.png)](https://example.com)',
        { showImages: true }
      );
      expect(container.querySelector('a img')).toBeInTheDocument();
    });
  });

  describe('task lists', () => {
    it('renders a disabled checkbox named by the item, in place of the bullet', () => {
      renderMarkdown('- [x] Read the *docs*\n- [ ] Try it');
      const done = screen.getByRole('checkbox', { name: 'Read the docs' });
      expect(done).toBeChecked();
      expect(done).toBeDisabled();
      const todo = screen.getByRole('checkbox', { name: 'Try it' });
      expect(todo).not.toBeChecked();
      expect(done.closest('li')).toHaveStyle({ listStyleType: 'none' });
    });

    it('puts the checkbox in the first paragraph of a loose item', () => {
      const { container } = renderMarkdown('- [x] one\n\n  more\n- [ ] two');
      const first = container.querySelector('li')!;
      expect(
        first.querySelector('p input[type="checkbox"]')
      ).toBeInTheDocument();
      expect(first.querySelectorAll('p')).toHaveLength(2);
    });
  });

  describe('tables', () => {
    it('renders a responsive table named by labels.table, with column headers', () => {
      const { container } = renderMarkdown(
        '| Name | Qty |\n| :-: | --: |\n| a | 1 |',
        { labels: { table: 'Prices' } }
      );
      const table = screen.getByRole('table', { name: 'Prices' });
      expect(table.closest('.table-container')).toBeInTheDocument();
      const headers = within(table).getAllByRole('columnheader');
      expect(headers[0]).toHaveAttribute('scope', 'col');
      expect(headers[0]).toHaveClass('has-text-centered');
      expect(headers[1]).toHaveClass('has-text-right');
      expect(container.querySelector('td')).toHaveClass('has-text-centered');
    });

    it('leaves out the body of a table with no rows, and names it Table by default', () => {
      const { container } = renderMarkdown('| a |\n| :- |');
      expect(screen.getByRole('table', { name: 'Table' })).toBeInTheDocument();
      expect(container.querySelector('tbody')).toBeNull();
      expect(container.querySelector('th')).toHaveClass('has-text-left');
    });
  });

  describe('code blocks', () => {
    it('renders fences and indented code in CodeBlock', () => {
      const { container } = renderMarkdown(
        '```ts\nconst a = 1;\n```\n\n    plain'
      );
      const blocks = container.querySelectorAll('.code-block');
      expect(blocks).toHaveLength(2);
      expect(
        blocks[0]!.querySelector('.code-block-language')
      ).toHaveTextContent('ts');
      expect(blocks[0]!.querySelector('code')!.textContent).toBe(
        'const a = 1;'
      );
      expect(blocks[1]!.querySelector('.code-block-language')).toBeNull();
    });

    it('passes codeBlockProps to every block', () => {
      const { container } = renderMarkdown('```\na\nb\n```', {
        codeBlockProps: { showLineNumbers: true, showCopyButton: false },
      });
      expect(container.querySelector('.code-block')).toHaveClass(
        'has-line-numbers'
      );
      expect(container.querySelector('button')).toBeNull();
    });

    it('passes the highlighter, and leaves CodeBlock its default without one', () => {
      const tokenize: CodeBlockTokenize = code => ({
        lines: code
          .split('\n')
          .map(line => [{ content: line, type: 'keyword' }]),
        state: null,
      });
      const { container, unmount } = renderMarkdown('```js\nlet a\n```', {
        highlighter: tokenize,
      });
      expect(
        container.querySelector('.code-block-token-keyword')
      ).toBeInTheDocument();
      unmount();
      const configured = render(
        <ConfigProvider codeHighlighter={tokenize}>
          <Markdown content={'```js\nlet a\n```'} />
        </ConfigProvider>
      );
      expect(
        configured.container.querySelector('.code-block-token-keyword')
      ).toBeInTheDocument();
      configured.unmount();
      const plain = render(
        <ConfigProvider codeHighlighter={tokenize}>
          <Markdown content={'```js\nlet a\n```'} highlighter={null} />
        </ConfigProvider>
      );
      expect(
        plain.container.querySelector('.code-block-token-keyword')
      ).toBeNull();
    });
  });

  describe('long code blocks', () => {
    // jsdom lays nothing out, so here a `<pre>` is 20px a line, and while it
    // has a max-height it shows that much of its code. No line runs past
    // the edge.
    const LINE = 20;
    const tall = (el: HTMLElement) =>
      (el.textContent ?? '').split('\n').length * LINE;
    const sizes: Record<string, (el: HTMLElement) => number> = {
      scrollHeight: tall,
      clientHeight: el =>
        el.style.maxHeight
          ? Math.min(parseFloat(el.style.maxHeight), tall(el))
          : tall(el),
      scrollWidth: () => 300,
      clientWidth: () => 300,
    };
    const saved = new Map<string, PropertyDescriptor | undefined>();
    beforeAll(() => {
      for (const key of Object.keys(sizes)) {
        saved.set(
          key,
          Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)
        );
        Object.defineProperty(HTMLElement.prototype, key, {
          configurable: true,
          get(this: HTMLElement) {
            return this.tagName === 'PRE' ? sizes[key]!(this) : 0;
          },
        });
      }
    });
    afterAll(() => {
      for (const [key, descriptor] of saved) {
        if (descriptor) {
          Object.defineProperty(HTMLElement.prototype, key, descriptor);
        } else {
          delete (HTMLElement.prototype as unknown as Record<string, unknown>)[
            key
          ];
        }
      }
    });

    // What would scroll the page or bring the button into view, which nothing
    // here may call. No ancestor scrolls in jsdom, so CodeBlock scrolling what
    // holds the block would land on the page's scrollBy.
    const scrollIntoView = vi.fn();
    const scrollBy = vi.fn();
    const pageScrollBy = window.scrollBy;
    beforeEach(() => {
      scrollIntoView.mockClear();
      scrollBy.mockClear();
      HTMLElement.prototype.scrollIntoView = scrollIntoView;
      window.scrollBy = scrollBy;
    });
    afterEach(() => {
      delete (HTMLElement.prototype as { scrollIntoView?: unknown })
        .scrollIntoView;
      window.scrollBy = pageScrollBy;
    });

    /** Lines `from` to `to` of some code, each its own text. */
    const lines = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => `line ${from + i}`).join(
        '\n'
      );

    it('passes isCollapsible and defaultOpen to every block, the one still arriving too', () => {
      const reply = [
        '```',
        lines(1, 8),
        '```',
        '',
        '- In a list:',
        '',
        '  ```',
        lines(1, 8).replace(/^/gm, '  '),
        '  ```',
        '',
        '```',
        lines(1, 8),
      ].join('\n');

      const collapsed = renderMarkdown(reply, {
        isStreaming: true,
        codeBlockProps: { maxHeight: 100, isCollapsible: true },
      });
      let blocks =
        collapsed.container.querySelectorAll<HTMLElement>('.code-block');
      expect(blocks).toHaveLength(3);
      expect(blocks[2]).toHaveClass('is-streaming');
      for (const block of blocks) {
        expect(block).toHaveClass('is-collapsible', 'is-collapsed');
        expect(block.querySelector('pre')!.style.maxHeight).toBe('100px');
        expect(
          within(block).getByRole('button', { name: 'Show more' })
        ).toHaveAttribute('aria-expanded', 'false');
      }
      collapsed.unmount();

      const open = renderMarkdown(reply, {
        isStreaming: true,
        codeBlockProps: {
          maxHeight: 100,
          isCollapsible: true,
          defaultOpen: true,
        },
      });
      blocks = open.container.querySelectorAll<HTMLElement>('.code-block');
      expect(blocks).toHaveLength(3);
      for (const block of blocks) {
        expect(block).toHaveClass('is-collapsible');
        expect(block).not.toHaveClass('is-collapsed');
        expect(block.querySelector('pre')!.style.maxHeight).toBe('');
        expect(
          within(block).getByRole('button', { name: 'Show less' })
        ).toHaveAttribute('aria-expanded', 'true');
      }
      open.unmount();

      // Without isCollapsible, maxHeight is still the height it scrolls at.
      const plain = renderMarkdown(reply, {
        isStreaming: true,
        codeBlockProps: { maxHeight: 100 },
      });
      blocks = plain.container.querySelectorAll<HTMLElement>('.code-block');
      expect(blocks).toHaveLength(3);
      for (const block of blocks) {
        expect(block).not.toHaveClass('is-collapsible');
        expect(block.querySelector('pre')!.style.maxHeight).toBe('100px');
        expect(block.querySelector('.code-block-footer')).toBeNull();
      }
    });

    it('leaves a block streaming in, and focus, where they are as it crosses maxHeight and the reply ends', () => {
      const intro = 'Here it is:\n\n```js\n';
      const Chat = ({
        content,
        isStreaming,
      }: {
        content: string;
        isStreaming: boolean;
      }) => (
        <>
          <Markdown
            content={content}
            isStreaming={isStreaming}
            codeBlockProps={{ maxHeight: 100, isCollapsible: true }}
          />
          <textarea aria-label="Message" />
        </>
      );
      const { container, rerender } = render(
        <Chat content={intro + lines(1, 1)} isStreaming />
      );
      const block = container.querySelector<HTMLElement>('.code-block')!;
      const pre = block.querySelector('pre')!;
      const composer = screen.getByRole('textbox', { name: 'Message' });
      composer.focus();

      // Five lines fill the 100px, and the sixth runs past it.
      for (let count = 2; count <= 12; count++) {
        rerender(<Chat content={intro + lines(1, count)} isStreaming />);
        expect(container.querySelector('.code-block')).toBe(block);
        expect(block).toHaveClass('is-streaming', 'is-collapsed');
        expect(pre.style.maxHeight).toBe('100px');
        const toggle = within(block).queryByRole('button', {
          name: 'Show more',
        });
        if (count * LINE > 100) {
          expect(toggle).toHaveAttribute('aria-expanded', 'false');
        } else {
          expect(toggle).toBeNull();
        }
        expect(composer).toHaveFocus();
      }

      // Opened while it streams, it stays open, with focus on its button,
      // as more arrives and once the reply ends and renders afresh.
      const toggle = within(block).getByRole('button', { name: 'Show more' });
      toggle.focus();
      act(() => toggle.click());
      expect(block).not.toHaveClass('is-collapsed');
      for (let count = 13; count <= 16; count++) {
        rerender(<Chat content={intro + lines(1, count)} isStreaming />);
        expect(container.querySelector('.code-block')).toBe(block);
        expect(block).not.toHaveClass('is-collapsed');
        expect(toggle).toHaveFocus();
      }
      rerender(
        <Chat
          content={`${intro}${lines(1, 16)}\n\`\`\`\n\nThat's all.`}
          isStreaming={false}
        />
      );
      expect(container.querySelector('.code-block')).toBe(block);
      expect(block).not.toHaveClass('is-streaming');
      expect(block).not.toHaveClass('is-collapsed');
      expect(toggle).toHaveAccessibleName('Show less');
      expect(toggle).toHaveFocus();

      expect(scrollIntoView).not.toHaveBeenCalled();
      expect(scrollBy).not.toHaveBeenCalled();
    });

    it('hands them to components.pre, which can hold each block’s state', () => {
      const changes: boolean[] = [];
      const components: MarkdownComponents = {
        pre: function HeldPre({ isPending: _isPending, ...props }) {
          const [open, setOpen] = React.useState(props.defaultOpen ?? false);
          return (
            <CodeBlock
              {...props}
              open={open}
              onOpenChange={next => {
                changes.push(next);
                setOpen(next);
              }}
            />
          );
        },
      };
      const { container } = renderMarkdown(
        `\`\`\`\n${lines(1, 8)}\n\`\`\`\n\n\`\`\`\n${lines(1, 8)}\n\`\`\``,
        {
          components,
          codeBlockProps: { maxHeight: 100, isCollapsible: true },
        }
      );
      const [first, second] =
        container.querySelectorAll<HTMLElement>('.code-block');
      act(() =>
        within(second!).getByRole('button', { name: 'Show more' }).click()
      );
      expect(changes).toEqual([true]);
      expect(first).toHaveClass('is-collapsed');
      expect(second).not.toHaveClass('is-collapsed');
    });

    it('keeps a block’s state at its place when the content is replaced, until a new key', () => {
      const props: MarkdownCodeBlockProps = {
        maxHeight: 100,
        isCollapsible: true,
      };
      const first = `\`\`\`\n${lines(1, 8)}\n\`\`\``;
      const second = `\`\`\`\n${lines(11, 18)}\n\`\`\``;
      const { container, rerender } = render(
        <Markdown key="first" content={first} codeBlockProps={props} />
      );
      act(() => screen.getByRole('button', { name: 'Show more' }).click());
      rerender(
        <Markdown key="first" content={second} codeBlockProps={props} />
      );
      expect(container.querySelector('.code-block')).not.toHaveClass(
        'is-collapsed'
      );
      rerender(
        <Markdown key="second" content={second} codeBlockProps={props} />
      );
      expect(container.querySelector('.code-block')).toHaveClass(
        'is-collapsed'
      );
    });

    it('takes no open or onOpenChange, since one value would hold every block', () => {
      const shared: MarkdownCodeBlockProps = {
        maxHeight: '12rem',
        isCollapsible: true,
        defaultOpen: false,
      };
      // @ts-expect-error one `open` can't hold the state of every block
      const held: MarkdownCodeBlockProps = { open: true };
      // @ts-expect-error nor can one `onOpenChange` tell the blocks apart
      const told: MarkdownCodeBlockProps = { onOpenChange: () => {} };
      expect([shared, held, told]).toHaveLength(3);
    });
  });

  describe('components', () => {
    it('renders elements with the components given, telling them what is pending', () => {
      const seen: Array<[string, boolean]> = [];
      const components: MarkdownComponents = {
        p: ({ isPending, children }) => {
          seen.push(['p', isPending]);
          return <p data-custom="p">{children}</p>;
        },
        a: ({ isPending: _isPending, children, ...props }) => (
          <a data-custom="a" {...props}>
            {children}
          </a>
        ),
        pre: ({ isPending, code }) => (
          <pre data-custom="pre" data-pending={String(isPending)}>
            {code}
          </pre>
        ),
        code: ({ isPending: _isPending, children }) => (
          <kbd data-custom="code">{children}</kbd>
        ),
        h3: ({ isPending: _isPending, children }) => (
          <h3 data-custom="h3">{children}</h3>
        ),
        li: ({ isPending: _isPending, children, ...props }) => (
          <li data-custom="li" {...props}>
            {children}
          </li>
        ),
        table: ({ isPending: _isPending, children, ...props }) => (
          <table data-custom="table" {...props}>
            {children}
          </table>
        ),
        th: ({ isPending: _isPending, children, ...props }) => (
          <th data-custom="th" {...props}>
            {children}
          </th>
        ),
        td: ({ isPending: _isPending, children, ...props }) => (
          <td data-custom="td" {...props}>
            {children}
          </td>
        ),
        em: ({ isPending: _isPending, children }) => (
          <i data-custom="em">{children}</i>
        ),
        img: ({ isPending: _isPending, ...props }) => (
          <img data-custom="img" {...props} />
        ),
      };
      const content =
        '## Sub\n\nSee [a](https://example.com) `x` *y* ![i](https://example.com/i.png)\n\n- item\n\n| h |\n| :-: |\n| c |\n\n```js\nlet a';
      const { container, rerender } = render(
        <Markdown
          content={content}
          components={components}
          isStreaming
          showImages
        />
      );
      for (const name of [
        'p',
        'a',
        'code',
        'h3',
        'li',
        'table',
        'th',
        'td',
        'em',
        'img',
      ]) {
        expect(
          container.querySelector(`[data-custom="${name}"]`)
        ).toBeInTheDocument();
      }
      expect(container.querySelector('[data-custom="th"]')).toHaveStyle({
        textAlign: 'center',
      });
      expect(container.querySelector('[data-custom="table"]')).toHaveAttribute(
        'aria-label',
        'Table'
      );
      const pre = container.querySelector('[data-custom="pre"]')!;
      expect(pre).toHaveAttribute('data-pending', 'true');
      expect(seen).toContainEqual(['p', false]);
      rerender(
        <Markdown content={content} components={components} showImages />
      );
      expect(container.querySelector('[data-custom="pre"]')).toHaveAttribute(
        'data-pending',
        'false'
      );
    });
  });

  describe('streaming', () => {
    it('says it is busy while streaming, and not after', () => {
      const { container, rerender } = renderMarkdown('Hello', {
        isStreaming: true,
      });
      expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
      rerender(<Markdown content="Hello there" />);
      expect(container.firstElementChild).not.toHaveAttribute('aria-busy');
    });

    it('streams a fence into a CodeBlock that is busy until it closes', () => {
      const { container, rerender } = renderMarkdown('```ts\nconst a', {
        isStreaming: true,
      });
      expect(container.querySelector('.code-block')).toHaveClass(
        'is-streaming'
      );
      rerender(<Markdown content={'```ts\nconst a = 1;\n```\n'} isStreaming />);
      expect(container.querySelector('.code-block')).not.toHaveClass(
        'is-streaming'
      );
    });

    it('never makes a link or an image from a half-written one', () => {
      const reply =
        'Read [the guide](https://example.com/guide) and ![x](https://example.com/x.png).';
      const { container, rerender } = renderMarkdown('', {
        isStreaming: true,
        showImages: true,
      });
      for (let end = 1; end <= reply.length; end++) {
        rerender(
          <Markdown content={reply.slice(0, end)} isStreaming showImages />
        );
        for (const link of container.querySelectorAll('a')) {
          expect(link).toHaveAttribute('href', 'https://example.com/guide');
        }
        for (const image of container.querySelectorAll('img')) {
          expect(image).toHaveAttribute('src', 'https://example.com/x.png');
        }
        expect(container.textContent).not.toMatch(/\[|\]\(|!\[/);
      }
    });

    it('draws a hidden caret after the text with showCaret, only while streaming', () => {
      const caretOf = (container: HTMLElement) =>
        container.querySelector('span[aria-hidden="true"]');
      const { container, rerender } = renderMarkdown('', {
        isStreaming: true,
        showCaret: true,
      });
      expect(caretOf(container)).toBeInTheDocument();
      for (const content of [
        'Para',
        '# Head',
        '- item',
        '- [ ] task',
        '> quote',
        '```\ncode',
        '---\n',
        '| a |\n| - |\n',
        '<div>\n',
      ]) {
        rerender(<Markdown content={content} isStreaming showCaret />);
        expect(caretOf(container)).toBeInTheDocument();
      }
      rerender(<Markdown content="Para" showCaret />);
      expect(caretOf(container)).toBeNull();
      rerender(<Markdown content="Para" isStreaming />);
      expect(caretOf(container)).toBeNull();
    });

    it('renders each finished table row once as more rows arrive', () => {
      const renders = new Map<string, number>();
      const components: MarkdownComponents = {
        td: ({ isPending: _isPending, children, ...props }) => {
          const key = textOf(children);
          renders.set(key, (renders.get(key) ?? 0) + 1);
          return <td {...props}>{children}</td>;
        },
      };
      let table = '| Item | Qty |\n| :- | -: |\n';
      const { rerender } = render(
        <Markdown content={table} isStreaming components={components} />
      );
      for (let row = 1; row <= 5; row++) {
        table += `| row${row} | ${row} |\n`;
        rerender(
          <Markdown content={table} isStreaming components={components} />
        );
      }
      expect(renders.get('row1')).toBe(1);
      expect(renders.get('row4')).toBe(1);
    });

    it('renders each finished block once, however many chunks follow', () => {
      const renders = new Map<string, number>();
      const components: MarkdownComponents = {
        p: ({ isPending: _isPending, children }) => {
          const key = textOf(children).slice(0, 7);
          renders.set(key, (renders.get(key) ?? 0) + 1);
          return <p>{children}</p>;
        },
      };
      const reply = Array.from(
        { length: 6 },
        (_, index) => `Block ${index} has a few words in it.`
      ).join('\n\n');
      const { rerender } = render(<Markdown content="" isStreaming />);
      let finishedCounts = new Map<string, number>();
      for (let end = 4; end <= reply.length; end += 4) {
        const content = reply.slice(0, end);
        // Inline objects each render, which mustn't re-render kept blocks.
        rerender(
          <Markdown
            content={content}
            isStreaming
            components={components}
            labels={{ newTab: 'new tab' }}
            codeBlockProps={{ labels: { copy: 'Copy' } }}
            allowedProtocols={['https']}
          />
        );
        for (const [key, count] of finishedCounts) {
          expect(renders.get(key)).toBe(count);
        }
        const finished = content.split('\n\n').slice(0, -1);
        finishedCounts = new Map(
          finished.map(text => {
            const key = text.slice(0, 7);
            // Rendered at least once, so the comparison above has a count.
            expect(renders.get(key)).toBeGreaterThan(0);
            return [key, renders.get(key)!];
          })
        );
      }
      expect(finishedCounts.size).toBe(5);
    });
  });

  describe('the root', () => {
    it('takes a size, helper props, a class and other attributes', () => {
      const { container } = renderMarkdown('text', {
        size: 'medium',
        className: 'reply',
        textColor: 'primary',
        m: '2',
        id: 'answer',
      });
      const root = container.firstElementChild!;
      expect(root).toHaveClass(
        'content',
        'is-medium',
        'reply',
        'has-text-primary',
        'm-2'
      );
      expect(root).toHaveAttribute('id', 'answer');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <Markdown content="[a](https://example.com)" />
        </ConfigProvider>
      );
      expect(container.querySelector('.bestax-content')).toBeInTheDocument();
      expect(
        container.querySelector('a .bestax-is-sr-only')
      ).toBeInTheDocument();
      expect(
        container.querySelector('a.bestax-is-underlined')
      ).toBeInTheDocument();
    });

    it('renders the same on the server as it hydrates on the client', async () => {
      const content =
        '# Title\n\n- [x] done\n\n| a |\n| - |\n| b |\n\n```js\nlet a\n```\n\nSee https://example.com.';
      const html = renderToString(<Markdown content={content} />);
      const host = document.createElement('div');
      host.innerHTML = html;
      document.body.appendChild(host);
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      await act(async () => {
        hydrateRoot(host, <Markdown content={content} />);
      });
      expect(errors).not.toHaveBeenCalled();
      errors.mockRestore();
      host.remove();
    });
  });

  describe('a reply that tries to hang the tab', () => {
    it.each([
      ['asterisks', '*'.repeat(20000) + 'a'],
      ['alternating asterisks', '*a '.repeat(10000)],
      ['open brackets', '['.repeat(20000)],
      ['nested brackets', '['.repeat(10000) + 'a' + ']'.repeat(10000)],
      ['backticks', '`a``'.repeat(5000)],
      ['quotes', '>'.repeat(20000) + ' deep'],
      ['list markers', '- '.repeat(10000) + 'deep'],
      ['images', '!['.repeat(5000) + 'a](b)'.repeat(5000)],
      ['angle brackets', '<a b="'.repeat(5000)],
      ['comments', '<!--'.repeat(10000)],
      ['emphasis', '*a **b '.repeat(5000)],
    ])(
      'renders a long run of %s in elements no more numerous than its characters',
      (_, content) => {
        // The parse's own work is counted in linear.test.ts; here the rendered
        // tree is held to the text's size, which no timing on a busy machine
        // can show as reliably.
        const { container } = renderMarkdown(content);
        expect(container.firstElementChild).toBeInTheDocument();
        expect(container.querySelectorAll('*').length).toBeLessThanOrEqual(
          content.length
        );
      }
    );

    it('caps how deep quotes nest', () => {
      const { container } = renderMarkdown('>'.repeat(100) + ' deep');
      expect(
        container.querySelectorAll('blockquote').length
      ).toBeLessThanOrEqual(32);
      expect(container.textContent).toContain('deep');
    });

    it('caps how deep emphasis nests, keeping the text', () => {
      const { container } = renderMarkdown(
        '*'.repeat(200) + 'deep' + '*'.repeat(200)
      );
      let depth = 0;
      let node: Element | null = container.querySelector('p');
      while (node?.firstElementChild) {
        node = node.firstElementChild;
        depth += 1;
      }
      expect(depth).toBeLessThanOrEqual(34);
      expect(container.textContent).toContain('deep');
    });
  });
});
