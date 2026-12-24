import { useState } from 'react';
import {
  Buttons,
  Flex,
  IconButton,
  SegmentedControl,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { DAYS, dayNumber, longDay, monthName, weekday } from '../data/dates';

/** The days of the week, seven at a time, each with what is open on it. */
export function DayPicker({
  day,
  onPick,
  openOn,
}: {
  day: string;
  onPick: (day: string) => void;
  /** How many times are open on a day, or null when the salon is closed. */
  openOn: (day: string) => number | null;
}) {
  const [week, setWeek] = useState(Math.floor(DAYS.indexOf(day) / 7));
  const days = DAYS.slice(week * 7, week * 7 + 7);
  const months = [...new Set(days.map(monthName))].join(' and ');
  return (
    <>
      <Flex justifyContent="space-between" alignItems="center" mb="3">
        <Title as="h2" textSize="5" mb="0" aria-live="polite">
          {months}
        </Title>
        <Buttons mb="0">
          <IconButton
            icon="chevron-left"
            size="small"
            aria-label="Earlier days"
            disabled={week === 0}
            onClick={() => setWeek(week - 1)}
          />
          <IconButton
            icon="chevron-right"
            size="small"
            aria-label="Later days"
            disabled={(week + 1) * 7 >= DAYS.length}
            onClick={() => setWeek(week + 1)}
          />
        </Buttons>
      </Flex>
      <SegmentedControl
        aria-label="Day"
        color="primary"
        hasAddons={false}
        className="salon-days"
        value={days.includes(day) ? day : null}
        onChange={onPick}
      >
        {days.map(each => {
          const open = openOn(each);
          const words =
            open === null ? 'Closed' : open === 0 ? 'Full' : `${open} open`;
          return (
            <SegmentedControl.Segment
              key={each}
              value={each}
              isDisabled={!open}
              className="salon-days-day"
              aria-label={`${longDay(each)}, ${words}`}
            >
              <span>
                <Span display="block" textSize="7">
                  {weekday(each)}
                </Span>
                <Span display="block" textSize="5" textWeight="semibold">
                  {dayNumber(each)}
                </Span>
                <Span display="block" textSize="7">
                  {words}
                </Span>
              </span>
            </SegmentedControl.Segment>
          );
        })}
      </SegmentedControl>
    </>
  );
}
