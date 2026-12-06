import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import {
  CodeBlock,
  type CodeBlockToken,
  type CodeBlockTokenize,
} from './CodeBlock';
import { Button } from '../elements/Button';
import { Paragraph } from '../elements/Paragraph';
import { ConfigProvider } from '../helpers/Config';

/**
 * A tokenizer small enough for a story: keywords, strings, numbers, comments,
 * capitalized types, function calls and JSX tags, each line on its own. A
 * real app adapts Prism or Shiki, as the docs show.
 */
const tokenizeLine = (line: string): CodeBlockToken[] => {
  const tokens: CodeBlockToken[] = [];
  const pattern =
    /(\/\/.*)|('[^']*'|"[^"]*")|\b(const|let|return|function|import|from|export|if|else)\b|\b(\d+)\b|(<\/?[A-Za-z]\w*)|\b([A-Z]\w*)\b|(\w+)(?=\()/g;
  let at = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > at) tokens.push({ content: line.slice(at, match.index) });
    const type: CodeBlockToken['type'] = match[1]
      ? 'comment'
      : match[2]
        ? 'string'
        : match[3]
          ? 'keyword'
          : match[4]
            ? 'number'
            : match[5]
              ? 'tag'
              : match[6]
                ? 'type'
                : 'function';
    tokens.push({ content: match[0], type });
    at = match.index + match[0].length;
  }
  if (at < line.length) tokens.push({ content: line.slice(at) });
  return tokens;
};

/** Lines don't depend on each other here, so it hands back a `null` state. */
const tokenize: CodeBlockTokenize = code => ({
  lines: code.split('\n').map(tokenizeLine),
  state: null,
});

const COUNTER = `import { useState } from 'react';
import { Button } from '@allxsmith/bestax-bulma';

// Counts the clicks, starting at 0
export function Counter() {
  const [count, setCount] = useState(0);
  return (
    <Button color="primary" onClick={() => setCount(count + 1)}>
      Clicked {count} times
    </Button>
  );
}`;

/**
 * What a reader gets who selects all of the code and copies it: each line is a
 * block that ends with its newline, and the numbers and markers are generated
 * content, so the selection is the code itself, with no line doubled up.
 */
const selectedCode = (canvasElement: HTMLElement) => {
  const selection = canvasElement.ownerDocument.getSelection()!;
  selection.selectAllChildren(canvasElement.querySelector('code')!);
  const text = selection.toString();
  selection.removeAllRanges();
  return text;
};

/** Selects the code and checks the selection is the code as it was passed. */
const selectsAsCode: Story['play'] = async ({ canvasElement, args }) => {
  await expect(selectedCode(canvasElement)).toBe(args.code);
};

