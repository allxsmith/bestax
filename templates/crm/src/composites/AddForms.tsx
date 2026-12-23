// The two shorter forms, each in a modal card: a task, and a contact. What's
// wrong shows beside each field and in a line over the form, which takes focus
// so it's heard.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Buttons, Input, Modal, Select } from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { crmApi } from '../api';
import { TODAY, type Contact, type Relationship } from '../data/seed';
import { DayInput } from './DayInput';
import { ErrorNote } from './ErrorNote';
import { useCrm } from './useCrm';

/** Reads a field, without the spaces round it. */
type Read = (name: string) => string;
/** What's wrong with each field that needs a look, by its name. */
type Wrong = Partial<Record<string, string>>;

/** The props that mark a field and say what's wrong with it. */
const marked = (message: string | undefined) =>
  ({
    color: message ? 'danger' : undefined,
    'aria-invalid': message ? true : undefined,
    message,
    messageColor: 'danger',
  }) as const;

/** A form in a modal card, which closes once `send` has gone through. */
function FormCard({
  id,
  title,
  submitLabel,
  open,
  onClose,
  check,
  send,
  children,
}: {
  id: string;
  title: string;
  submitLabel: string;
  open: boolean;
  onClose: () => void;
  /** What needs a look before it's sent. Nothing found, it goes. */
  check: (text: Read) => Wrong;
  send: (text: Read) => Promise<unknown>;
  /** The fields, given what's wrong with them. */
  children: (wrong: Wrong) => ReactNode;
}) {
  const { refresh } = useCrm();
  const [wrong, setWrong] = useState<Wrong>({});
  const [failed, setFailed] = useState<string>();
  // Each try shows its own error, so each moves focus to it.
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState(false);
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
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const found = check(text);
    setWrong(found);
    setFailed(undefined);
    if (Object.keys(found).length) {
      setTries(n => n + 1);
      return;
    }
    sending.current = true;
    setBusy(true);
    try {
      await send(text);
      onClose();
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
                ? 'One field needs a look before this can be added.'
                : `${count} fields need a look before this can be added.`)}
          </ErrorNote>
        )}
        {children(wrong)}
      </form>
    </Modal>
  );
}

export function AddTask({
  open,
  onClose,
  about,
  people,
}: {
  open: boolean;
  onClose: () => void;
  /** What the task is about, on a deal's or a contact's page. */
  about?: { company: string; deal?: string; contact?: string };
  /** Whom it could be with, to pick from. */
  people?: Contact[];
}) {
  const { companies } = useCrm();
  return (
    <FormCard
      id="add-task"
      title="Add a task"
      submitLabel="Add the task"
      open={open}
      onClose={onClose}
      check={text => ({
        ...(!text('title') && { title: 'Say what there is to do.' }),
        ...(!text('due') && { due: 'Pick the day it’s due.' }),
      })}
      send={text =>
        crmApi.addTask({
          title: text('title'),
          due: text('due'),
          company: about?.company ?? text('company'),
          deal: about?.deal,
          contact: about?.contact ?? (text('contact') || undefined),
        })
      }
    >
      {wrong => (
        <>
          <Input
            label="What there is to do"
            name="title"
            placeholder="Such as: Call Owen about the kickoff"
            required
            {...marked(wrong.title)}
          />
          <DayInput
            label="Due"
            name="due"
            from={TODAY}
            start={TODAY}
            required
            color={wrong.due ? 'danger' : undefined}
            message={wrong.due}
          />
          {people && (
            <Select label="Who it’s with" name="contact" isFullwidth>
              <option value="">Nobody in particular</option>
              {people.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          )}
          {!about && (
            <Select label="About" name="company" isFullwidth>
              {companies.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </>
      )}
    </FormCard>
  );
}

export function AddContact({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { companies } = useCrm();
  return (
    <FormCard
      id="add-contact"
      title="Add a contact"
      submitLabel="Add the contact"
      open={open}
      onClose={onClose}
      check={text => ({
        ...(!text('name') && { name: 'Enter their name.' }),
        ...(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text('email')) && {
          email: 'Enter an email address, such as owen@example.com.',
        }),
        ...(!text('company') && {
          company: 'Pick a company, or type a new one’s name.',
        }),
      })}
      send={text =>
        crmApi.addContact({
          name: text('name'),
          email: text('email'),
          role: text('role'),
          company: text('company'),
          relationship: text('relationship') as Relationship,
        })
      }
    >
      {wrong => (
        <>
          <Input
            label="Name"
            name="name"
            required
            iconLeftName="user"
            {...marked(wrong.name)}
          />
          <Input
            label="Email"
            name="email"
            type="email"
            required
            iconLeftName="envelope"
            {...marked(wrong.email)}
          />
          <Input label="Role" name="role" placeholder="Such as: COO" />
          <Input
            label="Company"
            name="company"
            list="contact-companies"
            autoComplete="off"
            required
            iconLeftName="building"
            color={wrong.company ? 'danger' : undefined}
            aria-invalid={wrong.company ? true : undefined}
            message={wrong.company ?? 'Pick one, or type a new name to add it.'}
            messageColor={wrong.company ? 'danger' : undefined}
          />
          <datalist id="contact-companies">
            {companies.map(c => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
          <Select label="Relationship" name="relationship" defaultValue="Lead">
            <option>Lead</option>
            <option>Prospect</option>
            <option>Client</option>
          </Select>
        </>
      )}
    </FormCard>
  );
}
