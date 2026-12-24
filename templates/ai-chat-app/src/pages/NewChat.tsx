import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Menu,
  Paragraph,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { useScrollPlace } from '../blocks/scroll-memory';
import { moveFocusOn } from '../chat/focus.ts';
import { PROJECTS, STARTERS } from '../chat/seed.ts';
import { statusOf, useChats } from '../chat/store.tsx';
import { Mark } from '../composites/Brand.tsx';
import { ChatComposer } from '../composites/ChatComposer.tsx';
import { ProjectPicker } from '../composites/Pickers.tsx';

const COLUMN = { paddingInline: 'max(1rem, calc((100% - 46rem) / 2))' };

/**
 * A new chat: the project it will read, what Slatewing can do there, four
 * starting points as Buttons with their icons on soft tiles, the chats to
 * pick up again, and the composer at the foot, where the chat will go on.
 */
export function NewChat() {
  const store = useChats();
  const navigate = useNavigate();
  // Deleting a chat, or pressing its project tag, lands here with the button
  // gone, and asks for the focus. `key` differs for each visit.
  const { state, key } = useLocation();
  const pageRef = useScrollPlace();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (state?.focusOn) moveFocusOn(inputRef.current, pageRef.current);
  }, [state, key, pageRef]);
  const project = PROJECTS.find(p => p.id === store.projectId) ?? PROJECTS[0];
  const start = (text: string, files: File[] = []) => {
    const id = store.start(store.projectId, { text, files });
    navigate(`/app/chats/${id}`);
  };
  const recent = [...store.chats]
    .sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt))
    .slice(0, 3);
  return (
    <Flex flexDirection="column" flexGrow="1" style={{ minHeight: 0 }}>
      <Flex
        ref={pageRef}
        tabIndex={-1}
        flexDirection="column"
        justifyContent="center"
        flexGrow="1"
        py="5"
        style={{ ...COLUMN, minHeight: 0, overflowY: 'auto' }}
      >
        <Flex flexDirection="column" alignItems="center" textAlign="centered">
          <Mark size="large" />
          {/* A Flex, not a Paragraph: the picker's Popover is a div. */}
          <Flex textColor="grey" mt="4" mb="1" alignItems="center" gap={1}>
            New chat in
            <ProjectPicker
              projectId={store.projectId}
              onPick={store.setProjectId}
              position="auto"
            />
          </Flex>
          <Title as="h2" textSize="3" mb="2">
            What should we fix or build?
          </Title>
          <Paragraph style={{ maxWidth: '31rem' }}>
            Slatewing reads {project.name}'s {project.files} files and asks
            before it runs anything. Pick a starting point, or just describe the
            job.
          </Paragraph>
        </Flex>
        <Columns
          isMultiline
          gap={2}
          mt="5"
          role="group"
          aria-label="Starting points"
        >
          {STARTERS.map(starter => (
            <Column key={starter.title} sizeTablet="half">
              <Button
                isFullwidth
                display="flex"
                justifyContent="flex-start"
                textAlign="left"
                p="3"
                onClick={() => start(starter.prompt.prompt)}
                style={{ height: 'auto', whiteSpace: 'normal' }}
              >
                <Icon
                  name={starter.icon}
                  size="large"
                  bgColor={starter.color}
                  backgroundColorShade="soft"
                  textColor={starter.color}
                  colorShade="on-scheme"
                  radius="normal"
                  // Bulma pulls a button's first icon toward its edge, to
                  // sit by a short label. This tile keeps the padding.
                  ml="0"
                  mr="3"
                />
                <Span
                  display="flex"
                  flexDirection="column"
                  alignItems="flex-start"
                >
                  <Strong>{starter.title}</Strong>
                  <Span textSize="7" textColor="grey">
                    {starter.line}
                  </Span>
                </Span>
              </Button>
            </Column>
          ))}
        </Columns>
        {recent.length > 0 && (
          <Block mt="5" mb="0" displayMobile="none">
            <Menu mb="3">
              <Menu.Label>Pick up where you left off</Menu.Label>
            </Menu>
            <Flex flexWrap="wrap" gap="2">
              {recent.map(chat => (
                <Button
                  key={chat.id}
                  as={Link}
                  to={`/app/chats/${chat.id}`}
                  size="small"
                  isRounded
                >
                  <Icon name="clock-rotate-left" />
                  <span>{chat.title}</span>
                  {statusOf(store.messagesOf(chat.id)) === 'waiting' && (
                    <Tag color="warning" isLight isRounded mb="0" ml="1">
                      Needs you
                    </Tag>
                  )}
                </Button>
              ))}
            </Flex>
          </Block>
        )}
      </Flex>
      <Block pt="2" pb="3" mb="0" style={COLUMN}>
        <ChatComposer
          inputRef={inputRef}
          projectId={store.projectId}
          onPickProject={store.setProjectId}
          modelId={store.modelId}
          onPickModel={store.setModelId}
          onSend={({ text, files }) => start(text, files)}
          placeholder="Describe the job, or paste code or an error"
        />
      </Block>
    </Flex>
  );
}
