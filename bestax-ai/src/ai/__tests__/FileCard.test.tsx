import React, { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { ConfigProvider, LocaleProvider } from '@allxsmith/bestax-bulma';
import { FileCard, type FileCardFile, type FileCardProps } from '../FileCard';

const REPORT: FileCardFile = {
  name: 'report.pdf',
  size: 1_234_567,
  mediaType: 'application/pdf',
  url: 'https://files.example/report.pdf',
};

const PHOTO: FileCardFile = {
  name: 'beach.png',
  size: 48_000,
  mediaType: 'image/png',
  url: 'https://files.example/beach.png',
};

const renderCard = (props: Partial<FileCardProps> = {}) =>
  render(<FileCard file={REPORT} {...props} />);

/** A `File` the user picked. */
const picked = (name: string, type: string, bytes = 3) =>
  new File(['x'.repeat(bytes)], name, { type });

describe('FileCard', () => {
  describe('a stored file', () => {
    it('shows its name, kind and size, as a link that opens it in a new tab', () => {
      const { container } = renderCard();
      const link = screen.getByRole('link', {
        name: /^report\.pdf ?\(opens in a new tab\)$/,
      });
      expect(link).toHaveAttribute('href', 'https://files.example/report.pdf');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link).not.toHaveAttribute('download');
      expect(link).toHaveClass('file-card-name');
      expect(link).toHaveAccessibleDescription('PDF 1.2 MB');
      expect(container.firstChild).toHaveClass('file-card');
      expect(container.querySelector('.file-card-meta')).toHaveTextContent(
        'PDF · 1.2 MB'
      );
      // A file that isn't an image gets the document icon, out of the
      // accessibility tree.
      const icon = container.querySelector('.file-card-preview svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(container.querySelector('img')).toBeNull();
    });

    it('writes its size in the LocaleProvider’s locale, as Dropzone does', () => {
      const { container } = render(
        <LocaleProvider locale="de-DE">
          <FileCard file={REPORT} />
        </LocaleProvider>
      );
      expect(container.querySelector('.file-card-meta')).toHaveTextContent(
        'PDF · 1,2 MB'
      );
    });

    it.each([
      [0, '0 bytes'],
      [1, '1 byte'],
      [999, '999 bytes'],
      [1_000, '1 kB'],
      [2_500_000_000, '2.5 GB'],
    ])('writes %d bytes as %s', (size, text) => {
      const { container } = renderCard({ file: { ...REPORT, size } });
      expect(container.querySelector('.file-card-meta')).toHaveTextContent(
        `PDF · ${text}`
      );
    });

    it.each([undefined, -1, Number.NaN, Number.POSITIVE_INFINITY])(
      'leaves out a size of %s',
      size => {
        const { container } = renderCard({ file: { ...REPORT, size } });
        expect(container.querySelector('.file-card-meta')).toHaveTextContent(
          /^PDF$/
        );
      }
    );

    it('shows only the size when it has no kind, and nothing under the name with neither', () => {
      const { container, rerender } = renderCard({
        file: { name: 'README', size: 12, url: REPORT.url },
      });
      expect(container.querySelector('.file-card-meta')).toHaveTextContent(
        /^12 bytes$/
      );
      rerender(<FileCard file={{ name: 'README', url: REPORT.url }} />);
      expect(container.querySelector('.file-card-meta')).toBeNull();
      expect(screen.getByRole('link')).not.toHaveAttribute('aria-describedby');
    });

    it('calls a file with no name “File”, or what labels.unnamed says', () => {
      const file = { mediaType: 'application/pdf', url: REPORT.url };
      const { rerender } = renderCard({ file });
      expect(screen.getByRole('link')).toHaveTextContent(/^File/);
      expect(screen.getByText('PDF')).toBeInTheDocument();
      rerender(<FileCard file={file} labels={{ unnamed: 'Datei' }} />);
      expect(screen.getByRole('link')).toHaveTextContent(/^Datei/);
    });

    it('takes a message’s file part as it is', () => {
      const part = {
        id: 'p1',
        type: 'file' as const,
        url: '/files/notes.txt',
        mediaType: 'text/plain',
        name: 'notes.txt',
        size: 2048,
      };
      render(<FileCard file={part} linkTarget="_self" />);
      const link = screen.getByRole('link', { name: 'notes.txt' });
      expect(link).toHaveAttribute('href', '/files/notes.txt');
      // Written out, so a `<base target="_blank">` doesn't take over.
      expect(link).toHaveAttribute('target', '_self');
      expect(link).toHaveAccessibleDescription('TXT 2 kB');
    });

    it.each([
      'javascript:alert(1)',
      'java\tscript:alert(1)',
      'file:///etc/passwd',
      'files/report.pdf',
      '//elsewhere.example/report.pdf',
    ])('has no link for %j', url => {
      const { container } = renderCard({ file: { ...REPORT, url } });
      expect(screen.queryByRole('link')).toBeNull();
      expect(container.querySelector('.file-card-name')).toHaveTextContent(
        'report.pdf'
      );
    });

    it('renders a URL whose path leaves a host the parser refuses, with no link', () => {
      // The round trip of `/.//[` reads `//[`, which threw out of the render.
      const { container } = renderCard({
        file: { ...PHOTO, url: '/.//[' },
        showThumbnail: false,
      });
      expect(screen.queryByRole('link')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('.file-card-name')).toHaveTextContent(
        'beach.png'
      );
    });

    it('takes the page’s own site written with no scheme as no link, as the server does', () => {
      renderCard({
        file: { ...REPORT, url: `//${window.location.host}/files/report.pdf` },
      });
      expect(screen.queryByRole('link')).toBeNull();
    });

    it('has no link for a file with no URL', () => {
      renderCard({ file: { name: 'report.pdf' } });
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.getByText('report.pdf').tagName).toBe('SPAN');
    });
  });

  describe('downloads', () => {
    const STORED = { ...REPORT, url: '/files/report.pdf' };

    it('downloads under its name, or the name given, and says so', () => {
      const { rerender } = renderCard({ file: STORED, download: true });
      const link = screen.getByRole('link', {
        name: /^report\.pdf ?\(download\)$/,
      });
      expect(link).toHaveAttribute('download', 'report.pdf');
      rerender(
        <FileCard
          file={STORED}
          download="q3-report.pdf"
          labels={{ download: '(herunterladen)' }}
        />
      );
      expect(
        screen.getByRole('link', { name: /^report\.pdf ?\(herunterladen\)$/ })
      ).toHaveAttribute('download', 'q3-report.pdf');
    });

    it('always downloads a data: URL, which a browser won’t open in a tab', () => {
      const url = 'data:text/plain;base64,aGVsbG8=';
      const { rerender } = renderCard({
        file: { name: 'hello.txt', mediaType: 'text/plain', url },
      });
      const link = screen.getByRole('link', {
        name: /^hello\.txt ?\(download\)$/,
      });
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('download', 'hello.txt');
      rerender(
        <FileCard file={{ mediaType: 'text/plain', url }} download={false} />
      );
      expect(screen.getByRole('link')).toHaveAttribute('download', '');
    });

    it('downloads a blob: URL the page made', () => {
      renderCard({
        file: { ...REPORT, url: 'blob:https://chat.example/1b4e' },
        download: true,
      });
      expect(screen.getByRole('link')).toHaveAttribute(
        'download',
        'report.pdf'
      );
    });

    it('opens an absolute URL whatever download says, and says it opens a new tab', () => {
      // A browser ignores `download` on another site, and the server can't
      // tell whether an absolute URL is on the page's own.
      const { rerender } = renderCard({ download: true });
      const link = screen.getByRole('link', {
        name: /^report\.pdf ?\(opens in a new tab\)$/,
      });
      expect(link).not.toHaveAttribute('download');
      expect(link).toHaveAttribute('target', '_blank');
      rerender(<FileCard file={REPORT} download linkTarget="_self" />);
      expect(
        screen.getByRole('link', { name: 'report.pdf' })
      ).not.toHaveAttribute('download');
    });

    it('says a link opens in a new tab in the words given', () => {
      renderCard({ labels: { newTab: '(neuer Tab)' } });
      expect(
        screen.getByRole('link', { name: /^report\.pdf ?\(neuer Tab\)$/ })
      ).toBeInTheDocument();
    });
  });

  describe('opening', () => {
    it('calls onOpen before the link is followed, which it can stop', async () => {
      const onOpen = vi.fn((event: React.MouseEvent) => event.preventDefault());
      renderCard({ onOpen });
      const link = screen.getByRole('link');
      const click = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        link.dispatchEvent(click);
      });
      expect(onOpen).toHaveBeenCalledTimes(1);
      expect(click.defaultPrevented).toBe(true);
    });

    it('keeps the button while the file uploads, so it can be looked at before it’s sent', () => {
      renderCard({ isUploading: true, onOpen: () => {} });
      expect(screen.queryByRole('link')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'report.pdf' })
      ).toBeInTheDocument();
    });

    it('makes the name a button that calls onOpen when there’s no link', async () => {
      const user = userEvent.setup();
      const onOpen = vi.fn();
      renderCard({ file: picked('chart.png', 'image/png'), onOpen });
      const button = screen.getByRole('button', { name: 'chart.png' });
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveAccessibleDescription('PNG 3 bytes');
      await user.tab();
      expect(button).toHaveFocus();
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
      await user.click(button);
      expect(onOpen).toHaveBeenCalledTimes(3);
    });
  });

  describe('removing', () => {
    it('shows a remove button named for the file, from the keyboard too', async () => {
      const user = userEvent.setup();
      const onRemove = vi.fn();
      renderCard({ onRemove, linkTarget: '_self' });
      const button = screen.getByRole('button', { name: 'Remove report.pdf' });
      expect(button).toHaveClass('delete', 'is-small', 'file-card-remove');
      expect(button).toHaveAttribute('type', 'button');
      await user.tab();
      expect(screen.getByRole('link')).toHaveFocus();
      await user.tab();
      expect(button).toHaveFocus();
      await user.keyboard('{Enter}');
      await user.click(button);
      expect(onRemove).toHaveBeenCalledTimes(2);
    });

    it('names the button in the words given', () => {
      renderCard({
        onRemove: () => {},
        labels: { remove: name => `${name} entfernen` },
      });
      expect(
        screen.getByRole('button', { name: 'report.pdf entfernen' })
      ).toBeInTheDocument();
    });

    it('keeps the English for a label that comes back empty', () => {
      renderCard({ onRemove: () => {}, labels: { remove: () => '' } });
      expect(
        screen.getByRole('button', { name: 'Remove report.pdf' })
      ).toBeInTheDocument();
    });

    it('has no remove button without onRemove', () => {
      renderCard();
      expect(screen.queryByRole('button')).toBeNull();
    });
  });

  describe('uploading', () => {
    it('shows a progress bar named for the file, and no link yet', () => {
      const { container } = renderCard({ isUploading: true, progress: 40 });
      const bar = screen.getByRole('progressbar', {
        name: 'Uploading report.pdf',
      });
      expect(bar).toHaveAttribute('value', '40');
      expect(bar).toHaveAttribute('max', '100');
      expect(bar).toHaveClass('progress', 'is-small', 'file-card-progress');
      expect(container.firstChild).toHaveClass('is-uploading');
      expect(screen.queryByRole('link')).toBeNull();
    });

    it('is indeterminate with no progress', () => {
      renderCard({ isUploading: true });
      expect(screen.getByRole('progressbar')).not.toHaveAttribute('value');
    });

    it.each([
      [150, '100'],
      [-5, '0'],
      [Number.NaN, null],
    ])('reads a progress of %s as %s', (progress, value) => {
      renderCard({ isUploading: true, progress });
      const bar = screen.getByRole('progressbar');
      if (value === null) expect(bar).not.toHaveAttribute('value');
      else expect(bar).toHaveAttribute('value', value);
    });

    it('names the bar in the words given', () => {
      renderCard({
        isUploading: true,
        labels: { uploading: name => `${name} wird hochgeladen` },
      });
      expect(
        screen.getByRole('progressbar', {
          name: 'report.pdf wird hochgeladen',
        })
      ).toBeInTheDocument();
    });

    it('has no bar once it’s done', () => {
      const { container, rerender } = renderCard({ isUploading: true });
      rerender(<FileCard file={REPORT} isUploading={false} />);
      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(container.firstChild).not.toHaveClass('is-uploading');
      expect(screen.getByRole('link')).toBeInTheDocument();
    });
  });

  describe('an error', () => {
    it('says what went wrong in words, in place of the progress bar and the link', () => {
      const { container } = renderCard({
        isUploading: true,
        error: 'The file is over 20 MB.',
        onOpen: () => {},
      });
      const message = screen.getByText('The file is over 20 MB.');
      expect(message).toHaveClass('help', 'is-danger', 'file-card-error');
      // A div, so an error of block content nests in it.
      expect(message.tagName).toBe('DIV');
      expect(container.firstChild).toHaveClass('is-danger');
      expect(container.firstChild).not.toHaveClass('is-uploading');
      expect(screen.queryByRole('progressbar')).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'report.pdf' })
      ).toHaveAccessibleDescription('PDF 1.2 MB The file is over 20 MB.');
    });

    it('says “Upload failed”, or labels.failed, for an error of true', () => {
      const { rerender } = renderCard({ error: true });
      expect(screen.getByText('Upload failed')).toBeInTheDocument();
      rerender(
        <FileCard
          file={REPORT}
          error
          labels={{ failed: 'Hochladen fehlgeschlagen' }}
        />
      );
      expect(screen.getByText('Hochladen fehlgeschlagen')).toBeInTheDocument();
    });

    it.each([false, null, ''])('has none for %j', error => {
      const { container } = renderCard({ error });
      expect(container.firstChild).not.toHaveClass('is-danger');
      expect(container.querySelector('.file-card-error')).toBeNull();
      expect(screen.getByRole('link')).toBeInTheDocument();
    });

    it('announces an error once when it arrives, and not one it starts with', async () => {
      vi.useFakeTimers();
      try {
        const { rerender } = renderCard({ isUploading: true });
        const region = screen.getByRole('status');
        rerender(<FileCard file={REPORT} error="Network error" />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(region).toHaveTextContent('report.pdf: Network error');
        rerender(<FileCard file={REPORT} error="Network error" />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(2000);
        });
        expect(region.textContent).toBe('');
        // Cleared, then failed again: announced again.
        rerender(<FileCard file={REPORT} isUploading />);
        rerender(<FileCard file={REPORT} error />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(region).toHaveTextContent('report.pdf: Upload failed');
      } finally {
        vi.useRealTimers();
      }
    });

    it('announces nothing for an error with no words', async () => {
      vi.useFakeTimers();
      try {
        const { rerender } = renderCard();
        rerender(<FileCard file={REPORT} error={<span className="mark" />} />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(screen.getByRole('status').textContent).toBe('');
      } finally {
        vi.useRealTimers();
      }
    });

    it('announces an error again when its words change, and not when an element is rendered again', async () => {
      vi.useFakeTimers();
      try {
        const { rerender } = renderCard({ isUploading: true });
        const region = screen.getByRole('status');
        rerender(<FileCard file={REPORT} error="File too large" />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(2000);
        });
        rerender(<FileCard file={REPORT} error="Network error" />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(region).toHaveTextContent('report.pdf: Network error');
        await act(async () => {
          await vi.advanceTimersByTimeAsync(2000);
        });
        rerender(<FileCard file={REPORT} error={<b>Offline</b>} />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(region).toHaveTextContent('report.pdf: Offline');
        await act(async () => {
          await vi.advanceTimersByTimeAsync(2000);
        });
        rerender(<FileCard file={REPORT} error={<b>Offline</b>} />);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(region.textContent).toBe('');
      } finally {
        vi.useRealTimers();
      }
    });

    it('doesn’t announce the error a card mounts with', async () => {
      vi.useFakeTimers();
      try {
        renderCard({ error: 'Network error' });
        await act(async () => {
          await vi.advanceTimersByTimeAsync(200);
        });
        expect(screen.getByRole('status').textContent).toBe('');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('thumbnails', () => {
    it('loads an image’s thumbnail from its URL, with no referrer and no alt', () => {
      const { container } = renderCard({ file: PHOTO });
      const image = container.querySelector('img')!;
      expect(image).toHaveAttribute('src', PHOTO.url);
      expect(image).toHaveAttribute('alt', '');
      expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
      expect(image).toHaveAttribute('loading', 'lazy');
      expect(image).toHaveClass('file-card-thumbnail');
      expect(container.querySelector('.file-card-preview svg')).toBeNull();
    });

    it('takes alt text when the picture says more than the name', () => {
      renderCard({ file: PHOTO, alt: 'A beach at sunset' });
      expect(screen.getByAltText('A beach at sunset')).toBeInTheDocument();
    });

    it('shows the icon instead with showThumbnail off, for a refused URL, or once it fails to load', () => {
      const { container, rerender } = renderCard({
        file: PHOTO,
        showThumbnail: false,
      });
      expect(container.querySelector('img')).toBeNull();
      rerender(
        <FileCard file={{ ...PHOTO, url: 'javascript:alert(1)//.png' }} />
      );
      expect(container.querySelector('img')).toBeNull();
      rerender(<FileCard file={PHOTO} />);
      fireEvent.error(container.querySelector('img')!);
      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('.file-card-preview svg')).not.toBeNull();
      // Another address gets its own try.
      rerender(<FileCard file={{ ...PHOTO, url: `${PHOTO.url}?v=2` }} />);
      expect(container.querySelector('img')).not.toBeNull();
    });

    it('draws the icon given in place of the document icon, or none for null', () => {
      const { container, rerender } = renderCard({
        icon: <span className="my-icon" aria-hidden="true" />,
      });
      expect(
        container.querySelector('.file-card-preview .my-icon')
      ).not.toBeNull();
      expect(container.querySelector('.file-card-preview svg')).toBeNull();
      rerender(<FileCard file={REPORT} icon={null} />);
      expect(
        container.querySelector('.file-card-preview')
      ).toBeEmptyDOMElement();
    });

    it('takes a rooted path a <base> moves to another site as on another site', () => {
      const base = document.createElement('base');
      base.href = 'http://cdn.example/';
      document.head.appendChild(base);
      try {
        const { container } = renderCard({
          file: { ...PHOTO, url: '/img/beach.png' },
          download: true,
        });
        // Plain http from another site, so no thumbnail, and no download a
        // browser would ignore.
        expect(container.querySelector('img')).toBeNull();
        const link = screen.getByRole('link');
        expect(link).toHaveAttribute('href', '/img/beach.png');
        expect(link).not.toHaveAttribute('download');
      } finally {
        base.remove();
      }
    });

    it('loads no thumbnail over plain http from another site, and does from the page’s own', () => {
      const { container, rerender } = renderCard({
        file: { ...PHOTO, url: 'http://files.example/beach.png' },
      });
      expect(container.querySelector('img')).toBeNull();
      // Still a link, which takes a click.
      expect(screen.getByRole('link')).toHaveAttribute(
        'href',
        'http://files.example/beach.png'
      );
      rerender(<FileCard file={{ ...PHOTO, url: '/files/beach.png' }} />);
      expect(container.querySelector('img')).toHaveAttribute(
        'src',
        '/files/beach.png'
      );
      const data = 'data:image/png;base64,iVBORw0KGgo=';
      rerender(<FileCard file={{ ...PHOTO, url: data }} />);
      expect(container.querySelector('img')).toHaveAttribute('src', data);
    });

    describe('of a File', () => {
      let made: string[];
      let revoked: string[];
      const original = {
        create: URL.createObjectURL,
        revoke: URL.revokeObjectURL,
      };

      beforeEach(() => {
        made = [];
        revoked = [];
        URL.createObjectURL = vi.fn(() => {
          const url = `blob:https://chat.example/${made.length}`;
          made.push(url);
          return url;
        });
        URL.revokeObjectURL = vi.fn((url: string) => {
          revoked.push(url);
        });
      });

      afterEach(() => {
        URL.createObjectURL = original.create;
        URL.revokeObjectURL = original.revoke;
      });

      it('reads the thumbnail from the file, and lets it go when the file changes or the card leaves', () => {
        const first = picked('one.png', 'image/png');
        const { container, rerender, unmount } = render(
          <FileCard file={first} />
        );
        expect(container.querySelector('img')).toHaveAttribute('src', made[0]);
        expect(URL.createObjectURL).toHaveBeenCalledWith(first);
        expect(screen.queryByRole('link')).toBeNull();
        expect(screen.getByText('one.png')).toBeInTheDocument();

        const second = picked('two.png', 'image/png');
        rerender(<FileCard file={second} />);
        expect(revoked).toEqual([made[0]]);
        expect(container.querySelector('img')).toHaveAttribute('src', made[1]);

        rerender(<FileCard file={second} showThumbnail={false} />);
        expect(revoked).toEqual([made[0], made[1]]);
        expect(container.querySelector('img')).toBeNull();

        // Turned back on, the card never renders the URL it revoked.
        const seen = new MutationObserver(() => {});
        seen.observe(container, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeOldValue: true,
        });
        rerender(<FileCard file={second} />);
        const records = seen.takeRecords();
        seen.disconnect();
        expect(container.querySelector('img')).toHaveAttribute('src', made[2]);
        expect(
          records.some(
            record =>
              record.oldValue === made[1] ||
              Array.from(record.addedNodes).some(
                node =>
                  node instanceof Element &&
                  node.querySelector('img')?.getAttribute('src') === made[1]
              )
          )
        ).toBe(false);
        unmount();
        expect(revoked).toEqual(made);
      });

      it('makes no URL for a file that isn’t an image', () => {
        const { container } = render(
          <FileCard file={picked('notes.txt', 'text/plain', 1500)} />
        );
        expect(URL.createObjectURL).not.toHaveBeenCalled();
        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('.file-card-meta')).toHaveTextContent(
          'TXT · 1.5 kB'
        );
      });
    });

    it('shows the icon for an image File where the browser can’t make an object URL', () => {
      const original = URL.createObjectURL;
      // A runtime with no object URLs.
      (URL as { createObjectURL?: unknown }).createObjectURL = undefined;
      try {
        const { container } = render(
          <FileCard file={picked('one.png', 'image/png')} />
        );
        expect(container.querySelector('img')).toBeNull();
        expect(
          container.querySelector('.file-card-preview svg')
        ).not.toBeNull();
      } finally {
        URL.createObjectURL = original;
      }
    });
  });

  describe('the root', () => {
    it('forwards its ref, attributes, classes, styles and helper props', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <FileCard
          ref={ref}
          file={REPORT}
          id="attachment-1"
          className="mine"
          style={{ maxWidth: '10rem' }}
          mt="2"
          textColor="primary"
          bgColor="light"
          data-testid="card"
        />
      );
      const root = container.firstChild as HTMLElement;
      expect(ref.current).toBe(root);
      expect(root.tagName).toBe('DIV');
      expect(root).toHaveAttribute('id', 'attachment-1');
      expect(root).toHaveAttribute('data-testid', 'card');
      expect(root).toHaveClass(
        'file-card',
        'mine',
        'mt-2',
        'has-text-primary',
        'has-background-light'
      );
      expect(root.style.maxWidth).toBe('10rem');
    });

    it('prefixes every class with the ConfigProvider’s classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <FileCard file={PHOTO} onRemove={() => {}} isUploading mt="2" />
          <FileCard file={REPORT} error onOpen={() => {}} />
        </ConfigProvider>
      );
      const [uploading, failed] = Array.from(
        container.querySelectorAll<HTMLElement>(':scope > div')
      );
      expect(uploading).toHaveClass(
        'bestax-file-card',
        'bestax-is-uploading',
        'bestax-mt-2'
      );
      for (const part of [
        'preview',
        'thumbnail',
        'body',
        'name',
        'meta',
        'progress',
        'remove',
      ]) {
        expect(
          uploading.querySelector(`.bestax-file-card-${part}`)
        ).not.toBeNull();
      }
      expect(uploading.querySelector('.bestax-progress')).not.toBeNull();
      expect(uploading.querySelector('.bestax-delete')).not.toBeNull();
      expect(failed).toHaveClass('bestax-file-card', 'bestax-is-danger');
      expect(failed.querySelector('.bestax-file-card-icon')).not.toBeNull();
      expect(
        failed.querySelector(
          '.bestax-help.bestax-is-danger.bestax-file-card-error'
        )
      ).not.toBeNull();
      expect(
        container.querySelector('[class*="file-card"]:not([class*="bestax-"])')
      ).toBeNull();
    });

    it('gives each card its own ids', () => {
      render(
        <>
          <FileCard file={REPORT} />
          <FileCard file={PHOTO} />
        </>
      );
      const [one, two] = screen.getAllByRole('link');
      expect(one.getAttribute('aria-describedby')).not.toBe(
        two.getAttribute('aria-describedby')
      );
      expect(screen.getAllByText(/^PNG/)[0].closest('span')).toHaveTextContent(
        'PNG · 48 kB'
      );
    });
  });

  describe('server rendering', () => {
    it('renders a stored file’s link and thumbnail, and hydrates to the same', () => {
      const element = (
        <>
          <FileCard file={REPORT} onRemove={() => {}} />
          <FileCard file={{ ...PHOTO, url: '/files/beach.png' }} />
        </>
      );
      const html = renderToString(element);
      expect(html).toContain('href="https://files.example/report.pdf"');
      expect(html).toContain('src="/files/beach.png"');
      const container = document.createElement('div');
      container.innerHTML = html;
      document.body.appendChild(container);
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const onRecoverableError = vi.fn();
      try {
        act(() => {
          hydrateRoot(container, element, { onRecoverableError });
        });
        // React 19 reports a mismatch here, React 18 on the console.
        expect(onRecoverableError).not.toHaveBeenCalled();
        expect(errors).not.toHaveBeenCalled();
        expect(container.querySelector('img')).toHaveAttribute(
          'src',
          '/files/beach.png'
        );
      } finally {
        errors.mockRestore();
        container.remove();
      }
    });

    it('hydrates as the server rendered under a <base> on another site, then takes the page’s origin', () => {
      const element = (
        <FileCard
          file={{ ...REPORT, url: '/files/report.pdf' }}
          download
          linkTarget="_self"
        />
      );
      const html = renderToString(element);
      expect(html).toContain('download="report.pdf"');
      const base = document.createElement('base');
      base.href = 'https://cdn.example/';
      document.head.appendChild(base);
      const container = document.createElement('div');
      container.innerHTML = html;
      document.body.appendChild(container);
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      const onRecoverableError = vi.fn();
      try {
        act(() => {
          hydrateRoot(container, element, { onRecoverableError });
        });
        // React 19 reports a mismatch here, React 18 on the console.
        expect(onRecoverableError).not.toHaveBeenCalled();
        expect(errors).not.toHaveBeenCalled();
        // Hydrated, the rooted path is on the CDN, where a browser ignores
        // `download`, so the link opens it and says nothing of a download.
        const link = container.querySelector('a')!;
        expect(link).not.toHaveAttribute('download');
        expect(link).toHaveTextContent(/^report\.pdf$/);
      } finally {
        errors.mockRestore();
        container.remove();
        base.remove();
      }
    });
  });
});
