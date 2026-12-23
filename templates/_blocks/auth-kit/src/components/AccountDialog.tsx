import { useId, type ComponentProps, type ReactNode } from 'react';
import {
  Button,
  Buttons,
  Group,
  Icon,
  Modal,
  Paragraph,
} from '@allxsmith/bestax-bulma';

// A dialog in the account pages' look: an icon by the title, a line under
// it, what it asks, and its actions at the foot. The intro describes the
// dialog, so a screen reader reads it as the dialog opens. Without onClose
// it has no close button, and Escape leaves it open.
export function AccountDialog({
  icon,
  tone,
  title,
  intro,
  onClose,
  footer,
  role,
  children,
}: {
  icon: string;
  tone?: 'danger' | 'warning' | 'success';
  title: string;
  intro?: ReactNode;
  onClose?: () => void;
  footer?: ReactNode;
  // 'alertdialog' for one that interrupts with something urgent.
  role?: ComponentProps<typeof Modal>['role'];
  children?: ReactNode;
}) {
  const introId = useId();
  return (
    <Modal
      active
      type="card"
      role={role}
      aria-describedby={intro ? introId : undefined}
      onClose={onClose}
      closeOnEscape={Boolean(onClose)}
      modalCardTitle={
        // Bulma's card title never shrinks, so a long one pushed the close
        // button off a phone. This takes the title's room and wraps in it.
        <Group
          gap="2"
          alignItems="center"
          flexWrap="nowrap"
          textSize="5"
          textWeight="semibold"
          style={{ width: 0, minWidth: '100%' }}
        >
          <Icon name={icon} textColor={tone ?? 'primary'} />
          <span>{title}</span>
        </Group>
      }
      modalCardFoot={footer}
    >
      {intro && (
        <Paragraph
          id={introId}
          textColor="grey"
          mb={children ? '4' : undefined}
        >
          {intro}
        </Paragraph>
      )}
      {children}
    </Modal>
  );
}

// The foot's buttons, on the right: a way back, and the dialog's action.
export function DialogActions({
  cancel,
  onCancel,
  children,
}: {
  cancel?: string | null;
  onCancel?: () => void;
  children?: ReactNode;
}) {
  return (
    <Buttons isRight flexGrow="1">
      {cancel !== null && onCancel && (
        <Button type="button" onClick={onCancel}>
          {cancel ?? 'Cancel'}
        </Button>
      )}
      {children}
    </Buttons>
  );
}
