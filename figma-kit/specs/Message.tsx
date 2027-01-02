import {
  Message,
  Button,
  Buttons,
  Link,
  Strong,
} from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
export default kit({
  name: 'Message',
  group: 'Components',
  sets: [
    {
      name: 'Components/Message',
      code: (v, p) => ({
        onClose:
          p.on('closeButton') && v.hasTitle === 'true' ? () => {} : undefined,
      }),
      of: Message,
      description:
        'A colored block with a title bar and room for a longer message. `hasTitle` off leaves the bar out.',
      width: 440,
      cols: 'size',
      axes: {
        color: ['default', ...COLORS],
        hasTitle: ['true', 'false'],
        size: ['normal', 'small', 'medium', 'large'],
      },
      render: v => (
        <Message
          color={val(v.color)}
          size={v.size === 'normal' ? undefined : val(v.size)}
          title={v.hasTitle === 'true' ? 'Scheduled maintenance' : undefined}
          onClose={v.hasTitle === 'true' ? () => {} : undefined}
        >
          We will be offline on Sunday from 2 to 4 in the morning.
        </Message>
      ),
      text: { title: '.message-header > span' },
      show: { closeButton: { sel: '.message-header > .delete', def: true } },
      slots: { children: '.message-body' },
      toVariant: p => ({ hasTitle: String(!!(p.title || p.onClose)) }),
    },
  ],
  examples: [
    {
      title: 'A notice people can close',
      render: () => (
        <Message color="info" title="New: shared folders" onClose={() => {}}>
          You can now share a folder with your whole team.{' '}
          <Link href="#">See how it works</Link>.
        </Message>
      ),
    },
    {
      title: 'A warning with actions',
      render: () => (
        <Message color="warning" title="Your trial ends in 3 days">
          <p>Pick a plan to keep your 12 projects.</p>
          <Buttons mt="4">
            <Button color="warning" size="small">
              See plans
            </Button>
            <Button size="small">Remind me later</Button>
          </Buttons>
        </Message>
      ),
    },
    {
      title: 'Without a title',
      note: 'The body alone, with a line of color on its left.',
      render: () => (
        <Message color="success">
          <Strong>Payment received.</Strong> We sent the receipt to your email.
        </Message>
      ),
    },
  ],
  docs: {
    summary:
      'A colored block for a message that needs a title or more than a line of text.',
    anatomy: [
      ['message-header', 'The bar with the title and the close button.'],
      ['title', 'The `title` property.'],
      ['delete', 'The close button. It shows when `onClose` is set.'],
      [
        'message-body',
        'The `children` slot: text, links, buttons or any other component.',
      ],
    ],
    usage: [
      '`hasTitle` is not a prop: in code the bar shows when the message has a title or can be closed.',
      'For one line that says what just happened, use Notification. For a message that goes away on its own, use Toast.',
      'Match the color to the message: info, success, warning or danger.',
    ],
    dos: [
      'Say in the title what the message is about.',
      'Let people close it when it is not urgent.',
    ],
    donts: [
      "Don't rely on color alone. The words should carry the message.",
      "Don't stack several messages. Put them in one.",
    ],
    a11y: [
      'The close button is an icon, so its name is all a screen reader says. It is delete unless `ariaCloseLabel` changes it.',
      'The close button takes presses on a box of at least 24 by 24 pixels around its circle.',
    ],
    props: ['color', 'size', 'title', 'onClose', 'ariaCloseLabel', 'children'],
  },
});
