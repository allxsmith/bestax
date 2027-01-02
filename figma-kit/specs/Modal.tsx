import { Modal, Button, Buttons, Box, Input } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const stage = (node: React.ReactNode, height: number) => (
  <div style={{ position: 'relative', height, transform: 'translate(0,0)' }}>
    {node}
  </div>
);
export default kit({
  name: 'Modal',
  group: 'Components',
  sets: [
    {
      name: 'Components/Modal',
      code: () => ({ active: () => {} }),
      of: Modal,
      axes: { type: ['card', 'content'] },
      solo: true,
      width: 1000,
      root: h => h.querySelector('.modal'),
      render: v =>
        stage(
          v.type === 'card' ? (
            <Modal
              active
              type="card"
              lockScroll={false}
              onClose={() => {}}
              modalCardTitle="Save your changes?"
              modalCardFoot={
                <Buttons>
                  <Button color="primary">Save changes</Button>
                  <Button>Cancel</Button>
                </Buttons>
              }
            >
              <p>
                You changed three fields on this page. Save them before you
                leave.
              </p>
            </Modal>
          ) : (
            <Modal active type="content" lockScroll={false} onClose={() => {}}>
              <Box>
                Your export is ready. We sent the link to ana@example.com.
              </Box>
            </Modal>
          ),
          620
        ),
      text: { modalCardTitle: '.modal-card-title' },
      slots: {
        children: el => el.querySelector('.modal-card-body, .modal-content'),
        modalCardFoot: '.modal-card-foot',
      },
      toVariant: p => ({
        type:
          p.type ?? (p.modalCardTitle || p.modalCardFoot ? 'card' : 'content'),
      }),
    },
  ],
  examples: [
    {
      title: 'Rename a project',
      width: 900,
      render: () =>
        stage(
          <Modal
            active
            lockScroll={false}
            onClose={() => {}}
            modalCardTitle="Rename project"
            modalCardFoot={
              <Buttons>
                <Button color="primary">Rename</Button>
                <Button>Cancel</Button>
              </Buttons>
            }
          >
            <Input label="Name" defaultValue="Apollo" />
          </Modal>,
          460
        ),
    },
  ],
  docs: {
    summary:
      'An overlay that holds the page until someone finishes or closes it.',
    anatomy: [
      ['modal-background', 'The dark layer over the page.'],
      [
        'modal-card',
        'The box, with a head, a body and a foot. type content leaves the box out, for a picture or a card of your own.',
      ],
      ['modal-card-title', 'The `modalCardTitle` property.'],
      ['body', 'The `children` slot.'],
      ['foot', 'The `modalCardFoot` slot, for the actions.'],
      [
        'close',
        'The cross in the head, or at the top right of the screen with type content.',
      ],
    ],
    usage: [
      'Place it over a whole screen and resize it to the screen. The box stays centered.',
      'For a short question or warning, use Dialog, which comes with its buttons.',
    ],
    dos: [
      'Say in the title what the modal does.',
      'Put the main action first in the foot, then Cancel.',
    ],
    donts: [
      "Don't open a modal from a modal.",
      "Don't use it for long forms. Give those a page.",
    ],
    states: ['`active` shows it. There is no closed look.'],
    a11y: [
      'The title names the dialog for screen readers.',
      'Escape, the cross and a click on the background all close it.',
      'Focus moves into the modal when it opens and goes back when it closes.',
    ],
  },
});
