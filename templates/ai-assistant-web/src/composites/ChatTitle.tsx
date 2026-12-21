import { useState } from 'react';
import {
  Button,
  Divider,
  Field,
  Flex,
  Icon,
  IconButton,
  Input,
  Popover,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Project } from '../chat/seed.ts';

/**
 * The open chat's title in the header, its project as a Tag, and a Popover
 * of what you can do to the chat: pin it, rename it, or delete it after a
 * second press. A page with no chat shows its own title, quieter.
 */
export function ChatTitle({
  title,
  project,
  pinned,
  onPin,
  onRename,
  onDelete,
}: {
  title: string;
  project?: Project;
  pinned?: boolean;
  onPin?: () => void;
  onRename?: (title: string) => void;
  onDelete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(title);
  const [sure, setSure] = useState(false);
  return (
    <Flex alignItems="center" gap="2" style={{ minWidth: 0 }}>
      <Title
        as="h1"
        size="6"
        mb="0"
        textColor={onRename ? undefined : 'grey'}
        style={{
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </Title>
      {project && (
        <Tag
          isRounded
          color={project.color}
          isLight
          mb="0"
          displayMobile="none"
        >
          <Icon name={project.icon} size="small" />
          <span>{project.name}</span>
        </Tag>
      )}
      {onRename && onDelete && (
        <Popover
          open={open}
          onOpenChange={next => {
            setOpen(next);
            setDraft(title);
            setSure(false);
          }}
          ariaLabel="Chat options"
          displayMobile="none"
          trigger={
            <IconButton
              icon={<Icon name="ellipsis" />}
              aria-label="Chat options"
              color="ghost"
              textColor="grey"
            />
          }
        >
          <form
            onSubmit={event => {
              event.preventDefault();
              if (draft.trim()) onRename(draft.trim());
              setOpen(false);
            }}
          >
            <Field label="Title">
              <Input
                size="small"
                value={draft}
                onChange={event => setDraft(event.target.value)}
              />
            </Field>
            <Button type="submit" size="small" color="primary">
              <Icon name="pen" />
              <span>Rename</span>
            </Button>
          </form>
          <Divider my="3" />
          {onPin && (
            <Button size="small" mr="2" aria-pressed={pinned} onClick={onPin}>
              <Icon name="thumbtack" />
              <span>{pinned ? 'Unpin' : 'Pin'}</span>
            </Button>
          )}
          <Button
            size="small"
            color="danger"
            isOutlined={!sure}
            onClick={() => (sure ? onDelete() : setSure(true))}
          >
            <Icon name="trash" />
            <span>{sure ? 'Yes, delete it' : 'Delete this chat'}</span>
          </Button>
        </Popover>
      )}
    </Flex>
  );
}
