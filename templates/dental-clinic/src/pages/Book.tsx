import { useLocation, useNavigate } from 'react-router';
import { Button, Flex, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import { BookingForm, type Booking } from '../blocks/booking-form';
import { AskUs } from '../blocks/faq';
import { Band } from '../blocks/marketing-kit';
import { PageHeader } from '../composites/PageHeader';
import { PAYMENT_OPTIONS, PRACTICE, PROVIDERS, REASONS } from '../content';
import { isClosed, openTimes } from '../schedule';

/** What another page can hand the form: a reason, a dentist, a day and time. */
export interface BookingStart {
  reason?: string;
  provider?: string;
  day?: Date;
  time?: string;
}

export function Book() {
  const navigate = useNavigate();
  const initial = (useLocation().state as { start?: BookingStart } | null)
    ?.start;
  // Today and the last day a visit can be booked, read on each visit to the
  // page, so a tab left open past midnight doesn't offer yesterday.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastDay = new Date(today);
  lastDay.setDate(today.getDate() + 60);
  // A real site would send the booking to its server here; the template
  // shows the confirmation with the booking it was handed.
  const request = (booking: Booking) =>
    navigate('/book/confirmed', { state: { booking } });
  return (
    <>
      <PageHeader
        icon="calendar-check"
        crumb="Book a visit"
        title="Book a visit"
        text={`Pick a time that suits you, and we text to confirm within one business hour. Prefer to talk? Call ${PRACTICE.phone}.`}
      />
      <Band>
        <BookingForm
          reasons={REASONS}
          providers={PROVIDERS}
          providerIcon="user-doctor"
          openTimes={openTimes}
          isClosed={isClosed}
          first={today}
          last={lastDay}
          payment={PAYMENT_OPTIONS}
          place={{ name: PRACTICE.street, detail: 'Free parking behind' }}
          price={(_, isNew) => (
            <Flex justifyContent="space-between" alignItems="baseline">
              <span>
                {isNew ? 'New patient visit' : 'Covered by most plans'}
              </span>
              <Strong textSize="4">{isNew ? '$99' : 'From $120'}</Strong>
            </Flex>
          )}
          note="Free to change or cancel up to a day before."
          aside={
            <AskUs icon="truck-medical" title="In pain right now?">
              <Paragraph>Call before noon and we see you today.</Paragraph>
              <Button
                as="a"
                href={PRACTICE.phoneHref}
                color="primary"
                size="small"
                mt="3"
              >
                <Icon name="phone" />
                <span>Call {PRACTICE.phone}</span>
              </Button>
            </AskUs>
          }
          initial={initial}
          onSubmit={request}
        />
      </Band>
    </>
  );
}
