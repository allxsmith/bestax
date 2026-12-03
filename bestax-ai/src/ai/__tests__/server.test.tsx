// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { textAdapter } from '../chat/text';
import { useChat } from '../useChat';
import { useConvos } from '../useConvos';

describe('on the server', () => {
  it('renders what it was given, and fetches nothing', () => {
    const fetch = vi.fn();
    function Page() {
      const chat = useChat({
        adapter: textAdapter({ fetch }),
        defaultMessages: [
          { id: 'a', role: 'assistant', status: 'done', parts: [] },
        ],
      });
      const convos = useConvos({
        defaultConversations: [{ id: 'c', title: 'Plans', createdAt: 1 }],
        defaultActiveId: 'c',
      });
      return (
        <p>{`${chat.messages.length} ${chat.status} ${convos.active?.title}`}</p>
      );
    }
    expect(renderToString(<Page />)).toBe('<p>1 idle Plans</p>');
    expect(fetch).not.toHaveBeenCalled();
  });
});
