import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Box, Button, Input, Paragraph } from '@allxsmith/bestax-bulma';
import { ChatThread, type ChatThreadProps } from './ChatThread';
import { Markdown } from './Markdown';
import { useChat } from './useChat';
import { scriptedAdapter } from './chat/scripted';
import type { ChatMessage } from './chat/types';

/** A finished message of plain text. */
const said = (
  id: string,
  role: 'user' | 'assistant',
  text: string
): ChatMessage => ({
  id,
  role,
  status: 'done',
  parts: [{ id: `${id}-text`, type: 'text', text, state: 'done' }],
});

const HISTORY: ChatMessage[] = [
  said('q1', 'user', 'What should a packing list for a weekend hike hold?'),
  said(
    'a1',
    'assistant',
    'Start with the **ten essentials**: navigation, a headlamp, sun protection, first aid, a knife, fire, shelter, and extra food, water and clothes.'
  ),
  said('q2', 'user', 'And for the food?'),
  said(
    'a2',
    'assistant',
    'Plan about **a pound a day** of light food that keeps:\n\n- Oats and dried fruit for breakfast\n- Wraps, cheese and nuts for lunch\n- A dehydrated meal for dinner'
  ),
  said('q3', 'user', 'How much water should I carry?'),
  said(
    'a3',
    'assistant',
    'About half a litre an hour of walking in mild weather, more in heat. Carry two litres and a filter if the trail passes water.'
  ),
];

const LONG_REPLY = `## Pacing a long day

Start slower than feels right. The first hour sets the rhythm for the rest
of the day, and a pace you can talk at is one you can hold.

1. **Warm up** for ten minutes on the flat before the first climb.
2. **Climb in small steps,** keeping your breathing even rather than your
   speed.
3. **Rest briefly and often:** five minutes an hour keeps your legs fresher
   than one long stop.
4. **Eat before you're hungry** and drink before you're thirsty.

On the way down, shorten your stride and keep your knees soft. Poles take a
surprising amount of the load off them.

> Turn back at the time you set before you started, wherever you are.

Check the weather the night before and again in the morning, and tell
someone where you're going and when you'll be back.`;

/** Each message as a plain element: the question in a box, the reply as Markdown. */
function Messages({ messages }: { messages: ChatMessage[] }) {
  return messages.map(message => {
    const text = message.parts
      .map(part => (part.type === 'text' ? part.text : ''))
      .join('');
    return message.role === 'user' ? (
      <Box key={message.id} alignSelf="flex-end">
        <Paragraph>{text}</Paragraph>
      </Box>
    ) : (
      <Markdown
        key={message.id}
        content={text}
        isStreaming={message.status === 'streaming'}
        topHeadingAs="h3"
      />
    );
  });
}

/** A chat on a scripted stream, so it runs with no server. */
function ScriptedChat(args: ChatThreadProps) {
  const [draft, setDraft] = useState('How should I pace a long day?');
  const [adapter] = useState(() =>
    scriptedAdapter({ reply: () => LONG_REPLY, delay: 20 })
  );
  const { messages, status, send, stop } = useChat({
    adapter,
    defaultMessages: HISTORY,
  });
  const busy = status === 'submitted' || status === 'streaming';

  return (
    <>
      <ChatThread {...args} isStreaming={busy}>
        <Messages messages={messages} />
      </ChatThread>
      <form
        onSubmit={event => {
          event.preventDefault();
          if (!draft.trim()) return;
          void send(draft);
          setDraft('');
        }}
      >
        <Input
          label="Message"
          mt="3"
          value={draft}
          onChange={event => setDraft(event.target.value)}
        />
        {busy ? (
          <Button type="button" onClick={stop}>
            Stop
          </Button>
        ) : (
          <Button type="submit" color="primary">
            Send
          </Button>
        )}
      </form>
    </>
  );
}

/** Waits for the thread to sit at its bottom, then scrolls it to the top. */
async function scrollToTop(region: HTMLElement) {
  await waitFor(() =>
    expect(
      region.scrollHeight - region.clientHeight - region.scrollTop
    ).toBeLessThan(2)
  );
  region.scrollTo({ top: 0, behavior: 'instant' });
}

