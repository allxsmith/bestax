import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Buttons,
  ColorInput,
  ColorSwatch,
  Dialog,
  Flex,
  Icon,
  IconButton,
  Input,
  Modal,
  Paragraph,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import type { Label } from '../data/seed';
import { errorMessage } from '../blocks/auth-kit';
import { howMany } from '../composites/Bits';
import { useApp } from '../composites/useApp';
import { useMail } from '../composites/useMail';
import { MoveMenu, SettingsPage } from './Settings';

const COLORS = [
  { color: '#0f766e', label: 'Lake' },
  { color: '#4258ff', label: 'Sky' },
  { color: '#d98a00', label: 'Amber' },
  { color: '#d6405f', label: 'Berry' },
  { color: '#7a5cc7', label: 'Iris' },
  { color: '#5b7a1f', label: 'Moss' },
];

function LabelForm({
  label,
  onClose,
}: {
  label: Label | null;
  onClose: () => void;
}) {
  const { send } = useApp();
  const { labels } = useMail();
  const [name, setName] = useState(label?.name ?? '');
  const [color, setColor] = useState(label?.color ?? COLORS[5]!.color);
  const [problem, setProblem] = useState('');
  const isNew = !labels.some(one => one.id === label?.id);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const field = document.getElementById('label-name');
    if (!name.trim()) {
      setProblem('Give it a name.');
      field?.focus();
      return;
    }
    let refused = '';
    const went = await send(
      () =>
        mailApi
          .save('labels', { id: label!.id, name: name.trim(), color })
          .catch(error => {
            refused = errorMessage(error);
          }),
      () => (refused ? '' : isNew ? 'Label added' : 'Label saved')
    );
    if (went && !refused) return onClose();
    setProblem(refused);
    field?.focus();
  };
  return (
    <form id="label-form" onSubmit={submit} noValidate>
      <Input
        id="label-name"
        label="Name"
        value={name}
        color={problem ? 'danger' : undefined}
        aria-invalid={Boolean(problem) || undefined}
        message={problem || undefined}
        messageColor="danger"
        onChange={event => {
          setName(event.target.value);
          setProblem('');
        }}
      />
      <ColorInput
        label="Color"
        value={color}
        swatches={COLORS}
        format="hex"
        appendToBody
        onChange={setColor}
      />
    </form>
  );
}

export function LabelSettings() {
  const { labels, conversations } = useMail();
  const { send } = useApp();
  const [editing, setEditing] = useState<Label | null>(null);
  const [dropping, setDropping] = useState<Label | null>(null);
  return (
    <SettingsPage
      page="labels"
      intro="A label sorts your mail, and everyone on the team shares them."
      action={
        <Button
          color="primary"
          onClick={() =>
            setEditing({ id: crypto.randomUUID(), name: '', color: '#5b7a1f' })
          }
        >
          <Icon name="plus" />
          <Span>New label</Span>
        </Button>
      }
    >
      <Box p="0" mb="3">
        <ul role="list">
          {labels.map(label => {
            const count = conversations.filter(one =>
              one.labels.includes(label.id)
            ).length;
            return (
              <li key={label.id} className="ruled">
                <Flex alignItems="center" gap="1" px="3" py="2">
                  <MoveMenu list="labels" id={label.id} name={label.name} />
                  <ColorSwatch color={label.color} aria-hidden />
                  <Strong ml="2" flexGrow="1" className="shrinks">
                    {label.name}
                  </Strong>
                  <Span textSize="7" flexShrink="0">
                    {count}
                    <Span displayMobile="none">
                      {howMany(count).replace(/^\d+/, '')}
                    </Span>
                  </Span>
                  <IconButton
                    icon="pen"
                    color="text"
                    size="small"
                    aria-label={`Edit ${label.name}`}
                    onClick={() => setEditing(label)}
                  />
                  <IconButton
                    icon="trash"
                    color="text"
                    size="small"
                    aria-label={`Delete ${label.name}`}
                    onClick={() => setDropping(label)}
                  />
                </Flex>
              </li>
            );
          })}
        </ul>
        {!labels.length && <Paragraph p="4">No labels yet.</Paragraph>}
      </Box>
      <Paragraph textSize="7">
        Deleting a label takes it off its mail. The mail stays.
      </Paragraph>
      <Modal
        active={editing !== null}
        onClose={() => setEditing(null)}
        modalCardTitle={editing?.name ? `Edit ${editing.name}` : 'New label'}
        className="picker"
        modalCardFoot={
          <Buttons>
            <Button color="primary" type="submit" form="label-form">
              Save label
            </Button>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
          </Buttons>
        }
      >
        {editing && (
          <LabelForm
            key={editing.id}
            label={editing}
            onClose={() => setEditing(null)}
          />
        )}
      </Modal>
      <Dialog
        type="danger"
        isOpen={dropping !== null}
        title={`Delete ${dropping?.name ?? ''}?`}
        message="It comes off every conversation that has it, and rules that add it stop. The mail stays."
        confirmText="Delete it"
        cancelText="Keep it"
        onCancel={() => setDropping(null)}
        onConfirm={() => {
          const { id, name } = dropping!;
          setDropping(null);
          void send(() => mailApi.drop('labels', id), `${name} deleted`);
        }}
      />
    </SettingsPage>
  );
}
