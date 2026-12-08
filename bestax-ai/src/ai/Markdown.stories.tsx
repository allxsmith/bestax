import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import {
  Box,
  Button,
  Buttons,
  Paragraph,
  Title,
  type CodeBlockToken,
  type CodeBlockTokenize,
} from '@allxsmith/bestax-bulma';
import { Markdown, type MarkdownComponents } from './Markdown';

const REPLY = `# Setting up the project

Here's how to get **started** with the _new_ setup. It takes about ~~ten~~
five minutes, and the [install guide](https://bestax.io/docs/guides/getting-started/installation)
has the details.

## Steps

1. Install the package:

   \`\`\`bash
   pnpm add @allxsmith/bestax-ai
   \`\`\`

2. Render a reply with \`<Markdown content={reply} />\`.
3. Check the options in the table below.

- [x] Read the docs
- [ ] Try the stories

> **Note:** the reply can come from any endpoint that sends text as it's
> written.

| Option | Default | What it does |
| :--- | :---: | :--- |
| \`isStreaming\` | false | Holds back half-written markup |
| \`showImages\` | false | Loads images |

More at https://bestax.io.
`;

/**
 * Plays a reply out a few characters at a time, the way a model's arrives,
 * with controls to pause it, step it and start it again.
 */
function useScriptedStream(text: string, chunk = 6, every = 50) {
  const [length, setLength] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || length >= text.length) return undefined;
    const timer = setTimeout(
      () => setLength(current => Math.min(text.length, current + chunk)),
      every
    );
    return () => clearTimeout(timer);
  }, [playing, length, text, chunk, every]);
  return {
    content: text.slice(0, length),
    isStreaming: length < text.length,
    playing,
    toggle: () => setPlaying(current => !current),
    step: () => setLength(current => Math.min(text.length, current + chunk)),
    restart: () => setLength(0),
  };
}