const meta: Meta<typeof ChatThread> = {
  title: 'AI/ChatThread',
  component: ChatThread,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A conversation’s messages, oldest first, as a log that follows a reply as it streams in. At the bottom, it follows new content down. Scroll up and it stays where you left it, with a button to jump back to the latest. While a reply streams, it stops following before the question scrolls out of the top. The log is aria-busy while isStreaming is set, and the thread announces once when a reply starts and once when it ends.',
      },
    },
  },
  args: {
    height: 360,
  },
  argTypes: {
    children: {
      control: false,
      description: 'The messages, oldest first, each one child',
    },
    isStreaming: {
      control: 'boolean',
      description:
        'Set while a reply is on its way: the log is busy, and the thread announces the start and the end',
    },
    autoScroll: {
      control: 'boolean',
      description:
        'Follows new content down while at the bottom, and goes back to the bottom when a question arrives with its reply',
    },
    keepQuestionInView: {
      control: 'boolean',
      description:
        'Stops following a streaming reply before its question scrolls out of the top',
    },
    height: {
      control: 'text',
      description: 'The thread’s height: pixels, or any CSS length',
    },
    maxHeight: {
      control: 'text',
      description: 'The height it grows to with its messages, then scrolls',
    },
    labels: {
      control: 'object',
      description:
        'The jump button’s name and the two announcements, in your language',
    },
  },
};

export default meta;
type Story = StoryObj<typeof ChatThread>;

/** A finished conversation, which starts at the bottom. */
export const Default: Story = {
  render: args => (
    <ChatThread {...args}>
      <Messages messages={HISTORY} />
    </ChatThread>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = await canvas.findByRole('region', { name: 'Conversation' });
    await waitFor(() =>
      expect(
        region.scrollHeight - region.clientHeight - region.scrollTop
      ).toBeLessThan(2)
    );
    expect(canvas.getByRole('log')).toHaveAttribute('aria-busy', 'false');
  },
};

/**
 * Send the question. The thread follows the reply until the question
 * reaches the top, then stops so you read from the start, and the jump
 * button takes you to the end.
 */
export const Streaming: Story = {
  render: args => <ScriptedChat {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Send' }));
    const log = canvas.getByRole('log');
    await waitFor(() => expect(log).toHaveAttribute('aria-busy', 'true'));
    await waitFor(() => expect(log).toHaveAttribute('aria-busy', 'false'), {
      timeout: 15000,
    });
    const question = canvas.getByText('How should I pace a long day?');
    const region = canvas.getByRole('region', { name: 'Conversation' });
    // The question is still in view, at the top.
    const top = question.getBoundingClientRect().top;
    const regionTop = region.getBoundingClientRect().top;
    expect(top).toBeGreaterThanOrEqual(regionTop);
    expect(top - regionTop).toBeLessThan(region.clientHeight / 2);
    await userEvent.click(
      canvas.getByRole('button', { name: 'Jump to latest' })
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Jump to latest' })
      ).toBeNull()
    );
    expect(region).toHaveFocus();
  },
};

/** Scrolled up, the jump button shows, and takes you back to the latest. */
export const JumpToLatest: Story = {
  render: args => (
    <ChatThread {...args}>
      <Messages messages={[...HISTORY, ...HISTORY.map(rename)]} />
    </ChatThread>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = await canvas.findByRole('region', { name: 'Conversation' });
    await scrollToTop(region);
    const jump = await canvas.findByRole('button', { name: 'Jump to latest' });
    await userEvent.click(jump);
    await waitFor(() =>
      expect(
        region.scrollHeight - region.clientHeight - region.scrollTop
      ).toBeLessThan(2)
    );
    await waitFor(() =>
      expect(
        canvas.queryByRole('button', { name: 'Jump to latest' })
      ).toBeNull()
    );
  },
};

/** A copy of a message under another id, for a longer history. */
function rename(message: ChatMessage): ChatMessage {
  return { ...message, id: `${message.id}-again` };
}

/** With `keepQuestionInView` off, it follows the reply to its end. */
export const FollowToTheEnd: Story = {
  args: { keepQuestionInView: false },
  render: args => <ScriptedChat {...args} />,
};

/** Its words in another language, through `aria-label` and `labels`. */
export const Labels: Story = {
  args: {
    'aria-label': 'Unterhaltung',
    labels: {
      jumpToLatest: 'Zum Neuesten',
      replyStarted: 'Antwort beginnt',
      replyFinished: 'Antwort fertig',
    },
  },
  render: args => (
    <ChatThread {...args}>
      <Messages messages={[...HISTORY, ...HISTORY.map(rename)]} />
    </ChatThread>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = await canvas.findByRole('region', { name: 'Unterhaltung' });
    await scrollToTop(region);
    expect(
      await canvas.findByRole('button', { name: 'Zum Neuesten' })
    ).toBeInTheDocument();
  },
};
