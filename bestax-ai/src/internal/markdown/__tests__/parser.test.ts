/**
 * The parser, one construct at a time, through the reference-shaped HTML the
 * conformance check writes. These cases are written for bestax; the
 * CommonMark spec's own examples run in `test:conformance`.
 */
import { toHtml } from '../../../../conformance/html';
import { MarkdownStream } from '../stream';
import {
  BlockParser,
  MAX_FILLED_CELLS,
  splitRow,
  takeDefinitions,
} from '../blocks';
import { holdBack, parseInlines, plainText } from '../inlines';
import { decodeEntity, ENTITY, encodeUrl, normalizeLabel } from '../syntax';

const html = (markdown: string) =>
  toHtml(new MarkdownStream().update(markdown, false));

describe('blocks', () => {
  it('reads paragraphs, split by blank lines, with soft breaks inside', () => {
    expect(html('One line\nand the next\n\nA second  \nhard break')).toBe(
      '<p>One line\nand the next</p>\n<p>A second<br />\nhard break</p>\n'
    );
  });

  it('reads ATX headings at each level, with their closing hashes dropped', () => {
    expect(html('# Plan ##\n###### Six\n####### Seven')).toBe(
      '<h1>Plan</h1>\n<h6>Six</h6>\n<p>####### Seven</p>\n'
    );
    expect(html('#hashtag\n# \\#escaped')).toBe(
      '<p>#hashtag</p>\n<h1>#escaped</h1>\n'
    );
  });

  it('reads setext headings, and a rule under nothing but definitions', () => {
    expect(html('Results\n=======\n\nNotes\n---')).toBe(
      '<h1>Results</h1>\n<h2>Notes</h2>\n'
    );
    expect(html('[a]: /x\n---')).toBe('<hr />\n');
    expect(html('[a]: /x\n===')).toBe('<p>===</p>\n');
  });

  it('reads thematic breaks in each marker, spaced or not', () => {
    expect(html('***\n- - -\n_____')).toBe('<hr />\n<hr />\n<hr />\n');
  });

  it('reads fenced code with its language and keeps it verbatim', () => {
    expect(html('```ts title="a.ts"\nconst a = 1 < 2;\n```')).toBe(
      '<pre><code class="language-ts">const a = 1 &lt; 2;\n</code></pre>\n'
    );
    expect(html('~~~\n**not bold**\n~~~~')).toBe(
      '<pre><code>**not bold**\n</code></pre>\n'
    );
  });

  it('runs an unclosed fence to the end, as the spec reads one', () => {
    expect(html('```py\nprint(1)\n\nprint(2)')).toBe(
      '<pre><code class="language-py">print(1)\n\nprint(2)\n</code></pre>\n'
    );
  });

  it('takes the indentation of a fence off its lines, up to its own', () => {
    expect(html('  ```\n    two\n  one\nnone\n  ```')).toBe(
      '<pre><code>  two\none\nnone\n</code></pre>\n'
    );
  });

  it('reads indented code, without its trailing blank lines', () => {
    expect(html('    a = 1\n\n    b = 2\n\n\nafter')).toBe(
      '<pre><code>a = 1\n\nb = 2\n</code></pre>\n<p>after</p>\n'
    );
  });

  it("doesn't let indented code break into a paragraph", () => {
    expect(html('text\n    more')).toBe('<p>text\nmore</p>\n');
  });

  it('reads block quotes, nested and lazily continued', () => {
    expect(html('> quoted\nlazy line\n> > inner')).toBe(
      '<blockquote>\n<p>quoted\nlazy line</p>\n<blockquote>\n<p>inner</p>\n</blockquote>\n</blockquote>\n'
    );
  });

  it('reads tight and loose lists, and where an ordered one starts', () => {
    expect(html('- one\n- two')).toBe(
      '<ul>\n<li>one</li>\n<li>two</li>\n</ul>\n'
    );
    expect(html('3. three\n\n4. four')).toBe(
      '<ol start="3">\n<li>\n<p>three</p>\n</li>\n<li>\n<p>four</p>\n</li>\n</ol>\n'
    );
  });

  it('starts a new list when the marker changes', () => {
    expect(html('- a\n+ b\n1. c\n1) d')).toBe(
      '<ul>\n<li>a</li>\n</ul>\n<ul>\n<li>b</li>\n</ul>\n<ol>\n<li>c</li>\n</ol>\n<ol>\n<li>d</li>\n</ol>\n'
    );
  });

  it('nests lists by the indentation of their content', () => {
    expect(html('1. outer\n   - inner\n     still inner\n2. next')).toBe(
      '<ol>\n<li>outer\n<ul>\n<li>inner\nstill inner</li>\n</ul>\n</li>\n<li>next</li>\n</ol>\n'
    );
  });

  it('only lets a list break into a paragraph with text, starting at 1', () => {
    expect(html('Count:\n2. two')).toBe('<p>Count:\n2. two</p>\n');
    expect(html('Count:\n*\nmore')).toBe('<p>Count:\n*\nmore</p>\n');
    expect(html('Count:\n1. one')).toBe(
      '<p>Count:</p>\n<ol>\n<li>one</li>\n</ol>\n'
    );
  });

  it('lets an item begin with one blank line, not two', () => {
    expect(html('-\n  later')).toBe('<ul>\n<li>later</li>\n</ul>\n');
    expect(html('-\n\n  later')).toBe('<ul>\n<li></li>\n</ul>\n<p>later</p>\n');
  });

  it('counts a definitions-only paragraph as a block for looseness', () => {
    expect(html('- a\n\n  [x]: /u\n- b')).toBe(
      '<ul>\n<li>\n<p>a</p>\n</li>\n<li>\n<p>b</p>\n</li>\n</ul>\n'
    );
  });

  it('reads tabs as indentation to the next stop of four', () => {
    expect(html('-\tone\n\n\tcontinued')).toBe(
      '<ul>\n<li>\n<p>one</p>\n<p>continued</p>\n</li>\n</ul>\n'
    );
    expect(html('>\t\tcode')).toBe(
      '<blockquote>\n<pre><code>  code\n</code></pre>\n</blockquote>\n'
    );
  });

  it('reads HTML blocks, which end at a blank line or their own closer', () => {
    expect(html('<div>\n*still html*\n</div>\n\n*md*')).toBe(
      '<div>\n*still html*\n</div>\n<p><em>md</em></p>\n'
    );
    expect(html('<!-- note\n\nstill -->\nafter')).toBe(
      '<!-- note\n\nstill -->\n<p>after</p>\n'
    );
    expect(html('<?php echo 1; ?>\n<!DOCTYPE html>\n<![CDATA[x]]>')).toBe(
      '<?php echo 1; ?>\n<!DOCTYPE html>\n<![CDATA[x]]>\n'
    );
    expect(html('<script>\nlet a;\n</script>\nafter')).toBe(
      '<script>\nlet a;\n</script>\n<p>after</p>\n'
    );
  });

  describe('where each kind of HTML block starts and ends', () => {
    it('starts a raw-text block at its tag in any case, and only with a space, a tab, `>` or nothing after', () => {
      expect(html('<SCRIPT>\n\n*x*\n</script>\n*y*')).toBe(
        '<SCRIPT>\n\n*x*\n</script>\n<p><em>y</em></p>\n'
      );
      expect(html('<Pre\tclass="a">\n\n</PRE>')).toBe(
        '<Pre\tclass="a">\n\n</PRE>\n'
      );
      expect(html('<textarea\n\n</TextArea>')).toBe(
        '<textarea\n\n</TextArea>\n'
      );
      // `<scripts>` is a lone tag of the seventh kind, which a blank line ends.
      expect(html('<scripts>\n\n*x*')).toBe('<scripts>\n<p><em>x</em></p>\n');
    });

    it('ends a raw-text block only at an end tag written whole', () => {
      expect(html('<style>\na\n</style >\n\nb')).toBe(
        '<style>\na\n</style >\n\nb\n'
      );
      expect(html('<style>\na</STYLE>\nb')).toBe(
        '<style>\na</STYLE>\n<p>b</p>\n'
      );
    });

    it('ends a comment at `-->`, not at `--!>`', () => {
      expect(html('<!-- a --!>\nb\n-->\nc')).toBe(
        '<!-- a --!>\nb\n-->\n<p>c</p>\n'
      );
    });

    it('ends a processing instruction at `?>`, a declaration at `>` and CDATA at `]]>`', () => {
      expect(html('<?x\n>\n?>\na')).toBe('<?x\n>\n?>\n<p>a</p>\n');
      expect(html('<!DOCTYPE\nhtml>\na')).toBe('<!DOCTYPE\nhtml>\n<p>a</p>\n');
      expect(html('<![CDATA[\n]]\n]]>\na')).toBe(
        '<![CDATA[\n]]\n]]>\n<p>a</p>\n'
      );
    });

    it('starts a declaration only with a letter after `<!`', () => {
      expect(html('<!1 not one>')).toBe('<p>&lt;!1 not one&gt;</p>\n');
    });
  });

  it("doesn't let a lone tag break into a paragraph", () => {
    expect(html('text\n<custom-tag>')).toBe('<p>text\n<custom-tag></p>\n');
    expect(html('<custom-tag>\ntext')).toBe('<custom-tag>\ntext\n');
  });

  it('replaces NUL with the replacement character', () => {
    expect(html('a\0b')).toBe('<p>a�b</p>\n');
  });

  it('reads carriage returns as line endings', () => {
    expect(html('# A\r\nb\rc')).toBe('<h1>A</h1>\n<p>b\nc</p>\n');
  });
});

