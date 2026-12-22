import { useEffect, useRef, useState } from 'react';
import { Composer } from '@allxsmith/bestax-ai';
import {
  Flex,
  Icon,
  IconButton,
  Kbd,
  Paragraph,
  Span,
  StatusRegion,
  Tooltip,
  usePrefersReducedMotion,
} from '@allxsmith/bestax-bulma';
import { useSettings } from '../settings.tsx';
import { ModelPicker } from './ModelPicker.tsx';

/**
 * The largest file a message takes, in bytes: 5 MB as a file size reads.
 * With no `upload`, useChat sends a file inline as a `data:` URL, which it
 * takes up to 5 MiB; a real app passes `upload` and can raise this.
 */
const MAX_SIZE = 5_000_000;

/** What dictation "hears" in the demo, a word at a time. No microphone is used. */
const HEARD =
  'What should I pack for two nights by the coast in December?'.split(' ');

/**
 * The composer under a chat: bestax-ai's Composer, with the model picker and
 * dictation in its toolbar, the key that sends as Settings says, its own
 * words for a file it refused, and the keys under it.
 *
 * Dictation here is scripted: the button types a sample sentence a word at
 * a time and opens no microphone. The README says how to put the browser's
 * speech recognition behind it.
 */
export function ChatComposer({
  modelId,
  onPickModel,
  onSend,
  isStreaming = false,
  onStop,
  placeholder = 'Ask Skimstone anything',
  hint = true,
  defaultValue = '',
  disabled = false,
}: {
  /** Nothing can be sent for now, while a message waits its turn, say. */
  disabled?: boolean;
  /** What the box starts with, such as a prompt carried from another page. */
  defaultValue?: string;
  /** The model the next reply comes from, and what picking another does. */
  modelId: string;
  onPickModel: (id: string) => void;
  onSend: (message: { text: string; files: File[] }) => void;
  isStreaming?: boolean;
  onStop?: () => void;
  placeholder?: string;
  /** The line of keys under it. */
  hint?: boolean;
}) {
  const { settings } = useSettings();
  const reduced = usePrefersReducedMotion();
  const [text, setText] = useState(defaultValue);
  const [listening, setListening] = useState(false);
  const heardRef = useRef(0);
  useEffect(() => {
    if (!listening) return;
    heardRef.current = 0;
    const timer = setInterval(
      () => {
        const word = HEARD[heardRef.current++];
        if (word === undefined) {
          setListening(false);
          return;
        }
        setText(current => (current ? `${current} ${word}` : word));
      },
      reduced ? 0 : 260
    );
    return () => clearInterval(timer);
  }, [listening, reduced]);
  return (
    <>
      <Composer
        value={text}
        onChange={setText}
        onSubmit={({ text: sent, files }) => {
          setListening(false);
          setText('');
          onSend({ text: sent, files });
        }}
        isStreaming={isStreaming}
        onStop={onStop}
        disabled={disabled}
        placeholder={listening ? 'Listening…' : placeholder}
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
            <ModelPicker modelId={modelId} onPick={onPickModel} />
            <Tooltip label={listening ? 'Stop dictating' : 'Dictate'}>
              <IconButton
                icon={<Icon name={listening ? 'stop' : 'microphone'} />}
                aria-label={listening ? 'Stop dictating' : 'Dictate'}
                aria-pressed={listening}
                size="small"
                color={listening ? 'danger' : 'ghost'}
                isLight={listening}
                onClick={() => setListening(on => !on)}
              />
            </Tooltip>
            {listening && (
              <Flex alignItems="center" gap="1" aria-hidden="true">
                {[0, 1, 2, 3, 4].map(bar => (
                  <Span
                    key={bar}
                    className="dictation-bar"
                    display="inline-block"
                    style={{ animationDelay: `${bar * -0.18}s` }}
                  />
                ))}
                <Span
                  textSize="7"
                  textColor="danger"
                  colorShade="on-scheme"
                  ml="1"
                >
                  Listening
                </Span>
              </Flex>
            )}
          </Flex>
        }
      />
      <StatusRegion
        items={listening ? [{ id: 'listening' }] : []}
        describe={() => 'Dictation is listening.'}
      />
      {hint && (
        <Paragraph
          textSize="7"
          textColor="grey"
          textAlign="centered"
          mt="2"
          mb="0"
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
          <Span aria-hidden="true">·</Span> Skimstone can be wrong: check what
          matters
        </Paragraph>
      )}
    </>
  );
}
