// Changing a rep's forecast call, in a modal card: their commit, what
// they're sure lands, and their best case, what could.
import { useState, type FormEvent } from 'react';
import {
  Button,
  Buttons,
  Column,
  Columns,
  Input,
  Modal,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { errorMessage } from '../blocks/auth-kit';
import { dollars, salesApi, type CallRow } from '../api';

export function EditCall({
  call,
  onClose,
  onSaved,
}: {
  call: CallRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(call?.id);
  if (call?.id !== shown) {
    setShown(call?.id);
    setError(undefined);
  }
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!call) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(undefined);
    try {
      await salesApi.saveCall(call.id, {
        commit: Number(form.get('commit')),
        best: Number(form.get('best')),
      });
      onSaved();
      onClose();
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      type="card"
      active={call !== null}
      onClose={onClose}
      modalCardTitle={call ? `${call.name}'s call` : 'A call'}
      modalCardFoot={
        <Buttons>
          <Button
            color="primary"
            type="submit"
            form="edit-call"
            isLoading={busy}
          >
            Save the call
          </Button>
          <Button onClick={onClose}>Cancel</Button>
        </Buttons>
      }
    >
      {call && (
        <form id="edit-call" key={call.id} onSubmit={submit}>
          {error && (
            <PaleNotice color="danger" role="alert">
              {error}
            </PaleNotice>
          )}
          <Paragraph mb="4">
            Quota <Strong>{dollars(call.quota)}</Strong>, already won{' '}
            <Strong>{dollars(call.closed)}</Strong>.
          </Paragraph>
          <Columns>
            <Column>
              <Input
                label="Commit, in dollars"
                name="commit"
                type="number"
                min={call.closed}
                step={1000}
                defaultValue={call.commit}
                required
                iconLeftName="handshake"
              />
            </Column>
            <Column>
              <Input
                label="Best case, in dollars"
                name="best"
                type="number"
                min={call.closed}
                step={1000}
                defaultValue={call.best}
                required
                iconLeftName="arrow-trend-up"
              />
            </Column>
          </Columns>
        </form>
      )}
    </Modal>
  );
}
