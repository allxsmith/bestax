import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  Box,
  Button,
  Buttons,
  Checkbox,
  Checkboxes,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Strong,
  TextArea,
} from '@allxsmith/bestax-bulma';

export interface FeedbackAnswer {
  helpful: boolean;
  /** What was missing, of `reasons`. */
  reasons: string[];
  note: string;
}

const REASONS = [
  'The steps didn’t work',
  'It was hard to follow',
  'An example would help',
  'Something else',
];

/**
 * "Was this page helpful?" at a page's foot: Yes is thanked, and No asks
 * what was missing first. Give it the page's address as its `key`, so each
 * page asks for itself.
 */
export function Feedback({
  question = 'Was this page helpful?',
  reasons = REASONS,
  note = 'We read every note. We can’t reply to them here.',
  thanks = 'Thanks for telling us. It helps us decide what to improve next.',
  onAnswer,
}: {
  question?: string;
  reasons?: string[];
  /** Beside the Send button. */
  note?: ReactNode;
  thanks?: ReactNode;
  /** Where the answer goes. The block sends nothing itself. */
  onAnswer?: (answer: FeedbackAnswer) => void;
}) {
  const id = useId();
  const [stage, setStage] = useState<'ask' | 'no' | 'done'>('ask');
  const [missing, setMissing] = useState<string[]>([]);
  const [words, setWords] = useState('');
  const doneRef = useRef<HTMLDivElement>(null);

  // The button that was pressed is gone, so the thanks takes the focus,
  // which reads it out too.
  useEffect(() => {
    if (stage === 'done') doneRef.current?.focus();
  }, [stage]);

  const answer = (helpful: boolean) => {
    onAnswer?.({
      helpful,
      reasons: helpful ? [] : missing,
      note: helpful ? '' : words.trim(),
    });
    setStage('done');
  };

  if (stage === 'done') {
    return (
      <Box bgColor="success" backgroundColorShade="soft" shadow="shadowless">
        <Flex ref={doneRef} tabIndex={-1} alignItems="center" gap="3">
          <Icon
            name="circle-check"
            textColor="success"
            colorShade="on-scheme"
          />
          <Strong textColor="success" colorShade="on-scheme">
            {thanks}
          </Strong>
        </Flex>
      </Box>
    );
  }

  return (
    <Box className="doc-panel">
      <Flex
        role="group"
        aria-labelledby={id}
        alignItems="center"
        flexWrap="wrap"
        gap="3"
      >
        <Strong id={id} mr="auto">
          {question}
        </Strong>
        <Buttons mb="0">
          <Button size="small" onClick={() => answer(true)}>
            <Icon name="thumbs-up" />
            <span>Yes</span>
          </Button>
          <Button
            size="small"
            color={stage === 'no' ? 'primary' : undefined}
            aria-expanded={stage === 'no'}
            onClick={() => setStage(stage === 'no' ? 'ask' : 'no')}
          >
            <Icon name="thumbs-down" />
            <span>No</span>
          </Button>
        </Buttons>
      </Flex>
      {stage === 'no' && (
        <form
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            answer(false);
          }}
        >
          <Divider my="4" />
          <Checkboxes
            label="What was missing?"
            value={missing}
            onChange={setMissing}
          >
            {reasons.map(reason => (
              <Checkbox key={reason} value={reason}>
                {reason}
              </Checkbox>
            ))}
          </Checkboxes>
          <TextArea
            label="Anything else"
            rows={3}
            value={words}
            onChange={event => setWords(event.target.value)}
          />
          <Flex
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            gap="3"
            mt="4"
          >
            <Paragraph textSize="7" textColor="grey" mb="0">
              {note}
            </Paragraph>
            <Button type="submit" color="primary" size="small">
              <Icon name="paper-plane" />
              <span>Send</span>
            </Button>
          </Flex>
        </form>
      )}
    </Box>
  );
}
