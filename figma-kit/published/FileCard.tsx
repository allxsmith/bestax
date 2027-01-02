import { Group, Icon } from '@allxsmith/bestax-bulma';
import { FileCard } from '@allxsmith/bestax-ai';
import { kit } from 'kit';
const PHOTO = '/img/carousel/carousel-banner-1-1by1.jpg';
const FILES: Record<string, any> = {
  document: {
    name: 'quarterly-report.pdf',
    size: 1_284_000,
    mediaType: 'application/pdf',
    url: 'https://example.com/quarterly-report.pdf',
  },
  image: {
    name: 'orion-nebula.jpg',
    size: 2_310_000,
    mediaType: 'image/jpeg',
    url: PHOTO,
  },
};
// A text property has one default for the whole set, so every variant carries the same words.
const SAME: Record<string, any> = {
  document: {
    name: 'sky-survey',
    size: 2_310_000,
    url: 'https://example.com/sky-survey',
  },
  image: {
    name: 'sky-survey',
    size: 2_310_000,
    url: PHOTO,
    mediaType: 'image/jpeg',
  },
  icon: {
    name: 'sky-survey',
    size: 2_310_000,
    url: 'https://example.com/sky-survey',
  },
};
const noop = () => {};
// The link's ::after covers the whole card and draws the hover border and the ring. Here the card has that layer itself, so it isn't cut
// off by the box that shortens a long name, and it keeps the card's size when an instance gets wider.
const whole = (host: HTMLElement, v: Record<string, string>) => {
  if (v.state !== 'hovered' && v.state !== 'focused') return;
  const hide = document.createElement('style');
  hide.textContent = '.file-card-name::after{content:none!important}';
  host.append(hide);
  const s = document.createElement('span');
  s.className = 'file-card-cover';
  s.style.cssText =
    'position:absolute;inset:-1px;pointer-events:none;border-radius:var(--bulma-file-card-radius);' +
    (v.state === 'hovered'
      ? 'border:1px solid var(--bulma-file-card-hover-border-color)'
      : 'outline:2px solid var(--bulma-link);outline-offset:2px');
  host.querySelector('.file-card')!.append(s);
};
export default kit({
  name: 'FileCard',
  group: 'AI kit',
  sets: [
    {
      name: 'AI/FileCard',
      code: (v, p) => {
        const { size, mediaType, url } = SAME[v.preview];
        p.none('size');
        return {
          file: { name: p.text('name'), size, mediaType, url },
          icon:
            v.preview === 'icon' ? <Icon name={p.icon('icon')} /> : undefined,
          progress: v.state === 'uploading' ? 50 : undefined,
          error: v.state === 'error' ? p.text('error') : undefined,
        };
      },
      of: FileCard,
      ownSvg: true,
      axes: {
        preview: ['document', 'image', 'icon'],
        state: ['default', 'hovered', 'focused', 'uploading', 'error'],
      },
      cols: 'state',
      width: 288,
      render: v => (
        <FileCard
          file={SAME[v.preview]}
          icon={v.preview === 'icon' ? <Icon name="file-zipper" /> : undefined}
          onRemove={noop}
          isUploading={v.state === 'uploading'}
          progress={50}
          error={v.state === 'error' ? 'The server refused it.' : undefined}
        />
      ),
      act: whole,
      force: v =>
        v.state === 'hovered'
          ? { 'a.file-card-name': ['hover'] }
          : v.state === 'focused'
            ? { 'a.file-card-name': ['focus', 'focus-visible'] }
            : undefined,
      text: {
        name: '.file-card-name',
        size: '.file-card-meta',
        error: '.file-card-error',
      },
      show: { onRemove: { sel: '.file-card-remove', def: false } },
      swap: { icon: '.file-card-preview .icon' },
      toVariant: (p, el) => ({
        preview: el.querySelector('.file-card-thumbnail')
          ? 'image'
          : el.querySelector('.file-card-preview .icon')
            ? 'icon'
            : 'document',
        state: p.error ? 'error' : p.isUploading ? 'uploading' : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'In the composer',
      note: 'Before a message is sent, each file has a remove button. One is uploading and one failed.',
      width: 900,
      render: () => (
        <Group gap="2" flexWrap="wrap">
          <FileCard
            style={{ width: 272 }}
            file={{ name: 'budget.xlsx', size: 48_200 }}
            isUploading
            progress={50}
            onRemove={noop}
          />
          <FileCard
            style={{ width: 272 }}
            file={{ name: 'logo.png', size: 912_000, mediaType: 'image/png' }}
            error="The server refused it."
            onRemove={noop}
          />
          <FileCard
            style={{ width: 272 }}
            file={{
              name: 'brief.pdf',
              size: 2_400_000,
              mediaType: 'application/pdf',
            }}
            onRemove={noop}
          />
        </Group>
      ),
    },
    {
      title: 'In a sent message',
      note: 'The whole card opens the file.',
      width: 900,
      render: () => (
        <Group gap="2" flexWrap="wrap">
          <FileCard style={{ width: 272 }} file={FILES.document} />
          <FileCard style={{ width: 272 }} file={FILES.image} />
        </Group>
      ),
    },
  ],
  docs: {
    summary: 'A file in a chat, with its name, kind and size.',
    anatomy: [
      [
        'preview',
        "A document icon, an image's thumbnail, or an icon of yours.",
      ],
      ['name', "The file's name. A long one is cut short with an ellipsis."],
      ['size', 'Its kind and size.'],
      ['progress', 'Shows while the file uploads.'],
      ['error', 'What went wrong, in words, in place of the progress bar.'],
      [
        'remove button',
        'Turn it on with `onRemove`, for a file that is not sent yet.',
      ],
    ],
    usage: [
      'Choose `preview` by the kind of file. In code an image shows its thumbnail on its own, and `icon` replaces the document icon.',
      'The card hugs its name and grows to 288 pixels at most. Set the width of the instance to match.',
      'Put several in a row that wraps, 8 pixels apart.',
    ],
    dos: [
      'Say what went wrong and what to do about it, such as "Files over 20 MB can\'t be sent."',
      'Keep the remove button on files that failed, so they can be cleared.',
    ],
    donts: ["Don't show a remove button on a file in a sent message."],
    states: [
      "hovered and focused are the browser's own states of a card that opens its file.",
      'uploading is `isUploading`, with `progress` for how much is done.',
      'error is the `error` prop.',
    ],
    a11y: [
      "The file's name is the text of the link, and its kind and size describe it.",
      'The remove button is named for the file, such as "Remove report.pdf".',
      'An error is words, not only a red border, and is announced once.',
      'The focus ring is drawn around the whole card, and the remove button is a stop of its own after it.',
    ],
    props: [
      'file',
      'onRemove',
      'onOpen',
      'isUploading',
      'progress',
      'error',
      'download',
      'showThumbnail',
      'alt',
      'icon',
    ],
  },
});
