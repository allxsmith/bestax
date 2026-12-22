import type { Ref } from 'react';
import { useNavigate } from 'react-router';
import { Composer } from '@allxsmith/bestax-ai';
import { Flex, Kbd, Paragraph, Span } from '@allxsmith/bestax-bulma';
import type { ProjectId } from '../chat/seed.ts';
import { useSettings } from '../settings.tsx';
import { ModelPicker, ProjectPicker } from './Pickers.tsx';

/**
 * The largest file a message takes, in bytes: 5 MB as a file size reads.
 * With no `upload`, useChat sends a file inline as a `data:` URL, which it
 * takes up to 5 MiB; a real app passes `upload` and can raise this.
 */
const MAX_SIZE = 5_000_000;

/**
 * The composer under a chat: bestax-ai's Composer, with the project it reads
 * and the model picker in its toolbar, the key that sends as Settings says,
 * its own words for a file it refused, and the keys under it.
 */
export function ChatComposer({
  projectId,
  onPickProject,
  modelId,
  onPickModel,
  onSend,
  isStreaming = false,
  onStop,
  placeholder = 'Ask Slatewing to change, explain or write code',
  defaultValue,
  inputRef,
}: {
  projectId: ProjectId;
  onPickProject?: (id: ProjectId) => void;
  /** The model the next reply comes from, and what picking another does. */
  modelId: string;
  onPickModel: (id: string) => void;
  onSend: (message: { text: string; files: File[] }) => void;
  isStreaming?: boolean;
  onStop?: () => void;
  placeholder?: string;
  defaultValue?: string;
  /** The text box, for a page that moves the focus there. */
  inputRef?: Ref<HTMLTextAreaElement>;
}) {
  const { settings } = useSettings();
  const navigate = useNavigate();
  return (
    <>
      <Composer
        ref={inputRef}
        defaultValue={defaultValue}
        onSubmit={({ text, files }) => onSend({ text, files })}
        isStreaming={isStreaming}
        onStop={onStop}
        placeholder={placeholder}
        submitKey={settings.sendWithEnter ? 'enter' : 'mod+enter'}
        maxSize={MAX_SIZE}
        maxFiles={5}
        labels={{
          rejected: ({ file, code }) =>
            `${file.name}: ${
              code === 'file-too-large'
                ? 'too big, 5 MB is the most'
                : code === 'too-many-files'
                  ? 'five files is the most'
                  : "a kind of file it doesn't take"
            }`,
        }}
        toolbar={
          <Flex alignItems="center" gap="1" flexWrap="wrap">
            <ProjectPicker projectId={projectId} onPick={onPickProject} />
            <ModelPicker
              modelId={modelId}
              onPick={onPickModel}
              onManage={() => navigate('/app/settings')}
            />
          </Flex>
        }
      />
      <Paragraph
        textSize="7"
        textColor="grey"
        textAlign="centered"
        mt="2"
        displayMobile="none"
      >
        {settings.sendWithEnter ? (
          <>
            <Kbd>Enter</Kbd> to send <Span aria-hidden="true">·</Span>{' '}
            <Kbd.Group>
              <Kbd>Shift</Kbd>
              <Kbd>Enter</Kbd>
            </Kbd.Group>{' '}
            for a new line
          </>
        ) : (
          <>
            <Kbd.Group>
              <Kbd>Ctrl</Kbd>
              <Kbd>Enter</Kbd>
            </Kbd.Group>{' '}
            to send
          </>
        )}{' '}
        <Span aria-hidden="true">·</Span> Test its changes before you merge them
      </Paragraph>
    </>
  );
}
