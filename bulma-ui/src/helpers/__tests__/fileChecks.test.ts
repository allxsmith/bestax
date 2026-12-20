import { acceptsFile, filesFromTransfer } from '../fileChecks';

const file = (name: string, type = '') => new File(['x'], name, { type });

describe('acceptsFile', () => {
  it.each([
    ['.pdf', 'report.pdf', 'application/pdf', true],
    ['.pdf', 'report.PDF', '', true],
    ['.PDF', 'report.pdf', '', true],
    ['.pdf', 'report.pdf.txt', 'text/plain', false],
    ['image/*', 'photo.jpg', 'image/jpeg', true],
    ['image/*', 'photo.jpg', 'IMAGE/JPEG', true],
    ['image/*', 'photo.jpg', '', false],
    ['image/*', 'notes.txt', 'text/plain', false],
    ['application/pdf', 'report', 'application/pdf', true],
    ['application/pdf', 'report.pdf', 'application/x-pdf', false],
    [' .csv , text/plain ', 'data.csv', '', true],
    [' .csv , text/plain ', 'notes', 'text/plain', true],
    ['*/*', 'report.pdf', 'application/pdf', true],
    ['*/*', 'anything.bin', '', true],
    ['.png, */*', 'report.pdf', 'application/pdf', true],
  ])('with accept %j, takes %s (%s): %s', (accept, name, type, taken) => {
    expect(acceptsFile(accept, file(name, type))).toBe(taken);
  });

  it('takes every file when accept names nothing', () => {
    for (const accept of [
      undefined,
      '',
      ' , ',
      'pdf, .',
      'not/a/type',
      'image/, /pdf, /',
      'text/plain;charset=utf-8',
      'a b/c',
      '*/pdf',
      'image/png;image/jpeg',
    ]) {
      expect(acceptsFile(accept, file('anything.bin'))).toBe(true);
    }
  });

  it('ignores a token that is no extension, type or wildcard', () => {
    expect(acceptsFile('pdf, .png', file('report.pdf'))).toBe(false);
    expect(acceptsFile('pdf, .png', file('photo.png'))).toBe(true);
    const pdf = file('report.pdf', 'application/pdf');
    expect(acceptsFile('not/a/type, .png', pdf)).toBe(false);
    expect(acceptsFile('not/a/type, application/pdf', pdf)).toBe(true);
  });

  it('takes any object with a name and a type', () => {
    expect(acceptsFile('.md', { name: 'README.md', type: '' })).toBe(true);
  });
});

/** A transfer item, as a browser lists one. */
const item = (
  kind: string,
  got: File | null,
  entry?: { isDirectory: boolean } | null
) => ({
  kind,
  type: got?.type ?? 'text/plain',
  getAsFile: () => got,
  ...(entry === undefined ? {} : { webkitGetAsEntry: () => entry }),
});

const transfer = (fields: object) => fields as unknown as DataTransfer;

describe('filesFromTransfer', () => {
  it('gives an empty list for no transfer', () => {
    expect(filesFromTransfer(null)).toEqual([]);
  });

  it('reads the items that are files, in order, marking folders', () => {
    const a = file('a.pdf');
    const photos = file('photos');
    const b = file('b.pdf');
    expect(
      filesFromTransfer(
        transfer({
          items: [
            item('file', a, { isDirectory: false }),
            item('string', null),
            item('file', photos, { isDirectory: true }),
            item('file', null, null),
            item('file', b, null),
          ],
        })
      )
    ).toEqual([
      { file: a, isFolder: false },
      { file: photos, isFolder: true },
      { file: b, isFolder: false },
    ]);
  });

  it('marks nothing where the browser has no entries', () => {
    const a = file('a.pdf');
    expect(filesFromTransfer(transfer({ items: [item('file', a)] }))).toEqual([
      { file: a, isFolder: false },
    ]);
  });

  it("falls back to the transfer's files where it lists no file items", () => {
    const a = file('a.pdf');
    const b = file('b.pdf');
    expect(
      filesFromTransfer(
        transfer({ items: [item('string', null)], files: [a, b] })
      )
    ).toEqual([
      { file: a, isFolder: false },
      { file: b, isFolder: false },
    ]);
    expect(filesFromTransfer(transfer({ files: [a] }))).toEqual([
      { file: a, isFolder: false },
    ]);
    expect(filesFromTransfer(transfer({}))).toEqual([]);
  });
});
