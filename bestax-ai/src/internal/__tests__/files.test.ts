import { fileAddress, fileKind, isImageType, pageOrigin } from '../files';

const PAGE = 'https://chat.example/c/42';

describe('fileKind', () => {
  it.each([
    ['report.pdf', undefined, 'PDF'],
    ['archive.tar.gz', 'application/gzip', 'GZ'],
    ['Photo.JPEG', 'image/jpeg', 'JPEG'],
    ['notes.markdown', undefined, 'MARKDOWN'],
  ])('reads %s by its extension', (name, mediaType, kind) => {
    expect(fileKind(name, mediaType)).toBe(kind);
  });

  it.each([
    ['scan', 'image/png', 'PNG'],
    [undefined, 'application/pdf', 'PDF'],
    ['.env', 'text/plain', 'TXT'],
    ['drawing', 'image/svg+xml', 'SVG'],
    ['data', 'Application/JSON; charset=utf-8', 'JSON'],
    // An extension that isn't a plain short word falls back to the type.
    ['budget.final-v2', 'text/csv', 'CSV'],
  ])(
    'reads %s with no usable extension by its media type, %s',
    (name, type, kind) => {
      expect(fileKind(name, type)).toBe(kind);
    }
  );

  it.each([
    [undefined, undefined],
    ['README', undefined],
    ['blob', 'application/octet-stream'],
    ['sheet', 'application/vnd.ms-excel'],
    ['odd', 'image'],
    ['odd', '/png'],
  ])('has none for %s, %s', (name, type) => {
    expect(fileKind(name, type)).toBeUndefined();
  });
});

describe('isImageType', () => {
  it('reads an image type in any case', () => {
    expect(isImageType('image/png')).toBe(true);
    expect(isImageType('IMAGE/WEBP')).toBe(true);
    expect(isImageType('application/pdf')).toBe(false);
    expect(isImageType(undefined)).toBe(false);
    expect(isImageType('')).toBe(false);
  });
});

describe('pageOrigin', () => {
  it('is the page’s own origin, which a <base> doesn’t move', () => {
    const base = document.createElement('base');
    base.href = 'https://cdn.example/';
    document.head.appendChild(base);
    try {
      expect(pageOrigin()).toBe(window.location.origin);
      expect(document.baseURI).toBe('https://cdn.example/');
    } finally {
      base.remove();
    }
  });
});

describe('fileAddress', () => {
  it.each([
    ['https://files.example/report.pdf', 'https', false],
    ['http://localhost:9000/report.pdf', 'http', false],
    // On the page's own site, but the server can't tell.
    ['https://chat.example/files/report.pdf', 'https', false],
    ['blob:https://chat.example/1b4e28ba-2fa1', 'blob', true],
    ['data:application/pdf;base64,JVBERi0=', 'data', true],
    ['HTTPS://Files.Example/a%20b.pdf', 'https', false],
  ])('takes %s', (raw, scheme, isLocal) => {
    const address = fileAddress(raw, PAGE);
    expect(address).toEqual({ href: new URL(raw).href, scheme, isLocal });
  });

  it('renders what the parser read, not what was written', () => {
    expect(fileAddress('https://files.example/a b.pdf', PAGE)?.href).toBe(
      'https://files.example/a%20b.pdf'
    );
  });

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    ' \njavascript:alert(1)',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'mailto:someone@example.com',
    'ftp://files.example/a.pdf',
  ])('refuses %j', raw => {
    expect(fileAddress(raw, PAGE)).toBeNull();
  });

  it('says a rooted path is on the page’s site only when the base URL is', () => {
    // A `<base>` on another site moves where a rooted path goes.
    expect(
      fileAddress('/files/a.png', 'http://cdn.example/', 'https://chat.example')
    ).toEqual({ href: '/files/a.png', scheme: 'http', isLocal: false });
    expect(fileAddress('/files/a.png', PAGE, 'https://chat.example')).toEqual({
      href: '/files/a.png',
      scheme: 'https',
      isLocal: true,
    });
  });

  it('renders a path rooted at the site as the path', () => {
    expect(fileAddress('/files/report.pdf?v=2#page=3', PAGE)).toEqual({
      href: '/files/report.pdf?v=2#page=3',
      scheme: 'https',
      isLocal: true,
    });
    // The parser skips what an address starts with, and reads `\` as `/`.
    expect(fileAddress(' \\files\\a.pdf', PAGE)).toEqual({
      href: '/files/a.pdf',
      scheme: 'https',
      isLocal: true,
    });
  });

  it.each([
    // Another site.
    '//elsewhere.example/a.pdf',
    '/\\elsewhere.example/a.pdf',
    // Dot segments that leave a path starting `//`, read as another host.
    '/.//elsewhere.example/a.pdf',
    '/x/..//elsewhere.example/a.pdf',
    // Relative to the page, so the server and the browser would disagree.
    'files/a.pdf',
    '../a.pdf',
    '?download=1',
    '#top',
    '',
    // A host the parser can't read.
    '//[',
    // A path whose dot segments leave such a host, which the round trip
    // would throw on.
    '/.//[',
    '/x/..//[',
  ])('refuses %j', raw => {
    expect(fileAddress(raw, PAGE)).toBeNull();
  });

  // The page's own site, written with no scheme: on the server, against its
  // placeholder, it's another site, and in the browser it's the page's, so a
  // card would render a span on one and a link on the other.
  it.each([
    '//chat.example/files/a.png',
    '\\\\chat.example/files/a.png',
    '/\\chat.example/files/a.png',
    '\\/chat.example/files/a.png',
    ' //chat.example/files/a.png',
    '/\t/chat.example/files/a.png',
    '/\n/chat.example/files/a.png',
  ])('refuses %j on the server and in the browser alike', raw => {
    expect(fileAddress(raw, 'https://localhost/')).toBeNull();
    expect(fileAddress(raw, PAGE, 'https://chat.example')).toBeNull();
  });

  it('refuses a rooted path when the page’s base URL has an opaque path', () => {
    // A page whose base URL is a `blob:` document's, where a rooted path
    // can't resolve, so the parser throws.
    expect(
      fileAddress('/files/a.png', 'blob:https://chat.example/1234')
    ).toBeNull();
  });

  it('still takes a rooted path the same on the server and in the browser', () => {
    for (const page of ['https://localhost/', PAGE]) {
      expect(fileAddress('/files/a.png', page)?.href).toBe('/files/a.png');
    }
  });
});
