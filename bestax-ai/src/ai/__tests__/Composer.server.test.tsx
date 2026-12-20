// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { Composer } from '../Composer';

describe('Composer on the server', () => {
  it('renders the root, the text box, its bounds and both buttons', () => {
    const html = renderToString(
      <Composer
        defaultValue="Hello"
        placeholder="Ask anything"
        toolbar={<span>Tools</span>}
      />
    );
    expect(html).toContain('<div class="composer"');
    expect(html).not.toContain('<form');
    expect(html).toMatch(
      /<textarea[^>]*class="textarea has-auto-size composer-input"/
    );
    expect(html).toContain('--bulma-textarea-min-height:calc(1 * 1lh');
    expect(html).toContain('Hello</textarea>');
    expect(html).toContain('aria-label="Attach files"');
    expect(html).toContain('aria-label="Send"');
    expect(html).toContain(
      '<div class="composer-toolbar"><span>Tools</span></div>'
    );
  });

  it('renders the attached Files as cards, with no thumbnail until the browser reads one', () => {
    const html = renderToString(
      <Composer
        defaultFiles={[new File(['x'], 'shot.png', { type: 'image/png' })]}
      />
    );
    expect(html).toContain('aria-label="Attachments"');
    expect(html).toContain('shot.png');
    expect(html).not.toContain('<img');
  });
});
