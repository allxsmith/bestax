import { useState } from 'react';
import { Link, useNavigationType, useParams } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Strong,
} from '@allxsmith/bestax-bulma';
import {
  downloadCalendarFile,
  formatDay,
  formatTime,
} from '../blocks/booking-form';
import { SentCard } from '../blocks/inquiry-form';
import { TourSummary } from '../composites/TourSummary';
import { agentById, firstName } from '../data/agents';
import { homeById } from '../data/homes';
import {
  TOUR_MINUTES,
  dayOf,
  isClosed,
  isoDay,
  openTimes,
} from '../data/times';
import { tour, useValue, type TourBooking } from '../stores';
import { NoHome } from './NotFound';

/** A tour to show when this page is opened on its own: the next free time from tomorrow. */
function sample(home: string): TourBooking {
  const day = new Date();
  let time: string | undefined;
  while (!time) {
    day.setDate(day.getDate() + 1);
    if (isClosed(day)) continue;
    time = openTimes(day)
      .flatMap(group => group.times)
      .find(slot => !slot.taken)?.time;
  }
  return {
    id: 'sample',
    home,
    day: isoDay(day),
    time,
    how: 'In person',
    email: 'sam.rivera@example.com',
  };
}

/** What takes the form's place once a tour is booked. */
export function Toured() {
  const { id = '' } = useParams();
  const home = homeById(id);
  const held = useValue(tour);
  const [stand] = useState(() => sample(id));
  // The card takes focus when sending the form brought the visitor here, not
  // when they open or reload the page.
  const arrived = useNavigationType() !== 'POP';
  if (!home) return <NoHome />;
  const booked = held?.home === home.id ? held : stand;
  const agent = agentById(home.agent)?.name ?? 'An agent';
  const day = dayOf(booked.day);
  const inPerson = booked.how === 'In person';
  return (
    <Section>
      <Container>
        <Columns isDesktop gap="6">
          <Column>
            <SentCard
              takesFocus={arrived}
              title="Your tour is booked"
              next={[
                {
                  icon: 'envelope-open-text',
                  title: 'Check your email',
                  text: 'It has the details and the way to cancel.',
                },
                {
                  icon: 'comment-sms',
                  title: `${firstName(agent)} texts you the day before`,
                  text: 'To check the time still suits you.',
                },
                {
                  icon: inPerson ? 'door-open' : 'video',
                  title: inPerson
                    ? 'Meet at the front door'
                    : 'Open the link in your email',
                  text: `The tour takes about ${String(TOUR_MINUTES)} minutes. Bring your questions.`,
                },
              ]}
              actions={
                <>
                  <Button
                    color="primary"
                    onClick={() =>
                      downloadCalendarFile(
                        {
                          id: booked.id,
                          day,
                          time: booked.time,
                          reason: { minutes: TOUR_MINUTES },
                        },
                        {
                          title: `Tour of ${home.street}`,
                          location: inPerson
                            ? `${home.street}, ${home.hood}, Sablewater`
                            : 'Video call',
                          uid: `${booked.id}@gableway.example`,
                          fileName: 'tour.ics',
                        }
                      )
                    }
                  >
                    <Icon name="calendar-plus" />
                    <span>Add to calendar</span>
                  </Button>
                  <Button as={Link} to={`/homes/${home.id}`}>
                    <Icon name="arrow-left" />
                    <span>Back to the home</span>
                  </Button>
                </>
              }
            >
              {formatDay(day)} at <Strong>{formatTime(booked.time)}</Strong>,
              with {agent}. A real site would send the details to{' '}
              <Strong>{booked.email}</Strong>. This is a demo, so nothing was
              sent.
            </SentCard>
          </Column>
          <Column size="one-third">
            <TourSummary
              home={home}
              day={formatDay(day)}
              time={formatTime(booked.time)}
              how={booked.how}
              agent={agent}
            />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
