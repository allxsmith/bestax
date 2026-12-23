import { Cell, Flex, Grid, Icon, Span, Strong } from '@allxsmith/bestax-bulma';
import type { Tone } from '../types';
import { Label, Note, ScreenHead, TabBar } from './parts';

// March 2026, which starts on a Sunday, so its first week needs no gap.
const TODAY = 3;
const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);
const WATER = new Set([3, 5, 9, 12, 14, 19, 21, 26, 28]);
const FEED = new Set([7, 21]);

const NEXT: { day: string; what: string; tone: Tone }[] = [
  { day: 'Thu 5', what: 'Water Olive, Pip', tone: 'info' },
  { day: 'Sat 7', what: 'Feed Olive', tone: 'warning' },
];

const Dot = ({ tone }: { tone: Tone }) => (
  <Span className="rain-dot" bgColor={tone} radius="rounded" />
);

/** The month: which days to water and to feed, and what comes next. */
export function MonthScreen() {
  return (
    <>
      <ScreenHead
        title="March"
        end={
          <Flex gap="2">
            <Icon name="chevron-left" size="small" textColor="grey" />
            <Icon name="chevron-right" size="small" textColor="grey" />
          </Flex>
        }
      />
      <Grid
        isFixed
        fixedCols={7}
        gap={0}
        px="3"
        mb="3"
        textSize="7"
        textAlign="centered"
      >
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
          <Cell key={`${day}-${index}`}>
            <Span textColor="grey">{day}</Span>
          </Cell>
        ))}
        {DAYS.map(day => (
          <Cell key={day}>
            <Span
              className={day > TODAY ? 'rain-day rain-tinted' : 'rain-day'}
              radius="rounded"
              textWeight={day === TODAY ? 'semibold' : undefined}
              bgColor={day === TODAY ? 'primary' : undefined}
              textColor={
                day === TODAY ? 'primary' : day < TODAY ? 'grey' : undefined
              }
              colorShade={day === TODAY ? 'invert' : undefined}
            >
              {day}
            </Span>
            <Flex justifyContent="center" gap="0.5" className="rain-dots">
              {WATER.has(day) && <Dot tone="info" />}
              {FEED.has(day) && <Dot tone="warning" />}
            </Flex>
          </Cell>
        ))}
      </Grid>
      <Note tone="success" icon="seedling">
        <Strong>12-day streak.</Strong> Every plant cared for on time.
      </Note>
      <Label>Coming up</Label>
      {NEXT.map(({ day, what, tone }) => (
        <Flex
          key={day}
          className="rain-card"
          justifyContent="space-between"
          alignItems="center"
          mx="4"
          mb="2"
          px="3"
          py="2"
          textSize="7"
        >
          <span>
            <Strong>{day}</Strong> {what}
          </span>
          <Dot tone={tone} />
        </Flex>
      ))}
      <TabBar active="Calendar" />
    </>
  );
}
