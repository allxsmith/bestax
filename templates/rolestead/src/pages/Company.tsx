import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Section,
  Span,
  Stack,
  Strong,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { ResultsEmpty } from '../blocks/results-bar';
import { CitySkyline } from '../scenes/city-skyline';
import { CompanyLogo, Tile } from '../composites/CompanyLogo';
import { Facts } from '../composites/Facts';
import { JobCard } from '../composites/JobCard';
import { PlaceCard } from '../composites/PlaceCard';
import { companyById, jobsAt } from '../data/jobs';

const TABS = ['About', 'Jobs', 'Benefits'] as const;

/** One company: who they are, how they have grown, and the jobs they have open. */
export function CompanyPage() {
  const { id = '' } = useParams();
  const company = companyById(id);
  const [tab, setTab] = useState(0);
  const [following, setFollowing] = useState(false);
  if (!company) {
    return (
      <Section>
        <Container>
          <ResultsEmpty
            icon="building"
            title="That company is not on the board"
            description="The companies page lists everyone who is hiring."
          >
            <Button as={Link} to="/companies" color="primary">
              See companies
            </Button>
          </ResultsEmpty>
        </Container>
      </Section>
    );
  }
  const jobs = jobsAt(company.id);
  const now = company.headcount[company.headcount.length - 1];
  const jobList = (
    <Stack gap="1.5">
      {jobs.map(job => (
        <JobCard key={job.id} job={job} compact />
      ))}
    </Stack>
  );
  const benefits = (
    <Grid minCol={11}>
      {company.benefits.map(([icon, title, text]) => (
        <Cell key={title}>
          <Box mb="0" fullHeight className="is-outlined">
            <Flex gap="1.5">
              <Tile name={icon} />
              <Paragraph>
                <Strong display="block">{title}</Strong>
                <Span textSize="7" textColor="grey">
                  {text}
                </Span>
              </Paragraph>
            </Flex>
          </Box>
        </Cell>
      ))}
    </Grid>
  );
  return (
    <>
      <Box
        p="0"
        mb="0"
        radius="radiusless"
        overflow="clipped"
        shadow="shadowless"
      >
        <CitySkyline
          fit="cover"
          still
          seed={company.founded}
          label=""
          style={{ height: '11rem' }}
        />
      </Box>
      <Section pt="5">
        <Container>
          <Flex alignItems="flex-end" flexWrap="wrap" gap="2" mb="5">
            <CompanyLogo company={company} />
            <Flex flexDirection="column" flexGrow="1">
              <Title as="h1" textSize="2" mb="1">
                {company.name}
              </Title>
              <Paragraph textSize="5">{company.line}</Paragraph>
            </Flex>
            <Flex gap="1">
              <Button onClick={() => setFollowing(on => !on)}>
                <Icon name="bell" variant={following ? 'solid' : 'regular'} />
                <span>{following ? 'Following' : 'Follow'}</span>
              </Button>
              <Button color="primary" onClick={() => setTab(1)}>
                <span>
                  {jobs.length} open {jobs.length === 1 ? 'job' : 'jobs'}
                </span>
                <Icon name="arrow-down" />
              </Button>
            </Flex>
          </Flex>
          <Columns gap="6">
            <Column>
              <Tabs value={tab} onChange={setTab}>
                <Tabs.List aria-label={`About ${company.name}`}>
                  {TABS.map((name, index) => (
                    <Tabs.Tab key={name} index={index}>
                      {name === 'Jobs' ? `Jobs ${String(jobs.length)}` : name}
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
                <Tabs.Content>
                  <Tabs.Content.Item index={0}>
                    {tab === 0 && (
                      <Stack gap="3">
                        <section aria-labelledby="about-company">
                          <Title as="h2" id="about-company" textSize="5">
                            About {company.name}
                          </Title>
                          <Paragraph>{company.about}</Paragraph>
                        </section>
                        <Grid isFixed fixedCols={3}>
                          {[
                            [String(company.people), 'people'],
                            [String(company.founded), 'founded'],
                            [company.promoted, 'promoted from within'],
                          ].map(([value, label]) => (
                            <Cell key={label}>
                              <Box
                                mb="0"
                                px="2"
                                textAlign="centered"
                                fullHeight
                                className="is-outlined"
                              >
                                <Strong display="block" textSize="3">
                                  {value}
                                </Strong>
                                <Span textSize="7" textColor="grey">
                                  {label}
                                </Span>
                              </Box>
                            </Cell>
                          ))}
                        </Grid>
                        <ChartPanel
                          title="People at the company"
                          icon="users"
                          level="h2"
                          figure={now.people.toLocaleString('en-US')}
                          figureLabel={`people at the end of ${now.year}`}
                        >
                          <AreaChart
                            label={`How many people worked at ${company.name} at the end of each year`}
                            data={company.headcount}
                            dataKey="year"
                            series={[
                              {
                                name: 'people',
                                label: 'People',
                                color: 'primary',
                              },
                            ]}
                            hasGradient
                            height={220}
                          />
                          <ChartNote>
                            Headcount at the end of each year, as the company
                            gave it. Invented figures, as the company is.
                          </ChartNote>
                        </ChartPanel>
                        <section aria-labelledby="open-jobs">
                          <Title as="h2" id="open-jobs" textSize="5">
                            Open jobs
                          </Title>
                          {jobList}
                        </section>
                      </Stack>
                    )}
                  </Tabs.Content.Item>
                  <Tabs.Content.Item index={1}>
                    {tab === 1 && jobList}
                  </Tabs.Content.Item>
                  <Tabs.Content.Item index={2}>
                    {tab === 2 && benefits}
                  </Tabs.Content.Item>
                </Tabs.Content>
              </Tabs>
            </Column>
            <Column size="one-third">
              <Stack gap="2.5">
                <Box mb="0">
                  <Facts
                    items={[
                      ['Industry', company.industry, 'industry'],
                      ['Size', company.size, 'users'],
                      ['Founded', String(company.founded), 'flag'],
                      ['Main office', company.town, 'location-dot'],
                    ]}
                  />
                </Box>
                <PlaceCard company={company} />
              </Stack>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
