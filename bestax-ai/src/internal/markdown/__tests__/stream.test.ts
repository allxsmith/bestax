/**
 * Streaming: what shows while a reply is half-written, that a streamed reply
 * ends exactly as a one-shot parse of it does, and that each chunk costs
 * about its last block.
 */
import { toHtml } from '../../../../conformance/html';
import type { MdBlock, MdInline } from '../ast';
import { parseCounter } from '../counters';
import { MarkdownStream } from '../stream';

const oneShot = (markdown: string) =>
  toHtml(new MarkdownStream().update(markdown, false));

/** The HTML while `markdown` is all that has arrived of a stream. */
const partial = (markdown: string) =>
  toHtml(new MarkdownStream().update(markdown, true));

/** A reply with every construct, written the way a model writes one. */
export const REPLY = `# Setting up the project

Here's how to get **started** with the _new_ setup, step by step. It takes
about ~~ten~~ five minutes, and the [install guide](https://example.com/install "Install") has more.

## Steps

1. Install the package:

   \`\`\`bash
   pnpm add @allxsmith/bestax-ai
   \`\`\`

2. Import the component and render a reply.
3. Check the result against the table below.

- [x] Read the docs
- [ ] Try the stories

> **Note:** streaming works with any endpoint
> that sends text as it's written.

| Option | Default | What it does |
| :--- | :---: | ---: |
| \`isStreaming\` | false | Holds half-written markup |
| \`showImages\` | false | Loads images |

Mail me@example.com or see www.example.org for more, and the
spec at https://spec.commonmark.org/0.31.2/ explains the rest.

![The diagram](https://example.com/diagram.png)

---

That's it: *done*.
`;

/** Every inline node in the blocks, wherever it sits. */
function inlinesOf(blocks: MdBlock[]): MdInline[] {
  const out: MdInline[] = [];
  const walkInline = (nodes: MdInline[]) => {
    for (const node of nodes) {
      out.push(node);
      if ('children' in node) walkInline(node.children);
    }
  };
  const walk = (list: MdBlock[]) => {
    for (const block of list) {
      if (block.type === 'paragraph' || block.type === 'heading') {
        walkInline(block.children);
      } else if (block.type === 'blockquote') {
        walk(block.children);
      } else if (block.type === 'list') {
        for (const item of block.children) walk(item.children);
      } else if (block.type === 'table') {
        block.head.forEach(walkInline);
        block.rows.forEach(row => row.cells.forEach(walkInline));
      }
    }
  };
  walk(blocks);
  return out;
}

