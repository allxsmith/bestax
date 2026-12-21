import { useNavigate } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../../blocks/auth-kit';
import { PERSON, STARTERS, type ProjectId } from '../../chat/seed.ts';
import { useChats } from '../../chat/store.tsx';
import { Mark } from '../../composites/Brand.tsx';
import { ChatComposer } from '../../composites/ChatComposer.tsx';
import { CapNotice } from '../../composites/Notices.tsx';
import { COLUMN } from './Chat.tsx';

/** The greeting for the hour: morning to noon, afternoon to six, then evening. */
function greeting(hour = new Date().getHours()) {
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

/**
 * A new chat: a greeting, the composer in the middle of the page with the
 * model picker and dictation in it, and four starting points the demo can
 * answer, each a Button with its icon on a soft tile.
 */
export function NewChat({ projectId }: { projectId?: ProjectId }) {
  const store = useChats();
  const session = useSession();
  const navigate = useNavigate();
  const first = (session?.user.name ?? PERSON.name).split(' ')[0];
  const start = (text: string, files: File[] = []) => {
    const id = store.start({ text, files }, projectId);
    navigate(`/app/chats/${id}`);
  };
  return (
    <Flex
      flexDirection="column"
      justifyContent="center"
      flexGrow="1"
      py="5"
      style={{ ...COLUMN, minHeight: 0, overflowY: 'auto' }}
    >
      <Flex
        flexDirection="column"
        alignItems="center"
        textAlign="centered"
        mb="5"
      >
        <Mark size={56} />
        <Title as="h2" size="3" mt="4" mb="2">
          {greeting()}, {first}
        </Title>
        <Paragraph textColor="grey" textSize="5">
          What are we thinking about?
        </Paragraph>
      </Flex>
      {store.capped(store.modelId) ? (
        <CapNotice
          modelId={store.modelId}
          onSwitch={() => store.setModelId('current')}
        />
      ) : (
        <Block mb="0">
          <ChatComposer
            modelId={store.modelId}
            onPickModel={store.setModelId}
            onSend={({ text, files }) => start(text, files)}
            hint={false}
          />
        </Block>
      )}
      <Columns isMultiline gap={2} mt="4" role="group" aria-label="Starting points">
        {STARTERS.map(starter => (
          <Column key={starter.verb} sizeTablet="half">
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
                size="medium"
                bgColor="primary"
                backgroundColorShade="soft"
                textColor="primary"
                colorShade="on-scheme"
                radius="normal"
                mr="3"
              />
              <Span>
                <Strong>{starter.verb}</Strong> {starter.rest}
              </Span>
            </Button>
          </Column>
        ))}
      </Columns>
      <Paragraph textSize="7" textColor="grey" textAlign="centered" mt="4">
        Scripted demo: replies are made up and nothing you type leaves your
        browser.
      </Paragraph>
    </Flex>
  );
}
