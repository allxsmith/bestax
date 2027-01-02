import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { z } from 'zod';
import {
  Box,
  Button,
  CopyButton,
  Dialog,
  Icon,
  IconButton,
  Input,
  Link,
  Modal,
  Notification,
  Paragraph,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { checkAddress, nearCopyOf, networkOf } from '../address.ts';
import { focusIfLost } from '../blocks/lost-focus';
import { Arrow } from '../composites/Arrow.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { Row } from '../composites/Row.tsx';
import { useSaid } from '../composites/useSaid.tsx';
import { useWork } from '../composites/useWork.ts';
import { times } from '../format.ts';
import { usePurse } from '../purse.tsx';
import type { Person } from '../wallet/types.ts';

/** An address made to look like the first saved one, to show what happens. */
const NEAR_COPY = 'lw-p3ra-7ngs-8zqc-v9xe-m4th';

function AddAddress({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (words: string) => void;
}) {
  const { networks, people, reload, wallet } = usePurse();
  const { problem, run } = useWork();
  const form = useForm({
    schema: z.object({
      name: z
        .string()
        .trim()
        .min(1, 'Give them a name')
        .max(40, 'Keep the name under 40 letters')
        .refine(
          name => !people.some(each => each.name === name),
          'You have somebody by that name'
        ),
      address: z
        .string()
        .trim()
        .superRefine((address, context) => {
          const network = networkOf(address) ?? networks[0].id;
          const saved = people.find(each => each.address === address);
          const nearly = nearCopyOf(address, people);
          const message =
            checkAddress(address, network, networks) ??
            (saved && `That’s ${saved.name}’s, and it’s saved already`) ??
            (nearly &&
              `That’s a near copy of ${nearly.name}’s address. Ask them for it again.`);
          if (message) context.addIssue({ code: 'custom', message });
        }),
    }),
    defaultValues: { name: '', address: '' },
  });
  return (
    <Modal
      active
      onClose={onClose}
      type="card"
      aria-label="Add an address"
      modalCardTitle="Add an address"
    >
      <Form
        form={form}
        onSubmit={async ({ name, address }) => {
          const isDone = await run('add', async () => {
            await wallet.addPerson({
              name,
              address,
              network: networkOf(address)!,
            });
            await reload();
          });
          if (isDone) onDone(`${name} is in your addresses`);
        }}
      >
        <Input
          bind={form.field('name')}
          label="Who it is"
          autoComplete="off"
          placeholder="A name you’ll know them by"
        />
        <Input
          bind={form.field('address')}
          label="Their address"
          className="is-mono"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="lw-"
          message="Ask them for it, rather than copying it from a past payment."
        />
        {problem && (
          <Notification color="danger" role="alert">
            {problem}
          </Notification>
        )}
        <div className="modal-actions">
          <FormSubmit color="primary">Save it</FormSubmit>
          <Button type="button" onClick={onClose}>
            Never mind
          </Button>
        </div>
      </Form>
    </Modal>
  );
}

export function Addresses() {
  const { networks, people, reload, wallet } = usePurse();
  const { problem, run, running } = useWork();
  const { line, say } = useSaid();
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<Person>();
  const [removals, setRemovals] = useState(0);
  const addRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (removals) focusIfLost(addRef.current);
  }, [removals]);

  const remove = async ({ id, name }: Person) => {
    setRemoving(undefined);
    const isDone = await run(id, async () => {
      await wallet.removePerson(id);
      await reload();
    });
    if (!isDone) return;
    say(`${name} is out of your addresses`);
    setRemovals(count => count + 1);
  };

  return (
    <>
      {line}
      <PageHead title="Addresses">
        People and places you send to. A saved name is what lets Purslet spot a
        near copy of one.
      </PageHead>
      {problem && (
        <Notification color="danger" role="alert">
          {problem}
        </Notification>
      )}
      <Box p="0" className="rows">
        <UnorderedList>
          {people.map(person => {
            const { id, name, address, network, sent = 0 } = person;
            return (
              <Row
                key={id}
                icon="user"
                title={name}
                actions={
                  <>
                    <Button
                      as={RouterLink}
                      to={`/send/${id}`}
                      size="small"
                      aria-label={`Send to ${name}`}
                    >
                      <Arrow way="out" />
                      <span>Send</span>
                    </Button>
                    <CopyButton
                      value={address}
                      color="ghost"
                      showLabel={false}
                      labels={{ copy: `Copy ${name}’s address` }}
                    />
                    <IconButton
                      icon="trash-can"
                      color="ghost"
                      aria-label={`Remove ${name}`}
                      isLoading={running === id}
                      disabled={Boolean(running)}
                      onClick={() => setRemoving(person)}
                    />
                  </>
                }
              >
                <span className="is-mono">{address}</span>
                <br />
                {sent ? `Sent ${times(sent)}` : 'Not sent to yet'}, on{' '}
                {networks.find(each => each.id === network)?.name}
              </Row>
            );
          })}
        </UnorderedList>
      </Box>
      <Button ref={addRef} color="primary" onClick={() => setIsAdding(true)}>
        <Icon name="plus" size="small" />
        <span>Add an address</span>
      </Button>
      <Paragraph mt="5" className="is-quiet">
        A copy can start and end like the real one.{' '}
        <Link as={RouterLink} to={`/send/${NEAR_COPY}/120/OATM`}>
          See Purslet catch one
        </Link>
      </Paragraph>
      {isAdding && (
        <AddAddress
          onClose={() => setIsAdding(false)}
          onDone={words => {
            setIsAdding(false);
            say(words);
          }}
        />
      )}
      <Dialog
        isOpen={Boolean(removing)}
        title={`Remove ${removing?.name ?? ''}?`}
        message="Purslet can’t spot a near copy of an address it doesn’t know."
        confirmText="Remove it"
        cancelText="Keep it"
        showCancel
        focusCancel
        onCancel={() => setRemoving(undefined)}
        onConfirm={() => removing && void remove(removing)}
      />
    </>
  );
}
