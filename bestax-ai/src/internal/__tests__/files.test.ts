import { fileAddress, fileKind, isImageType } from '../files';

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

describe('fileAddress', () => {
  it.each([
    ['https://files.example/report.pdf', 'https'],
    ['http://localhost:9000/report.pdf', 'http'],
    ['blob:https://chat.example/1b4e28ba-2fa1', 'blob'],
    ['data:application/pdf;base64,JVBERi0=', 'data'],
    ['HTTPS://Files.Example/a%20b.pdf', 'https'],
  ])('takes %s', (raw, scheme) => {
    const address = fileAddress(raw, PAGE);
    expect(address).toEqual({ href: new URL(raw).href, scheme });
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

  it('renders a path rooted at the site as the path', () => {
    expect(fileAddress('/files/report.pdf?v=2#page=3', PAGE)).toEqual({
      href: '/files/report.pdf?v=2#page=3',
      scheme: 'https',
    });
    // The parser skips what an address starts with, and reads `\` as `/`.
    expect(fileAddress(' \\files\\a.pdf', PAGE)).toEqual({
      href: '/files/a.pdf',
      scheme: 'https',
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
  ])('refuses %j', raw => {
    expect(fileAddress(raw, PAGE)).toBeNull();
  });
});
