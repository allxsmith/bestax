import { useState } from 'react';
import { Container, Section } from '@allxsmith/bestax-bulma';
import { PaleNotice } from './blocks/pale-tones';
import {
  BookingForm,
  formatDay,
  formatTime,
  type Booking,
  type TimeGroup,
} from './blocks/booking-form';

const today = new Date();
today.setHours(0, 0, 0, 0);
const last = new Date(today);
last.setDate(today.getDate() + 30);

// An invented salon: open every day but Sunday, a visit on each hour from
// nine, with every third one already taken, and none today that has started.
const isClosed = (day: Date) => day.getDay() === 0;
function openTimes(day: Date): TimeGroup[] {
  const now = new Date();
  const today = day.toDateString() === now.toDateString();
  const times = (hours: number[]) =>
    hours.flatMap((hour, i) =>
      today && hour <= now.getHours()
        ? []
        : [
            {
              time: `${String(hour).padStart(2, '0')}:00`,
              taken: (day.getDate() + i) % 3 === 0,
            },
          ]
    );
  return [
    { label: 'Morning', icon: 'sun', times: times([9, 10, 11]) },
    { label: 'Afternoon', icon: 'cloud-sun', times: times([13, 14, 15, 16]) },
  ].filter(group => group.times.length > 0);
}

// A visit picked on another page, handed in as `?start=2026-12-18T10:00`.
// The browser test hands in one that has passed or been taken.
const start = new URLSearchParams(window.location.search).get('start');
const initial = start
  ? { day: new Date(`${start.slice(0, 10)}T00:00`), time: start.slice(11) }
  : undefined;

// The block on its own, booking a haircut at an invented salon.
export default function App() {
  const [booked, setBooked] = useState<Booking | null>(null);
  return (
    <Section>
      <Container>
        {booked && (
          <PaleNotice color="success" role="status">
            Booked: {booked.reason.title} on {formatDay(booked.day)} at{' '}
            {formatTime(booked.time)}, for {booked.details.firstName}
            {booked.details.birthday && `, born ${booked.details.birthday}`}.
          </PaleNotice>
        )}
        <BookingForm
          reasons={[
            { value: 'cut', title: 'A haircut', minutes: 45, icon: 'scissors' },
            { value: 'color', title: 'Color', minutes: 120, icon: 'palette' },
            {
              value: 'trim',
              title: 'A quick trim',
              minutes: 20,
              icon: 'clock',
            },
            {
              value: 'other',
              title: 'Something else',
              minutes: 30,
              icon: 'clipboard-question',
            },
          ]}
          providers={[
            { value: 'jo', name: 'Jo Marsh', focus: 'Cuts and color' },
            { value: 'sam', name: 'Sam Ito', focus: 'Short hair' },
            // A name about as long as a clinic's longest, which the browser
            // test holds to fitting its field on a phone.
            { value: 'annika', name: 'Annika Bergstrom', focus: 'Curly hair' },
          ]}
          openTimes={openTimes}
          isClosed={isClosed}
          first={today}
          last={last}
          payment={['Card at the salon', 'Cash']}
          place={{ name: '9 Harbor Road', detail: 'Above the bakery' }}
          note="Free to change up to a day before."
          initial={initial}
          onSubmit={setBooked}
        />
      </Container>
    </Section>
  );
}
