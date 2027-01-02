import ChatDemo from '../../templates/_blocks/chat-demo/preview/App';
import ChatPanel from '../../templates/_blocks/chat-panel/preview/App';
import ChatSidebar from '../../templates/_blocks/chat-sidebar/preview/App';
import ChannelList from '../../templates/_blocks/channel-list/preview/App';
import MessageFeed from '../../templates/_blocks/message-feed/preview/App';
import HumbrookMark from '../../templates/_blocks/humbrook-mark/preview/App';
import { kit } from 'kit';
import { screen } from './_screens';
// Each screen is a block's own demo, whole, as bestax.io/templates/blocks shows it.
export default kit({
  name: 'PatternsChat', group: 'Patterns', page: 'Chat and messaging', sets: [],
  screens: [
    screen("Chat demo", () => <ChatDemo />),
    screen("Chat panel", () => <ChatPanel />, { act: h => { for (const b of h.querySelectorAll('[aria-label="Copy the file"]')) b.setAttribute('data-kit-raw', ''); } }) /* gray, and a CopyButton in Figma has no icon to recolor */,
    screen("Chat sidebar", () => <ChatSidebar />),
    screen("Channel list", () => <ChannelList />),
    screen("Message feed", () => <MessageFeed />),
    screen("Humbrook mark", () => <HumbrookMark />, { dark: false }),
  ],
});
