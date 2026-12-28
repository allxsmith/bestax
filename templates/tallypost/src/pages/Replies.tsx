import { useState, type FormEvent } from 'react';
import {
  Block,
  Box,
  Button,
  Buttons,
  Dialog,
  Flex,
  Icon,
  IconButton,
  Input,
  Modal,
  Paragraph,
  Span,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import { errorMessage } from '../blocks/auth-kit';
import type { SavedReply } from '../data/seed';
import { useApp } from '../composites/useApp';
import { useMail } from '../composites/useMail';
import { MoveMenu, SettingsPage } from './Settings';

function ReplyForm({
  reply,
  onClose,
}: {
  reply: SavedReply;
  onClose: () => void;
}) {
  const { send } = useApp();
  const [now, setNow] = useState(reply);
  const [problem, setProblem] = useState<{ part: string; words: string }>();
  const refuse = (part: string, words: string) => {
    setProblem({ part, words });
    document.getElementById(`reply-${part}`)?.focus();
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!now.name.trim()) return refuse('name', 'Give it a name.');
    if (!now.text.trim()) return refuse('text', 'Write what it says.');
    let refused = '';
    const went = await send(
      () =>
        mailApi.save('replies', now).catch(error => {
          refused = errorMessage(error);
        }),
      () => (refused ? '' : 'Reply saved')
    );
    if (refused) return refuse('name', refused);
    if (went) onClose();
  };
  const wrong = (part: string) =>
    problem?.part === part
      ? ({
          color: 'danger',
          message: problem.words,
          messageColor: 'danger',
          'aria-invalid': true,
        } as const)
      : {};
  const change = (part: Partial<SavedReply>) => {
    setNow(was => ({ ...was, ...part }));
    setProblem(undefined);
  };
  return (
    <form id="reply-form" onSubmit={submit} noValidate>
      <Input
        id="reply-name"
        label="Name"
        value={now.name}
        {...wrong('name')}
        onChange={event => change({ name: event.target.value })}
      />
      <TextArea
        id="reply-text"
        label="What it says"
        rows={5}
        value={now.text}
        {...wrong('text')}
        onChange={event => change({ text: event.target.value })}
      />
    </form>
  );
}

export function ReplySettings() {
  const { replies } = useMail();
  const { send } = useApp();
  const [editing, setEditing] = useState<SavedReply | null>(null);
  const [dropping, setDropping] = useState<SavedReply | null>(null);
  return (
    <SettingsPage
      page="replies"
      intro="Answers the team writes often, one press away in every message."
      action={
        <Button
          color="primary"
          onClick={() =>
            setEditing({ id: crypto.randomUUID(), name: '', text: '' })
          }
        >
          <Icon name="plus" />
          <Span>New reply</Span>
        </Button>
      }
    >
      <Box p="0">
        <ul role="list">
          {replies.map(one => (
            <li key={one.id} className="ruled">
              <Flex alignItems="center" gap="1" px="3" py="3">
                <MoveMenu list="replies" id={one.id} name={one.name} />
                <Block mb="0" flexGrow="1" className="shrinks">
                  <Strong display="block">{one.name}</Strong>
                  <Span display="block" className="mail-line">
                    {one.text}
                  </Span>
                </Block>
                <IconButton
                  icon="pen"
                  color="text"
                  size="small"
                  aria-label={`Edit ${one.name}`}
                  onClick={() => setEditing(one)}
                />
                <IconButton
                  icon="trash"
                  color="text"
                  size="small"
                  aria-label={`Delete ${one.name}`}
                  onClick={() => setDropping(one)}
                />
              </Flex>
            </li>
          ))}
        </ul>
        {!replies.length && <Paragraph p="4">No saved replies yet.</Paragraph>}
      </Box>
      <Modal
        active={editing !== null}
        onClose={() => setEditing(null)}
        modalCardTitle={editing?.name ? `Edit ${editing.name}` : 'New reply'}
        className="picker"
        modalCardFoot={
          <Buttons>
            <Button color="primary" type="submit" form="reply-form">
              Save reply
            </Button>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
          </Buttons>
        }
      >
        {editing && (
          <ReplyForm
            key={editing.id}
            reply={editing}
            onClose={() => setEditing(null)}
          />
        )}
      </Modal>
      <Dialog
        type="danger"
        isOpen={dropping !== null}
        title={`Delete ${dropping?.name ?? ''}?`}
        message="Messages already written with it stay as they are."
        confirmText="Delete it"
        cancelText="Keep it"
        onCancel={() => setDropping(null)}
        onConfirm={() => {
          const { id, name } = dropping!;
          setDropping(null);
          void send(() => mailApi.drop('replies', id), `${name} deleted`);
        }}
      />
    </SettingsPage>
  );
}
