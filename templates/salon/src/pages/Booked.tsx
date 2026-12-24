import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  DescriptionList,
  EmptyState,
  Icon,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { saveToCalendar } from '../composites/calendar';
import { Band, Line } from '../composites/Parts';
import { longDay, relativeDay, span, time } from '../data/dates';
import { SALON, personOf, serviceOf } from '../data/salon';
import { canChange, clientOf, isReminded, useSalon } from '../data/store';

/** What a client sees once the visit is booked: the last one this browser made. */
export function Booked() {
  const salon = useSalon();
  const session = useSession();
  const visit = salon.visits.find(each => each.id === salon.last);
  const service = serviceOf(visit?.service);
  const client = clientOf(salon, visit?.client);
  if (!visit || !service || !client)
    return (
      <Band muted>
        <Box>
          <EmptyState
            icon="calendar-plus"
            titleAs="h1"
            title="Nothing booked here yet"
            description="Once you book a visit, its details show on this page."
          >
            <Button as={RouterLink} to="/book" color="primary">
              Book a visit
            </Button>
          </EmptyState>
        </Box>
      </Band>
    );
  const person = personOf(visit.who);
  const free = canChange(visit);
  const mine = session?.user.email.toLowerCase() === client.email.toLowerCase();
  return (
    <Band muted>
      <Columns isCentered>
        <Column sizeDesktop="8">
          <Box>
            <Icon
              name="check"
              size="large"
              textSize="4"
              bgColor="success"
              backgroundColorShade="soft"
              textColor="success"
              colorShade="on-scheme"
              radius="rounded"
              mb="4"
            />
            <Title as="h1" textSize="2" textSizeMobile="3" mb="2">
              See you {relativeDay(visit.day)},{' '}
              {(visit.as ?? client.name).split(' ')[0]}
            </Title>
            <Paragraph textSize="5" mb="5">
              {service.name} with {person.name} is booked.
            </Paragraph>
            <DescriptionList hasDividers orientationTablet="horizontal" mb="5">
              <DescriptionList.Item
                label="When"
                value={`${longDay(visit.day)}, ${span(visit.at, visit.slots)}`}
              />
              <DescriptionList.Item
                label="Where"
                value={`${SALON.street}, ${SALON.town}, over the bookshop`}
              />
              <DescriptionList.Item
                label="To pay"
                value={`$${service.price}, at the salon`}
              />
              <DescriptionList.Item
                label="Reminder"
                value={
                  !free
                    ? 'None, as it is less than two hours away'
                    : !isReminded(salon, visit)
                      ? 'None'
                      : `By email, at ${time(visit.at - 4)} that day`
                }
              />
            </DescriptionList>
            <Buttons>
              <Button color="primary" onClick={() => saveToCalendar(visit)}>
                <Icon name="calendar-plus" />
                <span>Add to calendar</span>
              </Button>
              {mine ? (
                <Button as={RouterLink} to="/my-visits">
                  See my visits
                </Button>
              ) : (
                // Signed in as someone else, that page wouldn't list it.
                !session && (
                  <Button as={RouterLink} to="/sign-in">
                    {free
                      ? 'Sign in to move or cancel it'
                      : 'Sign in to see it'}
                  </Button>
                )
              )}
            </Buttons>
            {session && !mine && (
              <Paragraph mb="4" style={{ overflowWrap: 'anywhere' }}>
                It's booked under another address than yours, so it isn't on
                your visits page. Call us to change it.
              </Paragraph>
            )}
            <Paragraph textSize="7" textColor="grey">
              This is a demo, so no email is sent. The visit is kept in this
              browser, and the front desk can see it there.
            </Paragraph>
          </Box>
          <Box>
            <Title as="h2" textSize="4" mb="4">
              Before you come
            </Title>
            <Line icon="clock">
              Come five minutes early. The kettle is on, and there's a coat rack
              by the elevator.
            </Line>
            <Line icon="square-parking">
              Park behind the building, free for two hours.
            </Line>
            <Line icon="phone">
              Running late? Call <a href={`tel:${SALON.tel}`}>{SALON.phone}</a>{' '}
              and we'll do what we can.
            </Line>
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}
