import { useState } from 'react';
import {
  Box,
  Button,
  Container,
  EmptyState,
  Icon,
  Paragraph,
  Section,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from './blocks/pale-tones';
import {
  ReservationForm,
  type Reservation,
  type TimeGroup,
} from './blocks/reservation-form';
import { formatDay, formatTime } from './blocks/booking-form';

const today = new Date();
today.setHours(0, 0, 0, 0);
const last = new Date(today);
last.setDate(today.getDate() + 30);

// An invented bistro: shut on Mondays, a table every half hour from five,
// some taken, every Saturday already full, and none today that has started.
const isClosed = (day: Date) => day.getDay() === 1;
function openTimes(day: Date): TimeGroup[] {
  const full = day.getDay() === 6;
  const now = new Date();
  const today = day.toDateString() === now.toDateString();
  const started = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes <= now.getHours() * 60 + now.getMinutes();
  };
  const times = (list: string[]) =>
    list.flatMap((time, i) =>
      today && started(time)
        ? []
        : [{ time, taken: full || (day.getDate() + i) % 4 === 0 }]
    );
  return [
    { label: 'Early', icon: 'sun', times: times(['17:00', '17:30', '18:00']) },
    {
      label: 'Dinner',
      icon: 'utensils',
      times: times(['18:30', '19:00', '19:30', '20:00']),
    },
    { label: 'Late', icon: 'moon', times: times(['20:30', '21:00']) },
  ].filter(group => group.times.length > 0);
}

// A day picked on another page, handed in as `?day=2026-12-19`, and a
// largest party other than the default, as `?max=10`, for the browser tests.
const query = new URLSearchParams(window.location.search);
const handed = query.get('day');
const max = Number(query.get('max')) || undefined;
const initial = handed ? { day: new Date(`${handed}T00:00`) } : undefined;

// The block on its own, booking a table at an invented bistro.
export default function App() {
  const [reserved, setReserved] = useState<Reservation | null>(null);
  return (
    <Section>
      <Container>
        {reserved && (
          <PaleNotice color="success" role="status">
            Reserved: a table for {reserved.party} on {formatDay(reserved.day)}{' '}
            at {formatTime(reserved.time)}, for {reserved.details.firstName}.
          </PaleNotice>
        )}
        <ReservationForm
          maxParty={max}
          openTimes={openTimes}
          isClosed={isClosed}
          first={today}
          last={last}
          seats={[
            {
              value: 'room',
              title: 'Dining room',
              text: 'Our main room',
              icon: 'utensils',
            },
            {
              value: 'window',
              title: 'By the window',
              text: 'Two seats facing the street',
              maxParty: 2,
              icon: 'store',
            },
            {
              value: 'garden',
              title: 'The garden',
              text: 'Open again in spring',
              icon: 'leaf',
              closed: 'Closed for winter',
            },
          ]}
          occasions={['Just dinner', 'Birthday', 'Anniversary']}
          diets={[
            { label: 'Vegetarian', icon: 'leaf' },
            { label: 'Gluten-free', icon: 'wheat-awn-circle-exclamation' },
          ]}
          bigParty={
            <Box
              shadow="shadowless"
              bgColor="primary"
              backgroundColorShade="soft"
            >
              <Paragraph>
                For seven or more, call us and we set a long table.
              </Paragraph>
            </Box>
          }
          place={{
            name: '14 Pelling Street',
            detail: 'Two doors from the bakery',
          }}
          policy="I agree to the booking policy"
          promise={
            <Paragraph>No deposit. Change or cancel until noon.</Paragraph>
          }
          note="We hold every table for 15 minutes."
          noTimes={(day, { pick }) => {
            const sunday = new Date(day);
            sunday.setDate(day.getDate() + 1);
            const free =
              sunday <= last
                ? openTimes(sunday)
                    .flatMap(group => group.times)
                    .find(slot => !slot.taken)?.time
                : undefined;
            return (
              <EmptyState
                size="small"
                icon={<Icon name="calendar-xmark" />}
                title="That day is fully booked"
                description="Join the waitlist and we text you if a table opens."
              >
                {free && (
                  <Button
                    type="button"
                    size="small"
                    onClick={() => pick(sunday, free)}
                  >
                    <Icon name="clock" />
                    <span>Sunday at {formatTime(free)}</span>
                  </Button>
                )}
                <Button type="button" color="primary" size="small">
                  <Icon name="bell" />
                  <span>Join the waitlist</span>
                </Button>
              </EmptyState>
            );
          }}
          initial={initial}
          onSubmit={setReserved}
        />
      </Container>
    </Section>
  );
}