describe('GFM tables', () => {
  it('reads a header, alignments and body rows, padding and cutting cells', () => {
    expect(
      html(
        '| Name | Qty | Note |\n|:--|--:|:-:|\n| a | 1 |\n| b | 2 | x | extra'
      )
    ).toBe(
      '<table>\n<thead>\n<tr>\n<th align="left">Name</th>\n<th align="right">Qty</th>\n<th align="center">Note</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td align="left">a</td>\n<td align="right">1</td>\n<td align="center"></td>\n</tr>\n<tr>\n<td align="left">b</td>\n<td align="right">2</td>\n<td align="center">x</td>\n</tr>\n</tbody>\n</table>\n'
    );
  });

  it('keeps an escaped pipe in a cell, inside code too', () => {
    expect(html('| op |\n| --- |\n| `a \\| b` |')).toBe(
      '<table>\n<thead>\n<tr>\n<th>op</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td><code>a | b</code></td>\n</tr>\n</tbody>\n</table>\n'
    );
  });

  it('needs as many delimiter cells as header cells', () => {
    expect(html('| a | b |\n| --- |')).toBe('<p>| a | b |\n| --- |</p>\n');
  });

  it('breaks out of a paragraph, keeping the lines before it', () => {
    expect(html('Prices:\na | b\n- | -\n1 | 2\n\nafter')).toBe(
      '<p>Prices:</p>\n<table>\n<thead>\n<tr>\n<th>a</th>\n<th>b</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>1</td>\n<td>2</td>\n</tr>\n</tbody>\n</table>\n<p>after</p>\n'
    );
  });

  it('lets indented code and any list follow a table, as only a paragraph holds them off', () => {
    expect(html('| a |\n| - |\n    code')).toBe(
      '<table>\n<thead>\n<tr>\n<th>a</th>\n</tr>\n</thead>\n</table>\n<pre><code>code\n</code></pre>\n'
    );
    expect(html('| a |\n| - |\n2) two')).toBe(
      '<table>\n<thead>\n<tr>\n<th>a</th>\n</tr>\n</thead>\n</table>\n<ol start="2">\n<li>two</li>\n</ol>\n'
    );
  });

  it('ends at another block, and leaves out an empty body', () => {
    expect(html('| a |\n| - |\n> quote')).toBe(
      '<table>\n<thead>\n<tr>\n<th>a</th>\n</tr>\n</thead>\n</table>\n<blockquote>\n<p>quote</p>\n</blockquote>\n'
    );
  });

  it('ends a table once its short rows have been filled out with too many empty cells', () => {
    const header = '|a'.repeat(6000) + '|\n' + '|-'.repeat(6000) + '|\n';
    const [table, after] = new MarkdownStream().update(
      header + 'x\ny\nz\n',
      false
    );
    // One row fills out 5,999 cells, and a second would pass the budget.
    expect(table).toMatchObject({ type: 'table' });
    expect((table as { rows: unknown[] }).rows).toHaveLength(1);
    expect(after).toMatchObject({ type: 'paragraph' });
    expect(MAX_FILLED_CELLS).toBe(10000);
  });

  it('fills out the short rows of an ordinary table', () => {
    const rows = '| 1 |\n'.repeat(500);
    const [table] = new MarkdownStream().update(
      '| a | b | c |\n| - | - | - |\n' + rows,
      false
    );
    expect((table as { rows: unknown[] }).rows).toHaveLength(500);
  });

  it('splits rows at unescaped pipes only', () => {
    expect(splitRow('| a \\| b | c\\\\|')).toEqual(['a | b', 'c\\\\']);
  });
});