const meta: Meta<typeof CodeBlock> = {
  title: 'Components/CodeBlock',
  component: CodeBlock,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A block of code under a header with its language and a copy button, for docs and chat replies. It renders through Pre, so while a line runs past the edge it is a tab stop the keyboard can scroll, named by the title or the language. Highlighting is a tokenizer you pass, here or on ConfigProvider: CodeBlock renders its tokens as text in its own classes, colored from Bulma’s on-scheme colors, never as HTML. It adds line numbers, highlighted lines, added and removed lines, a wrap toggle, a maximum height and, with isCollapsible, a Show more button for long code, and while isStreaming it tokenizes only the lines that arrive when the highlighter hands back a state, and the whole block when it does not.',
      },
    },
  },
  argTypes: {
    code: {
      control: 'text',
      description:
        'The code, rendered as text; a newline at the very end draws no line',
    },
    language: {
      control: 'text',
      description:
        'The language name: what the highlighter is asked for, and the label',
    },
    title: {
      control: 'text',
      description: 'A caption such as a file name, which names the code region',
    },
    showLanguage: {
      control: 'boolean',
      description: 'Shows the language label in the header (default true)',
    },
    showLineNumbers: {
      control: 'boolean',
      description: 'Numbers each line, outside the copied and read text',
    },
    startLine: {
      control: { type: 'number' },
      description: 'The first line’s number (default 1)',
    },
    wrap: {
      control: 'boolean',
      description: 'Wraps long lines, when you hold the state',
    },
    defaultWrap: {
      control: 'boolean',
      description: 'Wraps long lines to begin with',
    },
    onWrapChange: {
      control: false,
      description: 'Called with the new state when the wrap toggle is pressed',
    },
    showWrapToggle: {
      control: 'boolean',
      description: 'Adds a toggle that wraps long lines',
    },
    showCopyButton: {
      control: 'boolean',
      description:
        'Adds a copy button (default true), held while empty or streaming',
    },
    highlightLines: {
      control: 'object',
      description: 'Lines to highlight, counting from 1, each a <mark>',
    },
    addedLines: {
      control: 'object',
      description: 'Added lines, counting from 1, each an <ins> with a +',
    },
    removedLines: {
      control: 'object',
      description: 'Removed lines, counting from 1, each a <del> with a -',
    },
    maxHeight: {
      control: 'text',
      description:
        'The height the code grows to, then scrolls past; with isCollapsible, the height it collapses to',
    },
    isCollapsible: {
      control: 'boolean',
      description:
        'Cuts code taller than maxHeight off there, with a Show more button under it',
    },
    open: {
      control: 'boolean',
      description:
        'Whether collapsible code shows in full, when you hold the state',
    },
    defaultOpen: {
      control: 'boolean',
      description: 'Whether collapsible code shows in full to begin with',
    },
    onOpenChange: {
      control: false,
      description:
        'Called with the new state when Show more or Show less is pressed',
    },
    highlighter: {
      control: false,
      description:
        'A tokenizer, or { tokenize, load }; null renders plain, and left out it is ConfigProvider’s codeHighlighter',
    },
    isStreaming: {
      control: 'boolean',
      description:
        'Set while the code is arriving: aria-busy, and copy held until it is done',
    },
    size: {
      control: 'select',
      options: [undefined, 'small', 'medium', 'large'],
      description: 'Sizes the code, the header and its buttons together',
    },
    actions: {
      control: false,
      description: 'More buttons, placed before the wrap toggle and copy',
    },
    labels: {
      control: 'object',
      description:
        'Translations: copy and wrap name the buttons, copiedStatus and failedStatus are announced, and showMore and showLess are the collapse button’s text',
    },
  },
  args: {
    code: 'npm install @allxsmith/bestax-bulma',
    language: 'bash',
  },
};

export default meta;
type Story = StoryObj<typeof CodeBlock>;

/** A command with its language and a copy button. */
export const Default: Story = { play: selectsAsCode };

/** A file with a title, tokens from a highlighter, and numbered lines. */
export const LineNumbers: Story = {
  args: {
    code: COUNTER,
    language: 'tsx',
    title: 'Counter.tsx',
    highlighter: tokenize,
    showLineNumbers: true,
  },
  play: selectsAsCode,
};

/** An excerpt numbered from where it starts in its file, with lines picked out. */
export const HighlightedLines: Story = {
  args: {
    code: COUNTER.split('\n').slice(4).join('\n'),
    language: 'tsx',
    highlighter: tokenize,
    showLineNumbers: true,
    startLine: 5,
    highlightLines: [2, 3],
  },
  play: selectsAsCode,
};

/** Added and removed lines, each with a marker beside it, so color isn't the only sign. */
export const Diff: Story = {
  args: {
    code: `function greet(name) {
  return 'Hello ' + name;
  return \`Hello \${name}\`;
}`,
    language: 'js',
    highlighter: tokenize,
    showLineNumbers: true,
    removedLines: [2],
    addedLines: [3],
  },
  play: selectsAsCode,
};

/** A long line scrolls sideways until you press the wrap toggle. */
export const Wrap: Story = {
  args: {
    code: COUNTER.replace(
      'Clicked {count} times',
      'Clicked {count} times, a line long enough to run well past the edge of the block'
    ),
    language: 'tsx',
    highlighter: tokenize,
    showWrapToggle: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: 'Wrap lines' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  },
};

/** Grows to 12rem, then scrolls, a tab stop named by its title meanwhile. */
export const MaxHeight: Story = {
  args: {
    code: Array.from({ length: 30 }, (_, i) => `echo "line ${i + 1}"`).join(
      '\n'
    ),
    language: 'bash',
    title: 'build.sh',
    maxHeight: '12rem',
    highlighter: tokenize,
  },
};

