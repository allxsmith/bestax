import { Badge, Avatar, Button, IconButton } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
import { shown, wrap } from './_wrap';
const colors = [
  'danger',
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'black',
  'dark',
  'light',
  'white',
] as const;
const box = (r: number | string) => (
  <div
    data-kit-name="children"
    style={{
      width: 48,
      height: 48,
      borderRadius: r,
      background: 'var(--bulma-background-active)',
    }}
  />
);
/** What the badge sits on has no element of its own in React, so it gets one here. */
const under = (el: Element) => wrap(el, 'child', '.badge');
export default kit({
  name: 'Badge',
  group: 'Components',
  sets: [
    {
      name: 'Components/Badge',
      of: Badge,
      at: 'span.badge',
      when: (p, el) => !p['data-kit-open'] && shown(el),
      root: h => h.querySelector('.badge'),
      description: 'The badge alone: a count, a short word, or a dot.',
      axes: { dot: ['false', 'true'], color: colors },
      render: v => (
        <div style={{ padding: 4 }}>
          <Badge
            color={v.color as 'danger'}
            dot={v.dot === 'true'}
            content={v.dot === 'true' ? undefined : 8}
          />
        </div>
      ),
      text: { content: el => (el.classList.contains('is-dot') ? null : el) },
    },
    {
      name: 'Components/Badge/Overlay',
      of: Badge,
      when: (p, el) =>
        p.children != null &&
        p.children !== false &&
        shown(el.querySelector(':scope > .badge')),
      description:
        'A badge on the corner of something else. Fill the slot with the thing it sits on.',
      axes: {
        color: colors,
        overlap: ['square', 'circle'],
        dot: ['false', 'true'],
        position: ['top-right', 'top-left', 'bottom-right', 'bottom-left'],
      },
      gap: 24,
      render: v => (
        <Badge
          {...({ 'data-kit-open': 1 } as object)}
          color={v.color as 'danger'}
          overlap={v.overlap as 'square'}
          position={v.position as 'top-right'}
          dot={v.dot === 'true'}
          content={v.dot === 'true' ? undefined : 8}
        >
          {box(v.overlap === 'circle' ? 9999 : 6)}
        </Badge>
      ),
      slots: { children: under },
      text: { content: el => el.querySelector('.badge:not(.is-dot)') },
    },
  ],
  examples: [
    {
      title: 'Unread count',
      note: 'On a square child the badge sits on the very corner. On a round one it moves in.',
      render: () => (
        <div style={{ display: 'flex', gap: 40, padding: 8 }}>
          <Badge content={4}>
            <IconButton icon="bell" aria-label="Notifications, 4 unread" />
          </Badge>
          <Badge content={128}>
            <IconButton
              icon="envelope"
              aria-label="Inbox, more than 99 unread"
            />
          </Badge>
          <Badge content="New" color="link">
            <Button>Reports</Button>
          </Badge>
        </div>
      ),
    },
    {
      title: 'Presence',
      render: () => (
        <div style={{ display: 'flex', gap: 32, padding: 8 }}>
          <Badge dot color="success" overlap="circle" position="bottom-right">
            <Avatar initials="AR" alt="Ana Ruiz, online" color="primary" />
          </Badge>
          <Badge dot color="warning" overlap="circle" position="bottom-right">
            <Avatar initials="BC" alt="Ben Cole, away" color="link" />
          </Badge>
        </div>
      ),
    },
    {
      title: 'Standalone',
      render: () => (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>Open tickets</span>
          <Badge content={12} color="info" />
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A small count, word or dot that marks something new or a status, on the corner of another component or alone.',
    anatomy: [
      ['children', 'The thing the badge sits on. Only in the Overlay set.'],
      [
        'badge',
        'The pill. It holds a number or a short word, or is a plain dot.',
      ],
      [
        'ring',
        'Two pixels in the page color, so the badge stands out from what it sits on.',
      ],
    ],
    usage: [
      'Use Badge alone in a line of text. Use Badge / Overlay to put it on a button, an icon or an avatar, and put that thing in its slot.',
      'Use `overlap` circle for round children such as avatars, and square for the rest.',
      'In code a number above `max`, 99 by default, is cut to 99+. Write it that way here.',
      '`pulse` adds a moving halo in the browser. It is not drawn.',
    ],
    dos: [
      'Use a number when the amount matters and a dot when it only matters that something is new.',
      'Keep words to one, such as New or Beta.',
    ],
    donts: [
      "Don't show a zero unless it means something. The badge hides it on its own.",
      "Don't use a badge as a button.",
    ],
    a11y: [
      'Say what the badge means in the name of the thing it sits on, such as "Inbox, 4 unread messages".',
      'A dot is hidden from screen readers, so its meaning has to be in words.',
      'A badge is not in the tab order.',
    ],
    props: [
      'content',
      'max',
      'dot',
      'showZero',
      'color',
      'position',
      'overlap',
      'pulse',
      'invisible',
    ],
  },
});
