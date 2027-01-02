import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Button,
  Icon,
  Paragraph,
  Progress,
  Radio,
  Radios,
  Title,
} from '@allxsmith/bestax-bulma';
import { POLL } from '../data/opinion';

/** A question for the readers: an answer first, then everyone's. */
export function Poll() {
  const [picked, setPicked] = useState('');
  const [answer, setAnswer] = useState('');
  const [isEmpty, setIsEmpty] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef(answer);

  // The form and the figures take each other's place, and the button pressed
  // goes with its half, so the keyboard goes to the one that's left.
  useEffect(() => {
    if (shownRef.current === answer) return;
    shownRef.current = answer;
    boxRef.current?.focus();
  }, [answer]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    setIsEmpty(!picked);
    if (picked) setAnswer(picked);
    else boxRef.current?.querySelector('input')?.focus();
  };

  const rows = POLL.answers.map(each => ({
    ...each,
    votes: each.votes + (each.id === answer ? 1 : 0),
  }));
  const total = rows.reduce((sum, { votes }) => sum + votes, 0);

  return (
    <section className="soft-box poll" aria-labelledby="poll">
      <Title as="h2" className="hd is-28" id="poll" mb="4">
        {POLL.question}
      </Title>
      <div ref={boxRef} tabIndex={-1} className="poll-half">
        {answer ? (
          <>
            <ul className="poll-rows">
              {rows.map(({ id, text, votes }) => {
                const share = Math.round((votes / total) * 100);
                const isMine = id === answer;
                return (
                  <li key={id} className={isMine ? 'is-mine' : undefined}>
                    <div>
                      <span>
                        {text}
                        {isMine && (
                          <Icon
                            name="check"
                            size="small"
                            ariaLabel="your answer"
                          />
                        )}
                      </span>
                      <strong>{share}%</strong>
                    </div>
                    <Progress value={share} max={100} aria-label={text} />
                  </li>
                );
              })}
            </ul>
            <Paragraph className="is-quiet is-small">
              {total.toLocaleString('en-US')} readers have answered. It’s a show
              of hands, not a survey.
            </Paragraph>
            <Button
              className="link-button"
              size="small"
              onClick={() => setAnswer('')}
            >
              Change my answer
            </Button>
          </>
        ) : (
          <form onSubmit={send} noValidate>
            <Radios
              aria-labelledby="poll"
              name="ferry"
              value={picked}
              onChange={value => {
                setPicked(value);
                setIsEmpty(false);
              }}
              message={isEmpty ? 'Pick one first.' : undefined}
              messageColor="danger"
            >
              {POLL.answers.map(({ id, text }) => (
                <Radio key={id} value={id}>
                  {text}
                </Radio>
              ))}
            </Radios>
            <Button type="submit" color="primary">
              Answer and see what others said
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
