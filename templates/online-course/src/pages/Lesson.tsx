import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link as RouterLink, Navigate, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  DescriptionList,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  ListItem,
  Message,
  Paragraph,
  Section,
  Sidebar,
  Span,
  Strong,
  SubTitle,
  Tabs,
  Tag,
  TextArea,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { formatTime, play, seek } from '../blocks/audio-player';
import { LessonList } from '../composites/LessonList';
import { Player, showPlayer, useVideo } from '../composites/Player';
import { useSay } from '../composites/useSay';
import { Worked } from '../composites/Lined';
import { ANSWERED, SITE } from '../content';
import {
  addNote,
  ask,
  parseDay,
  removeNote,
  setDone,
  useStudent,
} from '../course';
import { LESSONS, pageOf, PARTS, whereIs } from '../lessons';
import { MARCH } from '../sun';
import type { Lesson } from '../types';
import { NotFound } from './NotFound';

/** A time in the video, which plays from there. */
function TimeButton({ at, label }: { at: number; label: string }) {
  return (
    <Button
      size="small"
      flexShrink="0"
      className="noon-at"
      aria-label={`${label} ${formatTime(at)}`}
      onClick={() => {
        seek(at);
        play();
        showPlayer();
      }}
    >
      <Icon name="play" size="small" />
      <span>{formatTime(at)}</span>
    </Button>
  );
}

/** What the lesson says, on paper. */
function About({ lesson }: { lesson: Lesson }) {
  const { times } = useVideo(lesson);
  return (
    <>
      <SubTitle as="p" textSize="5" mb="5">
        {lesson.lead}
      </SubTitle>
      {lesson.slug === 'find-your-latitude' && (
        <Block>
          <Worked noon={MARCH} title="The math, for March 4" />
        </Block>
      )}
      {lesson.terms && (
        <DescriptionList mb="5" hasDividers>
          {lesson.terms.map(({ term, means }) => (
            <DescriptionList.Item key={term} label={term} value={means} />
          ))}
        </DescriptionList>
      )}
      {lesson.rule && (
        <Message color="primary" title={lesson.rule.title}>
          {lesson.rule.text}
        </Message>
      )}
      {times.length > 0 && (
        <>
          <Title as="h2" textSize="5">
            In this lesson
          </Title>
          <UnorderedList mb="5">
            {times.map(({ at, title }) => (
              <ListItem key={at} mb="2">
                <Flex gap="3" alignItems="center">
                  <TimeButton at={at} label="Play from" />
                  <span>{title}</span>
                </Flex>
              </ListItem>
            ))}
          </UnorderedList>
        </>
      )}
      <Title as="h2" textSize="5">
        To print
      </Title>
      <Buttons>
        <Button as={RouterLink} to="/tables">
          <Icon name="table" />
          <span>The sun’s tables</span>
        </Button>
        <Button as={RouterLink} to="/tables?sheet=worksheet">
          <Icon name="file-lines" />
          <span>A noon worksheet</span>
        </Button>
      </Buttons>
    </>
  );
}

function Transcript({ lesson }: { lesson: Lesson }) {
  const { times, chapter } = useVideo(lesson);
  return lesson.chapters?.map(({ title, says }, i) => (
    <Block key={title}>
      <Flex gap="3" alignItems="center" mb="2">
        <TimeButton at={times[i].at} label="Play from" />
        <Flex gap="2" alignItems="center" flexWrap="wrap">
          <Title as="h2" textSize="6" mb="0">
            {title}
          </Title>
          {i === chapter && <Tag>You’re here</Tag>}
        </Flex>
      </Flex>
      <Paragraph>{says}</Paragraph>
    </Block>
  ));
}

