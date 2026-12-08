// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { FileCard } from '../FileCard';

describe('FileCard on the server', () => {
  it('renders a path rooted at the site as the path, and refuses one relative to the page', () => {
    const html = renderToString(
      <>
        <FileCard
          file={{
            name: 'beach.png',
            mediaType: 'image/png',
            url: '/files/beach.png?v=2',
          }}
        />
        <FileCard file={{ name: 'notes.txt', url: 'files/notes.txt' }} />
      </>
    );
    expect(html).toContain('href="/files/beach.png?v=2"');
    expect(html).toContain('src="/files/beach.png?v=2"');
    expect(html).not.toContain('files/notes.txt');
  });

  it('renders a File with no thumbnail, which the browser reads once the card is on screen', () => {
    const html = renderToString(
      <FileCard file={new File(['x'], 'one.png', { type: 'image/png' })} />
    );
    expect(html).toContain('one.png');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('href=');
  });
});
