import { createRef } from 'react';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import {
  Avatar,
  Button,
  ConfigProvider,
  LocaleProvider,
} from '@allxsmith/bestax-bulma';
import { ChatEntry, type ChatEntryProps } from '../ChatEntry';
import { Markdown } from '../Markdown';
import { useChat } from '../useChat';
import { scriptedAdapter } from '../chat/scripted';
import type { ChatMessage } from '../chat/types';

const renderEntry = (props: Partial<ChatEntryProps> = {}) =>
  render(
    <ChatEntry sender="assistant" {...props}>
      {props.children ?? 'Hello there.'}
    </ChatEntry>
  );

const SENT = new Date('2026-03-04T15:06:00Z');

describe('ChatEntry', () => {
  describe('who sent it', () => {
    it.each([
      ['user', 'You'],
      ['assistant', 'Assistant'],
      ['system', 'System'],
    ] as const)(
      'names a %s message after its sender, through a heading',
      (sender, name) => {
        renderEntry({ sender });
        const article = screen.getByRole('article', { name });
        const heading = within(article).getByRole('heading', { level: 2 });
        expect(heading).toHaveTextContent(name);
        expect(article).toHaveAttribute('aria-labelledby', heading.id);
      }
    );

    it('takes a name in place of the word for its sender', () => {
      renderEntry({ sender: 'assistant', name: 'Atlas' });
      expect(
        screen.getByRole('article', { name: 'Atlas' })
      ).toBeInTheDocument();
    });

    it('names a message after its sender when its name is empty', () => {
      for (const name of ['', null, false]) {
        const { unmount } = renderEntry({ sender: 'user', name });
        expect(
          screen.getByRole('article', { name: 'You' })
        ).toBeInTheDocument();
        unmount();
      }
    });

    it('hides the name visually unless showName is set, and reads it either way', () => {
      const { rerender } = renderEntry();
      expect(screen.getByRole('heading')).toHaveClass(
        'chat-entry-name',
        'is-sr-only'
      );
      rerender(
        <ChatEntry sender="assistant" showName>
          Hi
        </ChatEntry>
      );
      const heading = screen.getByRole('heading');
      expect(heading).not.toHaveClass('is-sr-only');
      expect(heading.parentElement).toHaveClass('chat-entry-header');
    });

    it('renders the name as the heading nameAs gives, and h2 for a value it does not know', () => {
      const { rerender } = renderEntry({ nameAs: 'h4' });
      expect(screen.getByRole('heading', { level: 4 })).toBeInTheDocument();
      rerender(
        <ChatEntry
          sender="assistant"
          nameAs={'p' as unknown as ChatEntryProps['nameAs']}
        >
          Hi
        </ChatEntry>
      );
      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
    });

    it('names a sender it does not know as the assistant', () => {
      renderEntry({
        sender: 'tool' as unknown as ChatEntryProps['sender'],
      });
      expect(
        screen.getByRole('article', { name: 'Assistant' })
      ).toBeInTheDocument();
    });
  });

  describe('look', () => {
    it("draws a user's message in a bubble and an assistant's as prose", () => {
      const { container, rerender } = renderEntry({ sender: 'user' });
      const root = container.firstElementChild!;
      expect(root.tagName).toBe('ARTICLE');
      expect(root).toHaveClass('chat-entry', 'is-user', 'has-bubble');
      rerender(<ChatEntry sender="assistant">Hi</ChatEntry>);
      expect(root).toHaveClass('chat-entry', 'is-assistant');
      expect(root).not.toHaveClass('has-bubble');
      rerender(<ChatEntry sender="system">Hi</ChatEntry>);
      expect(root).toHaveClass('is-system');
      expect(root).not.toHaveClass('has-bubble');
    });

    it('takes hasBubble over the look its sender gives', () => {
      const { container, rerender } = renderEntry({
        sender: 'assistant',
        hasBubble: true,
      });
      expect(container.firstElementChild).toHaveClass('has-bubble');
      rerender(
        <ChatEntry sender="user" hasBubble={false}>
          Hi
        </ChatEntry>
      );
      expect(container.firstElementChild).not.toHaveClass('has-bubble');
    });

    it('puts what it says in its content part, and leaves the part out when it says nothing', () => {
      const { container, rerender } = renderEntry({ children: 'Hi there' });
      expect(container.querySelector('.chat-entry-content')).toHaveTextContent(
        'Hi there'
      );
      for (const empty of [null, false, '', [null, false]]) {
        rerender(<ChatEntry sender="assistant">{empty}</ChatEntry>);
        expect(container.querySelector('.chat-entry-content')).toBeNull();
      }
    });

    it('renders an avatar and actions only when given', () => {
      const { container, rerender } = renderEntry({
        avatar: <Avatar name="Atlas" alt="" />,
        actions: <Button size="small">Copy</Button>,
      });
      expect(
        container.querySelector('.chat-entry-avatar .avatar')
      ).toBeInTheDocument();
      expect(
        within(
          container.querySelector<HTMLElement>('.chat-entry-actions')!
        ).getByRole('button', { name: 'Copy' })
      ).toBeInTheDocument();
      rerender(
        <ChatEntry sender="assistant" avatar={null} actions={false}>
          Hi
        </ChatEntry>
      );
      expect(container.querySelector('.chat-entry-avatar')).toBeNull();
      expect(container.querySelector('.chat-entry-actions')).toBeNull();
    });

    it('puts the helper props, className, attributes and ref on the article', () => {
      const ref = createRef<HTMLElement>();
      const { container } = render(
        <ChatEntry
          ref={ref}
          sender="user"
          className="mine"
          mb="5"
          textColor="primary"
          bgColor="light"
          data-id="m1"
        >
          Hi
        </ChatEntry>
      );
      const root = container.firstElementChild!;
      expect(ref.current).toBe(root);
      expect(root).toHaveClass(
        'mine',
        'mb-5',
        'has-text-primary',
        'has-background-light'
      );
      expect(root).toHaveAttribute('data-id', 'm1');
    });

    it('prefixes its classes under a ConfigProvider classPrefix', () => {
      const { container } = render(
        <ConfigProvider classPrefix="bestax-">
          <ChatEntry
            sender="user"
            status="error"
            time={SENT}
            avatar={<span>A</span>}
            actions={<span>B</span>}
          >
            Hi
          </ChatEntry>
          <ChatEntry sender="assistant" status="streaming" />
        </ConfigProvider>
      );
      const [user, assistant] = Array.from(container.children);
      expect(user).toHaveClass(
        'bestax-chat-entry',
        'bestax-is-user',
        'bestax-has-bubble'
      );
      for (const part of [
        'avatar',
        'body',
        'header',
        'time',
        'content',
        'status',
        'actions',
      ]) {
        expect(
          user.querySelector(`.bestax-chat-entry-${part}`)
        ).toBeInTheDocument();
      }
      expect(user.querySelector('.bestax-chat-entry-name')).toHaveClass(
        'bestax-is-sr-only'
      );
      expect(user.querySelector('.bestax-chat-entry-status')).toHaveClass(
        'bestax-is-danger'
      );
      expect(assistant).toHaveClass('bestax-is-assistant');
      expect(
        assistant.querySelectorAll('.bestax-chat-entry-indicator-dot')
      ).toHaveLength(3);
      expect(
        assistant.querySelector(
          '.bestax-chat-entry-indicator .bestax-is-sr-only'
        )
      ).toHaveTextContent('Replying');
      expect(
        container.querySelector('[class*="chat-entry"]:not([class*="bestax-"])')
      ).toBeNull();
    });
  });

  describe('time', () => {
    it('writes when it was sent in a time element, in the locale', () => {
      const { container, rerender } = render(
        <LocaleProvider locale="en-US">
          <ChatEntry
            sender="user"
            time={SENT}
            timeFormat={{ timeZone: 'UTC', timeStyle: 'short' }}
          >
            Hi
          </ChatEntry>
        </LocaleProvider>
      );
      const time = container.querySelector('time')!;
      expect(time).toHaveClass('chat-entry-time');
      expect(time).toHaveAttribute('dateTime', '2026-03-04T15:06:00.000Z');
      expect(time).toHaveTextContent(/^3:06\sPM$/);
      rerender(
        <LocaleProvider locale="de-DE">
          <ChatEntry
            sender="user"
            time={SENT.getTime()}
            timeFormat={{ timeZone: 'UTC', timeStyle: 'short' }}
          >
            Hi
          </ChatEntry>
        </LocaleProvider>
      );
      expect(container.querySelector('time')).toHaveTextContent('15:06');
    });

    it('writes a short time by default', () => {
      const { container } = render(
        <LocaleProvider locale="en-US">
          <ChatEntry sender="user" time={SENT}>
            Hi
          </ChatEntry>
        </LocaleProvider>
      );
      const expected = new Intl.DateTimeFormat('en-US', {
        timeStyle: 'short',
      }).format(SENT);
      expect(container.querySelector('time')).toHaveTextContent(expected);
    });

    it('takes timeFormat', () => {
      const { container } = render(
        <LocaleProvider locale="en-US">
          <ChatEntry
            sender="user"
            time={SENT}
            timeFormat={{ timeZone: 'UTC', dateStyle: 'medium' }}
          >
            Hi
          </ChatEntry>
        </LocaleProvider>
      );
      expect(container.querySelector('time')).toHaveTextContent('Mar 4, 2026');
    });

    it('makes no formatter for a message with no time, so options Intl refuses throw only where used', () => {
      const refused = { timeStyle: 'short', hour: '2-digit' } as const;
      expect(() =>
        renderEntry({ sender: 'system', timeFormat: refused })
      ).not.toThrow();
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      expect(() =>
        render(
          <ChatEntry sender="user" time={SENT} timeFormat={refused}>
            Hi
          </ChatEntry>
        )
      ).toThrow(TypeError);
      errors.mockRestore();
    });

    it('leaves the time out when there is none, or it is not a date', () => {
      const { container, rerender } = renderEntry();
      expect(container.querySelector('time')).toBeNull();
      expect(container.querySelector('.chat-entry-header')).toBeNull();
      rerender(
        <ChatEntry sender="assistant" time={Number.NaN}>
          Hi
        </ChatEntry>
      );
      expect(container.querySelector('time')).toBeNull();
      // An untyped caller's null is no time, not the epoch.
      rerender(
        <ChatEntry sender="assistant" time={null as unknown as number}>
          Hi
        </ChatEntry>
      );
      expect(container.querySelector('time')).toBeNull();
    });

    it('sits beside a shown name, in the header', () => {
      const { container } = renderEntry({ showName: true, time: SENT });
      const header = container.querySelector('.chat-entry-header')!;
      expect(header.children[0]).toHaveClass('chat-entry-name');
      expect(header.children[1].tagName).toBe('TIME');
    });
  });

  describe('status', () => {
    it("says a user's message is sending while it's pending or streaming, and marks it busy", () => {
      for (const status of ['pending', 'streaming'] as const) {
        const { container, unmount } = renderEntry({ sender: 'user', status });
        const root = container.firstElementChild!;
        expect(root).toHaveAttribute('aria-busy', 'true');
        expect(root.querySelector('.chat-entry-status')).toHaveTextContent(
          'Sending'
        );
        expect(root.querySelector('.chat-entry-indicator')).toBeNull();
        unmount();
      }
    });

    it('draws dots under a reply on its way, says so in words, and marks it busy', () => {
      for (const status of ['pending', 'streaming'] as const) {
        const { container, unmount } = render(
          <ChatEntry sender="assistant" status={status} />
        );
        const root = container.firstElementChild!;
        expect(root).toHaveAttribute('aria-busy', 'true');
        const indicator = root.querySelector('.chat-entry-indicator')!;
        const dots = indicator.querySelectorAll('.chat-entry-indicator-dot');
        expect(dots).toHaveLength(3);
        dots.forEach(dot => expect(dot).toHaveAttribute('aria-hidden', 'true'));
        expect(indicator).toHaveTextContent('Replying');
        expect(indicator.querySelector('.is-sr-only')).toHaveTextContent(
          'Replying'
        );
        unmount();
      }
    });

    it('draws an indicator of the app’s in place of the dots, and still says so in words', () => {
      for (const status of ['pending', 'streaming'] as const) {
        const { container, unmount } = render(
          <ChatEntry
            sender="assistant"
            status={status}
            indicator={<span data-testid="mark" aria-hidden="true" />}
          />
        );
        const root = container.firstElementChild!;
        expect(root).toHaveAttribute('aria-busy', 'true');
        const indicator = root.querySelector('.chat-entry-indicator')!;
        expect(indicator.querySelector('[data-testid="mark"]')).not.toBeNull();
        expect(
          indicator.querySelectorAll('.chat-entry-indicator-dot')
        ).toHaveLength(0);
        expect(indicator.querySelector('.is-sr-only')).toHaveTextContent(
          'Replying'
        );
        unmount();
      }
    });

    it('keeps the dots for an indicator that renders nothing', () => {
      for (const indicator of [null, false, '']) {
        const { container, unmount } = render(
          <ChatEntry
            sender="assistant"
            status="pending"
            indicator={indicator}
          />
        );
        expect(
          container.querySelectorAll('.chat-entry-indicator-dot')
        ).toHaveLength(3);
        unmount();
      }
    });

    it('draws no indicator under a user’s message, or one that isn’t on its way', () => {
      const mark = <span data-testid="mark" />;
      const cases = [
        <ChatEntry key="user" sender="user" status="pending" indicator={mark}>
          Hi
        </ChatEntry>,
        <ChatEntry key="done" sender="assistant" status="done" indicator={mark}>
          Hi
        </ChatEntry>,
        <ChatEntry
          key="error"
          sender="assistant"
          status="error"
          indicator={mark}
        />,
        <ChatEntry
          key="aborted"
          sender="assistant"
          status="aborted"
          indicator={mark}
        />,
      ];
      for (const entry of cases) {
        const { container, unmount } = render(entry);
        expect(container.querySelector('[data-testid="mark"]')).toBeNull();
        unmount();
      }
    });

    it.each(['done', 'awaiting-action'] as const)(
      'adds nothing, and is not busy, when %s',
      status => {
        const { container } = renderEntry({ status });
        const root = container.firstElementChild!;
        expect(root).not.toHaveAttribute('aria-busy');
        expect(root.querySelector('.chat-entry-status')).toBeNull();
        expect(root.querySelector('.chat-entry-indicator')).toBeNull();
      }
    );

    it('is done by default', () => {
      const { container } = renderEntry();
      expect(container.firstElementChild).not.toHaveAttribute('aria-busy');
      expect(container.querySelector('.chat-entry-status')).toBeNull();
    });

    it('keeps an aria-busy the app sets', () => {
      const { container } = renderEntry({ 'aria-busy': true });
      expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
    });

    it('says a stopped message stopped', () => {
      const { container } = renderEntry({ status: 'aborted' });
      const status = container.querySelector('.chat-entry-status')!;
      expect(status).toHaveTextContent('Stopped');
      expect(status).not.toHaveClass('is-danger');
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('says a failed message failed, in words and in the danger color', () => {
      const { container } = renderEntry({ status: 'error' });
      const status = container.querySelector('.chat-entry-status')!;
      expect(status).toHaveClass('is-danger');
      expect(status).toHaveTextContent('Something went wrong.');
    });

    it('says what went wrong when it is given, and the default when it is empty', () => {
      const { container, rerender } = renderEntry({
        status: 'error',
        error: 'The model is busy. Try again in a minute.',
      });
      const status = () => container.querySelector('.chat-entry-status')!;
      expect(status()).toHaveTextContent(
        'The model is busy. Try again in a minute.'
      );
      rerender(
        <ChatEntry sender="assistant" status="error" error="">
          Hi
        </ChatEntry>
      );
      expect(status()).toHaveTextContent('Something went wrong.');
    });

    it('offers Retry on a failed message, described by what went wrong', async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();
      renderEntry({ status: 'error', error: 'Timed out.', onRetry });
      const retry = screen.getByRole('button', { name: 'Retry' });
      expect(retry).toHaveAccessibleDescription('Timed out.');
      expect(retry).toHaveAttribute('type', 'button');
      await user.click(retry);
      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(onRetry).toHaveBeenCalledWith();
    });

    it('reaches Retry from the keyboard and runs it with Enter and Space', async () => {
      const user = userEvent.setup();
      const onRetry = vi.fn();
      render(
        <>
          <button type="button">Before</button>
          <ChatEntry sender="assistant" status="error" onRetry={onRetry}>
            Hi
          </ChatEntry>
        </>
      );
      screen.getByRole('button', { name: 'Before' }).focus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
      expect(onRetry).toHaveBeenCalledTimes(2);
    });

    it('offers Retry only while the message has failed', () => {
      const onRetry = vi.fn();
      for (const status of [
        'pending',
        'streaming',
        'awaiting-action',
        'done',
        'aborted',
      ] as const) {
        const { unmount } = renderEntry({ status, onRetry });
        expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
        unmount();
      }
    });
  });

  describe('labels', () => {
    it('takes each word from labels, and keeps the default for one left out or empty', () => {
      const labels = {
        user: 'Du',
        assistant: 'Assistent',
        system: '',
        sending: 'Wird gesendet',
        replying: 'Antwortet',
        failed: 'Fehlgeschlagen.',
        stopped: 'Gestoppt',
        retry: 'Erneut',
      };
      const { container, rerender } = render(
        <ChatEntry sender="user" status="pending" labels={labels}>
          Hi
        </ChatEntry>
      );
      expect(screen.getByRole('article', { name: 'Du' })).toBeInTheDocument();
      expect(container.querySelector('.chat-entry-status')).toHaveTextContent(
        'Wird gesendet'
      );
      rerender(
        <ChatEntry sender="assistant" status="streaming" labels={labels} />
      );
      expect(
        screen.getByRole('article', { name: 'Assistent' })
      ).toHaveTextContent('Antwortet');
      rerender(
        <ChatEntry sender="system" status="aborted" labels={labels}>
          Hi
        </ChatEntry>
      );
      expect(screen.getByRole('article', { name: 'System' })).toHaveTextContent(
        'Gestoppt'
      );
      rerender(
        <ChatEntry
          sender="assistant"
          status="error"
          labels={labels}
          onRetry={() => {}}
        >
          Hi
        </ChatEntry>
      );
      expect(container.querySelector('.chat-entry-status')).toHaveTextContent(
        'Fehlgeschlagen.'
      );
      expect(
        screen.getByRole('button', { name: 'Erneut' })
      ).toBeInTheDocument();
    });
  });

  describe('on the server', () => {
    it('renders the message, and writes the time once it hydrates', async () => {
      const page = (
        <LocaleProvider locale="en-US">
          <ChatEntry
            sender="user"
            time={SENT}
            timeFormat={{ timeZone: 'UTC', timeStyle: 'short' }}
          >
            Hi
          </ChatEntry>
        </LocaleProvider>
      );
      const html = renderToString(page);
      expect(html).toContain('<article');
      expect(html).toMatch(/datetime="2026-03-04T15:06:00\.000Z"/i);
      expect(html).not.toContain('3:06');

      const container = document.createElement('div');
      container.innerHTML = html;
      document.body.appendChild(container);
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      await act(async () => {
        hydrateRoot(container, page);
      });
      expect(errors).not.toHaveBeenCalled();
      errors.mockRestore();
      expect(container.querySelector('time')).toHaveTextContent(/^3:06\sPM$/);
      container.remove();
    });
  });

  describe('with useChat', () => {
    /** A chat whose messages each map onto a ChatEntry in a line or two. */
    function Chat({ reply }: { reply: () => string | Promise<string> }) {
      const { messages, send, regenerate } = useChat({
        adapter: scriptedAdapter({ reply, delay: 0 }),
        maxRetries: 0,
      });
      return (
        <>
          <button type="button" onClick={() => void send('Hi')}>
            Send
          </button>
          {messages.map((message: ChatMessage) => (
            <ChatEntry
              key={message.id}
              sender={message.role}
              status={message.status}
              time={message.createdAt}
              error={message.error?.message}
              onRetry={() => void regenerate(message.id)}
            >
              {message.parts.map(part =>
                part.type === 'text' ? (
                  <Markdown
                    key={part.id}
                    content={part.text}
                    isStreaming={part.state === 'streaming'}
                  />
                ) : null
              )}
            </ChatEntry>
          ))}
        </>
      );
    }

    it('shows a question and its reply as a message each', async () => {
      const user = userEvent.setup();
      render(<Chat reply={() => 'Hello **there**.'} />);
      await user.click(screen.getByRole('button', { name: 'Send' }));
      const reply = await screen.findByRole('article', { name: 'Assistant' });
      await waitFor(() => expect(reply).not.toHaveAttribute('aria-busy'));
      expect(screen.getByRole('article', { name: 'You' })).toHaveTextContent(
        'Hi'
      );
      expect(reply.querySelector('strong')).toHaveTextContent('there');
    });

    it('offers Retry on a reply that failed, which asks again', async () => {
      const user = userEvent.setup();
      let calls = 0;
      render(
        <Chat
          reply={() => {
            calls += 1;
            if (calls === 1) throw new Error('Overloaded');
            return 'Second time lucky.';
          }}
        />
      );
      await user.click(screen.getByRole('button', { name: 'Send' }));
      const retry = await screen.findByRole('button', { name: 'Retry' });
      await user.click(retry);
      await waitFor(() =>
        expect(
          screen.getByRole('article', { name: 'Assistant' })
        ).toHaveTextContent('Second time lucky.')
      );
      expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    });
  });
});