function Notes({ lesson }: { lesson: Lesson }) {
  const { notes } = useStudent();
  const { at } = useVideo(lesson);
  const [text, setText] = useState('');
  const list = notes[lesson.slug] ?? [];
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [say, said] = useSay();
  // What the line under the box says once a note is saved, until the next one.
  const [saved, setSaved] = useState('');
  const timed = Boolean(lesson.chapters);
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) {
      areaRef.current?.focus();
      return;
    }
    addNote(lesson.slug, { at: Math.floor(at), text: text.trim() });
    setSaved(timed ? `Saved below, at ${formatTime(at)}.` : 'Saved below.');
    setText('');
    say('Note saved.');
  };
  return (
    <>
      {said}
      <form onSubmit={save}>
        <TextArea
          ref={areaRef}
          label="A new note"
          rows={3}
          value={text}
          onChange={event => {
            setText(event.target.value);
            setSaved('');
          }}
        />
        <Flex
          justifyContent="space-between"
          alignItems="center"
          gap="3"
          mt="3"
          mb="5"
        >
          <Paragraph textSize="7">
            {saved ||
              (timed
                ? `Saves with the time, ${formatTime(at)}.`
                : 'Kept in this browser.')}
          </Paragraph>
          <Button type="submit" color="primary">
            Save note
          </Button>
        </Flex>
      </form>
      {list.length === 0 && (
        <EmptyState
          icon="note-sticky"
          title="No notes yet"
          description="Write one as you watch, and its time takes you back."
        />
      )}
      <UnorderedList>
        {list.map((note, i) => (
          <ListItem key={`${note.at}-${i}`}>
            <Box shadow="shadowless" className="noon-lineup" mb="3" p="4">
              <Flex gap="3" alignItems="center">
                {timed && <TimeButton at={note.at} label="Play from" />}
                <Block flexGrow="1" mb="0" className="noon-words">
                  {note.text}
                </Block>
                <IconButton
                  icon="trash"
                  size="small"
                  aria-label={`Delete the note at ${formatTime(note.at)}`}
                  onClick={() => {
                    removeNote(lesson.slug, note);
                    areaRef.current?.focus();
                  }}
                />
              </Flex>
            </Box>
          </ListItem>
        ))}
      </UnorderedList>
    </>
  );
}

function Said({
  name,
  on,
  children,
}: {
  name: string;
  on?: string;
  children: ReactNode;
}) {
  return (
    <Flex gap="3" alignItems="flex-start">
      <Avatar name={name} aria-hidden="true" />
      <Block mb="0" flexGrow="1" className="noon-words">
        <Flex gap="2" alignItems="center" flexWrap="wrap">
          <Strong>{name}</Strong>
          {name === SITE.teacher && <Tag>Teacher</Tag>}
          {on && <Span textSize="7">{on}</Span>}
        </Flex>
        {children}
      </Block>
    </Flex>
  );
}

function Questions({ lesson }: { lesson: Lesson }) {
  const { asked, name, plan } = useStudent();
  const [text, setText] = useState('');
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [say, said] = useSay();
  const [sent, setSent] = useState(false);
  const mine = asked[lesson.slug] ?? [];
  const others = ANSWERED[lesson.slug] ?? [];
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim()) {
      ask(lesson.slug, text.trim());
      setText('');
      setSent(true);
      say('Question sent.');
    }
    areaRef.current?.focus();
  };
  return (
    <>
      {said}
      {plan === 'own' ? (
        <Message mb="5">
          Asking Thea comes with feedback. You can read what others asked here.
        </Message>
      ) : (
        <form onSubmit={send}>
          <TextArea
            ref={areaRef}
            label="Ask about this lesson"
            rows={2}
            value={text}
            onChange={event => {
              setText(event.target.value);
              setSent(false);
            }}
          />
          <Flex
            justifyContent="space-between"
            alignItems="center"
            gap="3"
            mt="3"
            mb="5"
          >
            <Paragraph textSize="7">
              {sent && 'Sent. '}Thea answers within two days.
            </Paragraph>
            <Button type="submit" color="primary">
              Ask
            </Button>
          </Flex>
        </form>
      )}
      {mine.map(({ on, text }, i) => (
        <Block key={`${on}-${mine.length - i}`} mb="5">
          <Said
            name={name}
            on={parseDay(on).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
            })}
          >
            <Paragraph>{text}</Paragraph>
            <Tag mt="2">
              <Icon name="clock" size="small" />
              <span>Waiting for Thea</span>
            </Tag>
          </Said>
        </Block>
      ))}
      {others.map(({ name, on, text, answer }) => (
        <Block key={name} mb="5">
          <Said name={name} on={on}>
            <Paragraph>{text}</Paragraph>
            <Box shadow="shadowless" bgColor="scheme-main-ter" p="4" mt="3">
              <Said name={SITE.teacher}>
                <Paragraph>{answer}</Paragraph>
              </Said>
            </Box>
          </Said>
        </Block>
      ))}
      {!mine.length && !others.length && (
        <EmptyState
          icon="comments"
          title="No questions yet"
          description="If something didn’t land, it didn’t land for someone else either."
        />
      )}
    </>
  );
}

