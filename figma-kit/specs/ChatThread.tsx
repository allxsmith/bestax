import { Box } from '@allxsmith/bestax-bulma';
import {
  ChatEntry,
  ChatThread,
  Composer,
  Markdown,
} from '@allxsmith/bestax-ai';
import { kit } from 'kit';
const raw = (sel: string) => (h: Element) =>
  h.querySelectorAll(sel).forEach(e => e.setAttribute('data-kit-raw', ''));
const PLAIN =
  '.chat-thread-jump, .composer-attach, .composer-submit, .composer-input';
const talk = [
  <ChatEntry key="1" sender="user">
    What should a packing list for a weekend hike hold?
  </ChatEntry>,
  <ChatEntry key="2" sender="assistant">
    <Markdown
      content={
        'Start with the **ten essentials**: navigation, a headlamp, sun protection, first aid, a knife, fire, shelter, and extra food, water and clothes.'
      }
    />
  </ChatEntry>,
  <ChatEntry key="3" sender="user">
    And for the food?
  </ChatEntry>,
  <ChatEntry key="4" sender="assistant">
    <Markdown
      content={
        'Plan about **a pound a day** of light food that keeps, such as oats, wraps, cheese and nuts.'
      }
    />
  </ChatEntry>,
];
const more = [
  <ChatEntry key="5" sender="user">
    How much water should I carry?
  </ChatEntry>,
  <ChatEntry key="6" sender="assistant">
    <Markdown content="About half a litre an hour of walking in mild weather, more in heat." />
  </ChatEntry>,
];
export default kit({
  name: 'ChatThread',
  group: 'AI kit',
  sets: [
    {
      name: 'AI/ChatThread',
      code: () => ({ height: undefined }),
      of: ChatThread,
      axes: { position: ['latest', 'scrolled up'] },
      width: 640,
      render: v => (
        <ChatThread height={v.position === 'latest' ? 400 : 320}>
          {v.position === 'latest' ? talk : [...talk, ...more]}
        </ChatThread>
      ),
      act: async (h, v) => {
        const s = h.querySelector('.scroll-area-viewport')!;
        if (v.position !== 'latest') {
          s.scrollTo(0, 0);
          await new Promise(r => setTimeout(r, 120));
        }
        /* the viewport takes the height the thread has */ s.parentElement!.style.cssText +=
          ';display:flex;flex-direction:column';
        (s as HTMLElement).style.cssText +=
          ';height:auto;max-height:none;min-height:0;flex:1 1 0';
        raw(PLAIN)(h);
      },
      slots: { children: '.chat-thread-log' },
      toVariant: (_p, el) => ({
        position: el.querySelector('.chat-thread-jump')
          ? 'scrolled up'
          : 'latest',
      }),
    },
  ],
  examples: [
    {
      title: 'A whole chat',
      note: 'The thread fills the room above the composer and scrolls on its own.',
      width: 900,
      act: raw(PLAIN),
      render: () => (
        <Box>
          <ChatThread height={400}>{talk}</ChatThread>
          <div style={{ marginTop: 16 }}>
            <Composer placeholder="Ask anything" />
          </div>
        </Box>
      ),
    },
    {
      title: 'While a reply arrives',
      width: 900,
      act: raw(PLAIN),
      render: () => (
        <Box>
          <ChatThread isStreaming height={240}>
            <ChatEntry sender="user">How should I pace a long day?</ChatEntry>
            <ChatEntry sender="assistant" status="streaming">
              <Markdown
                isStreaming
                content={
                  'Start slower than feels right. The first hour sets the rhythm for the rest of the day, and a pace you can'
                }
              />
            </ChatEntry>
          </ChatThread>
          <div style={{ marginTop: 16 }}>
            <Composer
              placeholder="Ask anything"
              isStreaming
              onStop={() => {}}
            />
          </div>
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      "A conversation's messages, oldest first, in an area that scrolls and follows the newest one.",
    anatomy: [
      [
        'messages',
        'ChatEntry, Markdown or parts of your own, in the `children` slot.',
      ],
      [
        'jump button',
        'Takes the reader back to the newest message. It shows only when they have scrolled up.',
      ],
    ],
    usage: [
      'Put the messages in the `children` slot, oldest at the top.',
      'Give the thread the height left over by the header and the composer.',
      'Keep messages to about 640 to 760 pixels wide, so lines stay easy to read.',
    ],
    dos: [
      'Design the first view too, before anything was said. EmptyState works well there.',
      'Design a long conversation, to see how it reads once it scrolls.',
    ],
    donts: [
      "Don't put the composer inside the thread. It stays in place while the messages scroll.",
    ],
    states: [
      'latest is a reader at the bottom, who follows new messages as they arrive.',
      'scrolled up is a reader looking back. The thread stays where they left it and shows the jump button.',
      'A reply that is arriving is a ChatEntry with the status streaming.',
    ],
    a11y: [
      'The messages are a log, so a new one is read out, and the thread says once when a reply starts and once when it ends.',
      'When it scrolls, the thread can be reached with the keyboard and moved with the arrow keys.',
      'The jump button comes after the messages in the tab order.',
    ],
    props: [
      'children',
      'isStreaming',
      'autoScroll',
      'keepQuestionInView',
      'height',
      'maxHeight',
    ],
  },
});
