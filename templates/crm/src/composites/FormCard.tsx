// A form in a modal card. What's wrong shows beside each field and in a line
// over the form, which takes focus so it's heard.
import { useEffect, useState, type ReactNode } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { Button, Buttons, Modal } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit } from '@allxsmith/bestax-forms';
import { errorMessage } from '../blocks/auth-kit';
import { ErrorNote } from './ErrorNote';

export function FormCard<Fields extends FieldValues, Sent>({
  id,
  title,
  submitLabel,
  until,
  form,
  open,
  onClose,
  send,
  children,
}: {
  id: string;
  title: string;
  submitLabel: string;
  /** What waits on the fields that need a look, such as `this can be added`. */
  until: string;
  form: UseFormReturn<Fields, unknown, Sent>;
  open: boolean;
  onClose: () => void;
  /** Sends what's filled in, then closes the card. What it throws shows over the form. */
  send: (values: Sent) => Promise<unknown>;
  /** The fields. */
  children: ReactNode;
}) {
  const { isSubmitting, submitCount } = form.formState;
  // Kept until the next try, so it doesn't move the fields while they're fixed.
  const [note, setNote] = useState<string>();
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setNote(undefined);
  }
  // The modal stays mounted while it's closed, so each opening starts a
  // fresh form, with no last entry and no last error.
  useEffect(() => {
    if (open) form.reset();
  }, [open, form]);

  // A form that's sending stays open, so what comes back has a place to show.
  const close = () => {
    if (!isSubmitting) onClose();
  };
  return (
    <Modal
      type="card"
      active={open}
      onClose={close}
      modalCardTitle={title}
      modalCardFoot={
        <Buttons>
          <FormSubmit color="primary" control={form.control} form={id}>
            {submitLabel}
          </FormSubmit>
          <Button onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
        </Buttons>
      }
    >
      <Form
        id={id}
        form={form}
        onSubmit={async values => {
          setNote(undefined);
          try {
            await send(values);
          } catch (problem) {
            setNote(errorMessage(problem));
          }
        }}
        onInvalid={errors => {
          const count = Object.keys(errors).length;
          setNote(
            `${count === 1 ? 'One field needs' : `${count} fields need`} a look before ${until}.`
          );
        }}
      >
        {note && <ErrorNote tries={submitCount}>{note}</ErrorNote>}
        {children}
      </Form>
    </Modal>
  );
}
