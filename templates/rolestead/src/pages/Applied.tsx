import { Link, useLocation, useNavigationType, useParams } from 'react-router';
import {
  Button,
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Stack,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { SentCard } from '../blocks/inquiry-form';
import { JobCard } from '../composites/JobCard';
import { JOBS, companyById, jobById } from '../data/jobs';

/** What takes the application's place once it is sent. */
export function Applied() {
  const { id = '' } = useParams();
  const user = useSession()?.user;
  // The address typed on the form, which can differ from the account's.
  const { state } = useLocation();
  const sentTo = (state as { sentTo?: string } | null)?.sentTo ?? user?.email;
  const job = jobById(id);
  const company = job && companyById(job.company);
  const name = company?.name ?? 'the employer';
  const more = JOBS.filter(
    other => other.id !== id && other.category === job?.category
  ).slice(0, 2);
  // The card takes focus when sending the form brought the visitor here, not
  // when they open or reload the page.
  const arrived = useNavigationType() !== 'POP';
  return (
    <Section>
      <Container breakpoint="desktop" isMax>
        <Columns gap="6">
          <Column>
            <SentCard
              takesFocus={arrived}
              title={`Application sent to ${name}`}
              next={[
                {
                  icon: 'eye',
                  title: `${name} reads it`,
                  text: 'You will see when they open it, in My applications.',
                },
                {
                  icon: 'comments',
                  title: 'They get in touch',
                  text: 'By email or phone, to set up a 30-minute intro call.',
                },
                {
                  icon: 'list-check',
                  title: 'You follow along',
                  text: 'Every step shows up in My applications as it happens.',
                },
              ]}
              actions={
                <>
                  <Button as={Link} to="/applications" color="primary">
                    <Icon name="list-check" />
                    <span>Go to My applications</span>
                  </Button>
                  <Button as={Link} to="/jobs">
                    <Icon name="magnifying-glass" />
                    <span>Keep looking</span>
                  </Button>
                </>
              }
            >
              We sent a copy to <Strong>{sentTo}</Strong>. {name} usually
              replies within 6 days. In this demo the copy is in the page
              viewer's inbox.
            </SentCard>
          </Column>
          {more.length > 0 && (
            <Column size="one-third">
              <Title as="h2" textSize="6">
                You might also like
              </Title>
              <Stack gap="1.5">
                {more.map(other => (
                  <JobCard key={other.id} job={other} compact />
                ))}
              </Stack>
            </Column>
          )}
        </Columns>
      </Container>
    </Section>
  );
}
