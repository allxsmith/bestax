import {
  Avatar,
  Button,
  CopyButton,
  IconButton,
  Icon,
} from '@allxsmith/bestax-bulma';
import { ChatEntry, FileCard, Markdown } from '@allxsmith/bestax-ai';
import { kit } from 'kit';
const SAID: Record<string, string> = {
  user: 'What should a packing list for a weekend hike hold?',
  assistant:
    'Start with the ten essentials: navigation, a headlamp, sun protection, first aid, a knife, fire, shelter, and extra food, water and clothes.',
  system: 'The conversation was renamed.',
};
/** A bubble is as wide as its words, so these stay on one line. */
const SHORT: Record<string, string> = {
  user: 'And for the food?',
  assistant: 'Plan about a pound a day of light food.',
  system: 'The conversation was renamed.',
};
const SENT = new Date('2026-12-15T09:41:00-07:00');
const noop = () => {};
export default kit({
  name: 'ChatEntry',
  group: 'AI kit',
  sets: [
    {
      name: 'AI/ChatEntry',
      code: (v, p) => {
        const header = p.on('hasHeader'),
          named = header && p.on('showName'),
          error = v.status === 'error',
          bubble = v.hasBubble === 'true';
        p.none('time');
        return {
          hasBubble: bubble === (v.sender === 'user') ? undefined : bubble,
          name: named ? p.text('name') : undefined,
          showName: named,
          time: header && p.on('hasTime') ? () => {} : undefined,
          avatar: p.on('hasAvatar') ? p.slot('avatar') : undefined,
          actions: p.on('hasActions') ? p.slot('actions') : undefined,
          error: error ? p.text('error') : undefined,
          onRetry: error && p.on('onRetry') ? () => {} : undefined,
        };
      },
      of: ChatEntry,
      description:
        'One message in a thread: who sent it, what it says and how sending it went. `showName` and `hasTime` show once `hasHeader` is on, and `onRetry` only with `status` at error.',
      axes: {
        sender: ['assistant', 'user', 'system'],
        hasBubble: ['false', 'true'],
        status: [
          'done',
          'pending',
          'streaming',
          'awaiting-action',
          'error',
          'aborted',
        ],
      },
      cols: 'status',
      width: 480,
      render: v => (
        <ChatEntry
          sender={v.sender as 'user'}
          status={v.status as 'done'}
          hasBubble={v.hasBubble === 'true'}
          name="Sam"
          showName
          time={SENT}
          avatar={
            <Avatar
              initials="S"
              alt=""
              size="32x32"
              color={v.sender === 'assistant' ? 'primary' : undefined}
            />
          }
          error="The model is busy. Try again in a minute."
          onRetry={noop}
          actions={
            <>
              <IconButton size="small" aria-label="Good reply">
                <Icon name="thumbs-up" />
              </IconButton>
              <IconButton size="small" aria-label="Poor reply">
                <Icon name="thumbs-down" />
              </IconButton>
            </>
          }
        >
          {v.sender === 'assistant' && v.status === 'pending'
            ? undefined
            : (v.hasBubble === 'true' ? SHORT : SAID)[v.sender]}
        </ChatEntry>
      ),
      text: {
        name: '.chat-entry-name',
        time: '.chat-entry-time',
        error: 'div.chat-entry-status > p',
      },
      show: {
        hasHeader: { sel: '.chat-entry-header', def: false },
        showName: '.chat-entry-name:not(.is-sr-only)',
        hasTime: '.chat-entry-time',
        hasAvatar: { sel: '.chat-entry-avatar', def: false },
        hasActions: { sel: '.chat-entry-actions', def: false },
        onRetry: 'div.chat-entry-status .button',
      },
      slots: {
        avatar: '.chat-entry-avatar',
        children: '.chat-entry-content',
        actions: '.chat-entry-actions',
      },
      toVariant: p => ({
        hasBubble: String(p.hasBubble ?? p.sender === 'user'),
        status: p.status ?? 'done',
      }),
    },
  ],
  examples: [
    {
      title: 'A question and its answer',
      note: 'The question sits in a bubble at the end of the line. The reply is plain text across the width.',
      width: 900,
      render: () => (
        <>
          <ChatEntry sender="user" time={SENT}>
            And for the food?
          </ChatEntry>
          <ChatEntry
            sender="assistant"
            time={SENT.getTime() + 60000}
            actions={<CopyButton value="" size="small" />}
          >
            <Markdown
              content={
                'Plan about **a pound a day** of light food that keeps, such as oats, wraps, cheese and nuts.'
              }
            />
          </ChatEntry>
        </>
      ),
    },
    {
      title: 'With names and avatars',
      width: 900,
      render: () => (
        <>
          <ChatEntry
            sender="user"
            name="Mara Ellison"
            showName
            time={SENT}
            avatar={<Avatar initials="ME" alt="" size="32x32" />}
          >
            How much water should I carry?
          </ChatEntry>
          <ChatEntry
            sender="assistant"
            name="Atlas"
            showName
            time={SENT.getTime() + 60000}
            avatar={
              <Avatar initials="AT" alt="" size="32x32" color="primary" />
            }
          >
            About half a litre an hour of walking in mild weather, more in heat.
          </ChatEntry>
        </>
      ),
    },
    {
      title: 'A failed reply',
      note: 'It says what went wrong and offers another try.',
      width: 900,
      render: () => (
        <>
          <ChatEntry sender="user">Compare the two routes for me.</ChatEntry>
          <ChatEntry
            sender="assistant"
            status="error"
            error="The connection dropped before the reply finished."
            onRetry={noop}
          >
            The northern route is shorter, but
          </ChatEntry>
        </>
      ),
    },
  ],
  docs: {
    summary:
      'One message in a chat, from a person, an assistant or the system.',
    anatomy: [
      [
        'avatar',
        'Optional picture or initials beside the message, in the `avatar` slot.',
      ],
      [
        'header',
        "The sender's name and the time. Turn it on with `hasHeader`, then each part with `showName` and `hasTime`.",
      ],
      [
        'content',
        'What was said, in the `children` slot. For a reply, place AI/Markdown here.',
      ],
      [
        'status',
        'Words under the message: Sending, Stopped, or what went wrong.',
      ],
      [
        'actions',
        'Small buttons for the message, such as copy, in the `actions` slot.',
      ],
    ],
    usage: [
      'Set `sender` first. It decides the side, the size and the color of the message.',
      "A person's message has a bubble and an assistant's has none. Use `hasBubble` to change that, such as for a support chat with two people.",
      'Set the width of the instance to the width of the thread.',
      'Files in a message are FileCards in the `children` slot.',
      '`showName` and `hasTime` are parts of the header, so they show once `hasHeader` is on.',
      '`onRetry` adds a Retry button. It shows only with `status` at error.',
    ],
    dos: [
      'Write errors that say what happened and what to do.',
      'Keep actions to two or three small buttons.',
    ],
    donts: [
      "Don't show names and avatars in a chat with one person and one assistant. The side and the bubble say who spoke.",
      "Don't use a system message for anything that needs an answer.",
    ],
    states: [
      "pending is a message on its way. A person's says Sending, and a reply shows three dots.",
      'streaming is a reply that is still arriving, with the dots under it.',
      'awaiting-action is a reply that waits for a person, such as for an approval. It looks like done, and what you put in it asks the question.',
      'error shows what went wrong, with a Retry button when `onRetry` is set. aborted says Stopped.',
    ],
    a11y: [
      'Each message is an article named by its sender, also when the name is not shown.',
      'A status is words, not only a color.',
      'The three dots hold still for people who ask for reduced motion, beside hidden text that says Replying.',
      'An avatar that is only a picture has an empty alt text, since the name is already said.',
    ],
    props: [
      'sender',
      'name',
      'showName',
      'avatar',
      'time',
      'status',
      'error',
      'onRetry',
      'hasBubble',
      'actions',
      'children',
    ],
  },
});
