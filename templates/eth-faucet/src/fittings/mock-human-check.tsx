import { useId, useState, type FormEvent } from 'react';
import {
  Button,
  Flex,
  Icon,
  Input,
  Paragraph,
  Slider,
} from '@allxsmith/bestax-bulma';
import { mock } from './mock-state.ts';
import { Refusal, type HumanCheck } from './types.ts';

/** Where the mark starts, in degrees from the top, and how near is near enough. */
const START = 210;
const NEAR = 12;

/** A stand-in for a real check. Anyone could pass it, and so could a script. */
const Check: HumanCheck['Check'] = ({ onPass, onRefuse }) => {
  const [isSum, setSum] = useState(false);
  const [turn, setTurn] = useState(0);
  const [answer, setAnswer] = useState('');
  const hintId = useId();
  const mark = (START + turn) % 360;

  const settle = (isRight: boolean) => {
    const { humanCheck } = mock.behavior;
    if (humanCheck === 'not-answering') onRefuse(new Refusal('not-answering'));
    else if (humanCheck === 'fails' || !isRight)
      onRefuse(new Refusal('human-check-failed'));
    else onPass('a-proof-from-the-mock');
  };
  const add = (event: FormEvent) => {
    event.preventDefault();
    settle(Number(answer) === 12);
  };

  return (
    <>
      {isSum ? (
        <form onSubmit={add}>
          <Flex alignItems="flex-end" gap="1">
            <Input
              label="What is 7 plus 5?"
              inputMode="numeric"
              autoComplete="off"
              value={answer}
              onChange={event => setAnswer(event.target.value)}
              fieldClassName="is-grown"
            />
            <Button type="submit" color="primary">
              Check
            </Button>
          </Flex>
        </form>
      ) : (
        <>
          <Paragraph id={hintId} className="is-quiet" textSize="7">
            Turn the wheel until its mark is at the top.
          </Paragraph>
          <Flex alignItems="center" gap="2" className="wheel">
            <svg viewBox="-26 -26 52 52" aria-hidden="true">
              <path d="M-5 -25h10l-5 6z" className="wheel-top" />
              <g transform={`rotate(${mark})`}>
                <circle r="16" className="wheel-rim" />
                <path d="M-16 0H16M0 -16V16" className="wheel-spokes" />
                <circle cy="-16" r="5" className="wheel-mark" />
              </g>
            </svg>
            <Slider
              ariaLabel="Turn the wheel"
              aria-describedby={hintId}
              color="info"
              min={0}
              max={360}
              step={5}
              value={turn}
              onChange={setTurn}
              getAriaValueText={value => {
                const at = (START + value) % 360;
                return `The mark is ${at > 180 ? 360 - at : at} degrees from the top`;
              }}
            />
          </Flex>
          <Button
            color="primary"
            isFullwidth
            onClick={() => settle(mark <= NEAR || mark >= 360 - NEAR)}
          >
            <Icon name="check" />
            <span>It’s at the top</span>
          </Button>
        </>
      )}
      <Button
        className="is-quiet-link"
        color="ghost"
        size="small"
        mt="2"
        onClick={() => setSum(!isSum)}
      >
        {isSum ? 'Turn a wheel instead' : 'Answer a sum instead'}
      </Button>
    </>
  );
};

export const mockHumanCheck: HumanCheck = { Check };
