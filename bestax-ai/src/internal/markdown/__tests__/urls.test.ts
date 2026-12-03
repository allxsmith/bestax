/**
 * The address check on its own: what it refuses, and the property that
 * whatever it returns resolves to exactly the URL the app's check was shown.
 */
import { checkUrl, type UrlCheck, type UrlKind } from '../urls';

const PAGE = 'https://app.example/chat/thread?x=1#m';
const ALLOWED = new Set(['http', 'https', 'mailto']);

/** Checks an address, and returns what renders with the URL `allowUrl` saw. */
function check(raw: string, kind: UrlKind = 'link', allow = () => true) {
  let seen: URL | null = null;
  const options: UrlCheck = {
    allowed: ALLOWED,
    page: PAGE,
    allowUrl: url => {
      seen = url;
      return allow();
    },
  };
  return { rendered: checkUrl(raw, kind, options), seen: seen as URL | null };
}

describe('checkUrl', () => {
  it('returns an absolute address as the parser writes it', () => {
    expect(check('HTTPS://Example.com/a b').rendered).toBe(
      'https://example.com/a%20b'
    );
  });

  it('refuses a relative address without an allowUrl', () => {
    expect(checkUrl('/x', 'link', { allowed: ALLOWED, page: PAGE })).toBeNull();
  });

  it('renders root-relative paths and fragments as the page reads them', () => {
    expect(check('/docs/./a/../b?q#h').rendered).toBe('/docs/b?q#h');
    expect(check('#top').rendered).toBe('#top');
  });

  it('refuses a query on its own, as a link and as an image, without asking', () => {
    for (const kind of ['link', 'image'] as const) {
      const result = check('?action=delete-account&confirm=1', kind);
      expect(result.rendered).toBeNull();
      expect(result.seen).toBeNull();
    }
  });

  it('applies the image scheme after resolving against the page', () => {
    expect(
      checkUrl('/a.png', 'image', {
        allowed: ALLOWED,
        page: 'http://app.example/',
        allowUrl: () => true,
      })
    ).toBeNull();
    expect(check('/a.png', 'image').rendered).toBe('/a.png');
  });

  it('refuses an address the parser rejects either way', () => {
    expect(check('https://[broken').rendered).toBeNull();
    expect(check('/x', 'link', () => false).rendered).toBeNull();
  });

  it('only ever renders what resolves to the URL allowUrl saw', () => {
    // Seeded, so a failure reproduces: a linear congruential generator with the multiplier and
    // increment of the sample rand() in POSIX and the C standard,
    // https://man7.org/linux/man-pages/man3/rand.3.html
    let seed = 2477;
    const next = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    const parts = [
      '/',
      '//',
      '\\',
      '.',
      '..',
      '%2e',
      '%2E',
      '%2e%2e',
      'a',
      'attacker.example',
      '?q',
      '#h',
      '@',
      ':',
      ' ',
      '\t',
      'x.png',
      'https:',
      'http:',
      'mailto:',
      'javascript:',
      ';',
      '%2f',
      '%5c',
      '~',
      '[',
      ']',
    ];
    let rendered = 0;
    for (let round = 0; round < 20000; round++) {
      const count = 1 + Math.floor(next() * 7);
      let raw = '';
      for (let at = 0; at < count; at++) {
        raw += parts[Math.floor(next() * parts.length)];
      }
      for (const kind of ['link', 'image'] as const) {
        const result = check(raw, kind);
        if (result.rendered === null) continue;
        rendered += 1;
        expect(result.seen, raw).not.toBeNull();
        expect(new URL(result.rendered, PAGE).href, raw).toBe(
          result.seen!.href
        );
      }
    }
    expect(rendered).toBeGreaterThan(1000);
  });
});
