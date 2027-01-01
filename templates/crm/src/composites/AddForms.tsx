// The two shorter forms, each in a modal card: a task, and a contact.
import { Input, Select } from '@allxsmith/bestax-bulma';
import { z } from 'zod';
import { useForm } from '@allxsmith/bestax-forms';
import { crmApi } from '../api';
import { TODAY, type Contact } from '../data/seed';
import { DayInput, dayPicked, toDate } from './DayInput';
import { FormCard } from './FormCard';
import { useCrm } from './useCrm';

const taskSchema = z.object({
  title: z.string().trim().min(1, 'Say what there is to do.'),
  due: dayPicked('Pick the day it’s due.'),
  contact: z.string(),
  company: z.string(),
});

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
  const { companies, refresh } = useCrm();
  const form = useForm({
    schema: taskSchema,
    defaultValues: {
      title: '',
      due: toDate(TODAY),
      contact: '',
      company: companies[0]?.id ?? '',
    },
    // The line over the form takes the focus, not the first field.
    shouldFocusError: false,
  });
  return (
    <FormCard
      id="add-task"
      title="Add a task"
      submitLabel="Add the task"
      until="this can be added"
      form={form}
      open={open}
      onClose={onClose}
      send={async ({ title, due, contact, company }) => {
        await crmApi.addTask({
          title,
          due,
          company: about?.company ?? company,
          deal: about?.deal,
          contact: about?.contact ?? (contact || undefined),
        });
        onClose();
        await refresh();
      }}
    >
      <Input
        label="What there is to do"
        bind={form.field('title')}
        placeholder="Such as: Call Owen about the kickoff"
        required
      />
      <DayInput label="Due" bind={form.field('due')} from={TODAY} required />
      {people && (
        <Select label="Who it’s with" bind={form.field('contact')} isFullwidth>
          <option value="">Nobody in particular</option>
          {people.map(p => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      )}
      {!about && (
        <Select label="About" bind={form.field('company')} isFullwidth>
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

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Enter their name.'),
  // Trimmed first, since a phone can fill in an address with a space after it.
  email: z
    .string()
    .trim()
    .pipe(z.email('Enter an email address, such as owen@example.com.')),
  role: z.string().trim(),
  company: z
    .string()
    .trim()
    .min(1, 'Pick a company, or type a new one’s name.'),
  relationship: z.enum(['Lead', 'Prospect', 'Client']),
});

export function AddContact({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { companies, refresh } = useCrm();
  const form = useForm({
    schema: contactSchema,
    defaultValues: {
      name: '',
      email: '',
      role: '',
      company: '',
      relationship: 'Lead',
    },
    // The line over the form takes the focus, not the first field.
    shouldFocusError: false,
  });
  return (
    <FormCard
      id="add-contact"
      title="Add a contact"
      submitLabel="Add the contact"
      until="this can be added"
      form={form}
      open={open}
      onClose={onClose}
      send={async contact => {
        await crmApi.addContact(contact);
        onClose();
        await refresh();
      }}
    >
      <Input
        label="Name"
        bind={form.field('name')}
        required
        iconLeftName="user"
      />
      <Input
        label="Email"
        bind={form.field('email')}
        type="email"
        required
        iconLeftName="envelope"
      />
      <Input
        label="Role"
        bind={form.field('role')}
        placeholder="Such as: COO"
      />
      <Input
        label="Company"
        bind={form.field('company')}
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
      <Select label="Relationship" bind={form.field('relationship')}>
        {contactSchema.shape.relationship.options.map(one => (
          <option key={one}>{one}</option>
        ))}
      </Select>
    </FormCard>
  );
}