describe('GFM task lists', () => {
  it('reads checked and unchecked items, and leaves a bare box as text', () => {
    expect(html('- [ ] todo\n- [x] done\n- [X] also\n- [ ]')).toBe(
      '<ul>\n<li><input type="checkbox" disabled="" /> todo</li>\n<li><input type="checkbox" disabled="" checked="" /> done</li>\n<li><input type="checkbox" disabled="" checked="" /> also</li>\n<li>[ ]</li>\n</ul>\n'
    );
  });
});

describe('inlines', () => {
  const inline = (text: string) =>
    toHtml(new MarkdownStream().update(text, false)).replace(
      /^<p>|<\/p>\n$/g,
      ''
    );

  it('reads emphasis and strong emphasis, with either marker', () => {
    expect(inline('*a* _b_ **c** __d__ ***e***')).toBe(
      '<em>a</em> <em>b</em> <strong>c</strong> <strong>d</strong> <em><strong>e</strong></em>'
    );
  });

  it("doesn't open emphasis with an underscore inside a word", () => {
    expect(inline('snake_case_name and *in*side')).toBe(
      'snake_case_name and <em>in</em>side'
    );
  });

  it('keeps the rule of three for runs that can open and close', () => {
    expect(inline('*a**b*')).toBe('<em>a**b</em>');
  });

  it('reads strikethrough with one or two tildes, not three', () => {
    expect(inline('~~gone~~ ~also~ ~~~kept~~~')).toBe(
      '<del>gone</del> <del>also</del> ~~~kept~~~'
    );
  });

  it('reads code spans, trimming one space when both ends have one', () => {
    expect(inline('`` a `b` `` and ` ` and `x\ny`')).toBe(
      '<code>a `b`</code> and <code> </code> and <code>x y</code>'
    );
    expect(inline('`unclosed')).toBe('`unclosed');
  });

  it('reads backslash escapes and keeps other backslashes', () => {
    expect(inline('\\*not\\* \\a \\\\')).toBe('*not* \\a \\');
  });

  it('decodes character references it knows, and keeps the rest as written', () => {
    expect(inline('&copy; &#169; &#xA9; &mdash; &Dcaron; &#0; &bogus')).toBe(
      '© © © — &amp;Dcaron; � &amp;bogus'
    );
    expect(decodeEntity(ENTITY.exec('&#xD800;')!)).toBe('�');
    expect(decodeEntity(ENTITY.exec('&sigmaf;')!)).toBe('ς');
    expect(decodeEntity(ENTITY.exec('&Omega;')!)).toBe('Ω');
  });

  it('reads inline links with titles, in each quoting', () => {
    expect(inline('[a](/x "t1") [b](</y z> \'t2\') [c](/z (t3)) [d]()')).toBe(
      '<a href="/x" title="t1">a</a> <a href="/y%20z" title="t2">b</a> <a href="/z" title="t3">c</a> <a href="">d</a>'
    );
  });

  it('balances parentheses in a destination', () => {
    expect(inline('[a](/f(o(o)))')).toBe('<a href="/f(o(o))">a</a>');
  });

  it('reads full, collapsed and shortcut references', () => {
    expect(
      html('[full][Ref] [Ref][] [ref]\n\n[REF]: https://example.com "Title"')
    ).toBe(
      '<p><a href="https://example.com" title="Title">full</a> <a href="https://example.com" title="Title">Ref</a> <a href="https://example.com" title="Title">ref</a></p>\n'
    );
  });

  it('reads a shortcut reference before a label that never closes', () => {
    expect(html('[foo][bar\n\n[foo]: /u')).toBe(
      '<p><a href="/u">foo</a>[bar</p>\n'
    );
  });

  it('keeps an undefined reference as text', () => {
    expect(inline('[nope][missing] [also]')).toBe('[nope][missing] [also]');
  });

  it('lets an angle-bracket autolink inside link text win over the link around it', () => {
    expect(inline('[visit <https://example.com>](https://example.org)')).toBe(
      '[visit <a href="https://example.com">https://example.com</a>](<a href="https://example.org">https://example.org</a>)'
    );
    expect(inline('[mail <me@example.com>](/x)')).toBe(
      '[mail <a href="mailto:me@example.com">me@example.com</a>](/x)'
    );
    // An image's description can hold a link, so its bracket stays open.
    expect(inline('![see <https://example.com>](/i.png)')).toBe(
      '<img src="/i.png" alt="see https://example.com" />'
    );
  });

  it("doesn't put a link inside a link", () => {
    expect(inline('[outer [inner](/i)](/o)')).toBe(
      '[outer <a href="/i">inner</a>](/o)'
    );
  });

  it('reads images, with their description as plain text', () => {
    expect(inline('![a *b* `c`](/i.png "t")')).toBe(
      '<img src="/i.png" alt="a b c" title="t" />'
    );
  });

  it('reads angle-bracket autolinks for URLs and email addresses', () => {
    expect(inline('<https://example.com/a?b> <me@example.com>')).toBe(
      '<a href="https://example.com/a?b">https://example.com/a?b</a> <a href="mailto:me@example.com">me@example.com</a>'
    );
  });

  it('links bare URLs, www addresses and email addresses (GFM)', () => {
    expect(
      inline(
        'See https://example.com/a, www.example.org. or mail me@example.net!'
      )
    ).toBe(
      'See <a href="https://example.com/a">https://example.com/a</a>, <a href="http://www.example.org">www.example.org</a>. or mail <a href="mailto:me@example.net">me@example.net</a>!'
    );
  });

  it('ends a bare URL before an unmatched parenthesis or a trailing reference', () => {
    expect(inline('(see https://example.com/a_(b))')).toBe(
      '(see <a href="https://example.com/a_(b)">https://example.com/a_(b)</a>)'
    );
    expect(inline('https://example.com/?q=a&hl;')).toBe(
      '<a href="https://example.com/?q=a">https://example.com/?q=a</a>&amp;hl;'
    );
  });

  it('only links a bare address with a period, and without underscores at its end', () => {
    expect(
      inline('http://localhost and www.a_b.c_d and x@y and a@b_c.d-')
    ).toBe('http://localhost and www.a_b.c_d and x@y and a@b_c.d-');
  });

  it("doesn't start a bare URL right after code, a link or a tag", () => {
    expect(inline('`a`www.example.com')).toBe('<code>a</code>www.example.com');
    expect(inline('[x](/y)www.example.com')).toBe(
      '<a href="/y">x</a>www.example.com'
    );
    expect(inline('<b>www.example.com')).toBe('<b>www.example.com');
  });

  it('starts a bare URL after emphasis, inside it and after a line break', () => {
    expect(
      inline('**a**www.example.com *www.example.org*\nwww.example.net')
    ).toBe(
      '<strong>a</strong><a href="http://www.example.com">www.example.com</a> <em><a href="http://www.example.org">www.example.org</a></em>\n<a href="http://www.example.net">www.example.net</a>'
    );
  });

  it("doesn't link a bare URL inside a word or inside link text", () => {
    expect(inline('xhttps://example.com [https://example.com](/x)')).toBe(
      'xhttps://example.com <a href="/x">https://example.com</a>'
    );
  });

  it('reads inline raw HTML as an HTML node, never as markup', () => {
    const [p] = new MarkdownStream().update(
      'a <b class="x">bold</b> <!-- c --> <?p ?> <!X y> <![CDATA[z]]>',
      false
    );
    expect(p).toMatchObject({ type: 'paragraph' });
    const kinds = (p as { children: Array<{ type: string }> }).children.map(
      node => node.type
    );
    expect(kinds.filter(kind => kind === 'html')).toHaveLength(6);
  });

  it('keeps a lone or unclosed angle bracket as text', () => {
    expect(inline('a < b <c d="e')).toBe('a &lt; b &lt;c d=&quot;e');
  });
});

