// Paying someone new: their name and number, then a check that it's you.
import { useState, type FormEvent } from 'react';
import { Button, Input } from '@allxsmith/bestax-bulma';
import {
  AccountDialog,
  DialogActions,
} from '../blocks/auth-kit/components/AccountDialog.tsx';
import { Callout } from '../blocks/fintech-kit';
import { AccountNumber, numberProblem } from './AccountNumber';

export function PayeeDialog({
  busy,
  error,
  onAdd,
  onClose,
}: {
  busy: boolean;
  error?: string;
  onAdd: (payee: { name: string; number: string }) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [problem, setProblem] = useState<string>();
  const add = (event: FormEvent) => {
    event.preventDefault();
    const wrong = numberProblem(number);
    setProblem(wrong);
    if (wrong) document.getElementById('payee-number')?.focus();
    else onAdd({ name: name.trim(), number });
  };
  return (
    <AccountDialog
      icon="user-plus"
      title="Pay someone new"
      onClose={busy ? undefined : onClose}
      footer={
        <DialogActions onCancel={busy ? undefined : onClose}>
          <Button
            type="submit"
            form="new-payee"
            color="primary"
            isLoading={busy}
          >
            Check it&apos;s me
          </Button>
        </DialogActions>
      }
    >
      <form id="new-payee" onSubmit={add}>
        {error && (
          <Callout
            color="danger"
            icon="circle-exclamation"
            title={error}
            role="alert"
          />
        )}
        <Input
          id="payee-name"
          label="Their name"
          autoComplete="off"
          maxLength={40}
          required
          pattern=".*\S.*"
          value={name}
          onChange={event => setName(event.target.value)}
        />
        <AccountNumber
          id="payee-number"
          label="Their account number"
          value={number}
          onChange={setNumber}
          problem={problem}
        />
        <Callout icon="fingerprint" title="Next, we check it's you">
          Paying someone new always asks. It keeps a thief with your phone from
          sending your money away.
        </Callout>
      </form>
    </AccountDialog>
  );
}
