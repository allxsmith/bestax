// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { ChatThread } from '../ChatThread';

describe('ChatThread on the server', () => {
  it('renders the log and its messages, with no jump button and no warning', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const html = renderToString(
      <ChatThread isStreaming height={320}>
        <p>Question</p>
        <p>Reply</p>
      </ChatThread>
    );
    expect(html).toContain('role="log"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('<p>Question</p><p>Reply</p>');
    expect(html).toContain('role="status"');
    expect(html).not.toContain('<button');
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
