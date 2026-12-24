import { useEffect, useState } from 'react';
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
  Tour,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../../blocks/auth-kit';
import { useScrollPlace } from '../../blocks/scroll-memory';
import { PERSON, STARTERS, type ProjectId } from '../../chat/seed.ts';
import { useChats } from '../../chat/store.tsx';
import { Mark } from '../../composites/Brand.tsx';
import { ChatComposer } from '../../composites/ChatComposer.tsx';
import { CapNotice } from '../../composites/Notices.tsx';
import {
  DRAFT_KEY,
  DRAFT_MODEL_KEY,
} from '../../composites/site/PromptBox.tsx';
import { useKeepFocus } from '../../composites/useKeepFocus.ts';
import { COLUMN } from './Chat.tsx';

/** The greeting for the hour: morning to noon, afternoon to six, then evening. */
function greeting(hour = new Date().getHours()) {
  return hour < 12
    ? 'Good morning'
    : hour < 18
      ? 'Good afternoon'
      : 'Good evening';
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
  // What the home page's prompt box hands over, to carry on from.
  // Read once and cleared, so it fills the box a single time.
  const [draft] = useState(() => {
    const kept = sessionStorage.getItem(DRAFT_KEY) ?? undefined;
    sessionStorage.removeItem(DRAFT_KEY);
    return kept;
  });
  // The model picked there comes along with it.
  const { setModelId } = store;
  useEffect(() => {
    const kept = sessionStorage.getItem(DRAFT_MODEL_KEY);
    sessionStorage.removeItem(DRAFT_MODEL_KEY);
    if (kept) setModelId(kept);
  }, [setModelId]);
  const capped = store.capped(store.modelId);
  const keepFocus = useKeepFocus();
  const place = useScrollPlace();
  const [touring, setTouring] = useState(false);
  const first = (session?.user.name ?? PERSON.name).split(' ')[0];
  const start = (text: string, files: File[] = []) => {
    const id = store.start({ text, files }, projectId);
    navigate(`/app/chats/${id}`);
  };
  return (
    <Flex
      ref={place}
      flexDirection="column"
      flexGrow="1"
      py="5"
      // Centered while it fits; on a short screen it starts at the top, where
      // plain centering would put the greeting out of reach.
      style={{
        ...COLUMN,
        justifyContent: 'safe center',
        minHeight: 0,
        overflowY: 'auto',
      }}
    >
      <Flex
        flexDirection="column"
        alignItems="center"
        textAlign="centered"
        // Keeps the greeting clear of the page viewer's button on a phone.
        px="5"
        mb="5"
      >
        <Mark size={56} />
        <Title as="h2" textSize="3" textSizeMobile="4" mt="4" mb="2">
          {greeting()}, {first}
        </Title>
        <Paragraph textColor="grey" textSize="5">
          What are we thinking about?
        </Paragraph>
      </Flex>
      {capped ? (
        <>
          <CapNotice
            modelId={store.modelId}
            onSwitch={picked => {
              store.setModelId(picked);
              keepFocus('#new-chat-composer textarea');
            }}
          />
          {draft && (
            <Paragraph textSize="7" textColor="grey" mt="3">
              Your question is kept until you switch: “{draft}”
            </Paragraph>
          )}
        </>
      ) : (
        <Block mb="0" id="new-chat-composer">
          <ChatComposer
            defaultValue={draft}
            modelId={store.modelId}
            onPickModel={store.setModelId}
            onSend={({ text, files }) => start(text, files)}
            hint={false}
          />
        </Block>
      )}
      <Columns
        id="new-chat-starters"
        isMultiline
        gap={2}
        mt="4"
        role="group"
        aria-label="Starting points"
      >
        {STARTERS.map(starter => (
          <Column key={starter.verb} sizeTablet="half">
            <Button
              isFullwidth
              display="flex"
              justifyContent="flex-start"
              textAlign="left"
              p="3"
              disabled={capped}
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
                ml="0"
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
        browser.{' '}
        <Button
          size="small"
          color="ghost"
          onClick={() => setTouring(true)}
          style={{ verticalAlign: 'baseline' }}
        >
          Show me around
        </Button>
      </Paragraph>
      <Tour open={touring} onOpenChange={setTouring}>
        <Tour.Step title="Skimstone in three stops">
          A short look at where to ask, what to try first, and where the
          thinking shows.
        </Tour.Step>
        <Tour.Step
          target="#new-chat-composer"
          title="Ask here"
          position="bottom"
        >
          Type, attach a file or dictate. The button at the left picks the
          model: Ripple is quickest and Headwater thinks longest.
        </Tour.Step>
        <Tour.Step
          target="#new-chat-starters"
          title="Or start from one of these"
          position="top"
        >
          The demo has an answer written for each. Every reply opens with a
          Thinking section you can fold away and open again.
        </Tour.Step>
      </Tour>
    </Flex>
  );
}