describe('addresses and titles', () => {
  const inline = (text: string) =>
    toHtml(new MarkdownStream().update(text, false)).replace(
      /^<p>|<\/p>\n$/g,
      ''
    );

  it('reads escapes and references in an address and a title', () => {
    expect(inline('[a](/x\\_y&amp;z&nope; "say \\"hi\\" &copy;")')).toBe(
      '<a href="/x_y&amp;z&amp;nope;" title="say &quot;hi&quot; ©">a</a>'
    );
  });

  it('reads an address in angle brackets, which can hold an escaped bracket', () => {
    expect(inline('[a](<b\\>c>)')).toBe('<a href="b%3Ec">a</a>');
    expect(inline('[a](<b<c)')).toBe('[a](&lt;b&lt;c)');
    expect(inline('[a](<b')).toBe('[a](&lt;b');
  });

  it('refuses a parenthesized title with a bare parenthesis inside', () => {
    expect(inline('[a](/x (t(t)))')).toBe('[a](/x (t(t)))');
  });

  it('lets a link span a line around its address', () => {
    expect(inline('[a](\n/x\n"t"\n)')).toBe('<a href="/x" title="t">a</a>');
  });

  it("doesn't take a definition whose title a blank line cuts off", () => {
    expect(html('[a]: /x "one\n\ntwo"\n\n[a]')).toBe(
      '<p>[a]: /x &quot;one</p>\n<p>two&quot;</p>\n<p>[a]</p>\n'
    );
  });

  it('reads escaped brackets in a label, and refuses an unescaped one', () => {
    expect(html('[a\\]b]\n\n[a\\]b]: /x')).toBe(
      '<p><a href="/x">a]b</a></p>\n'
    );
    expect(html('[a[b]: /x')).toBe('<p>[a[b]: /x</p>\n');
  });

  it('reads emphasis beside characters outside the basic plane', () => {
    expect(inline('😀*a*😀 **b**')).toBe('😀<em>a</em>😀 <strong>b</strong>');
  });
});

