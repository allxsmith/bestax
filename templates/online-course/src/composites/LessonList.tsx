import { Link as RouterLink } from 'react-router';
import {
  Block,
  Flex,
  Icon,
  Menu,
  Paragraph,
  Progress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { useStudent } from '../course';
import { KINDS, pageOf, PARTS, whereIs } from '../lessons';

/** The part a lesson is in, lesson by lesson, and the way to the other parts. */
export function LessonList({ slug }: { slug: string }) {
  const { done } = useStudent();
  const { part: at } = whereIs(slug);
  const part = PARTS[at];
  const finished = part.lessons.filter(one => done.includes(one.slug)).length;
  return (
    <>
      <Block mb="4">
        <Strong display="block">
          Part {at + 1}: {part.title}
        </Strong>
        <Paragraph textSize="7" mb="2">
          {finished} of {part.lessons.length} done
        </Paragraph>
        <Progress
          aria-label="This part"
          color="primary"
          size="small"
          value={finished}
          max={part.lessons.length}
        />
      </Block>
      <Menu aria-label="Lessons">
        <Menu.List>
          {part.lessons.map(lesson => {
            const isDone = done.includes(lesson.slug);
            const here = lesson.slug === slug;
            return (
              <Menu.Item
                key={lesson.slug}
                as={RouterLink}
                to={pageOf(lesson)}
                active={here}
                aria-current={here ? 'page' : undefined}
              >
                <Flex gap="2" alignItems="center">
                  <Icon
                    name={isDone ? 'circle-check' : KINDS[lesson.kind].icon}
                  />
                  <Span flexGrow="1">
                    {lesson.title}
                    {isDone && <Span visibility="sr-only">, done</Span>}
                  </Span>
                  <Span textSize="7" flexShrink="0">
                    {lesson.minutes} min
                  </Span>
                </Flex>
              </Menu.Item>
            );
          })}
        </Menu.List>
        <Menu.Label>Every part</Menu.Label>
        <Menu.List>
          {PARTS.map(({ title, lessons }, i) => {
            if (i === at) return null;
            const all = lessons.every(one => done.includes(one.slug));
            const first =
              lessons.find(one => !done.includes(one.slug)) ?? lessons[0];
            return (
              <Menu.Item key={title} as={RouterLink} to={pageOf(first)}>
                <Flex gap="2" alignItems="center">
                  <Icon name={all ? 'circle-check' : 'chevron-right'} />
                  <span>
                    {i + 1}. {title}
                    {all && <Span visibility="sr-only">, done</Span>}
                  </span>
                </Flex>
              </Menu.Item>
            );
          })}
        </Menu.List>
      </Menu>
    </>
  );
}
