// The two shorter forms, each in a modal card: a task, and a contact.
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  Button,
  Buttons,
  Input,
  Modal,
  Box,
  Select,
} from '@allxsmith/bestax-bulma';
import { errorMessage } from '../blocks/auth-kit';
import { crmApi } from '../api';
import { TODAY, type Contact, type Relationship } from '../data/seed';
import { useCrm } from './useCrm';

/** A form in a modal card, which closes once `send` has gone through. */
function FormCard({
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
  send: (text: (name: string) => string) => Promise<unknown>;
  children: ReactNode;
}) {
  const { refresh } = useCrm();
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
      await send(name => String(form.get(name) ?? '').trim());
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
      <Input
        label="What there is to do"
        name="title"
        placeholder="Such as: Call Owen about the kickoff"
        required
      />
      <Input
        label="Due"
        name="due"
        type="date"
        min={TODAY}
        defaultValue={TODAY}
        required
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
      <Input label="Name" name="name" required iconLeftName="user" />
      <Input
        label="Email"
        name="email"
        type="email"
        required
        iconLeftName="envelope"
      />
      <Input label="Role" name="role" placeholder="Such as: COO" />
      <Input
        label="Company"
        name="company"
        list="contact-companies"
        autoComplete="off"
        required
        iconLeftName="building"
        message="Pick one, or type a new name to add it."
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
    </FormCard>
  );
}
