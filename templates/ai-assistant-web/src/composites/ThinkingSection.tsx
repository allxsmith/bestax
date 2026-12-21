import { useEffect, useId, useState } from 'react';
import type { ChatReasoningPart } from '@allxsmith/bestax-ai';
import { Block, Button, Content, Icon, Span } from '@allxsmith/bestax-bulma';
import { ThinkingMark } from './ThinkingMark.tsx';

/**
 * Whole seconds between two times, or since the first while the thinking is
 * still on its way. Thinking that stopped with no end recorded counts nothing.
 */
function useSeconds(streaming: boolean, startedAt?: number, endedAt?: number) {
  const [now, setNow] = useState(() => Date.now());
  const live = streaming && startedAt !== undefined && endedAt === undefined;
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [live]);
  if (startedAt === undefined || (!live && endedAt === undefined)) return 0;
  return Math.max(0, Math.round(((endedAt ?? now) - startedAt) / 1000));
}

/**
 * The thinking above a reply. While it streams it's open, with the mark
 * moving beside "Thinking" and the seconds so far. Once the answer starts
 * it folds to "Thought for 11 seconds", and a press opens it again. The
 * text is plain paragraphs: it is never read as markdown or HTML.
 */
export function ThinkingSection({
  part,
  keepOpen = false,
}: {
  part: ChatReasoningPart;
  /** Leave it open once the thinking is done, as Settings can ask. */
  keepOpen?: boolean;
}) {
  const live = part.state === 'streaming';
  // Open while it thinks. Once it's done it follows the reader's own press,
  // or Settings until they press.
  const [chosen, setChosen] = useState<boolean | null>(null);
  const open = live || (chosen ?? keepOpen);
  const seconds = useSeconds(live, part.startedAt, part.endedAt);
  const id = useId();
  const paragraphs = part.text.split(/\n{2,}/).filter(Boolean);
  return (
    <Block mb="3">
      <Button
        size="small"
        color="ghost"
        className="thinking-toggle"
        aria-expanded={open}
        aria-controls={id}
        // While it thinks there's nothing to fold.
        onClick={live ? undefined : () => setChosen(!open)}
        px="1"
      >
        <ThinkingMark isThinking={live} />
        <Span
          textWeight={live ? 'semibold' : undefined}
          textColor={live ? 'primary' : 'grey'}
          colorShade={live ? 'on-scheme' : undefined}
          ml="2"
        >
          {live
            ? 'Thinking'
            : part.redacted
              ? 'Thought privately'
              : seconds < 1
                ? 'Thought for a moment'
                : `Thought for ${seconds} ${seconds === 1 ? 'second' : 'seconds'}`}
        </Span>
        {live && seconds > 0 && (
          <Span textColor="grey" ml="1">
            · {seconds}s
          </Span>
        )}
        {!live && (
          <Icon
            name={open ? 'chevron-up' : 'chevron-down'}
            size="small"
            textColor="grey"
          />
        )}
      </Button>
      <Content
        id={id}
        size="small"
        className="thinking-text"
        textColor="grey"
        display={open ? undefined : 'none'}
        mt="1"
        mb="0"
        ml="2"
        pl="4"
      >
        {paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
        {part.redacted && <p>This thinking wasn’t shared by the model.</p>}
      </Content>
    </Block>
  );
}
