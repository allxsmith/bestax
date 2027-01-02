import type { ReactNode } from 'react';
import { z } from 'zod';
import { Modal, TextArea } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';

export const message = (who: string) =>
  z
    .string()
    .trim()
    .min(1, `Write ${who} a line first`)
    .max(1200, 'Keep it to 1,200 letters');

/** A dialog in the page's look, whose form starts fresh each time it opens. */
export function RoomDialog({
  title,
  isOpen,
  onClose,
  children,
}: {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal
      className="room-dialog"
      active={isOpen}
      onClose={onClose}
      modalCardTitle={title}
      type="card"
      portal
    >
      {isOpen && children}
    </Modal>
  );
}

/** A few words to somebody. Nothing is written for you. */
export function WriteForm({
  to,
  label,
  send,
  onSend,
  children,
}: {
  /** Who it's to, as in "Write her a line first". */
  to: string;
  label: string;
  /** What the button says. */
  send: string;
  onSend: (message: string) => void;
  children?: ReactNode;
}) {
  const form = useForm({
    schema: z.object({ message: message(to) }),
    defaultValues: { message: '' },
  });
  return (
    <Form form={form} onSubmit={({ message: words }) => onSend(words)}>
      {children}
      <TextArea label={label} rows={5} bind={form.field('message')} />
      <FormSubmit color="primary" isFullwidth>
        {send}
      </FormSubmit>
    </Form>
  );
}
