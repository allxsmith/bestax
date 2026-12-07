/**
 * @vitest-environment node
 *
 * SSR coverage for CodeBlock, where `document` is genuinely undefined: a
 * regression that read the DOM while tokenizing or rendering fails here
 * instead of passing by accident under jsdom.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { CodeBlock, type CodeBlockTokenize } from '../CodeBlock';

const keywords: CodeBlockTokenize = code => ({
  lines: code.split('\n').map(line =>
    line
      .split(/\b(return)\b/)
      .filter(Boolean)
      .map(content => ({
        content,
        type: content === 'return' ? ('keyword' as const) : undefined,
      }))
  ),
  state: null,
});

describe('CodeBlock on the server (node environment)', () => {
  it('renders the header, and the code as text in a left-to-right pre', () => {
    const html = renderToStaticMarkup(
      <CodeBlock code={'<b>x</b>'} language="html" title="a.html" />
    );
    expect(html).toMatch(/^<div class="code-block">/);
    expect(html).toContain('class="code-block-title"');
    expect(html).toContain('<span class="code-block-language"');
    expect(html).toContain('aria-label="Copy code"');
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).not.toContain('<b>x</b>');
  });

  it('tokenizes with a highlighter that loads nothing', () => {
    const html = renderToStaticMarkup(
      <CodeBlock
        code={'return 1\nreturn 2'}
        language="js"
        highlighter={keywords}
        showLineNumbers
        startLine={9}
      />
    );
    expect(html).toContain(
      '<span class="code-block-line" data-line="9"><span class="code-block-token-keyword">return</span> 1\n</span>'
    );
    expect(html).toContain('data-line="10"');
  });

  it('renders a collapsible block collapsed, with its button, before anything is measured', () => {
    const html = renderToStaticMarkup(
      <CodeBlock code={'a\nb'} maxHeight="12rem" isCollapsible />
    );
    expect(html).toMatch(
      /^<div class="code-block is-collapsible is-collapsed">/
    );
    const codeId = /<pre [^>]*id="([^"]+)"/.exec(html)![1];
    expect(html).toContain('style="max-height:12rem"');
    expect(html).toContain(
      `<div class="code-block-footer"><button class="button is-small" type="button" aria-expanded="false" aria-controls="${codeId}">`
    );
    expect(html).toContain('<span>Show more</span>');
  });

  it('renders plain with a highlighter that loads, so hydration matches', () => {
    const html = renderToStaticMarkup(
      <CodeBlock
        code="return 1"
        language="js"
        highlighter={{ tokenize: keywords, load: () => Promise.resolve() }}
      />
    );
    expect(html).not.toContain('code-block-token');
    expect(html).toContain('<code class="code-block-code">return 1</code>');
  });
});
