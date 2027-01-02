import {
  Button,
  Buttons,
  Link,
  Notification,
  Strong,
} from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
/** The content has no element of its own in React, so it gets one here, next to the delete button. */
const content = (el: Element) => {
  const was = el.querySelector(':scope > [data-kit-name="content"]');
  if (was) return was;
  const box = document.createElement('div');
  box.dataset.kitName = 'content';
  box.append(
    ...[...el.childNodes].filter(
      n => !(n instanceof Element && n.matches('.delete'))
    )
  );
  el.append(box);
  return box;
};
export default kit({
  name: 'Notification',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Notification',
      of: Notification,
      description:
        'A colored block for a message. `variant` stands for two props: light is `isLight` and soft is `isSoft`.',
      width: 400,
      cols: 'variant',
      axes: {
        variant: ['solid', 'light', 'soft'],
        color: ['default', ...COLORS, 'white', 'light', 'dark', 'black'],
        hasDelete: [false, true],
      },
      render: v => (
        <Notification
          color={val(v.color)}
          isLight={v.variant === 'light'}
          isSoft={v.variant === 'soft'}
          hasDelete={v.hasDelete === 'true'}
        >
          Your changes were saved. Your team can see them now.
        </Notification>
      ),
      slots: { children: content },
      toVariant: p => ({
        variant:
          p.isSoft || p.style?.['--bulma-notification-background-l']
            ? 'soft'
            : /* the templates' PaleNotice turns dark as isSoft does */ p.isLight
              ? 'light'
              : 'solid',
      }),
    },
  ],
  examples: [
    {
      title: 'After an action',
      note: 'Soft notifications follow the color scheme: pale on a light page, deep on a dark one.',
      render: () => (
        <Notification color="success" isSoft hasDelete>
          Invoice 1042 was sent to Maple Bakery.
        </Notification>
      ),
    },
    {
      title: 'With actions',
      render: () => (
        <Notification color="warning" isSoft>
          <p>
            <Strong>Your plan is almost full.</Strong> You have used 9 of 10
            projects.
          </p>
          <Buttons mt="4">
            <Button color="warning" size="small">
              See plans
            </Button>
            <Button size="small">Not now</Button>
          </Buttons>
        </Notification>
      ),
    },
    {
      title: 'An error',
      render: () => (
        <Notification color="danger" hasDelete>
          We could not save the file. Check your connection and{' '}
          <Link href="#">try again</Link>.
        </Notification>
      ),
    },
    {
      title: 'Stacked in a corner',
      note: '`NotificationContainer` stacks messages in a corner of the page, top right by default.',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Notification color="info" isSoft hasDelete mb="0">
            Ana Ruiz joined the board.
          </Notification>
          <Notification color="success" isSoft hasDelete mb="0">
            Export is ready to download.
          </Notification>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A colored block that tells people what happened: saved, failed, almost full.',
    anatomy: [
      ['box', 'The colored background with its padding and round corners.'],
      [
        'children',
        'The slot for the message. Put text, links, buttons or any other component in it.',
      ],
      ['delete', 'The close button, `hasDelete`. The text wraps before it.'],
    ],
    usage: [
      '`variant` stands for two props: light is `isLight` and soft is `isSoft`. Soft follows the color scheme. Light stays pale on a dark page.',
      'Match the color to the message: success, warning, danger or info.',
      'In code, `notification.show()` puts one in a corner of the page. Its `position` is top-left, top, top-right, bottom-left, bottom or bottom-right.',
      'For a message that closes on its own, use Toast. For a longer message with a title, use Message.',
    ],
    dos: [
      'Say what happened and what to do next.',
      'Use soft for most messages and solid for the ones people must not miss.',
    ],
    donts: [
      "Don't rely on color alone. The words should carry the message.",
      "Don't show more than two or three at once.",
    ],
    a11y: [
      'The close button is named Close notification. Change it with `ariaCloseLabel`.',
      'The close button takes presses on a box of at least 24 by 24 pixels around its circle.',
      'Danger and warning messages from `notification.show()` interrupt a screen reader. The others wait their turn.',
    ],
    props: [
      'color',
      'isLight',
      'isSoft',
      'hasDelete',
      'ariaCloseLabel',
      'children',
    ],
  },
});
