import { useEffect, useRef } from 'react';
import { useParams } from 'react-router';
import {
  Button,
  Icon,
  Paragraph,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { KeyPicker } from '../composites/KeyPicker.tsx';
import { Mobile } from '../composites/Mobile.tsx';
import { sayIt, useSaid, useTitle } from '../composites/hooks.ts';
import { useFobwick } from '../fobwick.tsx';
import { countOf, inside, things, type Progress, type Step } from '../keys.ts';
import type { Key } from '../keyStore.ts';
import { NotFound } from './NotFound.tsx';

/** Where the replacement has got to, in a sentence. */
function soFar(key: Key, { moved, isOff, isFinished }: Progress) {
  if (isFinished)
    return 'The new key is in place, the old one is gone, and everything still hangs.';
  if (isOff) return 'The old key is off and everything still hangs.';
  const left = countOf(key, moved);
  return left
    ? `If the old key went off now, ${inside(things(left))} would ${moved.length ? 'still ' : ''}fall.`
    : 'Nothing anyone would miss hangs from the old key any more. It can go off after a quiet day.';
}

function StepRow({
  step,
  index,
  done,
  onDone,
}: {
  step: Step;
  index: number;
  done: number;
  onDone: (steps: number) => void;
}) {
  const isDone = index < done;
  const isNow = index === done;
  return (
    <li
      className={isDone ? 'is-done' : isNow ? 'is-now' : undefined}
      aria-current={isNow ? 'step' : undefined}
    >
      <span className="step-number" aria-hidden="true">
        {isDone ? <Icon name="check" /> : index + 1}
      </span>
      <div>
        <Title as="h2" className="step-name">
          {step.title}
        </Title>
        {!isDone && <Paragraph className="step-text">{step.text}</Paragraph>}
        <Paragraph className="is-quiet">
          {isDone ? (
            <>
              Done.{' '}
              <Button className="text-button" onClick={() => onDone(index)}>
                Undo
                <span className="sr-only">
                  {' '}
                  “{step.title}”{index < done - 1 && ' and every step after it'}
                </span>
              </Button>
            </>
          ) : (
            step.who
          )}
        </Paragraph>
        {isNow && (
          <Button
            color="primary"
            className="big-button"
            data-now
            onClick={() => onDone(index + 1)}
          >
            Done<span className="sr-only"> with “{step.title}”</span>
          </Button>
        )}
      </div>
    </li>
  );
}

function ReplacePage({ hangs }: { hangs: Key }) {
  const { progress: progressOfKey, setDone } = useFobwick();
  const progress = progressOfKey(hangs);
  const { steps, done, moved, isOff } = progress;
  useTitle(`Replace the ${inside(hangs.name)}`);
  const text = soFar(hangs, progress);
  const said = useSaid(text);

  // The button that was pressed is gone, so the next step's gets the focus.
  const listRef = useRef<HTMLOListElement>(null);
  const pressedRef = useRef(false);
  useEffect(() => {
    if (!pressedRef.current) return;
    pressedRef.current = false;
    const list = listRef.current;
    focusIfLost(list?.querySelector<HTMLElement>('[data-now]') ?? list);
  }, [done]);

  const drawing = { hangs, moved, isOff };
  return (
    <>
      <KeyPicker current={hangs.id} to={({ id }) => `/replace/${id}`} />
      <div className="wrap page is-replace">
        <Title as="h1" className="heading-1">
          Replace the {inside(hangs.name)}
        </Title>
        <Paragraph className="lead">{text}</Paragraph>
        <StatusRegion items={said} describe={sayIt} />
        <div className="swap">
          <div className="frame">
            <div className="stage-wide">
              <Mobile {...drawing} kind="card" />
            </div>
            <div className="stage-phone">
              <Mobile {...drawing} kind="phone" />
            </div>
          </div>
          <ol className="swap-steps" ref={listRef} tabIndex={-1}>
            {steps.map((step, index) => (
              <StepRow
                key={step.moves ?? step.title}
                step={step}
                index={index}
                done={done}
                onDone={next => {
                  pressedRef.current = true;
                  void setDone(hangs, next);
                }}
              />
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}

/** The steps from an old key to a new one, each of which moves its own piece across. */
export function Replace() {
  const { id } = useParams();
  const { keys } = useFobwick();
  const hangs = keys.find(key => key.id === id);
  return hangs ? <ReplacePage key={hangs.id} hangs={hangs} /> : <NotFound />;
}