describe('definitions', () => {
  it('reads titles on the next line, and drops a title followed by text', () => {
    expect(
      takeDefinitions('[a]: /x\n  "on the next line"\n[b]: /y "t" junk\n')
    ).toMatchObject({
      defs: [['A', { url: '/x', title: 'on the next line' }]],
      rest: '[b]: /y "t" junk\n',
    });
  });

  it('keeps the first definition of a label', () => {
    expect(html('[x]\n\n[x]: /first\n[X]: /second')).toBe(
      '<p><a href="/first">x</a></p>\n'
    );
  });

  it('normalizes labels by case and whitespace', () => {
    expect(normalizeLabel('  Foo \n  BAR ')).toBe('FOO BAR');
  });

  it('refuses a label over 999 characters', () => {
    const long = 'x'.repeat(1000);
    expect(html(`[${long}]\n\n[${long}]: /u`)).not.toContain('href');
  });
});

describe('the helpers', () => {
  it('percent-encodes what a URL can hold, keeping existing escapes', () => {
    expect(encodeUrl('/a b/%20/ö/😀/\uD800/[x]')).toBe(
      '/a%20b/%20/%C3%B6/%F0%9F%98%80/%EF%BF%BD/%5Bx%5D'
    );
    expect(encodeUrl('\uDC00')).toBe('%EF%BF%BD');
  });

  it('holds back what a stream ends on until it means something', () => {
    expect(holdBack('a **b**')).toBe('a **b');
    expect(holdBack('tail \\')).toBe('tail ');
    expect(holdBack('AT&am')).toBe('AT');
    expect(holdBack('see <https://exa')).toBe('see ');
    expect(holdBack('plain')).toBe('plain');
  });

  it('gives an image description as plain text, breaks as newlines', () => {
    expect(
      plainText(parseInlines('a\nb ![c](/d) <i>', { defs: new Map() }))
    ).toBe('a\nb c <i>');
  });

  it('counts the lines a block parser reads, and hands it the definitions it finds', () => {
    const found = vi.fn();
    const parser = new BlockParser(0, found);
    parser.addLine('# hi', 0, 4);
    parser.addLine('[a]: /x', 5, 12);
    expect(parser.lines).toBe(2);
    expect(parser.finish().children[0]).toMatchObject({
      type: 'heading',
      text: 'hi',
    });
    expect(found).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'definitions' }),
      [['A', { url: '/x', title: null }]],
      true
    );
  });
});
