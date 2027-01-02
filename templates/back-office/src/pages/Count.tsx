import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Button,
  Icon,
  IconButton,
  Input,
  Modal,
  Title,
  toast,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { Picture } from '../composites/art';
import { Card, Sky } from '../composites/Page';
import { usePicked, useTitle } from '../hooks';
import type { Count as Counting, Thing } from '../office';
import { gapSentence, gapsOf, thingOf } from '../reading';
import { useWork } from '../work';
import { capital, count, many, manyWords } from '../write';

/** One shelf, with buttons big enough for a phone in one hand. */
function Shelf({
  thing,
  was,
  isLast,
  onDone,
}: {
  thing: Thing;
  was: number | null;
  isLast: boolean;
  onDone: () => void;
}) {
  const { send } = useWork();
  const [text, setText] = useState(was === null ? '' : String(was));
  const [problem, setProblem] = useState('');
  const got = Number(text) || 0;
  const put = (next: number) => {
    setProblem('');
    setText(String(Math.max(0, next)));
  };
  return (
    <Card className="count-now">
      <p className="is-quiet">
        {thing.at === 'Yard' ? 'The yard' : `Shelf ${thing.at}`}, {thing.near}
      </p>
      <Title as="h2" className="head-2" tabIndex={-1}>
        {thing.name}
      </Title>
      <Picture id={thing.id} size={130} />
      <form
        noValidate
        onSubmit={async event => {
          event.preventDefault();
          if (!/^\d+$/.test(text.trim())) {
            setProblem('Type how many are there, 0 if there are none');
            return;
          }
          const went = await send(
            to => to.count(thing.id, got),
            `${capital(thing.many)}: ${got}.`
          );
          if (went) onDone();
        }}
      >
        <div className="count-many">
          <IconButton
            type="button"
            icon={<Icon name="minus" size="medium" />}
            aria-label="One fewer"
            onClick={() => put(got - 1)}
          />
          <Input
            aria-label={`How many ${thing.many}${thing.unit ? `, in ${thing.unit}` : ''}`}
            inputMode="numeric"
            autoComplete="off"
            value={text}
            color={problem ? 'danger' : undefined}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? 'count-problem' : undefined}
            onChange={event => {
              setProblem('');
              setText(event.target.value);
            }}
          />
          <IconButton
            type="button"
            icon={<Icon name="plus" size="medium" />}
            aria-label="One more"
            onClick={() => put(got + 1)}
          />
        </div>
        <p id="count-problem" className="help is-danger" role="alert">
          {problem}
        </p>
        <div className="count-quick">
          <Button type="button" onClick={() => put(got + 10)}>
            +10
          </Button>
          <Button type="button" onClick={() => put(got + thing.box)}>
            +{thing.box}, a box
          </Button>
          <Button
            type="button"
            onClick={() => {
              setProblem('');
              setText('');
            }}
          >
            Clear
          </Button>
        </div>
        <Button color="primary" type="submit" isFullwidth size="medium">
          {isLast ? 'That’s it, the last one' : 'That’s it, next shelf'}
        </Button>
      </form>
    </Card>
  );
}

