import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button, Modal, Radio, Radios, Select } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import type { ItemSummary } from '../vault';
import { useVault } from './useVault';
import { firstName } from './words';

const LINK = 'link';

const schema = z.object({
  to: z.string().min(1, 'Pick who gets it'),
  access: z.enum(['use', 'change']),
});

function ShareForm({
  item,
  onClose,
}: {
  item: ItemSummary;
  onClose: () => void;
}) {
  const { people, shares, act, store } = useVault();
  const form = useForm({ schema, defaultValues: { to: '', access: 'use' } });
  const to = useWatch({ control: form.control, name: 'to' });
  const has = (personId: string) =>
    shares.some(
      share =>
        share.itemId === item.id &&
        'personId' in share.to &&
        share.to.personId === personId
    );
  const choices = people.filter(
    person => person.access !== 'owner' && !person.isInvited
  );
  return (
    <Form
      form={form}
      onSubmit={async ({ to: picked, access }) => {
        const person = people.find(each => each.id === picked);
        const isDone = await act(
          () =>
            store.shares.add({
              itemId: item.id,
              to: person ? { personId: person.id } : { link: 'once' },
              access: person ? access : 'use',
            }),
          person
            ? `${firstName(person.name)} has ${item.name} now.`
            : `A guest link for ${item.name} is made. It opens once, until tomorrow.`
        );
        if (isDone) onClose();
      }}
    >
      <Radios bind={form.field('to')} label="Who gets it" className="choices">
        {choices.map(person => (
          <Radio key={person.id} value={person.id} disabled={has(person.id)}>
            {' '}
            {person.name}
            {has(person.id) && ', who has it already'}
          </Radio>
        ))}
        <Radio value={LINK}> A guest, with a link that opens once</Radio>
      </Radios>
      {to !== LINK && (
        <Select
          bind={form.field('access')}
          label="What they can do"
          isFullwidth
        >
          <option value="use">Use it: fill it in and copy it</option>
          <option value="change">Change it too</option>
        </Select>
      )}
      <p className="is-quiet form-note">
        Anyone who can use a password can read it if they try, so share only
        with people you trust.
      </p>
      <div className="form-actions">
        <FormSubmit color="primary">Share it</FormSubmit>
        <Button type="button" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Form>
  );
}

export function ShareDialog({
  item,
  isOpen,
  onClose,
}: {
  item: ItemSummary;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      active={isOpen}
      onClose={onClose}
      modalCardTitle={`Share ${item.name}`}
      type="card"
      portal
    >
      {isOpen && <ShareForm item={item} onClose={onClose} />}
    </Modal>
  );
}
