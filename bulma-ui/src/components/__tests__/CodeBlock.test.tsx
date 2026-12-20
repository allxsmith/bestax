import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import {
  CodeBlock,
  type CodeBlockHighlighter,
  type CodeBlockToken,
  type CodeBlockTokenize,
  type CodeBlockTokenType,
} from '../CodeBlock';
import { ConfigProvider } from '../../helpers/Config';
import { resetDevWarnings } from '../../helpers/devWarnings';
import { announceDelay } from '../../helpers/statusRegion';

/** Stubs `navigator.clipboard`, which jsdom doesn't have. */
function stubClipboard() {
  const writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
  return writeText;
}

afterEach(() => {
  delete (navigator as unknown as { clipboard?: unknown }).clipboard;
  vi.restoreAllMocks();
  resetDevWarnings();
});

/**
 * A small tokenizer whose lines don't depend on each other: words it knows
 * are keywords, digits are numbers, quoted text is a string, and `//` starts
 * a comment. `state` is `null`, so a stream carries on from it.
 */
const tokenizeLine = (line: string): CodeBlockToken[] => {
  const tokens: CodeBlockToken[] = [];
  const pattern = /(\/\/.*)|("[^"]*")|\b(const|return|if)\b|\b(\d+)\b/g;
  let at = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > at) tokens.push({ content: line.slice(at, match.index) });
    tokens.push({
      content: match[0],
      type: match[1]
        ? 'comment'
        : match[2]
          ? 'string'
          : match[3]
            ? 'keyword'
            : 'number',
    });
    at = match.index + match[0].length;
  }
  if (at < line.length) tokens.push({ content: line.slice(at) });
  return tokens;
};

const words: CodeBlockTokenize = code => ({
  lines: code.split('\n').map(tokenizeLine),
  state: null,
});

/**
 * Tokenizes `/* … *\/` comments that run across lines, so it needs the state
 * at the end of the lines before: whether it's inside one.
 */
const comments = vi.fn<CodeBlockTokenize>((code, _language, state) => {
  let inside = state === 'comment';
  const lines = code.split('\n').map(line => {
    const tokens: CodeBlockToken[] = [];
    let rest = line;
    while (rest) {
      if (inside) {
        const end = rest.indexOf('*/');
        const text = end < 0 ? rest : rest.slice(0, end + 2);
        tokens.push({ content: text, type: 'comment' });
        rest = rest.slice(text.length);
        if (end >= 0) inside = false;
      } else {
        const start = rest.indexOf('/*');
        if (start < 0) {
          tokens.push({ content: rest });
          rest = '';
        } else {
          if (start > 0) tokens.push({ content: rest.slice(0, start) });
          rest = rest.slice(start);
          inside = true;
        }
      }
    }
    return tokens;
  });
  return { lines, state: inside ? 'comment' : 'code' };
});

beforeEach(() => {
  comments.mockClear();
});

/** The block's `<code>`. */
const codeOf = (container: HTMLElement) =>
  container.querySelector('code') as HTMLElement;

/** The block's lines. */
const linesOf = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.code-block-line'));