/** A tokenizer small enough for a story: keywords, strings and comments. */
const tokenizeLine = (line: string): CodeBlockToken[] => {
  const tokens: CodeBlockToken[] = [];
  const pattern =
    /(#.*|\/\/.*)|('[^']*'|"[^"]*")|\b(const|let|return|import|from|pnpm|add)\b/g;
  let at = 0;
  for (const match of line.matchAll(pattern)) {
    if (match.index > at) tokens.push({ content: line.slice(at, match.index) });
    tokens.push({
      content: match[0],
      type: match[1] ? 'comment' : match[2] ? 'string' : 'keyword',
    });
    at = match.index + match[0].length;
  }
  if (at < line.length) tokens.push({ content: line.slice(at) });
  return tokens;
};

const tokenize: CodeBlockTokenize = code => ({
  lines: code.split('\n').map(tokenizeLine),
  state: null,
});

/** Admits the Storybook's own pictures, on its own site and under /img/. */
const sameSite = (url: URL) =>
  url.origin === window.location.origin && url.pathname.startsWith('/img/');

const meta: Meta<typeof Markdown> = {
  title: 'AI/Markdown',
  component: Markdown,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Renders markdown, such as a model’s reply, as React elements inside Bulma’s Content, as it streams in. Code blocks render in CodeBlock and tables in Table. While isStreaming is set, only the block still arriving is parsed again, and half-written markup waits: a link shows its text until its address arrives, an image shows nothing, and stray markers are held back. Raw HTML shows as text, link addresses are checked against an allowlist, relative links and images are off unless allowed, and headings get no ids.',
      },
    },
  },
  args: {
    content: REPLY,
  },
  argTypes: {
    content: {
      control: 'text',
      description: 'The markdown, rendered as elements and text, never HTML',
    },
    isStreaming: {
      control: 'boolean',
      description:
        'Set while the content is arriving: parses the last block only and holds back half-written markup',
    },
    topHeadingAs: {
      control: 'select',
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      description: 'The element a top-level # heading renders as (default h2)',
    },
    components: {
      control: false,
      description: 'Components that render elements in place of the defaults',
    },
    highlighter: {
      control: false,
      description: 'The highlighter for code blocks, as CodeBlock takes it',
    },
    codeBlockProps: {
      control: 'object',
      description:
        'Props for every code block, such as showLineNumbers, or maxHeight with isCollapsible',
    },
    linkTarget: {
      control: 'inline-radio',
      options: ['_blank', '_self'],
      description: 'Where links open (default a new tab)',
    },
    allowedProtocols: {
      control: 'object',
      description:
        'The schemes a link may use (default http, https and mailto)',
    },
    allowUrl: {
      control: false,
      description:
        'Decides whether an address may be used; admits relative ones',
    },
    showImages: {
      control: 'boolean',
      description: 'Loads https images rather than linking to them',
    },
    showCaret: {
      control: 'boolean',
      description: 'Draws a caret after the text while streaming',
    },
    size: {
      control: 'select',
      options: [undefined, 'small', 'medium', 'large'],
      description: 'Text size, as Content takes it',
    },
    labels: {
      control: 'object',
      description: 'Translations for the text added for assistive technology',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Markdown>;

/** A finished reply, with every construct it renders. */
export const Default: Story = {};

/**
 * A reply played out a few characters at a time. Pause it, then step through
 * to see what shows at each point: no stray markers, no half-made links.
 */
export const Streaming: Story = {
  render: function StreamingStory(args) {
    const stream = useScriptedStream(REPLY, 12);
    return (
      <>
        <Buttons mb="4">
          <Button size="small" onClick={stream.toggle}>
            {stream.playing ? 'Pause' : 'Play'}
          </Button>
          <Button size="small" onClick={stream.step}>
            Step
          </Button>
          <Button size="small" onClick={stream.restart}>
            Restart
          </Button>
        </Buttons>
        <Markdown
          {...args}
          content={stream.content}
          isStreaming={stream.isStreaming}
          showCaret
        />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Restart' }));
    const step = canvas.getByRole('button', { name: 'Step' });
    const reply = canvasElement.querySelector<HTMLElement>('.content')!;
    for (let index = 0; index < REPLY.length / 12; index++) {
      await userEvent.click(step);
      const prose = [...reply.querySelectorAll('p, li, h2, h3, td, th')]
        .map(element => element.textContent)
        .join('\n');
      await expect(prose).not.toMatch(/\*\*|\[|\]\(|\|\s*---/);
      for (const link of reply.querySelectorAll('a')) {
        await expect(link.getAttribute('href')).toMatch(
          /^https:\/\/bestax\.io\/(docs\/guides\/getting-started\/installation)?$/
        );
      }
    }
    await expect(reply).not.toHaveAttribute('aria-busy');
  },
};

/** Each tricky construct caught mid-stream, as it shows until the rest arrives. */
export const HalfWritten: Story = {
  render: () => (
    <>
      {[
        ['Emphasis that has opened is drawn to the end', 'It is **really'],
        [
          'A link shows its text until its address is whole',
          'Read [the guide](https://bestax.io/do',
        ],
        [
          'An image shows nothing until its `)`',
          'Here: ![a chart](https://bestax.io/ch',
        ],
        ['A table waits for its delimiter row', 'Prices:\n| Plan | Price |\n'],
        [
          'A fence’s opening line waits for its language',
          'Install it:\n\n```ba',
        ],
        [
          'An open fence streams into a busy CodeBlock',
          'Install it:\n\n```bash\npnpm add @allxsmith/best',
        ],
      ].map(([caption, content]) => (
        <Box key={caption}>
          <Paragraph textSize="7" textColor="grey" mb="2">
            {caption}
          </Paragraph>
          <Markdown content={content!} isStreaming showCaret />
        </Box>
      ))}
    </>
  ),
};

/** Raw HTML and unsafe addresses from a reply, all of it inert. */
export const UntrustedInput: Story = {
  args: {
    content: [
      'Raw HTML shows as written: <script>alert(1)</script> and <img src="x" onerror="alert(1)">.',
      '',
      '<div onclick="alert(1)">',
      'A whole HTML block, shown as text.',
      '</div>',
      '',
      'Unsafe links render their text: [click me](javascript:alert(1)), [this too](&#106;avascript:alert(1)) and <javascript:alert(1)>.',
      '',
      'A relative link stays text unless allowUrl admits it: [settings](/settings).',
      '',
      'Only a bare break works in a table cell:',
      '',
      '| Line | Break |',
      '| --- | --- |',
      '| one<br>two | <b>not bold</b> |',
    ].join('\n'),
  },
};

/** `topHeadingAs` moves every heading level together, never past h6. */
export const HeadingLevels: Story = {
  render: args => (
    <>
      {(['h2', 'h3'] as const).map(level => (
        <Box key={level}>
          <Paragraph textSize="7" textColor="grey" mb="2">
            topHeadingAs=&quot;{level}&quot;
          </Paragraph>
          <Markdown
            {...args}
            topHeadingAs={level}
            content={'# Top\n\n## Second\n\n###### Sixth'}
          />
        </Box>
      ))}
    </>
  ),
};

/**
 * Images are links by default. With `showImages`, an https image loads with
 * no referrer, and `allowUrl` here admits the Storybook's own pictures. A
 * relative image is https only when the page's base URL is, so on a local
 * Storybook over http the second one stays its description.
 */
export const Images: Story = {
  render: args => (
    <>
      <Box>
        <Title size="6">Off (the default)</Title>
        <Markdown
          {...args}
          content="![A fjord between steep hills](/img/sample-fjord-16by9.jpg)"
          allowUrl={sameSite}
        />
      </Box>
      <Box>
        <Title size="6">On, with allowUrl</Title>
        <Markdown
          {...args}
          content="![A fjord between steep hills](/img/sample-fjord-16by9.jpg)"
          showImages
          allowUrl={sameSite}
        />
      </Box>
    </>
  ),
};

/** Code blocks render in CodeBlock, with a highlighter and its props. */
export const CodeBlocks: Story = {
  args: {
    content:
      'Install it, then import it:\n\n```bash\n# add the package\npnpm add @allxsmith/bestax-ai\n```\n\n```tsx\nimport { Markdown } from "@allxsmith/bestax-ai";\nconst reply = "Hello";\n```',
    highlighter: tokenize,
    codeBlockProps: { showLineNumbers: true },
  },
};

const LONG_CODE_REPLY = `Here's a store for a todo list, with an undo:

\`\`\`ts
type Todo = { id: number; text: string; done: boolean };

type Action =
  | { type: 'add'; text: string }
  | { type: 'toggle'; id: number }
  | { type: 'remove'; id: number }
  | { type: 'undo' };

interface State {
  todos: Todo[];
  history: Todo[][];
  nextId: number;
}

export function reducer(state: State, action: Action): State {
  if (action.type === 'undo') {
    const previous = state.history.at(-1);
    if (!previous) return state;
    return { ...state, todos: previous, history: state.history.slice(0, -1) };
  }
  const history = [...state.history, state.todos];
  switch (action.type) {
    case 'add':
      return {
        todos: [...state.todos, { id: state.nextId, text: action.text, done: false }],
        history,
        nextId: state.nextId + 1,
      };
    case 'toggle':
      return {
        ...state,
        history,
        todos: state.todos.map(todo =>
          todo.id === action.id ? { ...todo, done: !todo.done } : todo
        ),
      };
    case 'remove':
      return {
        ...state,
        history,
        todos: state.todos.filter(todo => todo.id !== action.id),
      };
  }
}
\`\`\`

Dispatch \`undo\` to step back through the changes.`;

/**
 * Long code collapses under its own Show more button with `isCollapsible` in
 * `codeBlockProps`, the block still streaming in too. Its code fills the
 * height and the rest arrives below the cut, so the code in view stays put
 * and focus stays where it is.
 */
export const LongCode: Story = {
  args: {
    highlighter: tokenize,
    codeBlockProps: { maxHeight: '12rem', isCollapsible: true },
  },
  render: function LongCodeStory(args) {
    const stream = useScriptedStream(LONG_CODE_REPLY, 30);
    return (
      <>
        <Buttons mb="4">
          <Button size="small" onClick={stream.toggle}>
            {stream.playing ? 'Pause' : 'Play'}
          </Button>
          <Button size="small" onClick={stream.step}>
            Step
          </Button>
          <Button size="small" onClick={stream.restart}>
            Restart
          </Button>
        </Buttons>
        <Markdown
          {...args}
          content={stream.content}
          isStreaming={stream.isStreaming}
          showCaret
        />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Restart' }));
    const step = canvas.getByRole('button', { name: 'Step' });
    const reply = canvasElement.querySelector<HTMLElement>('.content')!;
    let top: number | undefined;
    for (let index = 0; index < LONG_CODE_REPLY.length / 30; index++) {
      await userEvent.click(step);
      const block = reply.querySelector<HTMLElement>('.code-block');
      if (!block) continue;
      const code = block.querySelector('pre')!;
      // Collapsed from its first line, it never grows past the height, never
      // scrolls, and never moves, and focus stays on the button pressed.
      await expect(block).toHaveClass('is-collapsed');
      await expect(code.getBoundingClientRect().height).toBeLessThanOrEqual(
        parseFloat(getComputedStyle(code).maxHeight) + 0.5
      );
      await expect(code.scrollTop).toBe(0);
      if (top === undefined) {
        // The text above the block is whole by now: once its font has
        // loaded, nothing above should move it.
        await document.fonts.ready;
        top = block.getBoundingClientRect().top;
      }
      await expect(block.getBoundingClientRect().top).toBe(top);
      await expect(step).toHaveFocus();
    }
    await expect(reply).not.toHaveAttribute('aria-busy');
    const block = reply.querySelector<HTMLElement>('.code-block')!;
    const toggle = await within(block).findByRole('button', {
      name: 'Show more',
    });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(block).not.toHaveClass('is-collapsed');
  },
};

const components: MarkdownComponents = {
  a: ({ isPending: _isPending, children, ...props }) => (
    <a {...props} className="has-text-weight-semibold">
      {children}
    </a>
  ),
};

/** `components` renders elements with your own: here, bolder links. */
export const CustomComponents: Story = {
  args: {
    content:
      'See the [docs](https://bestax.io) and the [source](https://github.com/allxsmith/bestax).',
    components,
  },
};

/** A long reply, which streams at the cost of its last block per chunk. */
export const LongReply: Story = {
  args: {
    content: Array.from({ length: 8 }, () => REPLY).join('\n---\n\n'),
  },
};
