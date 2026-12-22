import { Link, useLocation, useNavigate } from 'react-router';
import {
  Box,
  Button,
  Flex,
  Icon,
  IconText,
  Paragraph,
  Strong,
} from '@allxsmith/bestax-bulma';
import { AskUs } from '../blocks/faq';
import { Band } from '../blocks/marketing-kit';
import {
  ReservationForm,
  type Reservation,
  type ReservationFormProps,
} from '../blocks/reservation-form';
import { EmberBand } from '../composites/EmberBand';
import { FullDay } from '../composites/FullDay';
import { PageIntro } from '../composites/PageIntro';
import { DIETS, OCCASIONS, PLACE, SEATS } from '../content';
import { isClosed, openTimes } from '../schedule';

/**
 * What another page can hand the form: a party, a day and a time, or a
 * whole reservation being changed.
 */
export type ReservationStart = ReservationFormProps['initial'];

export function Reserve() {
  const navigate = useNavigate();
  const location = useLocation();
  const initial = (location.state as { start?: ReservationStart } | null)
    ?.start;
  // Today and the last day a table can be reserved, read on each visit, so a
  // tab left open past midnight doesn't offer yesterday.
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastDay = new Date(today);
  lastDay.setDate(today.getDate() + 30);
  // A real site would send the reservation to its server here; the template
  // shows the confirmation with the reservation it was handed.
  const reserve = (reservation: Reservation) =>
    navigate('/reserve/confirmed', { state: { reservation } });

  return (
    <>
      <EmberBand>
        <PageIntro
          icon="calendar-check"
          crumb="Book a table"
          title="Book a table"
          text="Tables open 30 days ahead, and we hold each one for 15 minutes. For seven or more, see private dining."
        />
      </EmberBand>
      <Band tone="muted">
        <ReservationForm
          // A pick handed in from another page starts the form again with it.
          key={location.key}
          openTimes={openTimes}
          isClosed={isClosed}
          first={today}
          last={lastDay}
          seats={SEATS}
          occasions={OCCASIONS}
          diets={DIETS}
          bigParty={
            <AskUs
              icon="people-group"
              title="Seven or more? Let's plan it together."
            >
              <Paragraph>
                Our events team sets long tables and set menus for bigger
                groups.
              </Paragraph>
              <Button
                as={Link}
                to="/private-dining"
                color="primary"
                size="small"
                mt="3"
              >
                <Icon name="champagne-glasses" />
                <span>Plan a private event</span>
              </Button>
            </AskUs>
          }
          place={{
            name: PLACE.street,
            detail: 'Free street parking after 6 PM',
          }}
          policy="I agree to the booking policy: we hold each table for 15 minutes, and ask a day's notice to cancel"
          promise={
            <Flex gap="2">
              <Icon
                name="circle-check"
                textColor="success"
                colorShade="on-scheme"
              />
              <div>
                <Strong display="block">No deposit needed</Strong>
                <span>Free to change or cancel until 24 hours before.</span>
              </div>
            </Flex>
          }
          note="We hold every table for 15 minutes."
          pickFirst="Open tables for that day show here. Fridays and Saturdays fill up first."
          noTimes={(day, { pick }) => (
            <FullDay day={day} last={lastDay} pick={pick} />
          )}
          belowCalendar={
            <Paragraph textSize="7" textColor="grey" mt="2">
              Closed Mondays, and December 24 to 26.
            </Paragraph>
          }
          aside={
            <>
              <AskUs icon="people-group" title="Seven or more?">
                <Paragraph>
                  Our events team plans long tables and set menus for bigger
                  groups.
                </Paragraph>
                <Button
                  as={Link}
                  to="/private-dining"
                  color="primary"
                  size="small"
                  mt="3"
                >
                  <Icon name="champagne-glasses" />
                  <span>Plan a private event</span>
                </Button>
              </AskUs>
              <Box shadow="shadowless" bgColor="scheme-main-ter">
                <IconText
                  iconProps={{
                    name: 'phone',
                    textColor: 'primary',
                    colorShade: 'on-scheme',
                  }}
                  display="inline-flex"
                  flexWrap="nowrap"
                  textWeight="semibold"
                >
                  Rather call?
                </IconText>
                <Paragraph mt="1">
                  We answer from 2 PM, Tuesday to Sunday.
                </Paragraph>
                <Button
                  as="a"
                  href={PLACE.phoneHref}
                  color="primary"
                  isLight
                  size="small"
                  mt="3"
                >
                  <Icon name="phone" />
                  <span>{PLACE.phone}</span>
                </Button>
              </Box>
            </>
          }
          initial={initial}
          onSubmit={reserve}
        />
      </Band>
    </>
  );
}
