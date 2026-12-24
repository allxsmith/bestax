import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Buttons,
  Fieldset,
  Flex,
  Icon,
  IconText,
  Input,
  Message,
  Paragraph,
  SegmentedControl,
} from '@allxsmith/bestax-bulma';
import { mark, type Attempt, type Mark, type Step } from '../practice';
import type { Side } from '../sun';

const SIDES = { N: 'North', S: 'South', E: 'East', W: 'West' } as const;

/** One step of a sight: a question, two boxes to answer it in, and its mark. */
export function StepForm({
  n,
  step,
  takesFocus = false,
  onRight,
}: {
  /** Its number, for a sight with more than one step. */
  n?: number;
  step: Step;
  /** Whether its first box takes the focus, as a step the last one opens does. */
  takesFocus?: boolean;
  onRight: () => void;
}) {
  const id = useId();
  const [attempt, setAttempt] = useState<Attempt>({ degrees: '', minutes: '' });
  const [marked, setMarked] = useState<Mark>();
  const [shown, setShown] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const wrongRef = useRef<HTMLDivElement>(null);
  const howRef = useRef<HTMLDivElement>(null);
  const right = marked?.ok === true;
  const wrong = marked && !marked.ok ? marked : undefined;
  const wrongNumber = wrong && !wrong.side;
  const words =
    step.unit === 'time' ? ['Hours', 'Minutes'] : ['Degrees', 'Minutes'];

  useEffect(() => {
    if (takesFocus) formRef.current?.querySelector('input')?.focus();
  }, [takesFocus]);
  // The button that asks for the working goes, so the working takes its focus.
  useEffect(() => {
    if (shown) howRef.current?.focus();
  }, [shown]);

  const change = (part: Partial<Attempt>) => {
    setAttempt(now => ({ ...now, ...part }));
    setMarked(undefined);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (right) return;
    const next = mark(step, attempt);
    setMarked(next);
    if (next.ok) onRight();
    else requestAnimationFrame(() => wrongRef.current?.focus());
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit}>
      <Fieldset
        variant="unstyled"
        legend={n ? `${n}. ${step.ask}` : step.ask}
        aria-describedby={`${id}-hint`}
      >
        <Paragraph id={`${id}-hint`} textSize="7" mb="3">
          {step.hint}
        </Paragraph>
        <Flex flexWrap="wrap" alignItems="flex-end" gap="3">
          {(['degrees', 'minutes'] as const).map((key, i) => (
            <div key={key} className="noon-angle">
              <Input
                label={words[i]}
                labelSize="small"
                inputMode="decimal"
                autoComplete="off"
                value={attempt[key]}
                readOnly={right}
                color={right ? 'success' : wrongNumber ? 'danger' : undefined}
                aria-invalid={wrongNumber ? true : undefined}
                aria-describedby={wrongNumber ? `${id}-wrong` : undefined}
                onChange={event => change({ [key]: event.target.value })}
              />
            </div>
          ))}
          {step.sides && (
            <SegmentedControl
              aria-label="Side"
              color="primary"
              value={attempt.side ?? null}
              onChange={side => change({ side: side as Side })}
            >
              {step.sides.map(side => (
                <SegmentedControl.Segment
                  key={side}
                  value={side}
                  disabled={right && side !== attempt.side}
                  aria-label={SIDES[side]}
                >
                  {side}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          )}
        </Flex>
      </Fieldset>
      {right && (
        <IconText
          mt="2"
          iconProps={{ name: 'circle-check' }}
          textColor="success"
          colorShade="on-scheme"
        >
          That’s it.
        </IconText>
      )}
      {wrong && (
        <div ref={wrongRef} id={`${id}-wrong`} tabIndex={-1} role="alert">
          <Message color="danger" mt="4" mb="0" title={wrong.title}>
            {wrong.text}
          </Message>
        </div>
      )}
      {shown && !right && (
        <div ref={howRef} tabIndex={-1}>
          <Flex gap="2" mt="4">
            <Icon name="lightbulb" textColor="primary" colorShade="on-scheme" />
            <span>{step.how}</span>
          </Flex>
        </div>
      )}
      {!right && (
        <Buttons mt="4" mb="0">
          <Button type="submit" color="primary">
            {wrong && !wrong.empty ? 'Check again' : 'Check'}
          </Button>
          {!shown && (
            <Button type="button" onClick={() => setShown(true)}>
              <Icon name="lightbulb" />
              <span>Show me how</span>
            </Button>
          )}
        </Buttons>
      )}
    </form>
  );
}
