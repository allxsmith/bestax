import ChatDemo from '../../templates/_blocks/chat-demo/preview/App';
import ChatPanel from '../../templates/_blocks/chat-panel/preview/App';
import ChatSidebar from '../../templates/_blocks/chat-sidebar/preview/App';
import ChannelList from '../../templates/_blocks/channel-list/preview/App';
import MessageFeed from '../../templates/_blocks/message-feed/preview/App';
import HumbrookMark from '../../templates/_blocks/humbrook-mark/preview/App';
import LiveCall from '../../templates/_blocks/live-call/preview/App';
import { kit } from 'kit';
import { say, screen } from './_screens';
/** The one icon here that the kit's Icons page does not have. */
const LEAVE =
  '<svg viewBox="0 0 512 512" width="16" height="16" fill="currentColor"><path d="M160 96c17.7 0 32-14.3 32-32s-14.3-32-32-32L96 32C43 32 0 75 0 128L0 384c0 53 43 96 96 96l64 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-64 0c-17.7 0-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32l64 0zM502.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-128-128c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L402.7 224 192 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l210.7 0-73.4 73.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l128-128z"/></svg>';
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Presses the call's buttons, one after the other, and leaves out the demo's own row of them. Each drawn person becomes a figure in the middle of a colored tile, since Figma does not know `slice`, and the closed color picker and the button that only the keyboard shows go. */
const press =
  (...words: string[]) =>
  async (h: Element) => {
    for (const w of words) {
      [...h.querySelectorAll('button')]
        .find(b => b.textContent!.trim() === w)
        ?.click();
      await wait(150);
    }
    h.querySelector('.preview-moves')?.remove();
    h.querySelectorAll(
      '.live-call-backdrops .collapse, .live-call-read-out'
    ).forEach(e => e.remove());
    const leave = h.querySelector('.fa-arrow-right-from-bracket');
    if (leave) leave.outerHTML = LEAVE;
    const foot = h.querySelector<HTMLElement>('.live-call-lobby-foot'); // its button stands under the second column: two halves instead of a padding, so it stays there in a narrower frame
    if (foot) {
      const half = () =>
          Object.assign(document.createElement('div'), {
            style: 'flex:1;min-width:0;display:flex',
          }),
        b = half();
      foot.style.cssText = 'gap:2.5rem;padding:0';
      b.append(...foot.children);
      foot.append(half(), b);
    }
    for (const e of h.querySelectorAll<SVGSVGElement>(
      'svg[preserveAspectRatio$=slice]'
    )) {
      const r = e.getBoundingClientRect(),
        k = Math.max(r.width / 320, r.height / 200),
        tall = Math.min(148, 48 + r.height / k / 2),
        room = e.parentElement!;
      if (getComputedStyle(room).position === 'static')
        room.style.position = 'relative';
      room.style.background = e.querySelector('rect')!.getAttribute('fill')!;
      e.querySelector('rect')!.remove();
      e.setAttribute('viewBox', `84 52 152 ${+tall.toFixed(3)}`);
      e.style.cssText = `position:absolute;inset:auto 0 0;margin:0 auto;width:${152 * k}px;height:${tall * k}px`;
    }
  };
// Each screen is a block's own demo, as bestax.io/templates/blocks shows it. Where the demo talks about the block, the screen says what a site would say.
export default kit({
  name: 'PatternsChat',
  group: 'Patterns',
  page: 'Chat and messaging',
  sets: [],
  screens: [
    screen('Chat demo', () => <ChatDemo />, {
      act: say({
        Demo: 'Online',
        'A scripted demo: what you type stays in your browser.':
          'Sprout can be wrong. Ask at the desk before you dig.',
      }),
    }),
    screen('Chat panel', () => <ChatPanel />, {
      act: say(
        {
          'Chat panel': 'orders-service',
          'A chat stands here': 'Group orders by day',
          'Close the panel': 'Hide the changes',
        },
        h => {
          for (const b of h.querySelectorAll('[aria-label="Copy the file"]'))
            b.setAttribute('data-kit-raw', '');
        }
      ),
    }) /* gray, and a CopyButton in Figma has no icon to recolor */,
    screen('Chat sidebar', () => <ChatSidebar />, {
      act: say({
        'Chat sidebar': 'Quillwren',
        'Made-up chats, in your browser.': 'Chats are kept for 90 days.',
      }),
    }),
    screen('Channel list', () => <ChannelList />, {
      act: say(
        {
          'Channel list': 'Channels',
          'Drag the column’s edge, or focus it and press an arrow key. Enter folds it.':
            'Everything for the spring bike, from the first frame to the box it ships in.',
          'Dark|Light': 'Join the label proof',
          'fa-moon|fa-sun': 'fa-headphones',
        },
        h => {
          const p = [...h.querySelectorAll('p')].find(e =>
            /^Drag the column/.test(e.textContent!)
          )!;
          p.style.setProperty('margin-bottom', '1rem', 'important');
        }
      ),
    }),
    screen('Message feed', () => <MessageFeed />, {
      act: say(
        {
          'Monday, January 11': 'Monday, December 14',
          'Tuesday, January 12': 'Tuesday, December 15',
        },
        h => {
          for (const t of ['Next line', 'Greer writes', 'Dark', 'Light'])
            [...h.querySelectorAll('button')]
              .find(b => b.textContent!.trim() === t)
              ?.remove();
        }
      ),
    }),
    screen('Humbrook mark', () => <HumbrookMark />, { dark: false }),
    screen('Live call, lobby', () => <LiveCall />, {
      css: '.live-call-swatch{overflow:visible}.live-call-note.is-boxed>span:last-child{flex:1}',
      act: press(),
    }),
    screen('Live call', () => <LiveCall />, { act: press('Join and talk') }),
    screen('Live call, knock', () => <LiveCall />, {
      act: press('Join and talk', 'Say the next line', 'Have someone knock'),
    }),
    screen('Live call, shared screen', () => <LiveCall />, {
      act: press(
        'Join and talk',
        'Share a screen',
        'Have someone knock',
        'In 10 min'
      ),
    }),
  ],
});
