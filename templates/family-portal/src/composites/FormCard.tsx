// A form in a modal card, which closes once what it sends has gone through.
// Each opening starts a fresh one.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Buttons, Modal, Box } from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { usePortal } from './usePortal';

export function FormCard({
  id,
  title,
  submitLabel,
  open,
  onClose,
  send,
  children,
}: {
  id: string;
  title: string;
  submitLabel: string;
  open: boolean;
  onClose: () => void;
  send: (form: FormData) => Promise<unknown>;
  children: ReactNode;
}) {
  const { refresh } = usePortal();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const [opening, setOpening] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOpening(n => n + 1);
      setError(undefined);
    }
  }
  // A form that's sending stays open, so what comes back has a place to show.
  const close = () => {
    if (!busy) onClose();
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await send(form);
      onClose();
      await refresh();
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  return (
    <Modal
      type="card"
      active={open}
      onClose={close}
      modalCardTitle={title}
      modalCardFoot={
        <Buttons>
          <Button color="primary" type="submit" form={id} isLoading={busy}>
            {submitLabel}
          </Button>
          <Button onClick={close} disabled={busy}>
            Cancel
          </Button>
        </Buttons>
      }
    >
      <form id={id} key={opening} onSubmit={submit}>
        {error && (
          <Box
            shadow="shadowless"
            bgColor="danger"
            backgroundColorShade="soft"
            textColor="danger"
            colorShade="on-scheme"
            role="alert"
            mb="5"
          >
            {error}
          </Box>
        )}
        {children}
      </form>
    </Modal>
  );
}
