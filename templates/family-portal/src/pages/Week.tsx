import { useState } from 'react';
import {
  Block,
  Box,
  Flex,
  Icon,
  Paragraph,
  SegmentedControl,
  Strong,
} from '@allxsmith/bestax-bulma';
import { Timetable, type TimetableItem } from '../blocks/timetable';
import {
  DAYS,
  EVERY_DAY,
  KIDS,
  SUBJECT,
  TIMES,
  TODAY,
  clock,
  span,
  lessonsOf,
  type DayId,
  type Lesson,
} from '../data/seed';
import { say } from '../dates';
import { PageHeader } from '../composites/PageHeader';
import { ChildSwitch, SoftTag } from '../composites/Parts';
import { useKid } from '../composites/usePortal';
import { useNarrow } from '../composites/useNarrow';

type Item = TimetableItem & { lesson: Lesson };

function LessonCard({ lesson }: { lesson: Lesson }) {
  const subject = lesson.subject && SUBJECT[lesson.subject];
  const words = subject
    ? ({ textColor: subject.tone, colorShade: 'bold' } as const)
    : {};
  return (
    <Box
      hasShadow={false}
      p="2"
      mb="0"
      bgColor={subject?.tone ?? 'scheme-main-bis'}
      backgroundColorShade={subject && 'soft'}
    >
      <Strong textSize="7" {...words}>
        <Icon
          name={lesson.icon ?? subject?.icon ?? 'sun'}
          size="small"
          {...words}
        />{' '}
        {lesson.title}
      </Strong>
      <Paragraph textSize="7" {...words}>
        {span(lesson.at, lesson.until)}
        {lesson.where && `, ${lesson.where}`}
      </Paragraph>
    </Box>
  );
}

export function Week() {
  const [kid, setKid] = useKid();
  const narrow = useNarrow();
  const [day, setDay] = useState<DayId>('wed');
  const child = KIDS[kid];
  const items: Item[] = lessonsOf(kid).map(lesson => {
    const from = TIMES.indexOf(lesson.at);
    // Friday's lunch starts between two of the other days' times, so an
    // hour that runs past it takes both rows.
    const end = TIMES.findIndex((time, k) => k > from && time === lesson.until);
    return {
      id: `${lesson.day}-${lesson.at}`,
      column: lesson.day,
      row: lesson.at,
      rowSpan: end > from + 1 ? end - from : undefined,
      lesson,
    };
  });
  return (
    <>
      <PageHeader
        title="Timetable"
        description={`${child.name}’s week in ${child.grade.toLowerCase()}, with ${child.teacher} in ${child.room}. School runs 8:20 AM to 2:50 PM, and to 1:20 PM on Wednesdays.`}
        actions={<ChildSwitch kid={kid} onChange={setKid} />}
      />
      <Flex flexWrap="wrap" gap="1" mb="4">
        {Object.entries(SUBJECT).map(([name, { tone, icon }]) => (
          <SoftTag key={name} tone={tone} icon={icon}>
            {name}
          </SoftTag>
        ))}
      </Flex>
      {narrow && (
        <Block>
          <SegmentedControl
            aria-label="Day"
            value={day}
            onChange={value => setDay(value as DayId)}
          >
            {DAYS.map(({ id, date }) => (
              <SegmentedControl.Segment key={id} value={id}>
                {say(date, { weekday: 'short' })}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        </Block>
      )}
      <Box p={narrow ? '4' : '3'}>
        <Timetable
          label={`${child.name}’s week, December 14 to 18`}
          columns={DAYS.map(d => ({
            id: d.id,
            label: say(d.date, { weekday: 'short', day: 'numeric' }),
            note: d.out ? `Out at ${clock(d.out)}` : 'Out at 2:50 PM',
            current: d.date === TODAY,
          }))}
          rows={TIMES.map(time => ({ id: time, label: clock(time) }))}
          items={items}
          spans={EVERY_DAY.map(slot => ({
            row: slot.at,
            icon: slot.icon,
            label: slot.title,
          }))}
          renderItem={({ lesson }) => <LessonCard lesson={lesson} />}
          phoneColumn={day}
          hideColumnInList
          listUpTo="mobile"
          listHeading="h2"
          ruled
        />
      </Box>
      <Paragraph textSize="7">
        <Icon name="clock" size="small" /> Friday, December 18, is the last day
        before winter break: lunch is at 11:15 AM and school is out at 12:20 PM.
      </Paragraph>
    </>
  );
}
