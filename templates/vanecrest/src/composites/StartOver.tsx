import { Dialog } from '@allxsmith/bestax-bulma';

/** Asks before everything the person did goes. */
export const StartOver = ({
  asking,
  onClose,
  onStart,
}: {
  asking: boolean;
  onClose: () => void;
  onStart: () => void;
}) => (
  <Dialog
    isOpen={asking}
    // Over the rail and the phone's sheet, which the ticket sits in.
    portal
    type="danger"
    title="Start over with $1,000?"
    message="Your positions, open orders, history, comments and watched markets all go, and your play balance is $1,000.00 again. This can't be undone."
    confirmText="Start over"
    focusCancel
    onCancel={onClose}
    onConfirm={() => {
      onClose();
      onStart();
    }}
  />
);
