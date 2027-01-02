// The one field that opens the vault, on the lock screen and wherever the
// settings ask for it again.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, PasswordInput, Strong } from '@allxsmith/bestax-bulma';
import { store, WrongProof } from '../vault';

export function PassphraseForm({
  action,
  onOpen,
  children,
}: {
  action: string;
  onOpen: () => void;
  /** Goes beside the button. */
  children?: ReactNode;
}) {
  const passphrase = store.demo?.passphrase;
  const [value, setValue] = useState(passphrase ?? '');
  const [problem, setProblem] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function send(event: FormEvent) {
    event.preventDefault();
    try {
      await store.unlock({ passphrase: value });
      onOpen();
    } catch (error) {
      setProblem(
        error instanceof WrongProof
          ? `${error.message}.`
          : 'We couldn’t check that. Try again.'
      );
      inputRef.current?.focus();
    }
  }

  return (
    <form onSubmit={send} noValidate>
      <PasswordInput
        ref={inputRef}
        label="Passphrase"
        value={value}
        onChange={event => {
          setValue(event.target.value);
          setProblem('');
        }}
        autoComplete="off"
        aria-invalid={problem ? true : undefined}
        color={problem ? 'danger' : undefined}
        aria-describedby="passphrase-help"
      />
      <div id="passphrase-help" className="help-line">
        <p className="problem" role="alert">
          {problem}
        </p>
        {passphrase && (
          <p>
            The demo’s is <Strong>{passphrase}</Strong>, filled in for you.
            Don’t type one of your own.
          </p>
        )}
      </div>
      <div className="form-actions">
        <Button type="submit" color="primary">
          {action}
        </Button>
        {children}
      </div>
    </form>
  );
}
