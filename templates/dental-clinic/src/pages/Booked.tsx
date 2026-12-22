import { Link, useLocation } from 'react-router';
import {
  Button,
  Buttons,
  Card,
  Column,
  Columns,
  DescriptionList,
  EmptyState,
  Icon,
  IconText,
  ListItem,
  Paragraph,
  SubTitle,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import {
  downloadCalendarFile,
  formatDay,
  type Booking,
} from '../blocks/booking-form';
import { Band } from '../blocks/marketing-kit';
import { PRACTICE } from '../content';
import { clockTime } from '../schedule';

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

const BRING = [
  'Your insurance card, if you have one',
  'A list of any medicines you take',
  'Ten minutes, to fill in a short health form when you arrive',
];

export function Booked() {
  const booking = (useLocation().state as { booking?: Booking } | null)
    ?.booking;

  if (!booking) {
    return (
      <Band tone="muted">
        <Card>
          <Card.Content>
            <EmptyState
              icon={<Icon name="calendar-plus" />}
              titleAs="h1"
              title="No visit booked yet"
              description="Pick a reason and a time, and your booking shows here."
            >
              <Button as={Link} to="/book" color="primary">
                <Icon name="calendar-check" />
                <span>Book a visit</span>
              </Button>
            </EmptyState>
          </Card.Content>
        </Card>
      </Band>
    );
  }

  const { reason, provider, day, time, details } = booking;
  const reference = `CL-${booking.id.slice(0, 6).toUpperCase()}`;
  return (
    <Band tone="muted">
      <Columns isCentered>
        <Column sizeTablet="10" sizeDesktop="7">
          <Card>
            <Card.Content textAlign="centered">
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
              <Title as="h1" textSize="3" textWeight="bold" mt="4">
                You're booked in, {details.firstName}
              </Title>
              <SubTitle as="p" textSize="5">
                We sent the details to {details.email}
                {details.reminder
                  ? ', and we text a reminder the day before.'
                  : '.'}
              </SubTitle>
              <DescriptionList
                hasDividers
                orientationMobile="vertical"
                textAlign="left"
                mt="5"
              >
                <DescriptionList.Item
                  label={<Label icon="calendar-day">When</Label>}
                  value={`${formatDay(day)} at ${clockTime(time)}`}
                />
                <DescriptionList.Item
                  label={<Label icon="tooth">Visit</Label>}
                  value={`${reason.title}, about ${reason.minutes} minutes`}
                />
                <DescriptionList.Item
                  label={<Label icon="user-doctor">With</Label>}
                  value={provider?.name ?? 'Whoever is free first'}
                />
                <DescriptionList.Item
                  label={<Label icon="location-dot">Where</Label>}
                  value={PRACTICE.address}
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
                    downloadCalendarFile(booking, {
                      title: `${reason.title} at ${PRACTICE.name}`,
                      location: PRACTICE.address,
                      uid: `${booking.id}@copperleafdental.example`,
                      fileName: 'copperleaf-visit.ics',
                    })
                  }
                >
                  <Icon name="calendar-plus" />
                  <span>Add to my calendar</span>
                </Button>
                <Button as={Link} to="/">
                  <Icon name="house" />
                  <span>Back to the home page</span>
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
                  What to bring
                </IconText>
              </Title>
              <UnorderedList>
                {BRING.map(item => (
                  <ListItem key={item} mb="2">
                    <IconText
                      iconProps={{
                        name: 'check',
                        textColor: 'primary',
                        colorShade: 'on-scheme',
                      }}
                      display="inline-flex"
                      flexWrap="nowrap"
                    >
                      {item}
                    </IconText>
                  </ListItem>
                ))}
              </UnorderedList>
              <Paragraph mt="4">
                Need to change it? Call{' '}
                <a href={PRACTICE.phoneHref}>{PRACTICE.phone}</a>.
              </Paragraph>
            </Card.Content>
          </Card>
        </Column>
      </Columns>
    </Band>
  );
}
