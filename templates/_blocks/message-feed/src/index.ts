/**
 * A team chat's messages, and the box they are written in. `MessageFeed`
 * draws a channel, or one message's replies: by day and by person, with an
 * unread line, reactions, reply counts, pictures, files and code, who is
 * typing, and a call as it was said beside what was typed. `CallStrip` is
 * the line that keeps a live call in sight. `WritingBox` is bestax-ai's
 * Composer with a list of people after `@` and an emoji picker. None of them
 * holds a team or sends anything: hand them plain data and take what they
 * give back.
 */
import '@fortawesome/fontawesome-free/css/all.min.css';
import '@allxsmith/bestax-ai/bestax-ai.css';
import './message-feed.css';

export {
  MessageFeed,
  type FeedPlace,
  type MessageFeedProps,
} from './MessageFeed';
export { Bars, CallStrip, Wave, countsText, clockTime } from './CallParts';
export { WritingBox, type WritingBoxProps } from './WritingBox';
export { EmojiPicker } from './EmojiPicker';
export { emojiName } from './emoji';
export { namedIn } from './mentions';
export type {
  CallPart,
  FeedAttachment,
  FeedCall,
  FeedLine,
  FeedMessage,
  FeedPerson,
} from './types';