function OneLesson({ lesson }: { lesson: Lesson }) {
  const { done } = useStudent();
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const isDone = done.includes(lesson.slug);
  const { part, place } = whereIs(lesson.slug);
  const at = LESSONS.indexOf(lesson);
  const [prev, next] = [LESSONS[at - 1], LESSONS[at + 1]];
  const tabs = [
    { name: 'Lesson', panel: <About lesson={lesson} /> },
    ...(lesson.chapters
      ? [{ name: 'Transcript', panel: <Transcript lesson={lesson} /> }]
      : []),
    { name: 'Notes', panel: <Notes lesson={lesson} /> },
    { name: 'Questions', panel: <Questions lesson={lesson} /> },
  ];

  // Four tabs are wider than a small phone, so the one picked comes into view.
  useEffect(() => {
    const picked = tabsRef.current?.querySelector('[aria-selected="true"]');
    const row = picked?.closest('ul')?.parentElement;
    if (!picked || !row) return;
    const [one, all] = [
      picked.getBoundingClientRect(),
      row.getBoundingClientRect(),
    ];
    if (one.right > all.right) row.scrollLeft += one.right - all.right;
    if (one.left < all.left) row.scrollLeft -= all.left - one.left;
  }, [tab]);

  return (
    <Section pt="5">
      <Container>
        <Columns isDesktop gap="6">
          <Column sizeDesktop="4" visibilityTouch="hidden">
            <div className="noon-sticky">
              <LessonList slug={lesson.slug} />
            </div>
          </Column>
          <Column>
            <Flex alignItems="center" gap="3" mb="4" visibilityDesktop="hidden">
              <Button size="small" onClick={() => setOpen(true)}>
                <Icon name="list" />
                <span>Lessons</span>
              </Button>
              <Paragraph textSize="7">
                Part {part + 1} · {place + 1} of {PARTS[part].lessons.length}
              </Paragraph>
            </Flex>
            {lesson.chapters && <Player lesson={lesson} />}
            <Flex
              justifyContent="space-between"
              alignItems="flex-start"
              flexWrap="wrap"
              gap="4"
              my="5"
            >
              <div>
                <Paragraph textSize="7">
                  Part {part + 1} · Lesson {place + 1}
                </Paragraph>
                <Title as="h1" textSize="2" textSizeMobile="3" mb="0">
                  {lesson.title}
                </Title>
              </div>
              <Button
                aria-pressed={isDone}
                color={isDone ? 'success' : undefined}
                onClick={() => setDone(lesson.slug, !isDone)}
              >
                <Icon name="check" />
                <span>{isDone ? 'Done' : 'Mark as done'}</span>
              </Button>
            </Flex>
            <div ref={tabsRef}>
              <Tabs className="noon-tabs" value={tab} onChange={setTab}>
                <Tabs.List aria-label="About this lesson">
                  {tabs.map(({ name }, i) => (
                    <Tabs.Tab key={name} index={i}>
                      {name}
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
                <Tabs.Content>
                  {tabs.map(({ name, panel }, i) => (
                    <Tabs.Content.Item key={name} index={i}>
                      {panel}
                    </Tabs.Content.Item>
                  ))}
                </Tabs.Content>
              </Tabs>
            </div>
            <nav aria-label="Lessons before and after">
              <Columns mt="5">
                {[
                  [prev, 'Before this', 'arrow-left'] as const,
                  [next, 'Up next', 'arrow-right'] as const,
                ].map(([one, words, icon]) => (
                  <Column key={words}>
                    {one && (
                      <Button
                        as={RouterLink}
                        to={pageOf(one)}
                        isFullwidth
                        className="noon-turn"
                      >
                        {one === prev && <Icon name={icon} />}
                        <span>
                          <Strong display="block">{one.title}</Strong>
                          {words}
                        </span>
                        {one === next && <Icon name={icon} ml="auto" />}
                      </Button>
                    )}
                  </Column>
                ))}
              </Columns>
            </nav>
          </Column>
        </Columns>
      </Container>
      <Sidebar
        isOpen={open}
        onClose={() => setOpen(false)}
        aria-labelledby="noon-lessons"
      >
        <Sidebar.Header>
          <Sidebar.Title id="noon-lessons">Lessons</Sidebar.Title>
          <Sidebar.Close onClick={() => setOpen(false)} />
        </Sidebar.Header>
        <Sidebar.Body
          onClick={event => {
            if ((event.target as Element).closest('a')) setOpen(false);
          }}
        >
          <LessonList slug={lesson.slug} />
        </Sidebar.Body>
      </Sidebar>
    </Section>
  );
}

export function LessonPage() {
  const { slug } = useParams();
  const lesson = LESSONS.find(one => one.slug === slug);
  if (!lesson) return <NotFound />;
  // A practice lesson has a page of its own.
  if (lesson.kind === 'practice')
    return <Navigate to={pageOf(lesson)} replace />;
  return <OneLesson key={lesson.slug} lesson={lesson} />;
}
