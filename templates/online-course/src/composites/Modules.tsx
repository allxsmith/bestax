import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Collapse,
  Flex,
  Icon,
  Link,
  ListItem,
  Span,
  Strong,
  Tag,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import { inHours, KINDS, pageOf, PARTS, totalOf } from '../lessons';
import type { Lesson } from '../types';

/** A part's number on a disc, or a check once every lesson in it is done. */
function Disc({ n, done }: { n: number; done: boolean }) {
  const color = done ? 'success' : 'primary';
  return (
    <Span
      className="noon-disc"
      bgColor={color}
      backgroundColorShade="soft"
      textColor={color}
      colorShade="bold"
      textWeight="bold"
    >
      {done ? <Icon name="check" ariaLabel="Done" /> : n}
    </Span>
  );
}

function LessonRow({
  lesson,
  done,
  next,
  open,
}: {
  lesson: Lesson;
  done: boolean;
  next: boolean;
  /** Whether it can be opened from here. */
  open: boolean;
}) {
  const kind = KINDS[lesson.kind];
  const title = (
    <Span
      flexGrow="1"
      className="noon-words"
      textWeight={next ? 'semibold' : undefined}
    >
      {lesson.title}
      {done && <Span visibility="sr-only">, done</Span>}
    </Span>
  );
  const row = (
    <>
      <Icon
        name={done ? 'circle-check' : kind.icon}
        textColor={done ? 'success' : 'primary'}
        colorShade="on-scheme"
      />
      {/* On a phone the tag drops under a long title. */}
      <Span
        display="flex"
        alignItems="center"
        flexWrap="wrap"
        flexGrow="1"
        flexShrink="1"
        gap="2"
      >
        {title}
        {next && <Tag color="primary">Up next</Tag>}
        {lesson.free && open && !done && !next && <Tag>Free to watch</Tag>}
      </Span>
      <Span className="noon-kind" textSize="7" visibilityMobile="hidden">
        {kind.label}
      </Span>
      <Span className="noon-minutes" textSize="7">
        {lesson.minutes} min
      </Span>
    </>
  );
  const box = {
    display: 'flex',
    alignItems: 'center',
    gap: '3',
    px: '4',
    py: '3',
    bgColor: next ? 'primary' : undefined,
    backgroundColorShade: next ? 'soft' : undefined,
  } as const;
  return (
    <ListItem className="noon-row">
      {open ? (
        <Link
          as={RouterLink}
          to={pageOf(lesson)}
          textColor="inherit"
          aria-current={next ? 'step' : undefined}
          {...box}
        >
          {row}
        </Link>
      ) : (
        <Block mb="0" {...box}>
          {row}
        </Block>
      )}
    </ListItem>
  );
}

/**
 * The six parts, each opening on its lessons. With a student's `done` list it
 * marks what's finished and what's next, and every lesson is a link. Without
 * one only the free lessons are.
 */
export function Modules({
  opened,
  done,
  next,
  headingLevel: Heading = 'h2',
}: {
  /** The parts open to begin with, counted from 0. */
  opened: number[];
  done?: string[];
  /** The slug of the lesson that's up next. */
  next?: string;
  headingLevel?: 'h2' | 'h3';
}) {
  const [open, setOpen] = useState(opened);
  return PARTS.map((part, i) => {
    const count = part.lessons.filter(({ slug }) => done?.includes(slug));
    const isOpen = open.includes(i);
    const all = count.length === part.lessons.length;
    const size =
      `${count.length ? `${count.length} of ${part.lessons.length}` : `${part.lessons.length} lessons`}` +
      ` · ${inHours(totalOf(part.lessons))}`;
    return (
      <Collapse
        key={part.title}
        bordered
        mb="3"
        open={isOpen}
        onOpenChange={now =>
          setOpen(was => (now ? [...was, i] : was.filter(one => one !== i)))
        }
        trigger={
          <Flex p="4" alignItems="center" gap="4" textAlign="left">
            <Disc n={i + 1} done={all} />
            <Block mb="0" flexGrow="1" className="noon-words">
              <Heading>
                <Strong textSize="5">{part.title}</Strong>
              </Heading>
              <Span display="block" textSize="7">
                {part.line}
              </Span>
              <Span textSize="7" display="block" visibilityTablet="hidden">
                {size}
              </Span>
            </Block>
            <Span textSize="7" visibilityMobile="hidden" flexShrink="0">
              {size}
            </Span>
            <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} />
          </Flex>
        }
      >
        <UnorderedList>
          {part.lessons.map(lesson => (
            <LessonRow
              key={lesson.slug}
              lesson={lesson}
              done={Boolean(done?.includes(lesson.slug))}
              next={lesson.slug === next}
              open={Boolean(done) || Boolean(lesson.free)}
            />
          ))}
        </UnorderedList>
      </Collapse>
    );
  });
}
