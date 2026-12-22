import { Link } from 'react-router';
import { Button, Buttons, Icon } from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band } from '../blocks/marketing-kit';
import { TeamGrid } from '../blocks/team-grid';
import { PageIntro } from '../composites/PageIntro';
import { COACHES } from '../content';
import { coachPerson } from '../people';

export function Coaches() {
  return (
    <>
      <PageIntro
        icon="user-group"
        crumb="Coaches"
        title="Coaches"
        text="Six full-time coaches, no rotating cast. They write the classes, learn your name and notice when you’re missing."
      />
      <Band tone="muted">
        <TeamGrid
          layout="full"
          nameAs="h2"
          people={COACHES.map(coach =>
            coachPerson(
              coach,
              <Buttons>
                <Button
                  as={Link}
                  to={`/timetable?coach=${coach.id}`}
                  size="small"
                  color="primary"
                  isOutlined
                >
                  <Icon name="calendar-week" />
                  <span>{coach.short}’s classes</span>
                </Button>
                <Button
                  as={Link}
                  to={`/visit?about=one-to-one&coach=${coach.id}#message`}
                  size="small"
                  aria-label={`Ask for a one-to-one with ${coach.short}`}
                >
                  <Icon name="user-clock" />
                  <span>One-to-one</span>
                </Button>
              </Buttons>
            )
          )}
        />
      </Band>
      <Band>
        <CallToAction
          tone="deep"
          icon="user-clock"
          title="One-to-one coaching"
          text="An hour with any coach for $60, or four for $220. Bring a goal; leave with a plan."
          actions={
            <Button
              as={Link}
              to="/visit?about=one-to-one#message"
              color="white"
              size="medium"
            >
              <Icon name="calendar-plus" />
              <span>Ask for a session</span>
            </Button>
          }
        />
      </Band>
    </>
  );
}
