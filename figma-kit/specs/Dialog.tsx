import { Dialog } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const stage = (node: React.ReactNode, height: number) => (
  <div style={{ position: 'relative', height, transform: 'translate(0,0)' }}>
    {node}
  </div>
);
const noop = () => {};
// a text property has one default for every variant, so they all say the same
const says = {
  title: 'Send the invoice?',
  message: 'Ana Ruiz gets it by email today.',
  confirmText: 'Send',
};
export default kit({
  name: 'Dialog',
  group: 'Components',
  sets: [
    {
      name: 'Components/Dialog',
      code: (v, p) => ({
        isOpen: () => {},
        confirmText: p.text('confirmText', 'OK'),
        cancelText:
          v.showCancel === 'true' ? p.text('cancelText', 'Cancel') : undefined,
      }),
      of: Dialog,
      solo: true,
      width: 720,
      root: h => h.querySelector('.modal'),
      description:
        'A short question or warning over the page, with its buttons.',
      cols: 'showCancel',
      axes: {
        type: ['default', 'success', 'danger', 'warning', 'info'],
        showCancel: ['true', 'false'],
      },
      render: v =>
        stage(
          <Dialog
            isOpen
            type={v.type as 'info'}
            showCancel={v.showCancel === 'true'}
            {...says}
            onConfirm={noop}
            onCancel={noop}
          />,
          360
        ),
      act: h => {
        h.querySelector<HTMLElement>('.dialog-footer')!.style.flexWrap =
          'wrap'; /* two long labels go under each other */
      },
      text: {
        title: '.dialog-title',
        message: '.dialog-body',
        confirmText: '.dialog-footer .button:last-child',
        cancelText: el => {
          const b = el.querySelectorAll('.dialog-footer .button');
          return b.length > 1 ? b[0] : null;
        },
      },
      show: { hasTitle: { sel: '.dialog-header', def: true } },
      ownSvg: true,
      toVariant: p => ({
        showCancel: String(p.showCancel !== false),
        type: p.type ?? 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Before something is lost',
      width: 900,
      render: () =>
        stage(
          <Dialog
            isOpen
            type="danger"
            title="Delete 3 invoices?"
            message="They are removed for everyone in your company. You cannot undo this."
            confirmText="Delete"
            onConfirm={noop}
            onCancel={noop}
          />,
          400
        ),
    },
    {
      title: 'Something to know',
      note: 'With `showCancel` off there is one button.',
      width: 900,
      render: () =>
        stage(
          <Dialog
            isOpen
            type="info"
            showCancel={false}
            title="Exports are slower today"
            message="Large files can take up to ten minutes. We will email you when yours is ready."
            confirmText="Got it"
            onConfirm={noop}
          />,
          400
        ),
    },
  ],
  docs: {
    summary:
      'A short question or warning that people answer before they go on.',
    anatomy: [
      ['modal-background', 'The dark layer over the page.'],
      [
        'header',
        'An icon for the type and the title. It goes away with the title.',
      ],
      ['message', 'One or two sentences. In code it can hold any content.'],
      ['footer', 'Cancel, then the button that confirms.'],
    ],
    usage: [
      'Place it over a whole screen and resize it to the screen. The box stays centered.',
      '`type` sets the icon and the color of the confirm button.',
      'In code, `dialog.confirm()` and `dialog.alert()` open one from anywhere.',
      'For a form or longer content, use Modal.',
    ],
    dos: [
      'Name the action on the button: Delete, not OK.',
      'Say what will happen, and if it can be undone.',
    ],
    donts: [
      "Don't ask about things people can easily undo.",
      "Don't use danger for an ordinary question.",
    ],
    states: ['`isOpen` shows it. There is no closed look.'],
    a11y: [
      'The title names the dialog and the message describes it.',
      'Focus starts on the confirm button. `focusCancel` starts it on Cancel, which is safer for a delete.',
      'Escape closes it unless `canCancel` is off.',
      'The icon and the color are not read out, so the words have to say it is dangerous.',
    ],
    props: [
      'title',
      'message',
      'type',
      'confirmText',
      'cancelText',
      'showCancel',
      'canCancel',
      'focusCancel',
      'icon',
    ],
  },
});
