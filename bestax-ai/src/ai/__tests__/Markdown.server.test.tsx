// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { Markdown } from '../Markdown';

describe('Markdown on the server', () => {
  it('resolves a root-relative address against a placeholder origin, and renders its path', () => {
    const seen: string[] = [];
    const html = renderToString(
      <Markdown
        linkTarget="_self"
        allowUrl={url => {
          seen.push(url.href);
          return url.pathname.startsWith('/docs/');
        }}
        content="[docs](/docs/a?b#c), [elsewhere](//other.example/docs/x) and [relative](docs/x)"
      />
    );
    expect(html).toContain('href="/docs/a?b#c"');
    expect(html).not.toContain('other.example');
    // A path relative to the page would resolve against the placeholder here
    // and the page in the browser, so it's refused on both.
    expect(html).not.toContain('href="/docs/x"');
    expect(seen).toEqual(['https://localhost/docs/a?b#c']);
  });
});
