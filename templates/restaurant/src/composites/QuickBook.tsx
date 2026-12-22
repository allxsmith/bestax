import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Flex,
  Grid,
  Cell,
  Icon,
  IconText,
  Paragraph,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { formatTime } from '../blocks/booking-form';
import { isClosed, openTimes } from '../schedule';
import { PLACE } from '../content';

/** The next `count` days the restaurant is open, today first when it is. */
function openDays(count: number) {
  const days: Date[] = [];
  const day = new Date();
  day.setHours(0, 0, 0, 0);
  while (days.length < count) {
    if (!isClosed(day) && freeTimes(day).length) days.push(new Date(day));
    day.setDate(day.getDate() + 1);
  }
  return days;
}

const freeTimes = (day: Date) =>
  openTimes(day)
    .flatMap(group => group.times)
    .filter(slot => !slot.taken)
    .map(slot => slot.time);

/**
 * "Sun, Dec 20": short enough for the day select to show whole on a phone,
 * and in the narrow column the form takes on a laptop.
 */
const shortDay = (day: Date) =>
  day.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

/** The free time nearest half past seven, the evening's busiest. */
const bestTime = (times: string[]) =>
  times.find(time => time >= '19:30') ?? times[times.length - 1] ?? '';

/**
 * A Box of three Selects, the party, the day and the time, that opens the
 * reservation form with them picked, and the evening's facts under it.
 */
export function QuickBook() {
  const navigate = useNavigate();
  const days = useMemo(() => openDays(7), []);
  const [party, setParty] = useState(2);
  const [dayIndex, setDayIndex] = useState(0);
  const day = days[dayIndex];
  const times = useMemo(() => (day ? freeTimes(day) : []), [day]);
  const [time, setTime] = useState(() => bestTime(times));

  return (
    <>
      <Box p="5">
        <Flex
          justifyContent="space-between"
          alignItems="baseline"
          flexWrap="wrap"
          gap="2"
          mb="4"
        >
          <Title
            as="h2"
            id="find-a-table"
            textSize="4"
            textWeight="semibold"
            mb="0"
          >
            Find a table
          </Title>
          <Paragraph textColor="grey">
            Tables open 30 days ahead. Seven or more? See private dining.
          </Paragraph>
        </Flex>
        <form
          onSubmit={event => {
            event.preventDefault();
            navigate('/reserve', { state: { start: { party, day, time } } });
          }}
        >
          <Columns isDesktop gap="4">
            <Column>
              <Select
                label="Guests"
                iconLeftName="user-group"
                isExpanded
                isFullwidth
                value={String(party)}
                onChange={event => setParty(Number(event.target.value))}
              >
                {[1, 2, 3, 4, 5, 6, 7].map(n => (
                  <option key={n} value={n}>
                    {n === 7
                      ? '7 or more'
                      : n === 1
                        ? '1 guest'
                        : `${n} guests`}
                  </option>
                ))}
              </Select>
            </Column>
            <Column>
              <Select
                label="Day"
                iconLeftName="calendar-day"
                isExpanded
                isFullwidth
                value={String(dayIndex)}
                onChange={event => {
                  const next = Number(event.target.value);
                  setDayIndex(next);
                  setTime(bestTime(freeTimes(days[next])));
                }}
              >
                {days.map((d, i) => (
                  <option key={d.toDateString()} value={i}>
                    {shortDay(d)}
                  </option>
                ))}
              </Select>
            </Column>
            <Column>
              <Select
                label="Time"
                iconLeftName="clock"
                isExpanded
                isFullwidth
                value={time}
                onChange={event => setTime(event.target.value)}
              >
                {times.map(t => (
                  <option key={t} value={t}>
                    {formatTime(t)}
                  </option>
                ))}
              </Select>
            </Column>
            <Column isNarrow display="flex" alignItems="flex-end">
              <Button type="submit" color="primary" isFullwidth>
                <Icon name="magnifying-glass" />
                <span>Find a table</span>
              </Button>
            </Column>
          </Columns>
        </form>
      </Box>
      <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={4} mt="5">
        {[
          ['clock', 'Dinner from 5 PM, Tuesday to Sunday'],
          ['location-dot', `${PLACE.street}, on the harbor`],
          ['martini-glass-citrus', 'Walk-ins welcome at the bar'],
        ].map(([icon, text]) => (
          <Cell key={text}>
            <IconText
              iconProps={{
                name: icon,
                textColor: 'primary',
                colorShade: 'on-scheme',
              }}
              display="inline-flex"
              flexWrap="nowrap"
            >
              {text}
            </IconText>
          </Cell>
        ))}
      </Grid>
    </>
  );
}