/** Says why each gap is there, and puts the stock right. */
function Finish({
  counting,
  isOpen,
  onClose,
}: {
  counting: Counting;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { office, send } = useWork();
  const navigate = useNavigate();
  const [why, setWhy] = useState<Record<string, string>>({});
  const [isSent, setIsSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const gaps = gapsOf(office);
  const left = counting.shelves.filter(({ got }) => got === null).length;
  const isMissing = (id: string) => isSent && !why[id]?.trim();
  return (
    <Modal
      active={isOpen}
      onClose={onClose}
      modalCardTitle="Put the stock right"
      portal
    >
      <form
        ref={formRef}
        noValidate
        className="piled"
        onSubmit={async event => {
          event.preventDefault();
          setIsSent(true);
          const first = gaps.find(({ thing }) => !why[thing.id]?.trim());
          if (first) {
            formRef.current
              ?.querySelector<HTMLElement>(`#why-${first.thing.id}`)
              ?.focus();
            return;
          }
          const went = await send(
            to => to.finishCount(why),
            'The stock is put right.'
          );
          if (!went) return;
          onClose();
          toast.success('The stock is put right.');
          void navigate('/stock');
        }}
      >
        <p>
          {gapSentence(office)}
          {left
            ? ` ${capital(manyWords(left, 'shelf isn’t', 'shelves aren’t'))} counted, and stay${left === 1 ? 's' : ''} as they are.`
            : ''}
        </p>
        {gaps.map(({ thing, gap }) => (
          <Input
            key={thing.id}
            id={`why-${thing.id}`}
            label={`${capital(many(Math.abs(gap), gap < 0 ? thing.name.toLowerCase() : `more ${thing.name.toLowerCase()}`, gap < 0 ? thing.many : `more ${thing.many}`))}${gap < 0 ? ' missing' : ''}`}
            placeholder="Broken, lent, counted wrong before"
            autoComplete="off"
            value={why[thing.id] ?? ''}
            color={isMissing(thing.id) ? 'danger' : undefined}
            message={
              isMissing(thing.id) ? 'Say why, as best you know' : undefined
            }
            messageColor={isMissing(thing.id) ? 'danger' : undefined}
            aria-invalid={isMissing(thing.id) || undefined}
            onChange={event =>
              setWhy(now => ({ ...now, [thing.id]: event.target.value }))
            }
          />
        ))}
        <div className="foot">
          <Button color="primary" type="submit">
            Put it right
          </Button>
          <Button type="button" onClick={onClose}>
            Not yet
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function Count() {
  const { office, send } = useWork();
  const [params, pick] = usePicked();
  const [isFinishing, setIsFinishing] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  useTitle('Count the stock');
  const counting = office.count;
  const back = { to: '/stock', name: 'All stock' };
  const hand = () =>
    requestAnimationFrame(() =>
      focusIfLost(topRef.current?.querySelector('h2'))
    );
  if (!counting)
    return (
      <>
        <Sky
          back={back}
          title="Nothing is being counted"
          lead="Walk the shelves and type what you see. Nothing changes in the stock until you finish and say why."
          actions={
            <Button
              color="primary"
              onClick={async () => {
                if (
                  await send(
                    to => to.startCount(),
                    `${capital(count(office.stock.length))} shelves to count.`
                  )
                )
                  hand();
              }}
            >
              Start a count
            </Button>
          }
        />
        <div className="page" />
      </>
    );
  const { shelves } = counting;
  const done = shelves.filter(({ got }) => got !== null).length;
  const at = params.get('at');
  const now =
    shelves.find(({ thing }) => thing === at) ??
    shelves.find(({ got }) => got === null);
  const isOut = at !== null && !shelves.some(({ thing }) => thing === at);
  const finish = (
    <Button
      color={now ? undefined : 'primary'}
      onClick={() => setIsFinishing(true)}
      disabled={!done}
    >
      Finish the count
    </Button>
  );
  return (
    <>
      <Sky
        back={back}
        title="Count what’s there"
        lead={`${capital(count(done))} of ${count(shelves.length)} done. Type what you see, and we’ll show the gap after.${
          isOut && thingOf(office, at)
            ? ` ${thingOf(office, at)!.name} isn’t part of this count.`
            : ''
        }`}
        actions={
          <>
            <Button as={Link} to="/stock">
              Finish later
            </Button>
            {finish}
          </>
        }
      />
      <div className="page count" ref={topRef}>
        {now ? (
          <Shelf
            key={now.thing}
            thing={thingOf(office, now.thing)!}
            was={now.got}
            isLast={done >= shelves.length - 1}
            onDone={() => {
              pick({ at: null });
              hand();
            }}
          />
        ) : (
          <Card title="Every shelf is counted" className="count-now">
            <p className="card-words">{gapSentence(office)}</p>
            {finish}
          </Card>
        )}
        <Card title="So far">
          <ul className="rows count-list">
            {shelves.map(({ thing: id, expected, got }) => {
              const thing = thingOf(office, id)!;
              const isNow = id === now?.thing;
              const gap = got === null ? 0 : got - expected;
              return (
                <li key={id} className={isNow ? 'is-now' : undefined}>
                  <Picture id={id} size={40} />
                  <span className="count-name">
                    <strong>{thing.name}</strong>
                    <span className="is-quiet">{thing.at}</span>
                  </span>
                  {got === null ? (
                    isNow ? (
                      <span className="is-quiet">Counting now</span>
                    ) : (
                      <Button
                        className="is-plain"
                        onClick={() => {
                          pick({ at: id });
                          hand();
                        }}
                      >
                        Count it
                        <span className="is-sr-only">: {thing.many}</span>
                      </Button>
                    )
                  ) : (
                    <>
                      <span className="is-quiet count-expected">
                        expected {expected}
                      </span>
                      <strong className="figure">{got}</strong>
                      <span
                        className={`count-gap ${gap ? 'is-bad' : 'is-quiet'}`}
                      >
                        {gap
                          ? `${Math.abs(gap)} ${gap < 0 ? 'missing' : 'more'}`
                          : 'Right'}
                      </span>
                      <IconButton
                        className="is-plain"
                        icon={<Icon name="rotate-left" size="small" />}
                        aria-label={`Count ${thing.many} again`}
                        title="Count again"
                        onClick={() => {
                          pick({ at: id });
                          hand();
                        }}
                      />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="slab-foot is-quiet">
            {gapSentence(office)} Nothing changes in the stock until you finish
            and say why.
          </p>
        </Card>
      </div>
      <Finish
        counting={counting}
        isOpen={isFinishing}
        onClose={() => setIsFinishing(false)}
      />
    </>
  );
}
