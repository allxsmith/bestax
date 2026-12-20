/**
 * What FileCard reads from a file: the short word for its kind, and whether
 * its address may become a link's `href` or a thumbnail's `src`.
 */

/** The schemes a file's address may use, for a link or a thumbnail. */
const FILE_SCHEMES = new Set(['http', 'https', 'blob', 'data']);

/** An extension or a media subtype short and plain enough to show as a kind. */
const PLAIN_KIND = /^[a-z0-9]{1,8}$/i;

/**
 * The kind of a file, as a short word in capitals: its name's extension
 * ("PDF" for `report.pdf`), else its media type's subtype ("PNG" for
 * `image/png`, "TXT" for `text/plain`), else nothing. A name that only
 * starts with a dot, such as `.env`, has no extension.
 */
export function fileKind(
  name: string | undefined,
  mediaType: string | undefined
): string | undefined {
  const dot = name ? name.lastIndexOf('.') : -1;
  if (name && dot > 0) {
    const extension = name.slice(dot + 1);
    if (PLAIN_KIND.test(extension)) return extension.toUpperCase();
  }
  if (mediaType) {
    const essence = mediaType.split(';')[0].trim().toLowerCase();
    const slash = essence.indexOf('/');
    if (slash > 0) {
      // `image/svg+xml` is an SVG.
      const subtype = essence.slice(slash + 1).split('+')[0];
      if (subtype === 'plain') return 'TXT';
      if (PLAIN_KIND.test(subtype)) return subtype.toUpperCase();
    }
  }
  return undefined;
}

/** Whether a media type is an image's, in any case. */
export const isImageType = (mediaType: string | undefined): boolean =>
  !!mediaType && /^\s*image\//i.test(mediaType);

/** A file's address once it's checked. */
export interface FileAddress {
  /** What the element gets: the address as the URL parser reads it. */
  href: string;
  /** Its scheme, in lowercase and without the colon. */
  scheme: string;
  /**
   * Whether it's on the page's own site for certain: a path rooted at the
   * site, unless a `<base>` element moves it to another, or a `blob:` or
   * `data:` URL, which the page made or holds. An absolute `http` or `https`
   * URL isn't, even on the same site, since the server can't tell the page's
   * site.
   */
  isLocal: boolean;
}

/**
 * The page's own origin, which a `<base>` element doesn't move, or nothing on
 * the server, which has no page.
 */
export const pageOrigin = (): string | undefined =>
  typeof location !== 'undefined' ? location.origin : undefined;

/**
 * The address a file's link or thumbnail may use, or `null`.
 *
 * It must be `http`, `https`, `blob` or `data`, or a path rooted at the site
 * (`/files/report.pdf`), as the browser's URL parser reads it: the parser
 * drops the tabs, line breaks and control characters that would otherwise
 * hide a scheme such as `javascript:`, and what renders is what it read. A
 * rooted path renders as the path, which reads the same on the server and in
 * the browser. An address that names a host with no scheme, such as `//host`
 * or `/\host`, is refused, even the page's own, since it reads as the page's
 * site in one place and as another in the other; so is one whose path
 * resolves to another host, and a path relative to the page (`files/x`),
 * which would resolve against a different page on the server.
 *
 * `page` is the base URL a rooted path resolves against, and `origin` the
 * page's own origin, which it's on the page's site when it matches. Left out,
 * as on the server, it's the base URL's.
 */
export function fileAddress(
  raw: string,
  page: string,
  origin?: string
): FileAddress | null {
  let url: URL;
  let base: URL | undefined;
  try {
    url = new URL(raw);
  } catch {
    // The parser drops every tab and line break, and skips the spaces and
    // control characters an address starts with, so this does too.
    const read = raw.replace(/[\t\n\r]/g, '');
    let first = 0;
    while (first < read.length && read.charCodeAt(first) <= 0x20) first += 1;
    const slash = (at: number) => read[at] === '/' || read[at] === '\\';
    // A rooted path, and not a host written with no scheme (`//host`,
    // `\\host`): that's the page's own site in the browser and another on
    // the server, so the two would render it differently.
    if (!slash(first) || slash(first + 1)) return null;
    base = new URL(page);
    // A path rooted with one slash keeps the base URL's host. A base URL
    // with an opaque path, such as a `blob:` document's, takes no path, and
    // the parser throws.
    try {
      url = new URL(raw, base);
    } catch {
      return null;
    }
  }
  const scheme = url.protocol.slice(0, -1).toLowerCase();
  if (!FILE_SCHEMES.has(scheme)) return null;
  const href = base ? url.pathname + url.search + url.hash : url.href;
  // What renders must come back as the URL every check saw. Dot segments can
  // leave a path that starts `//`, which a browser reads as another host, and
  // whose host the parser may refuse (`/.//[`), so a throw is a refusal too.
  let back: URL;
  try {
    back = base ? new URL(href, base) : new URL(href);
  } catch {
    return null;
  }
  if (back.href !== url.href) return null;
  return {
    href,
    scheme,
    isLocal: base
      ? url.origin === (origin ?? base.origin)
      : scheme === 'blob' || scheme === 'data',
  };
}