const TODOS = `import { useState } from 'react';
import { Button, Checkbox, Input } from '@allxsmith/bestax-bulma';

// A list of things to do, each one ticked off when it's done
export function Todos() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState('');

  function add() {
    if (text === '') return;
    setTodos([...todos, { text, done: false }]);
    setText('');
  }

  function toggle(index) {
    setTodos(
      todos.map((todo, i) =>
        i === index ? { ...todo, done: !todo.done } : todo
      )
    );
  }

  return (
    <>
      <Input value={text} onChange={e => setText(e.target.value)} />
      <Button color="primary" onClick={add}>
        Add
      </Button>
      {todos.map((todo, i) => (
        <Checkbox key={i} checked={todo.done} onChange={() => toggle(i)}>
          {todo.text}
        </Checkbox>
      ))}
    </>
  );
}`;

/**
 * Collapsed to 13rem under a "Show more" button, which shows the rest and
 * keeps its focus. The last line in view fades out, and a copy, or a
 * selection, still takes all of the code.
 */
export const ShowMore: Story = {
  args: {
    code: TODOS,
    language: 'tsx',
    title: 'Todos.tsx',
    highlighter: tokenize,
    showLineNumbers: true,
    maxHeight: '13rem',
    isCollapsible: true,
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByRole('button', { name: 'Show more' });
    const code = canvasElement.querySelector('pre')!;
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveAttribute('aria-controls', code.id);
    const collapsed = code.getBoundingClientRect().height;
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveTextContent('Show less');
    await expect(toggle).toHaveFocus();
    await expect(code.getBoundingClientRect().height).toBeGreaterThan(
      collapsed
    );
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveFocus();
    await expect(code.getBoundingClientRect().height).toBe(collapsed);
    await expect(selectedCode(canvasElement)).toBe(args.code);
  },
};

/** Every size, with the header and its buttons in step. */
export const Sizes: Story = {
  render: function SizesExample(args) {
    return (
      <>
        {(['small', undefined, 'medium', 'large'] as const).map(size => (
          <CodeBlock key={size ?? 'normal'} {...args} size={size} />
        ))}
      </>
    );
  },
};

/** A button of your own before the copy button. */
export const Actions: Story = {
  args: {
    code: 'pnpm test',
    actions: (
      <Button size="small" color="link" isLight>
        Run
      </Button>
    ),
  },
};

/** One highlighter for every block inside, set on ConfigProvider. */
export const CustomHighlighter: Story = {
  render: function CustomHighlighterExample() {
    return (
      <ConfigProvider codeHighlighter={tokenize}>
        <CodeBlock code={COUNTER} language="tsx" title="Counter.tsx" />
        <CodeBlock
          code="const plain = 'this block opts out';"
          language="js"
          highlighter={null}
        />
      </ConfigProvider>
    );
  },
};

/**
 * A reply streaming in. Each press adds a line; the block says it's busy and
 * holds the copy button until the stream ends. Its tokenizer hands back a
 * state, so only the lines that arrive are tokenized.
 */
export const Streaming: Story = {
  render: function StreamingExample() {
    const lines = COUNTER.split('\n');
    const [count, setCount] = useState(1);
    const done = count >= lines.length;
    return (
      <>
        <Paragraph mb="3">
          <Button
            size="small"
            disabled={done}
            onClick={() => setCount(c => c + 1)}
          >
            Add a line
          </Button>
        </Paragraph>
        <CodeBlock
          code={lines.slice(0, count).join('\n')}
          language="tsx"
          highlighter={tokenize}
          isStreaming={!done}
        />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const copy = canvas.getByRole('button', { name: 'Copy code' });
    const block = canvasElement.querySelector('.code-block')!;
    await expect(block).toHaveAttribute('aria-busy', 'true');
    // Held rather than disabled, so it keeps focus if it has it.
    await expect(copy).toHaveAttribute('aria-disabled', 'true');
    await expect(copy).not.toBeDisabled();
    const add = canvas.getByRole('button', { name: 'Add a line' });
    for (let i = 0; i < 11; i++) await userEvent.click(add);
    await expect(block).not.toHaveAttribute('aria-busy');
    await expect(copy).not.toHaveAttribute('aria-disabled');
    await expect(
      canvasElement.querySelectorAll('.code-block-token-keyword').length
    ).toBeGreaterThan(0);
  },
};

/** On a right-to-left page the header follows the page, and the code stays left to right. */
export const RightToLeft: Story = {
  render: function RightToLeftExample() {
    return (
      <div dir="rtl" lang="ar">
        <CodeBlock
          code={COUNTER}
          language="tsx"
          title="مثال"
          highlighter={tokenize}
          showLineNumbers
          labels={{ copy: 'نسخ الشيفرة', wrap: 'التفاف الأسطر' }}
          showWrapToggle
        />
      </div>
    );
  },
};
