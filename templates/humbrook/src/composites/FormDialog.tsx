import { useEffect, useId, type ReactNode } from 'react';
import { Button, Buttons, Modal, Paragraph } from '@allxsmith/bestax-bulma';

/**
 * A dialog that holds one form: what it's for under the title, the fields,
 * and its buttons at the foot. It covers a phone.
 */
export function FormDialog({
  title,
  about,
  submit,
  cancel = 'Cancel',
  isBusy = false,
  focusFirst,
  onClose,
  children,
}: {
  title: string;
  about?: string;
  /** The button that sends the form, which sits outside it. */
  submit?: ReactNode;
  cancel?: string;
  /** While it's sending, the dialog stays for what comes back. */
  isBusy?: boolean;
  /** Puts the focus in the first field as the dialog opens. */
  focusFirst: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const aboutId = useId();
  useEffect(() => {
    focusFirst();
    // Once, as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Modal
      active
      type="card"
      portal
      className="form-dialog"
      aria-describedby={about ? aboutId : undefined}
      closeOnEscape={!isBusy}
      onClose={isBusy ? undefined : onClose}
      ariaCloseLabel="Close"
      modalCardTitle={title}
      modalCardFoot={
        <Buttons isRight flexGrow="1" mb="0">
          <Button
            color={submit ? 'ghost' : 'primary'}
            disabled={isBusy}
            onClick={onClose}
          >
            {cancel}
          </Button>
          {submit}
        </Buttons>
      }
    >
      {about && (
        <Paragraph id={aboutId} className="form-dialog-about is-quiet" mb="4">
          {about}
        </Paragraph>
      )}
      {children}
    </Modal>
  );
}
