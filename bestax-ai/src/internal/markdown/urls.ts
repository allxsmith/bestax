/**
 * Checks an address from a reply before it becomes a link's `href` or an
 * image's `src`. The address is read once, by the URL parser the browser
 * uses, and what's rendered resolves to exactly the URL every check saw.
 */

/** What an address is for. */
export type UrlKind = 'link' | 'image';

/** Schemes no link or image ever gets, whatever the allowed list says. */
export const BLOCKED_PROTOCOLS = new Set([
  'javascript',
  'vbscript',
  'data',
  'file',
  'blob',
]);

export interface UrlCheck {
  /** The schemes a link may use, in lowercase and without the colon. */
  allowed: ReadonlySet<string>;
  /** The app's own check, which narrows the rest and admits relative addresses. */
  allowUrl?: ((url: URL, kind: UrlKind) => boolean) | undefined;
  /** The address a relative one resolves against. */
  page: string;
}

/**
 * The page's base URL, which relative addresses resolve against: the
 * document's `baseURI`, which a `<base>` element moves. On the server, which
 * has none, a placeholder.
 */
export const pageAddress = (): string =>
  typeof document !== 'undefined' ? document.baseURI : 'https://localhost/';

/**
 * The address a link or image may use, or `null`.
 *
 * The URL parser drops the tabs, line breaks and control characters that
 * would otherwise hide a scheme, and reads `\` as `/`. A relative address is
 * refused unless `allowUrl` admits it, and it must be rooted at the site
 * (`/docs`) or be only a fragment (`#top`). A path relative to the page
 * (`docs/x`, `../x`) resolves against the placeholder on the server and the
 * base URL in the browser, so the two would render different addresses. A
 * query on its own (`?page=2`) renders relative, so the browser resolves it
 * when it's followed, against the page's address then: in an app that moves
 * between pages without reloading, that may be a page `allowUrl` never saw.
 * A fragment requests nothing, so it can't. One that resolves to another
 * site, such as `//host`, is refused too.
 */
export function checkUrl(
  raw: string,
  kind: UrlKind,
  check: UrlCheck
): string | null {
  let url: URL;
  let page: URL | undefined;
  let lead: string | undefined;
  try {
    url = new URL(raw);
  } catch {
    if (!check.allowUrl) return null;
    // The parser skips the spaces and control characters an address starts
    // with, so this does too.
    let first = 0;
    while (first < raw.length && raw.charCodeAt(first) <= 0x20) first += 1;
    lead = raw[first];
    if (lead !== '/' && lead !== '\\' && lead !== '#') return null;
    page = new URL(check.page);
    try {
      url = new URL(raw, page);
    } catch {
      return null;
    }
    if (url.origin !== page.origin) return null;
  }
  const scheme = url.protocol.slice(0, -1).toLowerCase();
  if (BLOCKED_PROTOCOLS.has(scheme)) return null;
  if (kind === 'image' ? scheme !== 'https' : !check.allowed.has(scheme)) {
    return null;
  }
  if (check.allowUrl && !check.allowUrl(url, kind)) return null;

  // A relative address renders relative: a fragment on its own, since the
  // page's path differs between the server and the browser, and otherwise
  // the resolved path, which doesn't.
  const rendered = !page
    ? url.href
    : lead === '#'
      ? url.hash || '#'
      : url.pathname + url.search + url.hash;
  // What renders must come back as the URL every check saw. Dot segments can
  // leave a path that starts `//`, which a browser reads as another host, so
  // the rule is the round trip rather than a list of the ways to fool it.
  let back: URL;
  try {
    back = page ? new URL(rendered, page) : new URL(rendered);
  } catch {
    return null;
  }
  return back.href === url.href ? rendered : null;
}