describe('half-written markup while streaming', () => {
  it('draws emphasis that has opened to the end', () => {
    expect(partial('Some **bold')).toBe('<p>Some <strong>bold</strong></p>\n');
    expect(partial('Some *it')).toBe('<p>Some <em>it</em></p>\n');
    expect(partial('Some ~~gone')).toBe('<p>Some <del>gone</del></p>\n');
    expect(partial('**bold *both')).toBe(
      '<p><strong>bold <em>both</em></strong></p>\n'
    );
    expect(partial('***all')).toBe('<p><em><strong>all</strong></em></p>\n');
  });

  it("doesn't draw a marker that can't open as emphasis", () => {
    expect(partial('2 * 3')).toBe('<p>2 * 3</p>\n');
  });

  it('holds back a trailing run of markers, a backslash or a reference', () => {
    expect(partial('Some **')).toBe('<p>Some</p>\n');
    expect(partial('Some `')).toBe('<p>Some</p>\n');
    expect(partial('Some ~~')).toBe('<p>Some</p>\n');
    expect(partial('Some \\')).toBe('<p>Some</p>\n');
    expect(partial('Tom &amp')).toBe('<p>Tom</p>\n');
  });

  it('shows nothing for a new paragraph that so far holds only held-back markers', () => {
    for (const marker of ['[', '![', '_', '&', '`', '**']) {
      expect(partial(`Intro\n\n${marker}`)).toBe('<p>Intro</p>\n');
    }
  });

  it('draws a code span that has opened as code to the end', () => {
    expect(partial('Run `pnpm ins')).toBe('<p>Run <code>pnpm ins</code></p>\n');
  });

  it('shows a link as its text until its address has arrived', () => {
    expect(partial('See [the guide')).toBe('<p>See the guide</p>\n');
    expect(partial('See [the guide]')).toBe('<p>See the guide</p>\n');
    expect(partial('See [the guide](https://exa')).toBe(
      '<p>See the guide</p>\n'
    );
    expect(partial('See [the guide](<https://exa')).toBe(
      '<p>See the guide</p>\n'
    );
    expect(partial('See [the guide][gu')).toBe('<p>See the guide</p>\n');
    expect(partial('See [the guide](https://example.com)')).toBe(
      '<p>See <a href="https://example.com">the guide</a></p>\n'
    );
  });

  it('drops the emphasis inside an image that is still arriving', () => {
    expect(partial('Look: ![an *odd* diag')).toBe('<p>Look:</p>\n');
  });

  it('holds back the last line of a paragraph with a pipe, which may be a header', () => {
    expect(partial('Prices are\nlow | high\n')).toBe('<p>Prices are</p>\n');
  });

  it('shows nothing of an image until its `)` has arrived', () => {
    expect(partial('Look: ![a diagram](https://example.com/d')).toBe(
      '<p>Look:</p>\n'
    );
    expect(partial('Look: ![a diagr')).toBe('<p>Look:</p>\n');
    expect(partial('Look: ![a diagram](https://example.com/d.png)')).toBe(
      '<p>Look: <img src="https://example.com/d.png" alt="a diagram" /></p>\n'
    );
  });

  it('leaves a bare URL as text while it may still be growing', () => {
    expect(partial('Go to https://example.com/pa')).toBe(
      '<p>Go to https://example.com/pa</p>\n'
    );
    expect(partial('Go to https://example.com/path now')).toBe(
      '<p>Go to <a href="https://example.com/path">https://example.com/path</a> now</p>\n'
    );
    expect(partial('Ask *me@example.co')).toBe(
      '<p>Ask <em>me@example.co</em></p>\n'
    );
  });

  it('holds back a line of block markers until it says what it starts', () => {
    for (const line of [
      '#',
      '##',
      '-',
      '- ',
      '1.',
      '12',
      '>',
      '> ',
      '***',
      '---',
    ]) {
      expect(partial(`Intro\n\n${line}`)).toBe('<p>Intro</p>\n');
    }
    expect(partial('Intro\n===')).toBe('<p>Intro</p>\n');
    expect(partial('Intro\n\n# Head')).toBe('<p>Intro</p>\n<h1>Head</h1>\n');
    expect(partial('Intro\n\n- item')).toBe(
      '<p>Intro</p>\n<ul>\n<li>item</li>\n</ul>\n'
    );
  });

  it('holds back an HTML block start until its line ends', () => {
    expect(partial('Intro\n<div')).toBe('<p>Intro</p>\n');
  });

  it("holds back a table's header until its delimiter row, and a row until its line ends", () => {
    expect(partial('Prices\n| a | b |')).toBe('<p>Prices</p>\n');
    expect(partial('| a | b |\n')).toBe('');
    expect(partial('| a | b |\n| -- | -')).toBe('');
    expect(partial('| a | b |\n| - | - |\n| 1 | 2')).toBe(
      '<table>\n<thead>\n<tr>\n<th>a</th>\n<th>b</th>\n</tr>\n</thead>\n</table>\n'
    );
    expect(partial('| a | b |\n| - | - |\n| 1 | 2 |\n')).toContain(
      '<td>1</td>'
    );
  });

  it("holds back a fence's opening line, then streams the code", () => {
    expect(partial('Code:\n\n```t')).toBe('<p>Code:</p>\n');
    expect(partial('Code:\n\n```ts\nconst a')).toBe(
      '<p>Code:</p>\n<pre><code class="language-ts">const a\n</code></pre>\n'
    );
    expect(partial('```ts\nconst a = 1;\n``')).toBe(
      '<pre><code class="language-ts">const a = 1;\n</code></pre>\n'
    );
  });

  it('marks a fence that is still open, and only while streaming', () => {
    const [open] = new MarkdownStream().update('```js\nlet a', true);
    expect(open).toMatchObject({ type: 'code', open: true, pending: true });
    const [closed] = new MarkdownStream().update('```js\nlet a\n```\n', true);
    expect(closed).toMatchObject({ type: 'code', open: false });
    const [ended] = new MarkdownStream().update('```js\nlet a', false);
    expect(ended).toMatchObject({ type: 'code', open: false, pending: false });
  });

  it('marks the blocks still arriving as pending', () => {
    const blocks = new MarkdownStream().update('Done.\n\n- one\n- tw', true);
    expect(blocks.map(block => block.pending)).toEqual([false, true]);
    const list = blocks[1] as Extract<MdBlock, { type: 'list' }>;
    expect(list.children.map(item => item.pending)).toEqual([false, true]);
  });

  it('waits for a definition at the end until its paragraph closes', () => {
    const stream = new MarkdownStream();
    expect(
      toHtml(stream.update('See [docs].\n\n[docs]: https://exa', true))
    ).toBe('<p>See [docs].</p>\n');
    expect(
      toHtml(
        stream.update('See [docs].\n\n[docs]: https://example.com\n\n', true)
      )
    ).toBe('<p>See <a href="https://example.com">docs</a>.</p>\n');
  });

  it('uses a definition followed by more text while the paragraph is still open', () => {
    expect(partial('[a]\n\n[a]: /x\nmore')).toBe(
      '<p><a href="/x">a</a></p>\n<p>more</p>\n'
    );
  });
});

