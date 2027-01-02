import { Toast } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const colors = ['default', ...COLORS] as const;
const T = (p: any) => <Toast inline indefinite {...p} />;
const noop = () => {};
/** The box around the buttons is not there without them, and a switched off one leaves it behind in Figma. So they sit in the toast itself, with the same distances. */
const flat = (t: HTMLElement | null) => {
  if (!t || t.dataset.kitFlat) return t;
  t.dataset.kitFlat = '1';
  const box = t.querySelector<HTMLElement>('.toast-actions'),
    del = t.querySelector<HTMLElement>(':scope > .delete'),
    pad = (e: HTMLElement | null) => {
      if (e) e.style.paddingRight = '8px';
    };
  if (box) box.style.display = 'contents';
  t.style.gap = '8px';
  t.style.paddingRight = '12px';
  pad(t.querySelector('.toast-message'));
  pad(t.querySelector('.toast-action'));
  if (del) {
    const w = document.createElement('span');
    w.dataset.kitName = 'close';
    w.style.cssText = 'display:flex;padding-right:8px';
    del.replaceWith(w);
    w.append(del);
  }
  return t;
};
const Corner = ({ at, children }: any) => (
  <div
    data-kit-name="page"
    style={{
      position: 'relative',
      height: 230,
      background: 'var(--bulma-background)',
      borderRadius: 6,
    }}
  >
    <div
      style={{
        position: 'absolute',
        right: 32,
        [at]: 32,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        alignItems: 'flex-end',
      }}
    >
      {children}
    </div>
  </div>
);
export default kit({
  name: 'Toast',
  group: 'Components',
  sets: [
    {
      name: 'Components/Toast',
      code: (v, p) => ({
        inline: undefined,
        indefinite: undefined,
        cancelText: p.on('hasCancel') ? p.text('cancelText') : undefined,
        ...(p.on('hasAction')
          ? { actionText: p.text('actionText') }
          : {
              actionText: undefined,
              actionType: undefined,
              onAction: undefined,
            }),
      }),
      of: Toast,
      root: h => flat(h.querySelector('.toast')),
      description:
        'A short message that shows for a moment in a corner of the screen.',
      cols: 'actionType',
      width: 360,
      gap: 24,
      axes: { type: colors, rounded: ['false', 'true'], actionType: colors },
      render: v => (
        <div>
          <T
            type={v.type}
            rounded={v.rounded === 'true'}
            actionType={val(v.actionType)}
            message="Order archived"
            cancelText="Dismiss"
            actionText="Undo"
            closable
            onAction={noop}
          />
        </div>
      ),
      text: {
        message: '.toast-message',
        cancelText: '.toast-cancel .button',
        actionText: '.toast-action .button',
      },
      show: {
        hasCancel: { sel: '.toast-cancel', def: false },
        hasAction: { sel: '.toast-action', def: true },
        closable: {
          sel: '[data-kit-name="close"], .toast > .delete',
          def: false,
        },
      },
    },
  ],
  examples: [
    {
      title: 'Undo what just happened',
      note: 'In the bottom right corner of the screen.',
      width: 560,
      render: () => (
        <Corner at="bottom">
          <T
            message="Order archived"
            actionText="Undo"
            actionType="warning"
            onAction={noop}
          />
        </Corner>
      ),
    },
    {
      title: 'Two at once',
      note: 'Toasts in one corner stack, 12 pixels apart. New ones go at the far end of the stack.',
      width: 560,
      render: () => (
        <Corner at="top">
          <T type="success" message="Invoice sent" />
          <T type="danger" message="We could not save the file" closable />
        </Corner>
      ),
    },
  ],
  docs: {
    summary:
      'A short message that shows for a moment and goes away on its own.',
    anatomy: [
      ['message', 'One short sentence.'],
      ['cancel', 'A button that only closes the toast, `cancelText`.'],
      [
        'action',
        'A button that does something, `actionText`. `actionType` sets its color.',
      ],
      ['delete', 'The close button, `closable`.'],
    ],
    usage: [
      'Place it 32 pixels from a corner of the screen, or from the middle of its top or bottom edge. That is `position` in code, and the default is the top right.',
      'It is 360 pixels wide here and you can resize it. In code it is as wide as its words need, between 288 and 568 pixels.',
      'Switch the buttons on with `hasCancel`, `hasAction` and `closable`. In code they show when they have a text.',
      '`rounded` makes it a pill.',
      'In code it goes away after 2 seconds. `duration` changes that, and `indefinite` keeps it.',
    ],
    dos: [
      'Use it to confirm something people just did.',
      'Offer Undo when you can.',
    ],
    donts: [
      "Don't give the action the same color as the toast. The words disappear.",
      "Don't use it for an error people have to fix. Use Notification or Message.",
      "Don't put more than one sentence in it.",
    ],
    states: [
      'It is shown or not. Its buttons look the same when hovered, apart from a faint fill on the action.',
    ],
    a11y: [
      'Screen readers read it when it shows. Danger and warning interrupt, the others wait.',
      'F8 moves the keyboard to the newest toast, and it stays while focus is in it.',
      'Escape closes it.',
      'Set `pauseOnHover` so people can read it at their own pace.',
    ],
    props: [
      'message',
      'type',
      'actionType',
      'rounded',
      'actionText',
      'cancelText',
      'closable',
      'position',
      'duration',
      'indefinite',
      'pauseOnHover',
    ],
  },
});
