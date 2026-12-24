// A form in a modal card, which closes once what it sends has gone through.
// What's wrong shows beside each field and in a line over the form, which
// takes focus so it's heard. Each opening starts a fresh one, and what it did
// is said to a screen reader.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Buttons, Modal, StatusRegion } from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { ErrorNote } from './ErrorNote';
import { usePortal } from './usePortal';

/** What's wrong with each field that needs a look, by its name. */
export type Wrong = Partial<Record<string, string>>;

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
  check,
  send,
  sent,
  children,
}: {
  id: string;
  title: string;
  submitLabel: string;
  open: boolean;
  onClose: () => void;
  /** What needs a look before it's sent. Nothing found, it goes. */
  check: (form: FormData) => Wrong;
  send: (form: FormData) => Promise<unknown>;
  /** What to say once it has gone through, where the page stays as it is. */
  sent?: string;
  /** The fields, given what's wrong with them. */
  children: (wrong: Wrong) => ReactNode;
}) {
  const { refresh } = usePortal();
  const [wrong, setWrong] = useState<Wrong>({});
  const [failed, setFailed] = useState<string>();
  // Each try shows its own error, so each moves focus to it.
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Line[]>([]);
  const sending = useRef(false);
  const [opening, setOpening] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setOpening(n => n + 1);
      setWrong({});
      setFailed(undefined);
    }
  }
  const count = Object.keys(wrong).length;
  // A form that's sending stays open, so what comes back has a place to show.
  const close = () => {
    if (!busy) onClose();
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending.current) return;
    const form = new FormData(event.currentTarget);
    const found = check(form);
    setWrong(found);
    setFailed(undefined);
    if (Object.keys(found).length) {
      setTries(n => n + 1);
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      await send(form);
      onClose();
      if (sent)
        setSaid(([last]) => [
          { id: String(Number(last?.id ?? 0) + 1), text: sent },
        ]);
      await refresh();
    } catch (problem) {
      setFailed(errorMessage(problem));
      setTries(n => n + 1);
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
        <form id={id} key={opening} onSubmit={submit} noValidate>
          {(count > 0 || failed) && (
            <ErrorNote tries={tries}>
              {failed ??
                (count === 1
                  ? 'One field needs a look before this can go.'
                  : `${count} fields need a look before this can go.`)}
            </ErrorNote>
          )}
          {children(wrong)}
        </form>
      </Modal>
      <StatusRegion items={said} describe={textOf} />
    </>
  );
}
