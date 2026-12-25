import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import {
  Avatar,
  Block,
  Button,
  Buttons,
  CopyButton,
  Input,
} from '@allxsmith/bestax-bulma';
import { ChatEntry } from './ChatEntry';
import { ThinkingMark } from './ThinkingMark';
import { Markdown } from './Markdown';
import { useChat } from './useChat';
import { scriptedAdapter } from './chat/scripted';

const QUESTION =
  'How do I keep a search box from searching on every keystroke?';

const REPLY = `Debounce it: wait until the typing stops, then search.

- Clear the timer on each keystroke
- Pick a delay that feels **quick** but skips most keystrokes, around 300 ms`;

const SENT = new Date('2026-03-04T15:06:00');

const meta: Meta<typeof ChatEntry> = {
  title: 'AI/ChatEntry',
  component: ChatEntry,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'One message in a chat. A user’s message is a bubble at the inline end, an assistant’s is prose across the width, and a system message is small and centered. It takes what a message holds as props (sender, status, time) rather than reading a message, so a message from useChat maps onto it in a line or two. Each message is an article named by a heading that says who sent it, visually hidden unless showName is set, so a screen reader moves from message to message. A message on its way is aria-busy, and a failed one says so in words and offers Retry. Its styles are in the AI kit’s stylesheet.',
      },
    },
  },
  args: {
    sender: 'assistant',
    children: <Markdown content={REPLY} topHeadingAs="h3" />,
  },
  argTypes: {
    sender: {
      control: 'inline-radio',
      options: ['user', 'assistant', 'system'],
      description: 'Who sent it, which sets the look (a message’s role)',
    },
    name: {
      control: 'text',
      description: 'Who sent it, in words; the message’s heading',
    },
    showName: {
      control: 'boolean',
      description: 'Shows the name, which is otherwise visually hidden',
    },
    nameAs: {
      control: 'select',
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      description: 'The heading element the name renders as (default h2)',
    },
    avatar: {
      control: false,
      description: 'An avatar beside the message, at its own edge',
    },
    time: {
      control: 'date',
      description: 'When it was sent, shown in a time element',
    },
    timeFormat: {
      control: 'object',
      description: 'How the time is written, as Intl.DateTimeFormat takes it',
    },
    status: {
      control: 'select',
      options: [
        'pending',
        'streaming',
        'awaiting-action',
        'done',
        'error',
        'aborted',
      ],
      description: 'Where the message is in its life (a message’s status)',
    },
    indicator: {
      control: false,
      description:
        'Drawn in place of the three dots under a reply on its way, such as a ThinkingMark',
    },
    error: {
      control: 'text',
      description: 'What went wrong, shown under a failed message',
    },
    onRetry: {
      control: false,
      description: 'Adds a Retry button to a failed message',
    },
    hasBubble: {
      control: 'boolean',
      description: 'Draws the message in a bubble (default: a user’s does)',
    },
    actions: {
      control: false,
      description: 'Controls under the message, such as a copy button',
    },
    labels: {
      control: 'object',
      description: 'Translations for the words the message draws or says',
    },
    children: {
      control: false,
      description: 'What the message says: text, or a reply’s Markdown',
    },
  },
};

export default meta;
type Story = StoryObj<typeof ChatEntry>;

/** An assistant's reply: prose across the width, with no bubble. */
export const Default: Story = {};

/** A question and its reply, with avatars, names, times and a copy action. */
export const Conversation: Story = {
  render: () => (
    <>
      <ChatEntry
        sender="user"
        name="Ada"
        avatar={<Avatar name="Ada Lovelace" alt="" size="32x32" />}
        time={SENT}
      >
        {QUESTION}
      </ChatEntry>
      <ChatEntry
        sender="assistant"
        name="Atlas"
        showName
        avatar={<Avatar initials="AT" alt="" size="32x32" color="primary" />}
        time={SENT.getTime() + 4000}
        actions={<CopyButton value={REPLY} size="small" />}
      >
        <Markdown content={REPLY} topHeadingAs="h3" />
      </ChatEntry>
    </>
  ),
};

