import { Link, useLocation } from 'react-router';
import {
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  DescriptionList,
  EmptyState,
  Flex,
  Icon,
  IconText,
  Span,
  Strong,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  downloadCalendarFile,
  formatDay,
  formatTime,
} from '../blocks/booking-form';
import { Band, IconTile } from '../blocks/marketing-kit';
import type { Reservation } from '../blocks/reservation-form';
import { EmberBand } from '../composites/EmberBand';
import { PageIntro } from '../composites/PageIntro';
import { OCCASIONS, PLACE } from '../content';

/** A description's label with its icon. */
function Label({ icon, children }: { icon: string; children: string }) {
  return (
    <IconText
      iconProps={{ name: icon, textColor: 'grey' }}
      display="inline-flex"
      flexWrap="nowrap"
    >
      {children}
    </IconText>
  );
}

const weekday = (day: Date) =>
  day.toLocaleDateString('en-US', { weekday: 'long' });

export function Reserved() {
  const reservation = (
    useLocation().state as { reservation?: Reservation } | null
  )?.reservation;

  if (!reservation) {
    return (
      <>
        <EmberBand>
          <PageIntro
            icon="calendar-check"
            crumb="Booked"
            title="No table booked yet"
            text="Pick a day, a time and a seat, and your booking shows here."
          />
        </EmberBand>
        <Band tone="muted">
          <Card>
            <Card.Content>
              <EmptyState
                icon={<Icon name="calendar-plus" />}
                title="Nothing to show yet"
                description="This page shows a table once it's booked."
              >
                <Button as={Link} to="/reserve" color="primary">
                  <Icon name="calendar-check" />
                  <span>Book a table</span>
                </Button>
              </EmptyState>
            </Card.Content>
          </Card>
        </Band>
      </>
    );
  }

  const { party, day, time, seat, occasion, details } = reservation;
  const reference = `EW-${reservation.id.slice(0, 6).toUpperCase()}`;
  const special = occasion !== OCCASIONS[0];
  const goodToKnow = [
    [
      'clock',
      'We hold your table for 15 minutes',
      'Running late? Call and we keep it longer.',
    ],
    [
      'square-parking',
      'Free parking after 6 PM',
      'On Quayside Row, or $5 in the harbor lot.',
    ],
    ['shirt', 'No dress code', 'Come as you are.'],
    details.diets.length
      ? [
          'utensils',
          `${details.diets.join(', ')} noted`,
          'The kitchen knows before you arrive.',
        ]
      : [
          'champagne-glasses',
          special ? `${occasion}, noted` : 'Celebrating?',
          special ? "We'll have something ready." : 'Tell us when you arrive.',
        ],
  ];
  return (
    <>
      <EmberBand>
        <PageIntro
          icon="circle-check"
          crumb="Booked"
          title={`See you ${weekday(day)}, ${details.firstName}`}
          text={`Your table is booked. We sent the details to ${details.email}${details.reminder ? ', and we text a reminder the day before.' : '.'}`}
        />
      </EmberBand>
      <Band tone="muted">
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="8">
            <Card>
              <Card.Content textAlign="centered" p="6">
                <Icon
                  name="check"
                  size="large"
                  textSize="3"
                  radius="rounded"
                  bgColor="success"
                  backgroundColorShade="soft"
                  textColor="success"
                  colorShade="on-scheme"
                />
                <Title as="h2" textSize="3" textWeight="semibold" mt="4">
                  A table for {party}, {weekday(day)} at {formatTime(time)}
                </Title>
                <SubTitle as="p" textSize="5">
                  At the {seat.title.toLowerCase()}
                  {special ? `, for your ${occasion.toLowerCase()}.` : '.'}
                </SubTitle>
                <DescriptionList
                  hasDividers
                  orientationMobile="vertical"
                  textAlign="left"
                  mt="5"
                >
                  <DescriptionList.Item
                    label={<Label icon="calendar-day">When</Label>}
                    value={`${formatDay(day)} at ${formatTime(time)}`}
                  />
                  <DescriptionList.Item
                    label={<Label icon="user-group">Guests</Label>}
                    value={`${party}${details.diets.length ? `, ${details.diets.join(', ').toLowerCase()}` : ''}`}
                  />
                  <DescriptionList.Item
                    label={<Label icon={seat.icon}>Seats</Label>}
                    value={seat.title}
                  />
                  <DescriptionList.Item
                    label={<Label icon="location-dot">Where</Label>}
                    value={PLACE.address}
                  />
                  <DescriptionList.Item
                    label={<Label icon="hashtag">Reference</Label>}
                    value={reference}
                  />
                </DescriptionList>
                <Buttons isCentered mt="5">
                  <Button
                    color="primary"
                    onClick={() =>
                      downloadCalendarFile(
                        { ...reservation, reason: { minutes: 120 } },
                        {
                          title: `Dinner at ${PLACE.name}`,
                          location: PLACE.address,
                          uid: `${reservation.id}@emberwick.example`,
                          fileName: 'emberwick-table.ics',
                        }
                      )
                    }
                  >
                    <Icon name="calendar-plus" />
                    <span>Add to my calendar</span>
                  </Button>
                  <Button
                    as={Link}
                    to="/reserve"
                    state={{
                      start: {
                        party,
                        day,
                        time,
                        seat: seat.value,
                        occasion,
                        details,
                        id: reservation.id,
                      },
                    }}
                  >
                    <Icon name="pen" />
                    <span>Change the booking</span>
                  </Button>
                </Buttons>
              </Card.Content>
            </Card>
            <Card mt="5">
              <Card.Content>
                <Title as="h2" textSize="5" textWeight="semibold">
                  <IconText
                    iconProps={{
                      name: 'clipboard-list',
                      textColor: 'primary',
                      colorShade: 'on-scheme',
                    }}
                    display="inline-flex"
                    flexWrap="nowrap"
                  >
                    Good to know
                  </IconText>
                </Title>
                <Columns isMultiline gap="4">
                  {goodToKnow.map(([icon, title, text]) => (
                    <Column sizeTablet="half" key={title}>
                      <Flex gap="3">
                        <IconTile name={icon} />
                        <div>
                          <Strong display="block">{title}</Strong>
                          <Span>{text}</Span>
                        </div>
                      </Flex>
                    </Column>
                  ))}
                </Columns>
              </Card.Content>
            </Card>
          </Column>
        </Columns>
      </Band>
    </>
  );
}
