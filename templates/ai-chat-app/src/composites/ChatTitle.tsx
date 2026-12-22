import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Button,
  Divider,
  Field,
  Flex,
  Icon,
  IconButton,
  Input,
  Popover,
  Span,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { FOCUS_ON } from '../chat/focus.ts';
import type { Project } from '../chat/seed.ts';
import { useChats } from '../chat/store.tsx';

/**
 * The open chat's title in the header, its project as a Tag that starts a
 * new chat there, and a Popover of what you can do to the chat: rename it, or
 * delete it after a second press. A page with no chat shows its own title,
 * quieter.
 */
export function ChatTitle({
  title,
  isHeading = true,
  project,
  onRename,
  onDelete,
}: {
  title: string;
  /** Off for a page with an h1 of its own. */
  isHeading?: boolean;
  project?: Project;
  onRename?: (title: string) => void;
  onDelete?: () => void;
}) {
  const { setProjectId } = useChats();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(title);
  const [sure, setSure] = useState(false);
  return (
    // The row asks for no width of its own and takes what the header has
    // left, so a long title ends in an ellipsis where the header does, on a
    // phone too, and the page keeps its width. No helper sets a width of 0.
    <Flex
      alignItems="center"
      gap="2"
      flexGrow="1"
      style={{ minWidth: 0, width: 0 }}
    >
      <Title
        // `size` would pick the heading's level too, an h6.
        as={isHeading ? 'h1' : 'p'}
        textSize="6"
        mb="0"
        textColor={project ? undefined : 'grey'}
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
          as="button"
          isRounded
          isHoverable
          color={project.color}
          isLight
          mb="0"
          displayMobile="none"
          title={`New chat in ${project.name}`}
          onClick={() => {
            setProjectId(project.id);
            navigate('/app', { state: FOCUS_ON });
          }}
        >
          <Icon name={project.icon} size="small" />
          <span>
            <Span visibility="sr-only">New chat in </Span>
            {project.name}
          </span>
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
          contentClassName="chat-options"
          // Opens leftward from the button, so on a phone, where the button
          // sits near the right edge, it stays on the screen.
          position="bottom-right"
          trigger={
            <IconButton
              icon={<Icon name="ellipsis" />}
              aria-label="Chat options"
              color="ghost"
              textColor="grey"
            />
          }
        >
          <Popover.Body>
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
            <Button
              size="small"
              color="danger"
              isOutlined={!sure}
              onClick={() => (sure ? onDelete() : setSure(true))}
            >
              <Icon name="trash" />
              <span>{sure ? 'Yes, delete it' : 'Delete this chat'}</span>
            </Button>
          </Popover.Body>
        </Popover>
      )}
    </Flex>
  );
}
