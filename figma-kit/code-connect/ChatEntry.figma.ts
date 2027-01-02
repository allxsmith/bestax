// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-59944
// source=https://github.com/allxsmith/bestax/blob/main/bestax-ai/src/ai/ChatEntry.tsx
// component=ChatEntry
// From specs/ChatEntry.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw, slot } from './jsx';

const instance = figma.selectedInstance;
const hasBubble = instance.getBoolean('hasBubble');
const sender = instance.getEnum('sender', {
  assistant: 'assistant',
  user: 'user',
  system: 'system',
});
const name = instance.getString('name');
const showName = instance.getBoolean('showName');
const hasHeader = instance.getBoolean('hasHeader');
const hasTime = instance.getBoolean('hasTime');
const hasAvatar = instance.getBoolean('hasAvatar');
const error = instance.getString('error');
const status = instance.getEnum('status', {
  done: 'done',
  pending: 'pending',
  streaming: 'streaming',
  'awaiting-action': 'awaiting-action',
  error: 'error',
  aborted: 'aborted',
});
const onRetry = instance.getBoolean('onRetry');
const hasActions = instance.getBoolean('hasActions');

export default {
  example: code(
    jsx(
      'ChatEntry',
      {
        sender: instance.getEnum('sender', {
          assistant: 'assistant',
          user: 'user',
          system: 'system',
        }),
        status: instance.getEnum('status', {
          done: undefined,
          pending: 'pending',
          streaming: 'streaming',
          'awaiting-action': 'awaiting-action',
          error: 'error',
          aborted: 'aborted',
        }),
        hasBubble: sender === 'user' ? !hasBubble && raw('false') : hasBubble,
        name: hasHeader && showName && name,
        showName: hasHeader && showName,
        time: hasHeader && hasTime && raw('time'),
        avatar: hasAvatar && slot(instance, 'avatar'),
        error: status === 'error' && error,
        onRetry: onRetry && status === 'error' && raw('handleRetry'),
        actions: hasActions && slot(instance, 'actions'),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-ai', 'ChatEntry')],
  id: 'AI/ChatEntry',
  metadata: { nestable: true },
};
