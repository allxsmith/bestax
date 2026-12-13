// The checks Dropzone runs on the files a pick, drop or paste brings.
//
// `acceptsFile` and `filesFromTransfer` are public, exported from
// src/index.ts. The rest is INTERNAL, deliberately not exported.

// A MIME type with no parameters, lowercased: a type and a subtype, each made
// of the characters an HTTP token allows, with one slash between them. A
// wildcard (`image/*`, `*/*`) has this form too, since `*` is one of them.
const MIME_TYPE = /^[!#$%&'*+.^_`|~0-9a-z-]+\/[!#$%&'*+.^_`|~0-9a-z-]+$/;

// A `*` type stands for any type only in `*/*`: `*/pdf` names no type a file
// has, so it's ignored rather than kept to match nothing.
const isTypeToken = (token: string): boolean =>
  MIME_TYPE.test(token) && (!token.startsWith('*/') || token === '*/*');

/**
 * The tokens of an `accept` attribute that HTML recognizes, lowercased: an
 * extension (`.pdf`), a wildcard (`image/*`) or a MIME type with no
 * parameters. Others, such as `pdf` or `not/a/type`, are ignored, as browsers
 * ignore them. INTERNAL: Dropzone also reads them to name the kinds of file
 * it takes.
 */
export const acceptTokens = (accept: string | undefined): string[] =>
  (accept ?? '')
    .split(',')
    .map(token => token.trim().toLowerCase())
    .filter(
      token => (token.length > 1 && token[0] === '.') || isTypeToken(token)
    );

/** Whether one of `acceptTokens`' tokens takes a file. */
const tokenTakes = (token: string, name: string, type: string): boolean => {
  if (token[0] === '.') return name.endsWith(token);
  if (token === '*/*') return true;
  if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
  return type === token;
};

/** Whether `accept`'s tokens take a file with this name and type. INTERNAL. */
export const acceptsTokens = (
  tokens: readonly string[],
  name: string,
  type: string
): boolean => {
  if (tokens.length === 0) return true;
  const lowerName = name.toLowerCase();
  const lowerType = type.toLowerCase();
  return tokens.some(token => tokenTakes(token, lowerName, lowerType));
};

/**
 * Whether a file matches an `accept` list, the way `Dropzone` checks each file a pick, drop or paste brings: by its extension, its MIME type, or a wildcard such as `image/*`.
 *
 * `accept` is written as a file input's `accept` attribute is: a comma-
 * separated list of extensions (`.pdf`), MIME types (`application/pdf`) and
 * wildcards (`image/*`), compared without regard to case, and the wildcard
 * with `*` for both its type and its subtype takes every file. A token that's
 * none of those, such as `pdf` or `not/a/type`, is ignored, as browsers
 * ignore one, and an `accept` that's empty, missing or all such tokens takes
 * every file. The file is anything with a `name` and a `type`, such as a
 * `File`.
 *
 * A file picker filters by `accept` itself, but a drop or a paste brings
 * whatever the user had, so check those. The type is what the browser
 * reports, which it guesses from the extension, and nothing here reads the
 * file's contents. The check is a convenience for the person choosing files,
 * not a safeguard, so the server still validates every upload.
 *
 * @function
 * @param accept - The list of extensions, MIME types and wildcards to take.
 * @param file - The file to check: its `name` and its MIME `type`.
 * @returns {boolean} Whether the file matches.
 *
 * @example
 * acceptsFile('.pdf,image/*', file); // true for report.PDF or photo.jpg
 */
export function acceptsFile(
  accept: string | undefined,
  file: { name: string; type: string }
): boolean {
  return acceptsTokens(acceptTokens(accept), file.name, file.type);
}

/**
 * The files a drop or a paste brings, in order, each marked when it's really a folder, the way `Dropzone` reads them: a folder arrives as a `File` of its own, and only its entry says it isn't one.
 *
 * Pass the event's `dataTransfer` (a drop) or `clipboardData` (a paste). It
 * reads the items that are files, and marks one `isFolder` where the browser's
 * `webkitGetAsEntry()` says it's a directory, so a caller can refuse it
 * rather than take an empty file. Where the browser lists no items, it falls
 * back to the transfer's `files`, none marked. Text and other items that
 * aren't files are left out, and `null` gives an empty list.
 *
 * Read it in the `drop` or `paste` handler itself: the browser empties the
 * transfer once the event is over.
 *
 * @function
 * @param data - The event's `dataTransfer` or `clipboardData`.
 * @returns {Array<{ file: File; isFolder: boolean }>} Each file, and whether it's a folder.
 *
 * @example
 * const onDrop = (event: React.DragEvent) => {
 *   event.preventDefault();
 *   const files = filesFromTransfer(event.dataTransfer)
 *     .filter(item => !item.isFolder)
 *     .map(item => item.file);
 * };
 */
export function filesFromTransfer(
  data: DataTransfer | null
): Array<{ file: File; isFolder: boolean }> {
  if (!data) return [];
  const items = Array.from(data.items ?? []).filter(
    item => item.kind === 'file'
  );
  if (items.length === 0) {
    return Array.from(data.files ?? [], file => ({ file, isFolder: false }));
  }
  const incoming: Array<{ file: File; isFolder: boolean }> = [];
  for (const item of items) {
    const file = item.getAsFile();
    if (!file) continue;
    const entry = item.webkitGetAsEntry?.();
    incoming.push({ file, isFolder: !!entry?.isDirectory });
  }
  return incoming;
}
