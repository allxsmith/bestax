import type { FileExcerpt } from './files.ts';

/** How much of a text file the viewer shows, in bytes. */
const MOST = 20_000;

/** The kinds of file that are text, where the browser names no media type. */
const TEXT = /\.(csv|tsv|txt|md|json|ya?ml|xml|html?|css|[jt]sx?|py|log)$/i;

/** The start of the text a `data:` address carries, and whether there is more. */
function textIn(url: string) {
  const comma = url.indexOf(',');
  const body = url.slice(comma + 1);
  if (!url.slice(0, comma).endsWith(';base64')) {
    const text = decodeURIComponent(body);
    return { text: text.slice(0, MOST), isCut: text.length > MOST };
  }
  // Base64 writes three bytes as four letters.
  const letters = Math.ceil(MOST / 3) * 4;
  const bytes = Uint8Array.from(atob(body.slice(0, letters)), letter =>
    letter.charCodeAt(0)
  );
  // `stream` leaves out a letter the cut went through.
  const text = new TextDecoder().decode(bytes, { stream: true });
  return { text, isCut: body.length > letters };
}

/** What the viewer shows for a file attached in the visit. */
export function attachedFile({
  name = 'file',
  mediaType,
  url,
}: {
  name?: string;
  mediaType: string;
  url: string;
}): FileExcerpt {
  if (mediaType.startsWith('image/'))
    return { note: 'As you attached it', image: { src: url, alt: name }, url };
  if (
    url.startsWith('data:') &&
    (/^text\/|[/+](json|xml)$/.test(mediaType) || TEXT.test(name))
  ) {
    try {
      const { text, isCut } = textIn(url);
      const note = isCut ? 'The start of the file' : 'The whole file';
      return /\.md$/i.test(name)
        ? { note, text, url }
        : { note, code: text, url };
    } catch {
      // Not text after all: offered to download, below.
    }
  }
  return {
    note: 'This kind of file has no preview here. Download it to open it.',
    url,
  };
}