describe('a streamed reply', () => {
  const finalHtml = oneShot(REPLY);
  const final = new MarkdownStream().update(REPLY, false);
  const finalUrls = new Set(
    inlinesOf(final)
      .filter(node => node.type === 'link' || node.type === 'image')
      .map(node => (node as { url: string }).url)
  );

  it.each([1, 2, 5, 13, 40])(
    'shows no stray markers or partial addresses, chunked by %i',
    size => {
      const stream = new MarkdownStream();
      for (let end = size; end < REPLY.length + size; end += size) {
        const blocks = stream.update(REPLY.slice(0, end), true);
        for (const node of inlinesOf(blocks)) {
          if (node.type === 'text') {
            expect(node.value).not.toMatch(/\*\*|`|\[|\||---/);
          }
          if (node.type === 'link' || node.type === 'image') {
            expect(finalUrls).toContain(node.url);
          }
        }
      }
      expect(toHtml(stream.update(REPLY, false))).toBe(finalHtml);
    }
  );

  it('ends as a one-shot parse does, from every split of every prefix', () => {
    for (let cut = 0; cut <= REPLY.length; cut++) {
      const stream = new MarkdownStream();
      stream.update(REPLY.slice(0, cut), true);
      expect(toHtml(stream.update(REPLY, false))).toBe(finalHtml);
    }
  });

  it('ends as a one-shot parse does at random chunk sizes', () => {
    // A small seeded generator, so a failure reproduces: a linear congruential generator with
    // the multiplier and increment of the sample rand() in POSIX and the C standard,
    // https://man7.org/linux/man-pages/man3/rand.3.html
    let seed = 2477;
    const next = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    for (let round = 0; round < 25; round++) {
      const stream = new MarkdownStream();
      let end = 0;
      while (end < REPLY.length) {
        end += 1 + Math.floor(next() * 30);
        stream.update(REPLY.slice(0, end), true);
      }
      expect(toHtml(stream.update(REPLY, false))).toBe(finalHtml);
    }
  });

  it('keeps the objects of finished blocks from chunk to chunk', () => {
    const stream = new MarkdownStream();
    const first = stream.update('# Title\n\nFirst paragraph.\n\nSecond', true);
    const second = stream.update(
      '# Title\n\nFirst paragraph.\n\nSecond one',
      true
    );
    expect(second[0]).toBe(first[0]);
    expect(second[1]).toBe(first[1]);
    expect(second[2]).not.toBe(first[2]);
  });

  it('keeps finished items, quote children and rows inside the last block', () => {
    const stream = new MarkdownStream();
    const list = (blocks: MdBlock[]) =>
      blocks[0] as Extract<MdBlock, { type: 'list' }>;
    const a = list(stream.update('- one\n- two\n- thr', true));
    const b = list(stream.update('- one\n- two\n- three', true));
    expect(b.children[0]).toBe(a.children[0]);
    expect(b.children[1]).toBe(a.children[1]);

    const quote = (blocks: MdBlock[]) =>
      blocks[0] as Extract<MdBlock, { type: 'blockquote' }>;
    const q = new MarkdownStream();
    const q1 = quote(q.update('> first\n>\n> sec', true));
    const q2 = quote(q.update('> first\n>\n> second', true));
    expect(q2.children[0]).toBe(q1.children[0]);

    const table = (blocks: MdBlock[]) =>
      blocks[0] as Extract<MdBlock, { type: 'table' }>;
    const t = new MarkdownStream();
    const t1 = table(t.update('| a |\n| - |\n| 1 |\n| 2 |\n', true));
    const t2 = table(t.update('| a |\n| - |\n| 1 |\n| 2 |\n| 3 |\n', true));
    expect(t2.rows[0]).toBe(t1.rows[0]);
    expect(t2.rows[1]).toBe(t1.rows[1]);
  });

  it('reads again the kept blocks that wanted a definition that arrives later', () => {
    const stream = new MarkdownStream();
    const before = stream.update('Use [the API].\n\nOther text.\n\nMore', true);
    expect(toHtml(before)).not.toContain('href');
    const after = stream.update(
      'Use [the API].\n\nOther text.\n\nMore\n\n[the api]: https://example.com/api\n\n',
      true
    );
    expect(toHtml(after)).toContain(
      '<a href="https://example.com/api">the API</a>'
    );
    // The block that didn't look the label up keeps its object.
    expect(after[1]).toBe(before[1]);
  });

  it('starts over when the content is replaced rather than extended', () => {
    const stream = new MarkdownStream();
    stream.update('# One\n\nfirst', true);
    expect(toHtml(stream.update('Different\n', true))).toBe(
      '<p>Different</p>\n'
    );
  });

  it('returns the same blocks for the same content and state', () => {
    const stream = new MarkdownStream();
    const blocks = stream.update('text', true);
    expect(stream.update('text', true)).toBe(blocks);
  });
});

describe('the cost of a chunk', () => {
  /** A long reply: the fixture again and again. */
  const LONG = Array.from({ length: 40 }, () => REPLY).join('\n');

  it('reads only the last block and the chunk each time', () => {
    const largest = Math.max(
      ...new MarkdownStream()
        .update(LONG, false)
        .map(block => block.source.split('\n').length)
    );
    const stream = new MarkdownStream();
    let most = 0;
    for (let end = 20; end < LONG.length; end += 20) {
      const before = parseCounter.lines;
      stream.update(LONG.slice(0, end), true);
      most = Math.max(most, parseCounter.lines - before);
    }
    // At most the largest block, the blank line and the chunk's lines after
    // it, and the same again when an unfinished line is held back: never the
    // reply so far.
    expect(most).toBeLessThanOrEqual(2 * (largest + 3));
    expect(most).toBeLessThan(LONG.split('\n').length / 20);
  });

  it('does a small share of the work a full parse of every chunk would', () => {
    const chunks: string[] = [];
    for (let end = 20; end < LONG.length; end += 20)
      chunks.push(LONG.slice(0, end));
    chunks.push(LONG);
    // Counted rather than timed, so a busy machine gives the same answer.
    const work = (run: () => void) => {
      const before = parseCounter.steps;
      run();
      return parseCounter.steps - before;
    };
    const incremental = work(() => {
      const stream = new MarkdownStream();
      for (const chunk of chunks) stream.update(chunk, true);
    });
    const naive = work(() => {
      for (const chunk of chunks) new MarkdownStream().update(chunk, true);
    });
    expect(incremental / naive).toBeLessThan(0.1);
  });
});

describe('a table split from a paragraph', () => {
  it.each([
    ['an indented header line', 'foo\n    a | b\n|-|-|\nx | y\n'],
    ['a header line that starts like a list', 'foo\n2) a | b\n|-|-|\nx | y\n'],
    ['a quoted table, then an indented line', '> quote\n> |-|\n    a | b\n'],
  ])('streams %s to the one-shot result', (_, markdown) => {
    const final = oneShot(markdown);
    expect(final).toContain('<table>');
    for (let size = 1; size <= markdown.length; size++) {
      const stream = new MarkdownStream();
      for (let end = size; end < markdown.length; end += size) {
        stream.update(markdown.slice(0, end), true);
      }
      expect(toHtml(stream.update(markdown, false))).toBe(final);
    }
  });
});

describe('what a stream keeps', () => {
  it("doesn't keep an inline parse for each chunk of the text still arriving", () => {
    const stream = new MarkdownStream();
    const words = 'word '.repeat(400);
    for (let end = 1; end <= words.length; end++) {
      stream.update(words.slice(0, end), true);
    }
    const cache = (stream as unknown as { cache: Map<string, unknown> }).cache;
    expect(cache.size).toBeLessThan(5);
  });

  it('reads a kept block again when its definition changes but not their count', () => {
    const start = 'See [a].\n\nNext.\n\n[a]: /u\n';
    const stream = new MarkdownStream();
    stream.update(`${start}'ti`, true);
    const later = `${start}'title'\nAfter.`;
    expect(toHtml(stream.update(later, true))).toContain(
      '<a href="/u" title="title">a</a>'
    );
    expect(toHtml(stream.update(later, false))).toBe(oneShot(later));
  });
});

describe('random replies', () => {
  const LINES = [
    'foo',
    'bar baz',
    '    a | b',
    '2) a | b',
    '|-|-|',
    'x | y',
    '| a | b |',
    '| :- | -: |',
    '- item',
    '* star',
    '+ plus',
    '1. one',
    '2) two',
    '10. ten',
    '> quote',
    '>',
    '> > deep',
    '',
    '',
    '```js',
    '```',
    '~~~',
    '    code',
    '# head',
    '## h2 ##',
    'Title',
    '===',
    '---',
    '***',
    '- [ ] task',
    '- [x] done',
    '[a]: /url',
    "[a]: /url 'title'",
    "'title'",
    '[a]',
    '[a][]',
    '[b][a]',
    '[foo][bar',
    '**bold',
    'bold**',
    '*em* and _em_',
    '`code`',
    '``',
    '<div>',
    '</div>',
    '<!-- c',
    '-->',
    'https://example.com/x)',
    'www.example.com.',
    'me@example.com',
    '\\',
    '&amp; &co',
    '  indented',
    '\tTab',
    '1. [x] nested',
    '   - deep',
    '[link](https://exa',
    'mple.com)',
    '![img](https://example.com/i.png)',
    'a  ',
    '~~del~~',
    'x <b>y</b>',
  ];

  it('stream to their one-shot result at random chunk sizes', () => {
    // A linear congruential generator with the multiplier and increment of the sample rand() in
    // POSIX and the C standard: https://man7.org/linux/man-pages/man3/rand.3.html
    let seed = 4242;
    const next = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    for (let round = 0; round < 400; round++) {
      const count = 1 + Math.floor(next() * 8);
      const lines = Array.from(
        { length: count },
        () => LINES[Math.floor(next() * LINES.length)]!
      );
      const markdown = lines.join('\n') + (next() < 0.5 ? '\n' : '');
      const stream = new MarkdownStream();
      let end = 0;
      while (end < markdown.length) {
        end += 1 + Math.floor(next() * 6);
        stream.update(markdown.slice(0, end), true);
      }
      expect(toHtml(stream.update(markdown, false)), markdown).toBe(
        oneShot(markdown)
      );
    }
  });
});