/** Each status, in words: sending, replying, stopped and failed. */
export const Statuses: Story = {
  render: () => (
    <>
      <ChatEntry sender="user" status="pending">
        {QUESTION}
      </ChatEntry>
      <ChatEntry sender="assistant" status="pending" />
      <ChatEntry sender="assistant" status="streaming">
        <Markdown content="Debounce it: wait until the typing" isStreaming />
      </ChatEntry>
      <ChatEntry sender="assistant" status="aborted">
        <Markdown content="Debounce it: wait until" />
      </ChatEntry>
      <ChatEntry
        sender="assistant"
        status="error"
        error="The model is busy. Try again in a minute."
        onRetry={fn()}
      />
    </>
  ),
};

/**
 * `indicator` draws your own mark in place of the three dots while a reply
 * is on its way, here a `ThinkingMark` of the logo. "Replying" is still
 * said beside it.
 */
export const WithIndicator: Story = {
  render: () => (
    <>
      <ChatEntry sender="user">{QUESTION}</ChatEntry>
      <ChatEntry
        sender="assistant"
        status="pending"
        indicator={<ThinkingMark src="/img/logo.svg" />}
      />
      <ChatEntry
        sender="assistant"
        status="streaming"
        indicator={<ThinkingMark src="/img/logo.svg" />}
      >
        <Markdown content="Debounce it: wait until the typing" isStreaming />
      </ChatEntry>
    </>
  ),
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelectorAll('.chat-entry-indicator .thinking-mark')
    ).toHaveLength(2);
    await expect(
      canvasElement.querySelector('.chat-entry-indicator-dot')
    ).toBeNull();
  },
};

/** A failed reply offers Retry, which the keyboard reaches. */
export const Failed: Story = {
  args: {
    status: 'error',
    error: 'The connection dropped before the reply finished.',
    onRetry: fn(),
    children: <Markdown content="Debounce it: wait until" />,
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const retry = canvas.getByRole('button', { name: 'Retry' });
    await expect(retry).toHaveAccessibleDescription(
      'The connection dropped before the reply finished.'
    );
    await userEvent.tab();
    await expect(retry).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onRetry).toHaveBeenCalledTimes(1);
  },
};

/** A reply in a bubble too, as a support chat draws both sides. */
export const Bubbles: Story = {
  render: () => (
    <>
      <ChatEntry sender="user">Is the store open on Sunday?</ChatEntry>
      <ChatEntry sender="assistant" hasBubble>
        Yes, from 10 to 4.
      </ChatEntry>
    </>
  ),
};

/** A system message: small, centered, and in the weak text color. */
export const System: Story = {
  render: () => (
    <>
      <ChatEntry sender="system">The conversation was renamed.</ChatEntry>
      <ChatEntry sender="user">Thanks!</ChatEntry>
    </>
  ),
};

/**
 * A chat on `useChat` with a scripted reply, each message mapped onto a
 * ChatEntry: its role, status, time and error, and its text through
 * Markdown. The first answer to every second question fails, to show Retry.
 */
export const WithUseChat: Story = {
  render: function WithUseChatStory() {
    const [draft, setDraft] = useState(QUESTION);
    const { messages, status, send, regenerate } = useChat({
      adapter: scriptedAdapter({
        reply: ({ messages: sent, trigger }) => {
          const asked = sent.filter(message => message.role === 'user').length;
          if (asked % 2 === 0 && trigger === 'send') {
            throw new Error('The model is busy.');
          }
          return REPLY;
        },
      }),
      maxRetries: 0,
    });
    const busy = status === 'submitted' || status === 'streaming';
    return (
      <>
        <Block role="log" aria-busy={busy}>
          {messages.map(message => (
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
                    topHeadingAs="h3"
                  />
                ) : null
              )}
            </ChatEntry>
          ))}
        </Block>
        <form
          onSubmit={event => {
            event.preventDefault();
            void send(draft);
          }}
        >
          <Input
            label="Message"
            value={draft}
            onChange={event => setDraft(event.target.value)}
          />
          <Buttons mt="3">
            <Button type="submit" color="primary" isDisabled={busy}>
              Send
            </Button>
          </Buttons>
        </form>
      </>
    );
  },
};
