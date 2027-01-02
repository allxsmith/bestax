import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import {
  Button,
  Checkbox,
  DescriptionList,
  Dropdown,
  Icon,
  IconButton,
  Input,
  Loader,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import { Face } from '../composites/art';
import { useBookColors } from '../composites/Book';
import { EditThing } from '../composites/EditThing';
import { NextStep } from '../composites/NextStep';
import { Strip } from '../composites/Page';
import { StageTag } from '../composites/StageTag';
import { useTitle } from '../hooks';
import {
  areaOf,
  dayAndGoal,
  didOf,
  dueWords,
  goalFor,
  isLate,
  needsFirst,
  personOf,
  shelfOf,
  STAGE_NAMES,
  STAGES,
  thingOf,
  waitingFor,
} from '../reading';
import { keepFocus } from '../composites/keepFocus';
import { focusIfLost } from '../blocks/lost-focus';
import { useStory, useWork } from '../work';
import {
  capital,
  count,
  daysOn,
  firstName,
  longDay,
  many,
  monthDay,
  shortDay,
  weekday,
} from '../write';
import { NotFound } from './NotFound';

const Days = ({ thing }: { thing: Thing }) => {
  const colors = useBookColors();
  return (
    <span className="days" aria-hidden="true">
      {Array.from({ length: thing.days }, (_, index) => (
        <i
          key={index}
          className={index < didOf(thing) ? 'is-done' : undefined}
          style={colors(thing)}
        />
      ))}
    </span>
  );
};

/** What this one is tied to, or what's tied to it. */
const Tied = ({
  title,
  things,
  isBad = false,
}: {
  title: string;
  things: Thing[];
  isBad?: boolean;
}) => {
  const { board } = useWork();
  const navigate = useNavigate();
  return (
    <section className={`tied${isBad ? ' is-bad' : ''}`}>
      <h2 className="tied-title">
        <Icon name="link" size="small" />
        {title}
      </h2>
      <ul>
        {things.map(thing => (
          <li key={thing.n}>
            <Strip thing={thing} />
            <div>
              <strong>{thing.title}</strong>
              <span>
                {capital(dueWords(board, thing))}.{' '}
                {thing.who === board.you
                  ? 'It’s yours.'
                  : `It’s with ${firstName(personOf(board, thing.who).name)}.`}
              </span>
            </div>
            <Button
              isRounded
              aria-label={`Open ${thing.title}`}
              onClick={() => void navigate(`/things/${thing.n}`)}
            >
              Open
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
};

/** One line to say something, with a file if there is one. */
function Say({ n, again }: { n: number; again: () => Promise<void> }) {
  const { send } = useWork();
  const [text, setText] = useState('');
  const [file, setFile] = useState<File>();
  const fileRef = useRef<HTMLInputElement>(null);
  const attachRef = useRef<HTMLButtonElement>(null);
  const [isSending, setIsSending] = useState(false);
  const isEmpty = !text.trim() && !file;
  return (
    <form
      className="say"
      onSubmit={async event => {
        event.preventDefault();
        if (isEmpty || isSending) return;
        setIsSending(true);
        const went = await send(async to => {
          await to.say(n, text.trim(), file);
          await again();
        }, 'It’s in the talk.');
        setIsSending(false);
        if (!went) return;
        // What was written since stays.
        setText(now => (now === text ? '' : now));
        setFile(now => (now === file ? undefined : now));
      }}
    >
      <div className="say-line">
        <Input
          aria-label="Say something"
          placeholder="Say something"
          autoComplete="off"
          value={text}
          onChange={event => setText(event.target.value)}
        />
        <input
          ref={fileRef}
          type="file"
          hidden
          onChange={event => {
            setFile(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <IconButton
          ref={attachRef}
          icon={<Icon name="paperclip" />}
          aria-label="Attach a file"
          title="Attach a file"
          onClick={() => fileRef.current?.click()}
        />
        <Button type="submit" color="primary" isRounded disabled={isEmpty}>
          Send
        </Button>
      </div>
      {file ? (
        <p className="say-file">
          <Icon name="paperclip" size="small" />
          <span>{file.name}</span>
          <Button
            size="small"
            isRounded
            onClick={() => {
              setFile(undefined);
              requestAnimationFrame(() => focusIfLost(attachRef.current));
            }}
          >
            Take it off
          </Button>
        </p>
      ) : null}
    </form>
  );
}

function Actions({ thing, onEdit }: { thing: Thing; onEdit: () => void }) {
  const { board, send } = useWork();
  return (
    <div className="thing-actions">
      <NextStep thing={thing} size="medium" />
      {thing.stage === 'done' ? null : (
        <Dropdown label="Hand it over">
          {board.people
            .filter(({ id }) => id !== thing.who)
            .map(({ id, name }) => (
              <Dropdown.Item
                key={id}
                as="button"
                onClick={() => {
                  const { n, title, days, area, due, shelf } = thing;
                  void send(
                    to =>
                      to.save({ n, title, days, area, due, shelf, who: id }),
                    `${firstName(name)} has ${title} now.`
                  );
                }}
              >
                {name}
              </Dropdown.Item>
            ))}
        </Dropdown>
      )}
      <Dropdown
        className="thing-more"
        right
        label={
          <>
            <Icon name="ellipsis" />
            <span className="is-sr-only">More to do with it</span>
          </>
        }
      >
        <Dropdown.Item as="button" onClick={onEdit}>
          Change it
        </Dropdown.Item>
        <Dropdown.Divider />
        {STAGES.filter(stage => stage !== thing.stage).map(stage => (
          <Dropdown.Item
            key={stage}
            as="button"
            onClick={() =>
              void send(
                to => to.move([thing.n], { stage }),
                `${thing.title} is in “${STAGE_NAMES[stage]}”.`
              )
            }
          >
            Put it in “{STAGE_NAMES[stage]}”
          </Dropdown.Item>
        ))}
        <Dropdown.Divider />
        {board.shelves
          .filter(({ id }) => id !== thing.shelf)
          .map(({ id, name }) => (
            <Dropdown.Item
              key={id}
              as="button"
              onClick={() =>
                void send(
                  to => to.move([thing.n], { shelf: id }),
                  `${thing.title} is on the ${name.toLowerCase()}.`
                )
              }
            >
              Move it to the {name.toLowerCase()}
            </Dropdown.Item>
          ))}
        {thing.shelf === null ? null : (
          <Dropdown.Item
            as="button"
            onClick={() =>
              void send(
                to => to.move([thing.n], { shelf: null }),
                `${thing.title} waits to be planned.`
              )
            }
          >
            Take it off the shelf
          </Dropdown.Item>
        )}
      </Dropdown>
    </div>
  );
}

function Open({ thing }: { thing: Thing }) {
  const { board, send } = useWork();
  const colors = useBookColors();
  const { story, failed, again } = useStory(thing.n);
  const [isEditing, setIsEditing] = useState(false);
  const person = personOf(board, thing.who);
  const goal = goalFor(board, thing);
  const shelf = shelfOf(board, thing.shelf);
  const first = needsFirst(board, thing);
  const waiting = waitingFor(board, thing);
  const said = (date: string) =>
    date === board.now.date
      ? 'Today'
      : date >= daysOn(board.now.date, -6)
        ? weekday(date)
        : monthDay(date);
  const facts: [string, ReactNode][] = [
    [
      'Who',
      <span key="who" className="fact-who">
        <Face person={person} size={26} />
        {person.name}
      </span>,
    ],
    [
      'Due',
      <span key="due" className={isLate(board, thing) ? 'is-late' : undefined}>
        {thing.due ? longDay(thing.due) : 'No date yet'}
        {isLate(board, thing) ? ', late' : ''}
      </span>,
    ],
    [
      'Size',
      <span key="size" className="fact-size">
        {many(thing.days, 'day')}
        {thing.did && thing.stage !== 'done' ? `, ${thing.did} done` : ''}
        <Days thing={thing} />
      </span>,
    ],
    ['Shelf', shelf ? shelf.name : 'Waiting to be planned'],
    ...(goal ? [['Goal', dayAndGoal(goal)] as [string, ReactNode]] : []),
  ];
  return (
    <div className="open-book" style={colors(thing)}>
      <div className="open-pages">
        <div className="open-left">
          <p className="is-quiet open-over">
            {areaOf(board, thing.area).name}, number {thing.n}
            <StageTag stage={thing.stage} />
          </p>
          <Title as="h1" className="head-2">
            {thing.title}
          </Title>
          {story?.about ? <p className="open-about">{story.about}</p> : null}
          <DescriptionList className="facts" orientation="horizontal">
            {facts.map(([label, value]) => (
              <DescriptionList.Item key={label} label={label} value={value} />
            ))}
          </DescriptionList>
          {first.length ? (
            <Tied
              isBad
              title={`Tied to ${first.length === 1 ? 'one thing' : `${count(first.length)} things`}`}
              things={first}
            />
          ) : null}
          {waiting.length ? (
            <Tied
              title={`${capital(count(waiting.length))} ${waiting.length === 1 ? 'thing waits' : 'things wait'} for it`}
              things={waiting}
            />
          ) : null}
          {story?.steps.length ? (
            <section>
              <Title as="h2" className="head-4">
                Steps
              </Title>
              <ul className="steps-list">
                {story.steps.map(({ text, isDone }, index) => (
                  <li key={text}>
                    <Checkbox
                      checked={isDone}
                      onChange={event => {
                        const now = event.target.checked;
                        void send(
                          async to => {
                            await to.tick(thing.n, index, now);
                            await again();
                          },
                          `${text}, ${now ? 'done' : 'not done'}.`
                        );
                      }}
                    >
                      {text}
                    </Checkbox>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <div className="open-right">
          <Actions thing={thing} onEdit={() => setIsEditing(true)} />
          <section>
            <Title as="h2" className="head-4">
              Talk
            </Title>
            {story ? (
              <ul className="talk">
                {story.talk.map(({ who, date, text, file }, index) => {
                  const by = personOf(board, who);
                  return (
                    <li key={index}>
                      <Face person={by} size={36} />
                      <div>
                        <p>
                          <strong>{by.name}</strong>{' '}
                          <span className="is-quiet is-small">
                            {said(date)}
                          </span>
                        </p>
                        {text ? <p>{text}</p> : null}
                        {file ? (
                          <p className="say-file">
                            <Icon name="paperclip" size="small" />
                            <span>{file}</span>
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : failed ? null : (
              <Loader aria-label="Opening it" />
            )}
            {failed ? (
              <p className="open-failed">
                {story
                  ? 'The newest of this didn’t load.'
                  : 'The rest of this page didn’t load.'}{' '}
                <Button
                  isRounded
                  onClick={event =>
                    void keepFocus(
                      event.currentTarget,
                      again().then(() => true)
                    )
                  }
                >
                  Try again
                </Button>
              </p>
            ) : null}
            {story && !story.talk.length ? (
              <p className="is-quiet">Nobody has said anything yet.</p>
            ) : null}
            <Say n={thing.n} again={again} />
          </section>
          {story ? (
            <section>
              <Title as="h2" className="head-4">
                What’s happened to it
              </Title>
              <Timeline className="happened">
                {story.history.map(({ date, what }, index) => (
                  <Timeline.Item
                    key={story.history.length - index}
                    time={shortDay(date)}
                    dateTime={date}
                  >
                    {what}
                  </Timeline.Item>
                ))}
              </Timeline>
            </section>
          ) : null}
        </div>
      </div>
      <EditThing
        thing={thing}
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
      />
    </div>
  );
}

export function ThingPage() {
  const { n } = useParams();
  const { board } = useWork();
  const { key } = useLocation();
  const navigate = useNavigate();
  const thing = thingOf(board, Number(n));
  const topRef = useRef<HTMLDivElement>(null);
  useTitle(thing?.title ?? 'Not found');
  // One book opened from another starts at its top.
  useEffect(() => {
    if (key !== 'default') topRef.current?.focus({ preventScroll: true });
  }, [n, key]);
  if (!thing)
    return (
      <NotFound about="Nothing has that number. It may have been mistyped." />
    );
  return (
    <div ref={topRef} tabIndex={-1} className="wall is-thing">
      <Link
        to="/"
        className="back"
        onClick={event => {
          // Back to whichever page it was opened from, where there is one.
          if (key === 'default') return;
          event.preventDefault();
          void navigate(-1);
        }}
      >
        <Icon name="arrow-left" size="small" />
        {key === 'default' ? 'Back to the shelf' : 'Back'}
      </Link>
      <Open key={thing.n} thing={thing} />
    </div>
  );
}
