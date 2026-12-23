import { Link, useNavigationType } from 'react-router';
import {
  Button,
  Container,
  Icon,
  Section,
  Strong,
} from '@allxsmith/bestax-bulma';
import { SentCard } from '../blocks/inquiry-form';
import { dayFromNow } from '../composites/DayField';
import { posted, useList } from '../stores';

const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
  });

/** What takes the form's place once a job is posted. */
export function Posted() {
  const [job] = useList(posted);
  const title = job?.title ?? 'Glaze technician';
  const email = job?.email ?? 'hiring@brightkiln.example';
  const closing = day(job?.closing ?? dayFromNow(30));
  const featured = (job?.plan ?? 'Featured') !== 'Standard';
  // The card takes focus when sending the form brought the visitor here, not
  // when they open or reload the page.
  const arrived = useNavigationType() !== 'POP';
  return (
    <Section>
      <Container breakpoint="tablet" isMax>
        <SentCard
          takesFocus={arrived}
          title="Your job is live"
          next={[
            {
              icon: 'bell',
              title: featured ? 'It goes out in alerts' : 'It shows in search',
              text: featured
                ? 'People with a matching alert hear about it tonight.'
                : 'Anyone searching for work like it finds it from now.',
            },
            {
              icon: 'inbox',
              title: 'Applications arrive',
              text: `Each one comes to ${email} as it is sent.`,
            },
            {
              icon: 'clock',
              title: `It closes on ${closing}`,
              text: 'We remind you a week before, in case you want more time.',
            },
          ]}
          actions={
            <>
              <Button as={Link} to="/jobs" color="primary">
                <Icon name="magnifying-glass" />
                <span>See the board</span>
              </Button>
              <Button as={Link} to="/post">
                <Icon name="plus" />
                <span>Post another job</span>
              </Button>
            </>
          }
        >
          <Strong>{title}</Strong> is{' '}
          {featured ? 'at the top of search' : 'in search'} for the next 30
          days. We sent a receipt to {email}, which in this demo is in the page
          viewer's inbox. The board's own list is fixed, so the job is not added
          to it.
        </SentCard>
      </Container>
    </Section>
  );
}