describe('CodeBlock', () => {
  describe('what it renders', () => {
    it('renders the code as one text node in a Pre, under a header with the language and a copy button', () => {
      const { container } = render(
        <CodeBlock code="npm install bestax" language="bash" />
      );
      const root = container.firstElementChild as HTMLElement;
      expect(root.tagName).toBe('DIV');
      expect(root).toHaveClass('code-block');
      expect(root).not.toHaveAttribute('aria-busy');
      const header = root.querySelector('.code-block-header')!;
      expect(header.querySelector('.code-block-language')).toHaveTextContent(
        'bash'
      );
      expect(
        screen.getByRole('button', { name: 'Copy code' })
      ).toBeInTheDocument();
      const pre = root.querySelector('pre')!;
      expect(pre).toHaveClass('code-block-body');
      expect(pre).toHaveAttribute('dir', 'ltr');
      const code = codeOf(container);
      expect(code).toHaveClass('code-block-code');
      expect(code.childNodes).toHaveLength(1);
      expect(code.firstChild?.nodeType).toBe(Node.TEXT_NODE);
      expect(code.textContent).toBe('npm install bestax');
    });

    it('renders no header when it has nothing to show', () => {
      const { container } = render(
        <CodeBlock code="x" showCopyButton={false} />
      );
      expect(container.querySelector('.code-block-header')).toBeNull();
      expect(container.querySelector('pre')).not.toHaveAttribute(
        'aria-labelledby'
      );
    });

    it('hides the language label with showLanguage off', () => {
      const { container } = render(
        <CodeBlock code="x" language="ts" showLanguage={false} />
      );
      expect(container.querySelector('.code-block-language')).toBeNull();
    });

    it('names the code by its title, or else by the language label', () => {
      const { container, rerender } = render(
        <CodeBlock code="x" language="ts" title="App.tsx" />
      );
      const title = container.querySelector('.code-block-title')!;
      expect(title).toHaveTextContent('App.tsx');
      const pre = container.querySelector('pre')!;
      expect(pre).toHaveAttribute('aria-labelledby', title.id);

      rerender(<CodeBlock code="x" language="ts" />);
      const label = container.querySelector('.code-block-language')!;
      expect(pre).toHaveAttribute('aria-labelledby', label.id);
      expect(label.id).not.toBe(title.id);
    });

    it('renders markup in the code as text, never as HTML', () => {
      const evil = '<img src=x onerror="alert(1)">';
      const { container, rerender } = render(<CodeBlock code={evil} />);
      expect(container.querySelector('img')).toBeNull();
      expect(codeOf(container).textContent).toBe(evil);

      // A token holding markup is text too.
      const markup: CodeBlockTokenize = code => ({
        lines: [[{ content: code, type: 'tag' }]],
        state: null,
      });
      rerender(<CodeBlock code={evil} language="html" highlighter={markup} />);
      expect(container.querySelector('img')).toBeNull();
      expect(
        container.querySelector('.code-block-token-tag')
      ).toHaveTextContent(evil);
    });

    it('draws no line for a newline at the very end, and reads Windows line breaks as newlines', () => {
      const { container, rerender } = render(
        <CodeBlock code={'a\r\nb\n'} showLineNumbers />
      );
      expect(linesOf(container)).toHaveLength(2);
      expect(codeOf(container).textContent).toBe('a\nb');

      rerender(<CodeBlock code={'a\nb\n'} />);
      expect(codeOf(container).textContent).toBe('a\nb');
    });

    it('renders empty code as one empty line', () => {
      const { container, rerender } = render(<CodeBlock code="" />);
      expect(codeOf(container).textContent).toBe('\n');

      rerender(<CodeBlock code="" showLineNumbers />);
      const lines = linesOf(container);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toHaveAttribute('data-line', '1');
      expect(lines[0].textContent).toBe('\n');
    });

    it('draws a blank last line plain as it does line by line', () => {
      // A line break at the very end of a <pre> starts no line, so the plain
      // text needs one more than the code keeps for its blank last line.
      const { container, rerender } = render(<CodeBlock code={'a\n\n'} />);
      expect(codeOf(container).textContent).toBe('a\n\n');
      rerender(<CodeBlock code={'a\n\n'} showLineNumbers />);
      expect(linesOf(container).map(l => l.textContent)).toEqual(['a\n', '\n']);
      // With no blank line at the end, no line break is added.
      rerender(<CodeBlock code={'a\nb\n'} />);
      expect(codeOf(container).textContent).toBe('a\nb');
    });

    it('passes the helper props, the class, other attributes and the ref to the root', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <CodeBlock
          ref={ref}
          code="x"
          className="custom"
          m="2"
          textColor="info"
          bgColor="light"
          data-testid="block"
          id="block"
        />
      );
      const root = container.firstElementChild as HTMLElement;
      expect(ref.current).toBe(root);
      expect(root).toHaveClass('code-block', 'custom', 'm-2');
      expect(root).toHaveClass('has-text-info', 'has-background-light');
      expect(root).toHaveAttribute('data-testid', 'block');
      expect(root).toHaveAttribute('id', 'block');
    });

    it('sizes the block and steps its buttons with it', () => {
      const button = (size?: 'small' | 'medium' | 'large') => {
        const { container, unmount } = render(
          <CodeBlock code="x" size={size} />
        );
        const root = container.firstElementChild!;
        const copy = screen.getByRole('button', { name: 'Copy code' });
        const result = {
          root: Array.from(root.classList).filter(c => c.startsWith('is-')),
          button: Array.from(copy.classList).filter(c => c.startsWith('is-')),
        };
        unmount();
        return result;
      };
      expect(button()).toEqual({ root: [], button: ['is-small'] });
      expect(button('small')).toEqual({
        root: ['is-small'],
        button: ['is-small'],
      });
      expect(button('medium')).toEqual({ root: ['is-medium'], button: [] });
      expect(button('large')).toEqual({
        root: ['is-large'],
        button: ['is-medium'],
      });
      // A size it doesn't know is no size, from JavaScript.
      expect(button('huge' as 'large')).toEqual({
        root: [],
        button: ['is-small'],
      });
    });

    it('lets the code grow to maxHeight, then scroll', () => {
      const { container, rerender } = render(
        <CodeBlock code="x" maxHeight={200} />
      );
      expect(container.querySelector('pre')).toHaveStyle({
        maxHeight: '200px',
      });
      rerender(<CodeBlock code="x" maxHeight="20rem" />);
      expect(container.querySelector('pre')!.style.maxHeight).toBe('20rem');
      rerender(<CodeBlock code="x" />);
      expect(container.querySelector('pre')!.style.maxHeight).toBe('');
    });

    it('places actions before the copy button', () => {
      render(
        <CodeBlock
          code="x"
          showWrapToggle
          actions={<button type="button">Run</button>}
        />
      );
      const names = screen
        .getAllByRole('button')
        .map(b => b.getAttribute('aria-label') ?? b.textContent);
      expect(names).toEqual(['Run', 'Wrap lines', 'Copy code']);
    });

    it('keeps the code left to right on a right-to-left page', () => {
      const { container } = render(
        <div dir="rtl">
          <CodeBlock code="const x = 1;" title="مثال" />
        </div>
      );
      expect(container.querySelector('pre')).toHaveAttribute('dir', 'ltr');
      expect(container.querySelector('.code-block')).not.toHaveAttribute('dir');
    });
  });

  describe('copying', () => {
    it('copies the code without one newline at its very end', async () => {
      const writeText = stubClipboard();
      render(<CodeBlock code={'npm test\n\n'} showLineNumbers />);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
      });
      expect(writeText).toHaveBeenCalledWith('npm test\n');
    });

    it('leaves off a line break at the end in any of its spellings', async () => {
      const writeText = stubClipboard();
      for (const code of ['npm test\r', 'npm test\r\n', 'npm test\n']) {
        const { unmount } = render(<CodeBlock code={code} />);
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
        });
        unmount();
      }
      expect(writeText.mock.calls).toEqual([
        ['npm test'],
        ['npm test'],
        ['npm test'],
      ]);
    });

    it('holds the copy button when that leaves nothing to copy', () => {
      render(<CodeBlock code={'\r\n'} />);
      expect(screen.getByRole('button', { name: 'Copy code' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('copies the code itself, not the line numbers or markers', async () => {
      const writeText = stubClipboard();
      render(<CodeBlock code={'a\nb'} showLineNumbers addedLines={[2]} />);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
      });
      expect(writeText).toHaveBeenCalledWith('a\nb');
    });

    it('takes its strings from labels', () => {
      render(
        <CodeBlock
          code="x"
          showWrapToggle
          labels={{ copy: 'Copier', wrap: 'Retour à la ligne' }}
        />
      );
      expect(screen.getByRole('button', { name: 'Copier' })).toBeVisible();
      expect(
        screen.getByRole('button', { name: 'Retour à la ligne' })
      ).toBeVisible();
    });

    it('announces with the status labels', async () => {
      vi.useFakeTimers();
      stubClipboard();
      render(<CodeBlock code="x" labels={{ copiedStatus: 'Copié' }} />);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
      });
      act(() => vi.advanceTimersByTime(announceDelay));
      expect(screen.getByRole('status')).toHaveTextContent('Copié');
      vi.useRealTimers();
    });

    it('holds the copy button while the code is empty or streaming, keeping its focus', async () => {
      const writeText = stubClipboard();
      const { rerender } = render(<CodeBlock code="" />);
      const copy = () => screen.getByRole('button', { name: 'Copy code' });
      expect(copy()).toHaveAttribute('aria-disabled', 'true');
      expect(copy()).toHaveClass('is-disabled');

      rerender(<CodeBlock code="x" />);
      expect(copy()).not.toHaveAttribute('aria-disabled');
      expect(copy()).not.toHaveClass('is-disabled');
      copy().focus();

      // A stream starting under the reader's focus leaves it there: the
      // button is held, not disabled, and a press copies nothing.
      rerender(<CodeBlock code="x" isStreaming />);
      expect(copy()).toHaveAttribute('aria-disabled', 'true');
      expect(copy()).not.toBeDisabled();
      expect(copy()).toHaveFocus();
      await act(async () => {
        fireEvent.click(copy());
      });
      expect(writeText).not.toHaveBeenCalled();

      rerender(<CodeBlock code="x" />);
      await act(async () => {
        fireEvent.click(copy());
      });
      expect(writeText).toHaveBeenCalledWith('x');
    });

    it('can leave the copy button out', () => {
      render(<CodeBlock code="x" language="ts" showCopyButton={false} />);
      expect(screen.queryByRole('button')).toBeNull();
    });
  });

  describe('streaming', () => {
    it('says it is busy while streaming', () => {
      const { container, rerender } = render(
        <CodeBlock code="x" isStreaming />
      );
      const root = container.firstElementChild!;
      expect(root).toHaveAttribute('aria-busy', 'true');
      expect(root).toHaveClass('is-streaming');
      rerender(<CodeBlock code="x" />);
      expect(root).not.toHaveAttribute('aria-busy');
      expect(root).not.toHaveClass('is-streaming');
    });

    it('stays busy while streaming whatever aria-busy says, and takes yours otherwise', () => {
      const { container, rerender } = render(
        <CodeBlock code="x" isStreaming aria-busy={false} />
      );
      const root = container.firstElementChild!;
      expect(root).toHaveAttribute('aria-busy', 'true');
      rerender(<CodeBlock code="x" aria-busy />);
      expect(root).toHaveAttribute('aria-busy', 'true');
      rerender(<CodeBlock code="x" aria-busy={false} />);
      expect(root).toHaveAttribute('aria-busy', 'false');
    });
  });

  describe('wrapping', () => {
    it('wraps when the toggle is pressed, holding its own state', () => {
      const onWrapChange = vi.fn();
      const { container } = render(
        <CodeBlock code="x" showWrapToggle onWrapChange={onWrapChange} />
      );
      const root = container.firstElementChild!;
      const toggle = screen.getByRole('button', { name: 'Wrap lines' });
      expect(toggle).toHaveAttribute('aria-pressed', 'false');
      expect(root).not.toHaveClass('is-wrapped');
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute('aria-pressed', 'true');
      expect(root).toHaveClass('is-wrapped');
      expect(onWrapChange).toHaveBeenLastCalledWith(true);
      fireEvent.click(toggle);
      expect(root).not.toHaveClass('is-wrapped');
      expect(onWrapChange).toHaveBeenLastCalledWith(false);
    });

    it('starts wrapped with defaultWrap, with or without the toggle', () => {
      const { container } = render(<CodeBlock code="x" defaultWrap />);
      expect(container.firstElementChild).toHaveClass('is-wrapped');
      expect(screen.queryByRole('button', { name: 'Wrap lines' })).toBeNull();
    });

    it('follows wrap when you hold the state', () => {
      const onWrapChange = vi.fn();
      const { container, rerender } = render(
        <CodeBlock
          code="x"
          wrap={false}
          showWrapToggle
          onWrapChange={onWrapChange}
        />
      );
      const root = container.firstElementChild!;
      fireEvent.click(screen.getByRole('button', { name: 'Wrap lines' }));
      expect(onWrapChange).toHaveBeenCalledWith(true);
      expect(root).not.toHaveClass('is-wrapped');
      rerender(
        <CodeBlock code="x" wrap showWrapToggle onWrapChange={onWrapChange} />
      );
      expect(root).toHaveClass('is-wrapped');
      expect(
        screen.getByRole('button', { name: 'Wrap lines' })
      ).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('lines', () => {
    it('numbers each line from startLine, outside the text', () => {
      const code = Array.from({ length: 4 }, (_, i) => `line ${i}`).join('\n');
      const { container } = render(
        <CodeBlock code={code} showLineNumbers startLine={8} />
      );
      expect(container.firstElementChild).toHaveClass('has-line-numbers');
      const lines = linesOf(container);
      expect(lines.map(l => l.getAttribute('data-line'))).toEqual([
        '8',
        '9',
        '10',
        '11',
      ]);
      expect(lines.map(l => l.tagName)).toEqual([
        'SPAN',
        'SPAN',
        'SPAN',
        'SPAN',
      ]);
      // The gutter fits the widest number.
      expect(
        codeOf(container).style.getPropertyValue('--code-block-gutter-width')
      ).toBe('2ch');
      // Each line ends with its newline but the last, so the text is the
      // code's own.
      expect(codeOf(container).textContent).toBe(code);
    });

    it('measures the gutter by the widest number, a negative start included', () => {
      const { container } = render(
        <CodeBlock code={'a\nb'} showLineNumbers startLine={-10} />
      );
      expect(
        codeOf(container).style.getPropertyValue('--code-block-gutter-width')
      ).toBe('3ch');
    });

    it('marks highlighted, added and removed lines with mark, ins and del', () => {
      const { container } = render(
        <CodeBlock
          code={'a\nb\nc\nd\ne'}
          highlightLines={[1, 2]}
          addedLines={[2, 3]}
          removedLines={[3, 4]}
        />
      );
      const root = container.firstElementChild!;
      expect(root).toHaveClass('has-diff');
      expect(root).not.toHaveClass('has-line-numbers');
      const lines = linesOf(container);
      expect(lines.map(l => [l.tagName, l.className])).toEqual([
        ['MARK', 'code-block-line is-highlighted'],
        // Added wins over highlighted, and over removed.
        ['INS', 'code-block-line is-added'],
        ['INS', 'code-block-line is-added'],
        ['DEL', 'code-block-line is-removed'],
        ['SPAN', 'code-block-line'],
      ]);
      expect(lines.every(l => !l.hasAttribute('data-line'))).toBe(true);
      expect(
        codeOf(container).style.getPropertyValue('--code-block-gutter-width')
      ).toBe('1ch');
    });

    it('makes room for a number, a space and a marker on a numbered diff', () => {
      const { container } = render(
        <CodeBlock code={'a\nb'} showLineNumbers removedLines={[1]} />
      );
      expect(
        codeOf(container).style.getPropertyValue('--code-block-gutter-width')
      ).toBe('3ch');
    });

    it('draws lines for highlighting alone, with no gutter', () => {
      const { container } = render(
        <CodeBlock code={'a\nb'} highlightLines={[2]} />
      );
      expect(linesOf(container)[1].tagName).toBe('MARK');
      expect(codeOf(container)).not.toHaveAttribute('style');
      expect(container.firstElementChild).not.toHaveClass('has-diff');
    });

    it('keeps an empty line in the middle as a newline of its own', () => {
      const { container } = render(
        <CodeBlock code={'a\n\nb'} showLineNumbers />
      );
      expect(linesOf(container).map(l => l.textContent)).toEqual([
        'a\n',
        '\n',
        'b',
      ]);
    });
  });

  describe('highlighting', () => {
    it('renders tokens as text in its own classes, and untyped ones as plain text', () => {
      const { container } = render(
        <CodeBlock
          code={'const a = "hi"; // ok\nreturn 1'}
          language="js"
          highlighter={words}
        />
      );
      expect(
        Array.from(
          container.querySelectorAll('[class^="code-block-token-"]')
        ).map(t => [t.className, t.textContent])
      ).toEqual([
        ['code-block-token-keyword', 'const'],
        ['code-block-token-string', '"hi"'],
        ['code-block-token-comment', '// ok'],
        ['code-block-token-keyword', 'return'],
        ['code-block-token-number', '1'],
      ]);
      expect(codeOf(container).textContent).toBe(
        'const a = "hi"; // ok\nreturn 1'
      );
    });

    it('gives each token type a class of its own', () => {
      const types: CodeBlockTokenType[] = [
        'keyword',
        'string',
        'number',
        'comment',
        'function',
        'type',
        'property',
        'tag',
        'attribute',
        'operator',
        'punctuation',
        'variable',
      ];
      const every: CodeBlockTokenize = () => ({
        lines: [types.map(type => ({ content: type, type }))],
        state: null,
      });
      const { container } = render(
        <CodeBlock code={types.join('')} language="js" highlighter={every} />
      );
      expect(
        Array.from(linesOf(container)[0].children, span => span.className)
      ).toEqual(types.map(type => `code-block-token-${type}`));
    });

    it('renders a type it doesn’t know as plain text', () => {
      const odd: CodeBlockTokenize = () => ({
        lines: [
          [
            { content: 'x', type: 'regex' as 'string' },
            { content: 'y', type: 'string' },
          ],
        ],
        state: null,
      });
      const { container } = render(
        <CodeBlock code="xy" language="js" highlighter={odd} />
      );
      const line = linesOf(container)[0];
      expect(line.childNodes[0].nodeType).toBe(Node.TEXT_NODE);
      expect(line.querySelectorAll('span')).toHaveLength(1);
    });

    describe('two instances of one highlighter class', () => {
      /**
       * Marks every word in one type of its own, carries a state that names
       * the instance, and knows a language only once it has loaded it.
       */
      class Marker {
        ready = new Set<string>();
        calls: unknown[] = [];
        constructor(
          readonly type: 'keyword' | 'string',
          readonly name: string,
          preloaded = true
        ) {
          if (preloaded) this.ready.add('js');
        }
        tokenize(code: string, language: string, state?: unknown) {
          this.calls.push(state);
          if (!this.ready.has(language)) return null;
          return {
            lines: code
              .split('\n')
              .map(line => [{ content: line, type: this.type }]),
            state: this.name,
          };
        }
        async load(language: string) {
          this.ready.add(language);
        }
      }

      it('draws the second instance’s tokens for the same code', () => {
        const a = new Marker('keyword', 'a');
        const b = new Marker('string', 'b');
        const { container, rerender } = render(
          <CodeBlock code={'x\ny'} language="js" highlighter={a} />
        );
        expect(
          container.querySelectorAll('.code-block-token-keyword')
        ).toHaveLength(2);
        rerender(<CodeBlock code={'x\ny'} language="js" highlighter={b} />);
        expect(
          container.querySelectorAll('.code-block-token-string')
        ).toHaveLength(2);
        expect(container.querySelector('.code-block-token-keyword')).toBeNull();
      });

      it('asks the second instance to load a language the first one loaded', async () => {
        const a = new Marker('keyword', 'a', false);
        const b = new Marker('string', 'b', false);
        const loadA = vi.spyOn(a, 'load');
        const loadB = vi.spyOn(b, 'load');
        const { container, rerender } = render(
          <CodeBlock code="x" language="js" highlighter={a} />
        );
        await act(async () => {});
        expect(loadA).toHaveBeenCalledWith('js');
        expect(
          container.querySelector('.code-block-token-keyword')
        ).not.toBeNull();
        rerender(<CodeBlock code="x" language="js" highlighter={b} />);
        await act(async () => {});
        expect(loadB).toHaveBeenCalledWith('js');
        expect(
          container.querySelector('.code-block-token-string')
        ).not.toBeNull();
      });

      it('doesn’t carry the first instance’s state into the second’s stream', () => {
        const a = new Marker('keyword', 'a');
        const b = new Marker('string', 'b');
        const { rerender } = render(
          <CodeBlock code={'x\ny'} language="js" highlighter={a} isStreaming />
        );
        rerender(
          <CodeBlock
            code={'x\ny\nz'}
            language="js"
            highlighter={b}
            isStreaming
          />
        );
        // B starts from nothing, and carries on from its own state.
        expect(b.calls).toEqual([undefined, 'b']);
      });
    });

    it('calls a highlighter that’s a class instance as one, so it keeps its this', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      class Grammar {
        keyword = 'return';
        ready = new Set<string>();
        tokenize(code: string, language: string) {
          if (!this.ready.has(language)) return null;
          return {
            lines: code.split('\n').map(line =>
              line.split(/\b/).map(content => ({
                content,
                type:
                  content === this.keyword ? ('keyword' as const) : undefined,
              }))
            ),
            state: null,
          };
        }
        async load(language: string) {
          this.ready.add(language);
        }
      }
      const { container } = render(
        <CodeBlock code="return 1" language="js" highlighter={new Grammar()} />
      );
      await act(async () => {});
      expect(
        container.querySelector('.code-block-token-keyword')
      ).toHaveTextContent('return');
      expect(warn).not.toHaveBeenCalled();
    });

    it('takes a highlighter object as well as a function', () => {
      const highlighter: CodeBlockHighlighter = { tokenize: words };
      const { container } = render(
        <CodeBlock code="return" language="js" highlighter={highlighter} />
      );
      expect(
        container.querySelector('.code-block-token-keyword')
      ).toHaveTextContent('return');
    });

    it('uses the ConfigProvider’s highlighter, unless given one or null', () => {
      const other = vi.fn<CodeBlockTokenize>(() => null);
      const { container, rerender } = render(
        <ConfigProvider codeHighlighter={words}>
          <CodeBlock code="return" language="js" />
        </ConfigProvider>
      );
      expect(
        container.querySelector('.code-block-token-keyword')
      ).not.toBeNull();

      rerender(
        <ConfigProvider codeHighlighter={words}>
          <CodeBlock code="return" language="js" highlighter={other} />
        </ConfigProvider>
      );
      expect(other).toHaveBeenCalledWith('return', 'js', undefined);
      expect(container.querySelector('.code-block-token-keyword')).toBeNull();

      rerender(
        <ConfigProvider codeHighlighter={words}>
          <CodeBlock code="return" language="js" highlighter={null} />
        </ConfigProvider>
      );
      expect(container.querySelector('.code-block-token-keyword')).toBeNull();
      expect(codeOf(container).childNodes).toHaveLength(1);
    });

    it('tokenizes nothing without a language', () => {
      const tokenize = vi.fn(words);
      render(<CodeBlock code="return" highlighter={tokenize} />);
      expect(tokenize).not.toHaveBeenCalled();
    });

    it('renders a language the highlighter doesn’t know plain, and still labels it', () => {
      const { container } = render(
        <CodeBlock code="x" language="cobol" highlighter={() => null} />
      );
      expect(codeOf(container).childNodes).toHaveLength(1);
      expect(container.querySelector('.code-block-language')).toHaveTextContent(
        'cobol'
      );
    });

    it('renders plain, and warns, when the highlighter throws', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container } = render(
        <CodeBlock
          code="x"
          language="js"
          highlighter={() => {
            throw new Error('no grammar');
          }}
        />
      );
      expect(codeOf(container).textContent).toBe('x');
      expect(container.querySelector('[class*="token"]')).toBeNull();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('no grammar'));
    });

    it('renders plain when the highlighter returns the wrong number of lines', () => {
      const short: CodeBlockTokenize = () => ({
        lines: [[{ content: 'a', type: 'keyword' }]],
        state: null,
      });
      const { container } = render(
        <CodeBlock code={'a\nb'} language="js" highlighter={short} />
      );
      expect(codeOf(container).childNodes).toHaveLength(1);
      expect(codeOf(container).textContent).toBe('a\nb');
    });

    it('renders all of it plain, tokenizing nothing, when a line is too long to tokenize', () => {
      const long = 'x'.repeat(6000);
      const code = `/* a\n${long}\nb */ return 1`;
      // Streaming or not, stateful or not.
      for (const [tokenize, isStreaming] of [
        [comments, false],
        [comments, true],
        [vi.fn(words), false],
      ] as const) {
        const { container, unmount } = render(
          <CodeBlock
            code={code}
            language="js"
            highlighter={tokenize}
            showLineNumbers
            isStreaming={isStreaming}
          />
        );
        expect(tokenize).not.toHaveBeenCalled();
        expect(container.querySelector('[class*="token"]')).toBeNull();
        expect(linesOf(container)).toHaveLength(3);
        unmount();
      }
    });

    it('carries a multi-line comment across lines through the state', () => {
      const { container } = render(
        <CodeBlock
          code={'a /* one\ntwo\nthree */ b'}
          language="js"
          highlighter={comments}
        />
      );
      expect(
        Array.from(container.querySelectorAll('.code-block-token-comment')).map(
          t => t.textContent
        )
      ).toEqual(['/* one', 'two', 'three */']);
    });
  });

  describe('tokenizing as the code streams in', () => {
    it('tokenizes only the lines it hasn’t, and the unfinished last one', () => {
      const { container, rerender } = render(
        <CodeBlock
          code={'a /* one\ntw'}
          language="js"
          highlighter={comments}
          isStreaming
        />
      );
      // The finished line, then the last from the state at its end.
      expect(comments.mock.calls).toEqual([
        ['a /* one', 'js', undefined],
        ['tw', 'js', 'comment'],
      ]);
      const first = linesOf(container)[0];
      comments.mockClear();

      rerender(
        <CodeBlock
          code={'a /* one\ntwo\nthree */ b'}
          language="js"
          highlighter={comments}
          isStreaming
        />
      );
      expect(comments.mock.calls).toEqual([
        ['two', 'js', 'comment'],
        ['three */ b', 'js', 'comment'],
      ]);
      // A finished line keeps its node.
      expect(linesOf(container)[0]).toBe(first);
      expect(
        Array.from(container.querySelectorAll('.code-block-token-comment')).map(
          t => t.textContent
        )
      ).toEqual(['/* one', 'two', 'three */']);
      comments.mockClear();

      // The stream ends with the same code: nothing more to tokenize.
      rerender(
        <CodeBlock
          code={'a /* one\ntwo\nthree */ b'}
          language="js"
          highlighter={comments}
        />
      );
      expect(comments).not.toHaveBeenCalled();
    });

    it('re-renders only the line that changed', () => {
      const tokenize = vi.fn(words);
      const { container, rerender } = render(
        <CodeBlock
          code={'return 1\nret'}
          language="js"
          highlighter={tokenize}
          isStreaming
        />
      );
      const [first, last] = linesOf(container);
      const firstToken = first.firstChild;
      rerender(
        <CodeBlock
          code={'return 1\nreturn'}
          language="js"
          highlighter={tokenize}
          isStreaming
        />
      );
      expect(linesOf(container)[0].firstChild).toBe(firstToken);
      expect(linesOf(container)[1]).toBe(last);
      expect(last.querySelector('.code-block-token-keyword')).toHaveTextContent(
        'return'
      );
    });

    it('doesn’t render its lines again when a ConfigProvider above renders', () => {
      // Each read of a token's text is a render of its line.
      let reads = 0;
      const counted: CodeBlockTokenize = code => ({
        lines: code.split('\n').map(line => [
          {
            get content() {
              reads += 1;
              return line;
            },
            type: 'keyword',
          },
        ]),
        state: null,
      });
      const app = (
        <ConfigProvider classPrefix="bestax-" codeHighlighter={counted}>
          <CodeBlock code={'a\nb'} language="js" />
        </ConfigProvider>
      );
      const { container, rerender } = render(app);
      expect(
        container.querySelectorAll('.bestax-code-block-token-keyword')
      ).toHaveLength(2);
      reads = 0;
      // A new element, so ConfigProvider renders and hands down a new value.
      rerender(
        <ConfigProvider classPrefix="bestax-" codeHighlighter={counted}>
          <CodeBlock code={'a\nb'} language="js" />
        </ConfigProvider>
      );
      expect(reads).toBe(0);
    });

    it('starts over when the code changes rather than grows', () => {
      const { rerender } = render(
        <CodeBlock
          code={'/* a\nb'}
          language="js"
          highlighter={comments}
          isStreaming
        />
      );
      comments.mockClear();
      rerender(
        <CodeBlock
          code={'x\ny'}
          language="js"
          highlighter={comments}
          isStreaming
        />
      );
      expect(comments.mock.calls).toEqual([
        ['x', 'js', undefined],
        ['y', 'js', 'code'],
      ]);
    });

    it('starts over with another language or highlighter', () => {
      const { rerender } = render(
        <CodeBlock code={'a\nb'} language="js" highlighter={comments} />
      );
      comments.mockClear();
      rerender(
        <CodeBlock code={'a\nb'} language="ts" highlighter={comments} />
      );
      expect(comments.mock.calls[0]).toEqual(['a\nb', 'ts', undefined]);
    });

    it('tokenizes the whole code each time with a highlighter that hands back no state', () => {
      const stateless = vi.fn<CodeBlockTokenize>(code => ({
        lines: code.split('\n').map(tokenizeLine),
      }));
      const { rerender } = render(
        <CodeBlock
          code={'return 1\nre'}
          language="js"
          highlighter={stateless}
          isStreaming
        />
      );
      // It learns from the first call that it can't carry on.
      expect(stateless.mock.calls.map(([code]) => code)).toEqual([
        'return 1',
        'return 1\nre',
      ]);
      stateless.mockClear();
      rerender(
        <CodeBlock
          code={'return 1\nreturn 2'}
          language="js"
          highlighter={stateless}
          isStreaming
        />
      );
      expect(stateless.mock.calls.map(([code]) => code)).toEqual([
        'return 1\nreturn 2',
      ]);
    });

    it('tokenizes code that isn’t streaming in one call', () => {
      const tokenize = vi.fn(words);
      const { rerender } = render(
        <CodeBlock code={'a\nb\nc'} language="js" highlighter={tokenize} />
      );
      expect(tokenize.mock.calls).toEqual([['a\nb\nc', 'js', undefined]]);
      tokenize.mockClear();
      // It handed back a state, so it carries on from here on.
      rerender(
        <CodeBlock code={'a\nb\nc\nd'} language="js" highlighter={tokenize} />
      );
      expect(tokenize.mock.calls).toEqual([
        ['a\nb\nc', 'js', undefined],
        ['d', 'js', null],
      ]);
    });

    it('renders plain when a stream’s language is unknown', () => {
      const { container } = render(
        <CodeBlock
          code={'a\nb'}
          language="js"
          highlighter={() => null}
          isStreaming
        />
      );
      expect(codeOf(container).childNodes).toHaveLength(1);
    });

    it('renders plain when the last line’s language turns unknown', () => {
      let calls = 0;
      const flaky: CodeBlockTokenize = code =>
        ++calls > 1 ? null : words(code, 'js');
      const { container } = render(
        <CodeBlock
          code={'a\nb'}
          language="js"
          highlighter={flaky}
          isStreaming
        />
      );
      expect(codeOf(container).childNodes).toHaveLength(1);
    });
  });

  describe('a highlighter that loads languages', () => {
    /** A highlighter whose languages load when asked. */
    function lazy(fail = false) {
      const loaded = new Set<string>();
      let settle: () => void = () => {};
      const load = vi.fn(
        (language: string) =>
          new Promise<void>((resolve, reject) => {
            settle = () => {
              if (fail) reject(new Error('offline'));
              else {
                loaded.add(language);
                resolve();
              }
            };
          })
      );
      const highlighter: CodeBlockHighlighter = {
        tokenize: (code, language, state) =>
          loaded.has(language) ? words(code, language, state) : null,
        load,
      };
      return {
        highlighter,
        load,
        loaded,
        settle: () => act(async () => settle()),
      };
    }

    it('renders plain, loads the language, then tokenizes', async () => {
      const { highlighter, load, settle } = lazy();
      const { container } = render(
        <CodeBlock code="return 1" language="js" highlighter={highlighter} />
      );
      expect(container.querySelector('.code-block-token-keyword')).toBeNull();
      await act(async () => {});
      expect(load).toHaveBeenCalledTimes(1);
      expect(load).toHaveBeenCalledWith('js');
      await settle();
      expect(
        container.querySelector('.code-block-token-keyword')
      ).toHaveTextContent('return');
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('doesn’t load a language that’s ready', () => {
      const { highlighter, load, loaded } = lazy();
      loaded.add('js');
      const { container } = render(
        <CodeBlock code="return 1" language="js" highlighter={highlighter} />
      );
      expect(
        container.querySelector('.code-block-token-keyword')
      ).not.toBeNull();
      expect(load).not.toHaveBeenCalled();
    });

    it('stays plain when the load fails, says why, and doesn’t try again', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { highlighter, load, settle } = lazy(true);
      const { container, rerender } = render(
        <CodeBlock code="return 1" language="js" highlighter={highlighter} />
      );
      await act(async () => {});
      await settle();
      expect(container.querySelector('[class*="token"]')).toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('couldn\'t load "js"');
      expect(warn.mock.calls[0][0]).toContain('offline');
      rerender(
        <CodeBlock code="return 2" language="js" highlighter={highlighter} />
      );
      await act(async () => {});
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('asks a highlighter written inline to load a language once', async () => {
      const { highlighter, load, settle } = lazy();
      // A new object, and a new `load`, on every render.
      const block = (code: string) => (
        <CodeBlock
          code={code}
          language="js"
          highlighter={{
            tokenize: highlighter.tokenize,
            load: language => highlighter.load!(language),
          }}
        />
      );
      const { container, rerender } = render(block('return 1'));
      await act(async () => {});
      rerender(block('return 2'));
      await act(async () => {});
      expect(load).toHaveBeenCalledTimes(1);
      await settle();
      rerender(block('return 3'));
      await act(async () => {});
      expect(load).toHaveBeenCalledTimes(1);
      expect(
        container.querySelector('.code-block-token-keyword')
      ).toHaveTextContent('return');
    });

    it('asks another highlighter to load a language the last one tried', async () => {
      // A stub that knows no language, swapped for a real one once it's built.
      const stub: CodeBlockHighlighter = {
        tokenize: () => null,
        load: vi.fn(() => Promise.resolve()),
      };
      const real = lazy();
      const { container, rerender } = render(
        <CodeBlock code="return 1" language="js" highlighter={stub} />
      );
      await act(async () => {});
      expect(stub.load).toHaveBeenCalledWith('js');
      rerender(
        <CodeBlock
          code="return 1"
          language="js"
          highlighter={real.highlighter}
        />
      );
      await act(async () => {});
      expect(real.load).toHaveBeenCalledWith('js');
      await real.settle();
      expect(
        container.querySelector('.code-block-token-keyword')
      ).toHaveTextContent('return');
    });

    it('loads nothing when the code is plain for another reason', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const load = vi.fn(() => Promise.resolve());
      const plain: [string, CodeBlockTokenize][] = [
        [
          'a highlighter that throws',
          () => {
            throw new Error('broken');
          },
        ],
        ['the wrong number of lines', () => ({ lines: [], state: null })],
        ['a line too long to tokenize', words],
      ];
      for (const [, tokenize] of plain) {
        const { unmount } = render(
          <CodeBlock
            code={`return 1\n${'x'.repeat(tokenize === words ? 6000 : 1)}`}
            language="js"
            highlighter={{ tokenize, load }}
          />
        );
        await act(async () => {});
        unmount();
      }
      expect(load).not.toHaveBeenCalled();
    });

    it('loads again for another language', async () => {
      const { highlighter, load, settle } = lazy();
      const { rerender } = render(
        <CodeBlock code="return 1" language="js" highlighter={highlighter} />
      );
      await act(async () => {});
      await settle();
      rerender(
        <CodeBlock code="return 1" language="ts" highlighter={highlighter} />
      );
      await act(async () => {});
      expect(load.mock.calls).toEqual([['js'], ['ts']]);
    });

    it('does nothing when a load settles after it unmounts', async () => {
      const { highlighter, settle } = lazy();
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { unmount } = render(
        <CodeBlock code="return 1" language="js" highlighter={highlighter} />
      );
      await act(async () => {});
      unmount();
      await settle();
      expect(error).not.toHaveBeenCalled();
    });

    it('renders plain on the server and while hydrating, then tokenizes', async () => {
      const { highlighter, loaded } = lazy();
      loaded.add('js');
      const element = (
        <CodeBlock code="return 1" language="js" highlighter={highlighter} />
      );
      const html = renderToString(element);
      expect(html).not.toContain('code-block-token');
      const host = document.createElement('div');
      host.innerHTML = html;
      document.body.appendChild(host);
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot>;
      await act(async () => {
        root = hydrateRoot(host, element);
      });
      expect(error).not.toHaveBeenCalled();
      expect(host.querySelector('.code-block-token-keyword')).toHaveTextContent(
        'return'
      );
      act(() => root.unmount());
      host.remove();
    });

    it('tokenizes on the server with a highlighter that doesn’t load', () => {
      const html = renderToString(
        <CodeBlock code="return 1" language="js" highlighter={words} />
      );
      expect(html).toContain('code-block-token-keyword');
    });
  });

  describe('as a region', () => {
    const sizes = { scrollWidth: 600, clientWidth: 200 };
    const saved = new Map<string, PropertyDescriptor | undefined>();
    beforeAll(() => {
      for (const key of Object.keys(sizes) as (keyof typeof sizes)[]) {
        saved.set(
          key,
          Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)
        );
        Object.defineProperty(HTMLElement.prototype, key, {
          configurable: true,
          get(this: HTMLElement) {
            return this.tagName === 'PRE' ? sizes[key] : 0;
          },
        });
      }
    });
    afterAll(() => {
      for (const [key, descriptor] of saved) {
        if (descriptor)
          Object.defineProperty(HTMLElement.prototype, key, descriptor);
        else
          delete (HTMLElement.prototype as unknown as Record<string, unknown>)[
            key
          ];
      }
    });

    it('is a tab stop named by its title while a line runs past the edge', () => {
      render(
        <CodeBlock code={'x'.repeat(200)} language="ts" title="long.ts" />
      );
      const region = screen.getByRole('region', { name: 'long.ts' });
      expect(region.tagName).toBe('PRE');
      expect(region).toHaveAttribute('tabindex', '0');
    });

    it('is named by its language label without a title', () => {
      render(<CodeBlock code={'x'.repeat(200)} language="ts" />);
      expect(screen.getByRole('region', { name: 'ts' })).toBeInTheDocument();
    });

    it('is named by its language with neither the title nor the label shown', () => {
      const { container, rerender } = render(
        <CodeBlock code={'x'.repeat(200)} language="ts" showLanguage={false} />
      );
      const region = screen.getByRole('region', { name: 'ts' });
      expect(region).toHaveAttribute('aria-label', 'ts');
      expect(region).not.toHaveAttribute('aria-labelledby');

      // A shown label names it by reference instead, and with no language
      // either, it's the unnamed scroller Pre is.
      rerender(<CodeBlock code={'x'.repeat(200)} language="ts" />);
      expect(container.querySelector('pre')).not.toHaveAttribute('aria-label');
      rerender(<CodeBlock code={'x'.repeat(200)} />);
      const pre = container.querySelector('pre')!;
      expect(pre).not.toHaveAttribute('aria-label');
      expect(pre).not.toHaveAttribute('role');
      expect(pre).toHaveAttribute('tabindex', '0');
    });
  });

  describe('showing more', () => {
    // The `<pre>`'s sizes, which jsdom doesn't lay out: the code is
    // `content` tall, and while a `max-height` is set it has `room` of it
    // in view. `wide` says whether a line runs past the edge.
    const box = { content: 500, room: 200, wide: false };
    // Each `max-height` the `<pre>` had when its height was read.
    const heights: string[] = [];
    const sizes: Record<string, (el: HTMLElement) => number> = {
      scrollHeight: () => box.content,
      clientHeight: el => {
        if (el.style.maxHeight) heights.push(el.style.maxHeight);
        return el.style.maxHeight
          ? Math.min(box.room, box.content)
          : box.content;
      },
      scrollWidth: () => (box.wide ? 600 : 300),
      clientWidth: () => 300,
    };
    const saved = new Map<string, PropertyDescriptor | undefined>();

    /** A ResizeObserver the tests fire by hand. */
    class MockResizeObserver {
      static instances: MockResizeObserver[] = [];
      observed = new Set<Element>();
      constructor(private callback: ResizeObserverCallback) {
        MockResizeObserver.instances.push(this);
      }
      observe(el: Element) {
        this.observed.add(el);
      }
      unobserve(el: Element) {
        this.observed.delete(el);
      }
      disconnect() {
        this.observed.clear();
      }
      fire() {
        this.callback([], this as unknown as ResizeObserver);
      }
    }
    /** Reports a resize to everything still watching, as a browser would. */
    const resize = () =>
      act(() => {
        for (const o of MockResizeObserver.instances) {
          if (o.observed.size > 0) o.fire();
        }
      });

    beforeAll(() => {
      for (const key of Object.keys(sizes)) {
        saved.set(
          key,
          Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)
        );
        Object.defineProperty(HTMLElement.prototype, key, {
          configurable: true,
          get(this: HTMLElement) {
            return this.tagName === 'PRE' ? sizes[key](this) : 0;
          },
        });
      }
    });
    afterAll(() => {
      for (const [key, descriptor] of saved) {
        if (descriptor)
          Object.defineProperty(HTMLElement.prototype, key, descriptor);
        else
          delete (HTMLElement.prototype as unknown as Record<string, unknown>)[
            key
          ];
      }
    });
    beforeEach(() => {
      Object.assign(box, { content: 500, room: 200, wide: false });
      heights.length = 0;
      MockResizeObserver.instances = [];
      (globalThis as { ResizeObserver?: unknown }).ResizeObserver =
        MockResizeObserver;
    });
    const pageScrollBy = window.scrollBy;
    afterEach(() => {
      delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
      delete (HTMLElement.prototype as { scrollIntoView?: unknown })
        .scrollIntoView;
      window.scrollBy = pageScrollBy;
    });

    const LONG = Array.from({ length: 40 }, (_, i) => `line ${i + 1}`).join(
      '\n'
    );
    const preOf = (container: HTMLElement) =>
      container.querySelector('pre') as HTMLElement;
    const toggleOf = () => screen.queryByRole('button', { name: /^Show/ });
    /** The observers watching the `<pre>` and the `<code>` for a resize. */
    const watchers = (container: HTMLElement) =>
      MockResizeObserver.instances.filter(
        o =>
          o.observed.has(preOf(container)) && o.observed.has(codeOf(container))
      );

    it('leaves a block that does not opt in as it was: maxHeight scrolls, and open does nothing', () => {
      const { container } = render(
        <CodeBlock
          code={LONG}
          title="build.log"
          maxHeight={200}
          open={false}
          defaultOpen={false}
        />
      );
      const root = container.firstElementChild!;
      expect(root.className).toBe('code-block');
      const pre = preOf(container);
      expect(pre.style.maxHeight).toBe('200px');
      expect(pre).not.toHaveAttribute('id');
      // Pre's own tab stop, since it overflows.
      expect(pre).toHaveAttribute('tabindex', '0');
      expect(toggleOf()).toBeNull();
      expect(container.querySelector('.code-block-footer')).toBeNull();
      expect(MockResizeObserver.instances).toHaveLength(1);
    });

    it('collapses to maxHeight under a Show more button, which shows the rest and then Show less', () => {
      const onOpenChange = vi.fn();
      const { container } = render(
        <CodeBlock
          code={LONG}
          maxHeight={200}
          isCollapsible
          onOpenChange={onOpenChange}
        />
      );
      const root = container.firstElementChild!;
      const pre = preOf(container);
      expect(root).toHaveClass('is-collapsible', 'is-collapsed');
      expect(pre.style.maxHeight).toBe('200px');

      const toggle = screen.getByRole('button', { name: 'Show more' });
      expect(toggle.tagName).toBe('BUTTON');
      expect(toggle).toHaveAttribute('type', 'button');
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(pre.id).not.toBe('');
      expect(toggle).toHaveAttribute('aria-controls', pre.id);
      expect(toggle.parentElement).toHaveClass('code-block-footer');
      expect(toggle.parentElement!.previousElementSibling).toBe(pre);

      fireEvent.click(toggle);
      expect(onOpenChange).toHaveBeenLastCalledWith(true);
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(toggle).toHaveAccessibleName('Show less');
      expect(root).toHaveClass('is-collapsible');
      expect(root).not.toHaveClass('is-collapsed');
      expect(pre.style.maxHeight).toBe('');

      fireEvent.click(toggle);
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(toggle).toHaveAccessibleName('Show more');
      expect(root).toHaveClass('is-collapsed');
      expect(pre.style.maxHeight).toBe('200px');
    });

    it('takes the button’s text from labels, and leaves the chevron out of its name', () => {
      render(
        <CodeBlock
          code={LONG}
          maxHeight={200}
          isCollapsible
          labels={{ showMore: 'Voir plus', showLess: 'Voir moins' }}
        />
      );
      const toggle = screen.getByRole('button', { name: 'Voir plus' });
      expect(toggle.querySelector('.icon')).toHaveAttribute(
        'aria-hidden',
        'true'
      );
      fireEvent.click(toggle);
      expect(toggle).toHaveAccessibleName('Voir moins');
    });

    it('starts in full with defaultOpen', () => {
      const { container } = render(
        <CodeBlock code={LONG} maxHeight="20rem" isCollapsible defaultOpen />
      );
      expect(preOf(container).style.maxHeight).toBe('');
      expect(toggleOf()).toHaveAttribute('aria-expanded', 'true');
    });

    it('only reports a press while you hold the state with open', () => {
      const onOpenChange = vi.fn();
      const { container, rerender } = render(
        <CodeBlock
          code={LONG}
          maxHeight={200}
          isCollapsible
          open={false}
          onOpenChange={onOpenChange}
        />
      );
      const toggle = toggleOf()!;
      fireEvent.click(toggle);
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(preOf(container).style.maxHeight).toBe('200px');
      rerender(
        <CodeBlock
          code={LONG}
          maxHeight={200}
          isCollapsible
          open
          onOpenChange={onOpenChange}
        />
      );
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(preOf(container).style.maxHeight).toBe('');
    });

    it('never moves focus as it expands, from the button or from anywhere else', () => {
      const { rerender } = render(
        <>
          <button type="button">Elsewhere</button>
          <CodeBlock code={LONG} maxHeight={200} isCollapsible open={false} />
        </>
      );
      const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
      elsewhere.focus();
      rerender(
        <>
          <button type="button">Elsewhere</button>
          <CodeBlock code={LONG} maxHeight={200} isCollapsible open />
        </>
      );
      expect(elsewhere).toHaveFocus();
    });

    it('keeps focus on the button that expands and collapses it, and keeps the button in view', () => {
      const scrollIntoView = vi.fn();
      HTMLElement.prototype.scrollIntoView = scrollIntoView;
      render(<CodeBlock code={LONG} maxHeight={200} isCollapsible />);
      const toggle = toggleOf()!;
      toggle.focus();
      fireEvent.click(toggle);
      expect(toggle).toHaveFocus();
      expect(scrollIntoView).not.toHaveBeenCalled();
      fireEvent.click(toggle);
      expect(toggle).toHaveFocus();
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView.mock.contexts[0]).toBe(toggle);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    });

    it('moves focus from the code to the button when the code collapses', () => {
      box.wide = true;
      const { container, rerender } = render(
        <CodeBlock code={LONG} maxHeight={200} isCollapsible open />
      );
      const pre = preOf(container);
      pre.focus();
      expect(pre).toHaveFocus();
      rerender(
        <CodeBlock code={LONG} maxHeight={200} isCollapsible open={false} />
      );
      expect(toggleOf()).toHaveFocus();
    });

    it('leaves focus outside the code where it is when the code collapses', () => {
      const scrollIntoView = vi.fn();
      HTMLElement.prototype.scrollIntoView = scrollIntoView;
      const { rerender } = render(
        <>
          <button type="button">Collapse all</button>
          <CodeBlock code={LONG} maxHeight={200} isCollapsible open />
        </>
      );
      const outside = screen.getByRole('button', { name: 'Collapse all' });
      outside.focus();
      rerender(
        <>
          <button type="button">Collapse all</button>
          <CodeBlock code={LONG} maxHeight={200} isCollapsible open={false} />
        </>
      );
      expect(outside).toHaveFocus();
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('shows no button for code that fits the height, collapsed or not', () => {
      box.content = 150;
      const { container, rerender } = render(
        <CodeBlock code="a\nb" maxHeight={200} isCollapsible />
      );
      expect(toggleOf()).toBeNull();
      expect(container.firstElementChild).toHaveClass('is-collapsed');
      expect(preOf(container).style.maxHeight).toBe('200px');
      rerender(<CodeBlock code="a\nb" maxHeight={200} isCollapsible open />);
      expect(toggleOf()).toBeNull();
    });

    it('measures shown code against the height it would collapse to, and puts its style back', () => {
      const { container, rerender } = render(
        <CodeBlock code={LONG} maxHeight={200} isCollapsible defaultOpen />
      );
      const pre = preOf(container);
      expect(toggleOf()).toHaveAccessibleName('Show less');
      expect(heights).toContain('200px');
      expect(pre.style.maxHeight).toBe('');
      expect(pre.style.overflowY).toBe('');

      heights.length = 0;
      rerender(
        <CodeBlock code={LONG} maxHeight="20rem" isCollapsible defaultOpen />
      );
      expect(heights).toContain('20rem');
      expect(pre.style.maxHeight).toBe('');
    });

    it('measures again as the code, or the room it has, changes size', () => {
      box.content = 150;
      const { container } = render(
        <CodeBlock code="a" maxHeight={200} isCollapsible />
      );
      expect(toggleOf()).toBeNull();
      // Pre's own, and the block's.
      expect(watchers(container)).toHaveLength(2);

      box.content = 500;
      resize();
      expect(toggleOf()).toHaveAccessibleName('Show more');
      // The same answer renders nothing new.
      resize();
      expect(toggleOf()).toHaveAccessibleName('Show more');
      box.content = 150;
      resize();
      expect(toggleOf()).toBeNull();
    });

    it('keeps the button while it has focus, after the code stops running past the height', () => {
      const { rerender } = render(
        <CodeBlock code={LONG} maxHeight={200} isCollapsible />
      );
      const toggle = toggleOf()!;
      toggle.focus();
      box.content = 150;
      rerender(<CodeBlock code="short" maxHeight={200} isCollapsible />);
      resize();
      expect(toggle).toBeInTheDocument();
      expect(toggle).toHaveFocus();
      act(() => toggle.blur());
      expect(toggleOf()).toBeNull();
    });

    it('forgets the button had focus once the block stops being collapsible', () => {
      const { rerender } = render(
        <CodeBlock code={LONG} maxHeight={200} isCollapsible />
      );
      toggleOf()!.focus();
      rerender(<CodeBlock code={LONG} maxHeight={200} />);
      expect(toggleOf()).toBeNull();
      // Code that fits gets no button when it's collapsible again.
      box.content = 150;
      rerender(<CodeBlock code="short" maxHeight={200} isCollapsible />);
      expect(toggleOf()).toBeNull();
    });

    it('stops watching once it isn’t collapsible', () => {
      const { container, rerender } = render(
        <CodeBlock code={LONG} maxHeight={200} isCollapsible />
      );
      expect(watchers(container)).toHaveLength(2);
      rerender(<CodeBlock code={LONG} maxHeight={200} />);
      expect(watchers(container)).toHaveLength(1);
      expect(toggleOf()).toBeNull();
    });

    it('measures again as the code changes, without a ResizeObserver', () => {
      delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
      box.content = 150;
      const { rerender } = render(
        <CodeBlock code="a" maxHeight={200} isCollapsible isStreaming />
      );
      expect(toggleOf()).toBeNull();
      box.content = 500;
      rerender(<CodeBlock code={LONG} maxHeight={200} isCollapsible />);
      expect(toggleOf()).toHaveAccessibleName('Show more');
    });

    it('measures afresh once it’s collapsible again, and moves focus out of the code', () => {
      box.content = 150;
      const { container, rerender } = render(
        <CodeBlock code="a" maxHeight={200} isCollapsible />
      );
      expect(toggleOf()).toBeNull();
      // No longer collapsible, the code grows, and focus goes into it.
      box.content = 500;
      box.wide = true;
      rerender(<CodeBlock code={LONG} maxHeight={200} />);
      resize();
      const pre = preOf(container);
      pre.focus();
      expect(pre).toHaveFocus();
      rerender(<CodeBlock code={LONG} maxHeight={200} isCollapsible />);
      expect(toggleOf()).toHaveFocus();
    });

    /** Lets a test set how far `el` is scrolled down, as a browser would. */
    const scrollable = (el: HTMLElement, top: number) => {
      const at = { top };
      Object.defineProperty(el, 'scrollTop', {
        configurable: true,
        get: () => at.top,
        set: (value: number) => {
          at.top = value;
        },
      });
      return at;
    };

    it('shows the code in full when something scrolls it down while collapsed, keeping what it scrolled to in view', () => {
      const scrollBy = vi.fn();
      window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
      const onOpenChange = vi.fn();
      const { container } = render(
        <CodeBlock
          code={LONG}
          maxHeight={200}
          isCollapsible
          onOpenChange={onOpenChange}
        />
      );
      const pre = preOf(container);
      // Scrolling sideways leaves it collapsed.
      fireEvent.scroll(pre);
      expect(onOpenChange).not.toHaveBeenCalled();
      // The browser's find scrolls it down to a match past the cut.
      const at = scrollable(pre, 120);
      fireEvent.scroll(pre);
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
      expect(toggleOf()).toHaveAttribute('aria-expanded', 'true');
      expect(at.top).toBe(0);
      // Shown in full, the match is 120px further down the page, which
      // scrolls down with it.
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith(0, 120);
      // Shown in full, a scroll is only a scroll.
      at.top = 50;
      fireEvent.scroll(pre);
      expect(onOpenChange).toHaveBeenCalledTimes(1);
    });

    it('scrolls the nearest ancestor that scrolls, rather than the page, with what was scrolled to', () => {
      const scrollBy = vi.fn();
      window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
      const { container } = render(
        <div data-testid="holder" style={{ overflowY: 'auto' }}>
          <CodeBlock code={LONG} maxHeight={200} isCollapsible />
        </div>
      );
      const holder = screen.getByTestId('holder');
      holder.getClientRects = () => [{}] as unknown as DOMRectList;
      Object.defineProperty(holder, 'scrollHeight', { value: 2000 });
      Object.defineProperty(holder, 'clientHeight', { value: 400 });
      const scrolled = scrollable(holder, 30);
      scrollable(preOf(container), 120);
      fireEvent.scroll(preOf(container));
      expect(scrolled.top).toBe(150);
      expect(scrollBy).not.toHaveBeenCalled();
    });

    it('passes over an ancestor that clips but has nothing more to scroll', () => {
      const scrollBy = vi.fn();
      window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
      const { container } = render(
        <div data-testid="holder" style={{ overflowY: 'auto' }}>
          <div data-testid="clipper" style={{ overflowY: 'hidden' }}>
            <CodeBlock code={LONG} maxHeight={200} isCollapsible />
          </div>
        </div>
      );
      for (const id of ['holder', 'clipper']) {
        screen.getByTestId(id).getClientRects = () =>
          [{}] as unknown as DOMRectList;
      }
      // The outer one has no more to scroll either.
      scrollable(preOf(container), 120);
      fireEvent.scroll(preOf(container));
      expect(scrollBy).toHaveBeenCalledExactlyOnceWith(0, 120);
    });

    it('goes back to its top when you hold the state and keep it collapsed', () => {
      const scrollBy = vi.fn();
      window.scrollBy = scrollBy as unknown as typeof window.scrollBy;
      const onOpenChange = vi.fn();
      const { container } = render(
        <CodeBlock
          code={LONG}
          maxHeight={200}
          isCollapsible
          open={false}
          onOpenChange={onOpenChange}
        />
      );
      const at = scrollable(preOf(container), 120);
      fireEvent.scroll(preOf(container));
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
      expect(toggleOf()).toHaveAttribute('aria-expanded', 'false');
      expect(at.top).toBe(0);
      expect(scrollBy).not.toHaveBeenCalled();
    });

    it('brings the button into view only for a collapse it made', () => {
      const scrollIntoView = vi.fn();
      HTMLElement.prototype.scrollIntoView = scrollIntoView;
      const element = (open: boolean) => (
        <CodeBlock
          code={LONG}
          maxHeight={200}
          isCollapsible
          open={open}
          onOpenChange={() => {}}
        />
      );
      const { rerender } = render(element(true));
      // You keep it open: nothing collapsed, so nothing scrolls, then or
      // when you collapse it later from somewhere else.
      fireEvent.click(toggleOf()!);
      expect(scrollIntoView).not.toHaveBeenCalled();
      rerender(element(false));
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it('keeps the button in view when a click collapses the code without focusing it, as in Safari', () => {
      const scrollIntoView = vi.fn();
      HTMLElement.prototype.scrollIntoView = scrollIntoView;
      render(
        <CodeBlock code={LONG} maxHeight={200} isCollapsible defaultOpen />
      );
      const toggle = toggleOf()!;
      fireEvent.click(toggle);
      expect(toggle).not.toHaveFocus();
      expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
        block: 'nearest',
      });
      expect(scrollIntoView.mock.contexts[0]).toBe(toggle);
      // Expanding scrolls nothing.
      fireEvent.click(toggle);
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });

    it('is no tab stop and no region while collapsed, unless a line runs past the edge', () => {
      const { container, rerender } = render(
        <CodeBlock code={LONG} title="a.ts" maxHeight={200} isCollapsible />
      );
      const pre = preOf(container);
      // Nothing for the keyboard to scroll, and no landmark for a page of
      // collapsed blocks to fill up with.
      expect(pre).not.toHaveAttribute('role');
      expect(pre).not.toHaveAttribute('aria-labelledby');
      expect(pre).toHaveAttribute('tabindex', '-1');

      box.wide = true;
      rerender(
        <CodeBlock
          code={`${LONG}\n${'x'.repeat(200)}`}
          title="a.ts"
          maxHeight={200}
          isCollapsible
        />
      );
      resize();
      expect(screen.getByRole('region', { name: 'a.ts' })).toBe(pre);
      expect(pre).toHaveAttribute('tabindex', '0');

      box.wide = false;
      resize();
      expect(pre).toHaveAttribute('tabindex', '-1');
      fireEvent.click(toggleOf()!);
      resize();
      // Shown in full, it's Pre's to decide again.
      expect(pre).not.toHaveAttribute('tabindex');
    });

    it('warns once without a maxHeight, and shows the whole code with no button', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container, rerender } = render(
        <CodeBlock code={LONG} isCollapsible />
      );
      rerender(<CodeBlock code={`${LONG}\nmore`} isCollapsible />);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain('needs a maxHeight');
      const root = container.firstElementChild!;
      expect(root.className).toBe('code-block');
      expect(preOf(container).style.maxHeight).toBe('');
      expect(toggleOf()).toBeNull();
    });

    it('shows the button in the server’s render, and hydrates to what it measures', () => {
      box.content = 150;
      const element = (
        <CodeBlock code="short" language="sh" maxHeight={200} isCollapsible />
      );
      const html = renderToString(element);
      expect(html).toContain('aria-expanded="false"');
      const host = document.createElement('div');
      host.innerHTML = html;
      document.body.appendChild(host);
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot>;
      act(() => {
        root = hydrateRoot(host, element);
      });
      expect(error).not.toHaveBeenCalled();
      // The code fits, which the client measures once it hydrates.
      expect(host.querySelector('[aria-expanded]')).toBeNull();
      act(() => root.unmount());
      host.remove();
    });

    it('prefixes the collapsible block’s classes', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <CodeBlock code={LONG} maxHeight={200} isCollapsible />
        </ConfigProvider>
      );
      const root = container.firstElementChild!;
      expect(root.className).toBe(
        'bestax-code-block bestax-is-collapsible bestax-is-collapsed'
      );
      const footer = root.querySelector('.bestax-code-block-footer')!;
      expect(footer.firstElementChild).toHaveClass(
        'bestax-button',
        'bestax-is-small'
      );
      expect(root.querySelector('.code-block-footer')).toBeNull();
    });
  });

  describe('with a class prefix', () => {
    it('prefixes every class it renders', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <CodeBlock
            code={'return 1\nb'}
            language="js"
            title="a.js"
            highlighter={words}
            showLineNumbers
            highlightLines={[2]}
            size="small"
            isStreaming
            defaultWrap
          />
        </ConfigProvider>
      );
      const root = container.firstElementChild!;
      expect(root.className).toBe(
        'bestax-code-block bestax-is-small bestax-is-wrapped bestax-is-streaming bestax-has-line-numbers'
      );
      for (const part of [
        'header',
        'title',
        'language',
        'actions',
        'body',
        'code',
      ]) {
        expect(root.querySelector(`.bestax-code-block-${part}`)).not.toBeNull();
      }
      const lines = Array.from(
        root.querySelectorAll('.bestax-code-block-line')
      );
      expect(lines).toHaveLength(2);
      expect(lines[1]).toHaveClass('bestax-is-highlighted');
      expect(
        root.querySelector('.bestax-code-block-token-keyword')
      ).toHaveTextContent('return');
      expect(root.querySelector('.code-block-token-keyword')).toBeNull();
    });
  });
});
