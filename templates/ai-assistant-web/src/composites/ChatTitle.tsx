import { useState } from 'react';
import { matchPath, useLocation } from 'react-router';
import {
  Button,
  Divider,
  Field,
  Flex,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Popover,
  Select,
  Span,
  Switch,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PROJECTS, type Project } from '../chat/seed.ts';
import { useChats } from '../chat/store.tsx';
import { ProjectTag } from './ProjectTag.tsx';

/**
 * The open chat's title in the header, its project as a Tag that opens it,
 * and a Popover of what you can do to the chat: rename it, move it to a
 * project, make it temporary, pin it, or delete it after a second press. A
 * page with no chat shows its own title, quieter.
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
  const store = useChats();
  const { pathname } = useLocation();
  const id = matchPath('/app/chats/:id', pathname)?.params.id;
  const chat = store.chats.find(c => c.id === id);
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
        as="h1"
        textSize="6"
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
      {project && <ProjectTag project={project} displayMobile="none" />}
      {chat?.metadata?.temporary && (
        <Tag isRounded mb="0" displayMobile="none">
          <Icon name="ghost" size="small" />
          <Span>Temporary</Span>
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
          // The button sits wherever the title ends, so the corner follows
          // the room there is, and the panel is over the page, not in it.
          position="auto"
          appendToBody
          trigger={
            <IconButton
              icon={<Icon name="ellipsis" />}
              aria-label="Chat options"
              color="ghost"
              textColor="grey"
            />
          }
        >
          {/* Narrower on a phone, so it fits whichever way it opens. */}
          <Popover.Body
            style={{
              width: 'min(18rem, 100vw - 10rem)',
              maxHeight: 'calc(100vh - 5rem)',
              overflowY: 'auto',
            }}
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
                <Span>Rename</Span>
              </Button>
            </form>
            <Divider my="3" />
            {chat && (
              <>
                <Select
                  label="Project"
                  size="small"
                  isFullwidth
                  value={chat.metadata?.projectId ?? ''}
                  onChange={event =>
                    store.patch(chat.id, {
                      projectId: PROJECTS.find(p => p.id === event.target.value)
                        ?.id,
                    })
                  }
                >
                  <option value="">No project</option>
                  {PROJECTS.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
                <Switch
                  size="small"
                  color="primary"
                  checked={Boolean(chat.metadata?.temporary)}
                  onChange={event =>
                    store.patch(chat.id, { temporary: event.target.checked })
                  }
                >
                  Temporary chat
                </Switch>
                <Paragraph textSize="7" textColor="grey" mt="1" mb="0">
                  Uses no memory, and leaves the list when you close it.
                </Paragraph>
                <Divider my="3" />
              </>
            )}
            {onPin && (
              <Button size="small" mr="2" aria-pressed={pinned} onClick={onPin}>
                <Icon name="thumbtack" />
                <Span>{pinned ? 'Unpin' : 'Pin'}</Span>
              </Button>
            )}
            <Button
              size="small"
              color="danger"
              isOutlined={!sure}
              onClick={() => (sure ? onDelete() : setSure(true))}
            >
              <Icon name="trash" />
              <Span>{sure ? 'Yes, delete it' : 'Delete this chat'}</Span>
            </Button>
          </Popover.Body>
        </Popover>
      )}
    </Flex>
  );
}
