// A form in a modal card, which closes once what it sends has gone through.
// Each opening starts a fresh one, and
// what it did is said to a screen reader.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Box,
  Button,
  Buttons,
  Modal,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { usePortal } from './usePortal';

interface Line {
  id: string;
  text: string;
}
const textOf = (line: Line) => line.text;

export function FormCard({
  id,
  title,
  submitLabel,
  open,
  onClose,
  send,
  sent,
  children,
}: {
  id: string;
  title: string;
  submitLabel: string;
  open: boolean;
  onClose: () => void;
  send: (form: FormData) => Promise<unknown>;
  /** What to say once it has gone through, where the page stays as it is. */
  sent?: string;
  children: ReactNode;
}) {
  const { refresh } = usePortal();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Line[]>([]);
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
      if (sent)
        setSaid(([last]) => [
          { id: String(Number(last?.id ?? 0) + 1), text: sent },
        ]);
      await refresh();
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };
  return (
    <>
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
              colorShade="bold"
              role="alert"
              mb="5"
            >
              {error}
            </Box>
          )}
          {children}
        </form>
      </Modal>
      <StatusRegion items={said} describe={textOf} />
    </>
  );
}
