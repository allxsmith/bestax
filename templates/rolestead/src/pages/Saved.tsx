import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  IconButton,
  IconText,
  Paragraph,
  Section,
  Select,
  Span,
  Stack,
  Strong,
  Switch,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { useSession } from '../blocks/auth-kit';
import { useSaved } from '../blocks/saved-items';
import { JobCard } from '../composites/JobCard';
import { PageHead } from '../composites/PageHead';
import { PlainLink } from '../composites/PlainLink';
import { SoftTag } from '../composites/SoftTag';
import { JOBS } from '../data/jobs';
import {
  alerts,
  applications,
  savedJobs,
  useList,
  type Alert,
  type Frequency,
} from '../stores';

function Heading({ children, count }: { children: string; count: number }) {
  return (
    <Title as="h2" textSize="5">
      {children}{' '}
      <Tag isRounded>
        {count}
        <Span visibility="sr-only"> in all</Span>
      </Tag>
    </Title>
  );
}

/** The jobs the visitor kept, and the searches they get alerts for. */
export function Saved() {
  const user = useSession()?.user;
  const saved = useSaved(savedJobs);
  const searches = useList(alerts);
  const sent = useList(applications);
  const jobs = JOBS.filter(job => saved.has(job.id));
  const change = (id: string, patch: Partial<Alert>) =>
    alerts.set(searches.map(a => (a.id === id ? { ...a, ...patch } : a)));
  // A job or an alert that is taken off goes with the button that did it.
  const things = jobs.length + searches.length;
  const hadRef = useRef(things);
  useEffect(() => {
    if (things < hadRef.current && document.activeElement === document.body) {
      document.getElementById('page')?.focus();
    }
    hadRef.current = things;
  }, [things]);
  return (
    <>
      <PageHead
        title="Saved"
        text="The jobs you kept, and the searches you get alerts for."
      />
      <Section>
        <Container>
          <Columns gap="6">
            <Column>
              <Heading count={jobs.length}>Saved jobs</Heading>
              {jobs.length === 0 ? (
                <Box mb="0">
                  <EmptyState
                    icon={<Icon name="bookmark" size="large" />}
                    title="No saved jobs yet"
                    titleAs="h3"
                    description="Tap the bookmark on any job to keep it here."
                  >
                    <Button as={Link} to="/jobs" color="primary">
                      <Icon name="magnifying-glass" />
                      <span>Find jobs</span>
                    </Button>
                  </EmptyState>
                </Box>
              ) : (
                <Stack gap="1.5">
                  {jobs.map(job => (
                    <JobCard
                      key={job.id}
                      job={job}
                      applied={sent.some(a => a.job === job.id)}
                    />
                  ))}
                </Stack>
              )}
            </Column>
            <Column size="one-third">
              <Heading count={searches.length}>Alerts</Heading>
              {searches.length === 0 ? (
                <Box mb="0">
                  <EmptyState
                    icon={<Icon name="bell" size="large" />}
                    title="No alerts yet"
                    titleAs="h3"
                    description="Save a search to hear about new jobs by email."
                  />
                </Box>
              ) : (
                <Stack gap="1.5">
                  {searches.map(alert => (
                    <Box key={alert.id} mb="0" className="is-outlined">
                      <Flex alignItems="flex-start" gap="1.5" mb="3">
                        <Paragraph flexGrow="1">
                          <Strong display="block">
                            <PlainLink to={alert.href}>{alert.name}</PlainLink>
                          </Strong>
                          <Span textSize="7" textColor="grey">
                            {alert.query}
                          </Span>
                        </Paragraph>
                        <Switch
                          isRounded
                          color="primary"
                          checked={alert.on}
                          aria-label={`Email alerts for ${alert.name}`}
                          onChange={event =>
                            change(alert.id, { on: event.target.checked })
                          }
                        />
                      </Flex>
                      <Flex alignItems="center" gap="1">
                        {alert.news > 0 ? (
                          <SoftTag tone="success">{alert.news} new</SoftTag>
                        ) : (
                          <Tag isRounded>Nothing new</Tag>
                        )}
                        <Flex ml="auto" alignItems="center" gap="0.5">
                          <Select
                            size="small"
                            aria-label={`How often to email ${alert.name}`}
                            value={alert.frequency}
                            onChange={event =>
                              change(alert.id, {
                                frequency: event.target.value as Frequency,
                              })
                            }
                          >
                            <option>Daily</option>
                            <option>Weekly</option>
                            <option>Never</option>
                          </Select>
                          <IconButton
                            icon={<Icon name="trash-can" />}
                            color="text"
                            size="small"
                            aria-label={`Delete ${alert.name}`}
                            onClick={() =>
                              alerts.set(
                                searches.filter(a => a.id !== alert.id)
                              )
                            }
                          />
                        </Flex>
                      </Flex>
                    </Box>
                  ))}
                  <IconText
                    iconProps={{ name: 'envelope' }}
                    textSize="7"
                    textColor="grey"
                  >
                    {user ? (
                      `Alerts go to ${user.email}`
                    ) : (
                      <span>
                        <Link to="/sign-in">Sign in</Link> to get alerts by
                        email
                      </span>
                    )}
                  </IconText>
                </Stack>
              )}
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
