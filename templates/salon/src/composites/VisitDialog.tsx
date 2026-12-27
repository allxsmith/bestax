import type { FormEvent, ReactNode } from 'react';
import { Button, Buttons, Modal, Title } from '@allxsmith/bestax-bulma';

/** A dialog with a form in it: its fields, its action, and a way back. */
export function VisitDialog({
  title,
  role,
  action,
  danger,
  back = 'Close',
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  /** 'alertdialog' for one that asks before something can't be undone. */
  role?: 'dialog' | 'alertdialog';
  /** The submit button's words. */
  action: string;
  danger?: boolean;
  back?: string;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <Modal
      active
      type="card"
      role={role}
      onClose={onClose}
      modalCardTitle={
        // Bulma's card title never shrinks, so a long one would push the
        // close button off a phone. This takes the room and wraps in it.
        <Title
          as="p"
          display="block"
          textSize="4"
          mb="0"
          style={{ width: 0, minWidth: '100%' }}
        >
          {title}
        </Title>
      }
      modalCardFoot={
        <Buttons>
          <Button
            type="submit"
            form="visit-dialog-form"
            color={danger ? 'danger' : 'primary'}
          >
            {action}
          </Button>
          <Button type="button" onClick={onClose}>
            {back}
          </Button>
        </Buttons>
      }
    >
      <form
        id="visit-dialog-form"
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {children}
      </form>
    </Modal>
  );
}
