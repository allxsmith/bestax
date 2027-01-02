import { Delete, Notification } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
export default kit({
  name: 'Delete',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Delete',
      of: Delete,
      axes: {
        size: ['normal', 'small', 'medium', 'large'],
        state: ['default', 'hovered', 'focused', 'active', 'disabled'],
      },
      render: v => (
        <Delete
          size={v.size === 'normal' ? undefined : val(v.size)}
          disabled={v.state === 'disabled' || undefined}
        />
      ),
      force: v => ({
        ':root':
          v.state === 'hovered'
            ? ['hover']
            : v.state === 'focused'
              ? ['focus', 'focus-visible']
              : v.state === 'active'
                ? ['active']
                : [],
      }),
    },
  ],
  examples: [
    {
      title: 'Inside a tag',
      render: () => (
        <span className="tag is-primary" data-kit-name="tag">
          Design <Delete size="small" />
        </span>
      ),
    },
    {
      title: 'In a notification',
      render: () => (
        <Notification color="info" isLight hasDelete onClose={() => {}}>
          Your export is ready to download.
        </Notification>
      ),
    },
  ],
  docs: {
    summary:
      'A round button with a cross that dismisses or removes the thing it sits in.',
    anatomy: [
      [
        'delete',
        'The round button. Its tint is see-through, so it suits any background.',
      ],
      ['cross', 'Two bars that make the cross.'],
    ],
    usage: [
      'Put it at the top right of what it closes, or after the label of a tag.',
      'Use small inside tags, and normal or larger in notifications, messages and modals.',
    ],
    dos: ['Keep it for closing or removing one thing.'],
    donts: [
      "Don't use it to delete someone's data. Use a danger Button with a clear label.",
      "Don't make it the only way out of a modal. Offer Cancel too.",
    ],
    states: [
      'hovered, focused and active are what the browser shows while someone points at, tabs to or presses the button. disabled is the `disabled` prop.',
    ],
    a11y: [
      'It is named "Close" unless `ariaLabel` says what it closes, such as "Remove Design".',
      'The area that takes a click is at least 24 by 24, also at the smaller sizes.',
    ],
  },
});
