import { useEffect, useRef, useState } from 'react';
import { Button, Buttons, Kbd, Span, TextArea } from '@allxsmith/bestax-bulma';

/**
 * A message's own words in a box, in its place in the feed. Enter saves and
 * Shift with Enter starts a line, as in the box they were written in, and
 * Escape leaves them as they were.
 */
export function EditMessage({
  text,
  onSave,
  onCancel,
}: {
  text: string;
  onSave: (text: string) => void;
  onCancel: () => void;
}) {
  const [words, setWords] = useState(text);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const isBlank = !words.trim();
  useEffect(() => {
    const box = boxRef.current;
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  }, []);
  const save = () => {
    if (!isBlank) onSave(words.trim());
  };

  return (
    // What is typed here isn't news to a feed that reads new messages out.
    <div className="message-feed-edit" aria-live="off">
      <TextArea
        ref={boxRef}
        aria-label="Edit your message"
        value={words}
        hasAutoSize
        minRows={1}
        maxRows={10}
        onChange={event => setWords(event.target.value)}
        onKeyDown={event => {
          // Safari reports the Enter that ends a composed word after it, as 229.
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === 'Enter' && !event.shiftKey) save();
          else if (event.key === 'Escape') onCancel();
          else return;
          event.preventDefault();
          event.stopPropagation();
        }}
      />
      <Buttons mt="2" mb="0" alignItems="center">
        <Button
          size="small"
          color="primary"
          isDisabled={isBlank}
          onClick={save}
        >
          Save
        </Button>
        <Button size="small" onClick={onCancel}>
          Cancel
        </Button>
        <Span className="message-feed-edit-keys" textSize="7" textColor="grey">
          <Kbd>Enter</Kbd> to save, <Kbd>Esc</Kbd> to cancel
        </Span>
      </Buttons>
    </div>
  );
}
