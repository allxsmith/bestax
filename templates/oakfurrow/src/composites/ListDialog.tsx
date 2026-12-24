// Names a watchlist: a new one, or one there is.
import { useState, type FormEvent } from 'react';
import { Button, Field, Input } from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import { Callout, useChange } from '../blocks/fintech-kit';

export function ListDialog({
  title,
  name: was = '',
  submit,
  onSave,
  onClose,
}: {
  title: string;
  name?: string;
  submit: string;
  /** Saves the name, and rejects with why when it can't be. */
  onSave: (name: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const { busy, error, run } = useChange();
  const [name, setName] = useState(was);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => onSave(name))) onClose();
  };
  return (
    <AccountDialog
      icon="star"
      title={title}
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="list-name"
            color="primary"
            isLoading={busy}
          >
            {submit}
          </Button>
        </DialogActions>
      }
    >
      <form id="list-name" noValidate onSubmit={event => void save(event)}>
        {error && (
          <Callout
            color="danger"
            icon="circle-exclamation"
            title={error}
            role="alert"
          />
        )}
        <Field label="Name" labelProps={{ htmlFor: 'list-name-field' }}>
          <Input
            id="list-name-field"
            autoComplete="off"
            maxLength={24}
            value={name}
            onChange={event => setName(event.target.value)}
          />
        </Field>
      </form>
    </AccountDialog>
  );
}
