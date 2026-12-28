import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  DescriptionList,
  EmptyState,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Progress,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/audio-player';
import { ChartPanel } from '../blocks/chart-panel';
import { ComingUp } from '../composites/ComingUp';
import { LessonFigure } from '../composites/figures';
import { Modules } from '../composites/Modules';
import { Page } from '../composites/Page';
import { SightsChart } from '../composites/SightsChart';
import { firstName, nextLesson, useStudent } from '../course';
import { inHours, KINDS, LESSONS, pageOf, totalOf, whereIs } from '../lessons';
import { comingUp } from '../schedule';

const greeting = (hour: number) =>
  hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

/** Where the student is: what's next, how far along, and how their sights go. */
export function MyCourse() {
  const student = useStudent();
  const navigate = useNavigate();
  const { done, off, left, marked, name } = student;
  const [now] = useState(() => new Date());
  const lesson = nextLesson(student);
  const { part, place } = whereIs(lesson.slug);
  const finished = done.length === LESSONS.length;
  const doneTime = totalOf(LESSONS.filter(({ slug }) => done.includes(slug)));
  const allTime = totalOf(LESSONS);
  const percent = Math.round((doneTime / allTime) * 100);
  const at = left[lesson.slug] ?? 0;
  const last = off[off.length - 1];
  return (
    <Page
      title={`${greeting(now.getHours())}, ${firstName(name)}`}
      text={
        finished
          ? 'That’s every lesson done.'
          : done.length
            ? `You’re ${done.length} ${done.length === 1 ? 'lesson' : 'lessons'} in, with ${LESSONS.length - done.length} to go.`
            : 'It all starts with one angle.'
      }
    >
      <Columns isDesktop gap="5" mb="4">
        <Column sizeDesktop="8">
          <Box p="0" overflow="clipped" className="noon-next">
            <LessonFigure
              kind={lesson.figure ?? 'horizon'}
              step={2}
              last={lesson.slug === 'find-your-latitude'}
            />
            <Block p="5" mb="0">
              {finished ? (
                <>
                  <Title as="h2" textSize="4" mb="2">
                    You’ve finished the course
                  </Title>
                  <Paragraph mb="4">
                    Your certificate is ready, and there’s a new sight to work
                    every Monday.
                  </Paragraph>
                  <Button as={RouterLink} to="/certificate" color="primary">
                    See your certificate
                  </Button>
                </>
              ) : (
                <>
                  <Paragraph textSize="7" mb="1">
                    Part {part + 1} · Lesson {place + 1} · {lesson.minutes} min
                  </Paragraph>
                  <Title as="h2" textSize="4" mb="2">
                    {lesson.title}
                  </Title>
                  <Paragraph mb="4">
                    {at ? `You stopped at ${formatTime(at)}.` : lesson.lead}
                  </Paragraph>
                  {at > 0 && (
                    <Progress
                      aria-label="This lesson"
                      color="primary"
                      size="small"
                      value={at}
                      max={lesson.minutes * 60}
                    />
                  )}
                  <Button as={RouterLink} to={pageOf(lesson)} color="primary">
                    <Icon name={KINDS[lesson.kind].icon} />
                    <span>
                      {at ? 'Continue' : done.length ? 'Start it' : 'Start'}
                    </span>
                  </Button>
                </>
              )}
            </Block>
          </Box>
        </Column>
        <Column>
          <Box fullHeight>
            <Flex justifyContent="space-between" alignItems="baseline" mb="2">
              <Title as="h2" textSize="5" mb="0">
                The whole course
              </Title>
              <Title as="p" textSize="3" mb="0" flexShrink="0">
                {percent}%
              </Title>
            </Flex>
            <Progress
              aria-label="The whole course"
              color="primary"
              value={doneTime}
              max={allTime}
            />
            <DescriptionList>
              <DescriptionList.Item label="Done" value={inHours(doneTime)} />
              <DescriptionList.Item
                label="Left"
                value={inHours(allTime - doneTime)}
              />
            </DescriptionList>
          </Box>
        </Column>
      </Columns>
      <Columns isDesktop gap="5">
        <Column sizeDesktop="8">
          <Title as="h2" textSize="4">
            Lessons
          </Title>
          <Modules
            key={part}
            opened={[part]}
            done={done}
            next={finished ? undefined : lesson.slug}
            headingLevel="h3"
          />
        </Column>
        <Column>
          {last === undefined ? (
            <Box>
              <EmptyState
                icon="chart-line"
                title="No sights yet"
                description="Work your first one and we’ll draw how far off it was."
              >
                <Button as={RouterLink} to="/practice">
                  Go to practice
                </Button>
              </EmptyState>
            </Box>
          ) : (
            <ChartPanel
              mb="5"
              title={
                off.length > 1 && last < off[0]
                  ? 'Your sights are getting closer'
                  : 'How close your sights are'
              }
              figure={`${last} miles`}
              figureLabel="off, on your last one"
            >
              <SightsChart off={off} />
              <Button as={RouterLink} to="/practice" isFullwidth mt="4">
                <Icon name="pencil" />
                <span>Practice another</span>
              </Button>
            </ChartPanel>
          )}
          <ComingUp
            events={comingUp(now, 2, ['live', 'hour', 'stars'])}
            onPick={({ id }) => navigate(`/schedule?event=${id}`)}
          />
          {marked && (
            <Box>
              <Title as="h2" textSize="5" mb="3">
                <IconText
                  iconProps={{
                    name: 'circle-check',
                    textColor: 'success',
                    colorShade: 'on-scheme',
                  }}
                >
                  Thea marked your sight
                </IconText>
              </Title>
              <Paragraph mb="2">“{marked.text}”</Paragraph>
              <Paragraph textSize="7">{marked.line}</Paragraph>
            </Box>
          )}
        </Column>
      </Columns>
    </Page>
  );
}
