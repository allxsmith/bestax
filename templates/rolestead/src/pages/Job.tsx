import { Link, useParams } from 'react-router';
import {
  Box,
  Breadcrumb,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  IconText,
  Paragraph,
  Section,
  Span,
  Stack,
  Strong,
  Tag,
  Tags,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { ResultsEmpty } from '../blocks/results-bar';
import { SaveToggle, useSaved } from '../blocks/saved-items';
import { CompanyLogo, Tile } from '../composites/CompanyLogo';
import { Facts } from '../composites/Facts';
import { JobCard } from '../composites/JobCard';
import { PlaceCard } from '../composites/PlaceCard';
import {
  JOBS,
  PLACE_ICON,
  companyById,
  jobById,
  jobsAt,
  payByLevel,
  payText,
  postedText,
  type Company,
  type Job,
} from '../data/jobs';
import { useSession } from '../blocks/auth-kit';
import { applications, savedJobs, useList } from '../stores';

const HIRING: [icon: string, title: string, text: string, when: string][] = [
  [
    'phone',
    'Intro call',
    '30 minutes with the person you would report to',
    'This week',
  ],
  [
    'images',
    'Work review',
    'Walk us through two things you are proud of',
    'Next week',
  ],
  ['people-group', 'Visit', 'Meet the team, with lunch', 'Week 3'],
  ['handshake', 'Offer', 'We decide within two days of your visit', 'Week 3'],
];

/** What a job's page says about the work, written from what the board knows of it. */
function describe(job: Job, company: Company) {
  if (job.id === 'senior-product-designer') {
    return {
      about: [
        'Brightkiln designs kitchenware that is fired in our own workshops on the Sablewater waterfront and sold in our shop and online. We are looking for a senior product designer to lead the design of our online shop and the tools our makers use to plan each firing.',
        'You will work with four makers, two engineers and our head of retail, and you will spend some of every week in the workshop.',
      ],
      doing: [
        'Lead the redesign of the online shop, from research to launch',
        'Design the planning tool our makers use to schedule kilns and glazes',
        'Run usability sessions with customers and makers every month',
        'Grow our small design system with the engineers',
      ],
      bring: [
        'Five or more years designing products people use every day',
        'A portfolio that shows how you got to a design, not only the result',
        'Comfort with prototyping in a design tool and a little HTML and CSS',
        'Curiosity about how things are made',
      ],
    };
  }
  const title = job.title.toLowerCase();
  return {
    about: [
      `${company.about} We are looking for a ${title} to join the team at ${company.office}.`,
      `The job is ${job.type.toLowerCase()}, ${job.place.toLowerCase()}, and pays ${payText(job)}.`,
    ],
    doing: [
      `Do the day-to-day work of a ${title}, with a team that has done it for years`,
      'Keep the people who rely on your work in the picture',
      'Leave things a little better than you found them each month',
    ],
    bring: [
      job.level === 'Entry level' || !job.level
        ? 'Willingness to learn: we teach the rest'
        : 'A few years doing this work, or something close to it',
      'Care about doing it properly',
      'The right to work in the US',
    ],
  };
}

function Ticks({ items }: { items: string[] }) {
  return (
    <Stack as="ul" gap="1">
      {items.map(item => (
        <li key={item}>
          <IconText
            display="flex"
            flexWrap="nowrap"
            iconProps={{ name: 'check', textColor: 'primary' }}
            alignItems="flex-start"
          >
            {item}
          </IconText>
        </li>
      ))}
    </Stack>
  );
}

/** One job: what it is, what it pays, who is hiring, and the way to apply. */
export function JobPage() {
  const { id = '' } = useParams();
  const job = jobById(id);
  const company = job && companyById(job.company);
  const saved = useSaved(savedJobs);
  const user = useSession()?.user;
  const sent = useList(applications);
  if (!job || !company) {
    return (
      <Section>
        <Container>
          <ResultsEmpty
            icon="briefcase"
            title="That job is not on the board"
            description="It may have closed. The search has everything that is open."
          >
            <Button as={Link} to="/jobs" color="primary">
              Find jobs
            </Button>
          </ResultsEmpty>
        </Container>
      </Section>
    );
  }
  const words = describe(job, company);
  const applied =
    Boolean(user) && sent.some(application => application.job === job.id);
  const others = jobsAt(company.id).filter(other => other.id !== job.id);
  const similar = JOBS.filter(
    other => other.category === job.category && other.id !== job.id
  ).slice(0, 3);
  const apply = applied ? (
    <Button as={Link} to="/applications" isFullwidth>
      <Icon name="list-check" />
      <span>See your application</span>
    </Button>
  ) : (
    <Button as={Link} to={`/jobs/${job.id}/apply`} color="primary" isFullwidth>
      <Icon name="paper-plane" />
      <span>Apply now</span>
    </Button>
  );
  const levels = payByLevel();
  return (
    <>
      <Section pt="5" pb="0">
        <Container>
          <Breadcrumb aria-label="Breadcrumb" size="small">
            <li>
              <Link to="/jobs">Jobs</Link>
            </li>
            <li>
              <Link to={`/jobs?category=${encodeURIComponent(job.category)}`}>
                {job.category}
              </Link>
            </li>
            <li className="is-active">
              <a href={`/jobs/${job.id}`} aria-current="page">
                {job.title}
              </a>
            </li>
          </Breadcrumb>
          <Box mb="0">
            <Columns>
              <Column isNarrow>
                <CompanyLogo company={company} />
              </Column>
              <Column>
                <Title as="h1" textSize="3" mb="2">
                  {job.title}
                </Title>
                <Paragraph mb="3">
                  <Link to={`/companies/${company.id}`}>
                    <Strong textColor="link" colorShade="on-scheme">
                      {company.name}
                    </Strong>
                  </Link>{' '}
                  · {job.place === 'Remote' ? job.where : company.street}
                </Paragraph>
                <Tags mb="3">
                  <Tag
                    size="medium"
                    backgroundColor="success"
                    backgroundColorShade="soft"
                    textColor="success"
                    colorShade="on-scheme"
                  >
                    <Icon name="money-bill-wave" size="small" />
                    <span>{payText(job)}</span>
                  </Tag>
                  <Tag size="medium">
                    <Icon name={PLACE_ICON[job.place]} size="small" />
                    <span>{job.place}</span>
                  </Tag>
                  <Tag size="medium">{job.type}</Tag>
                  {job.level && <Tag size="medium">{job.level}</Tag>}
                </Tags>
                <Flex flexWrap="wrap" columnGap="2" rowGap="0.5">
                  <IconText
                    iconProps={{ name: 'clock' }}
                    textSize="7"
                    textColor="grey"
                  >
                    Posted {postedText(job.posted).toLowerCase()}
                  </IconText>
                  <IconText
                    iconProps={{ name: 'users' }}
                    textSize="7"
                    textColor="grey"
                  >
                    {job.applied} people applied
                  </IconText>
                  {job.closes !== undefined && (
                    <IconText
                      iconProps={{ name: 'hourglass-half' }}
                      textSize="7"
                      textColor="grey"
                    >
                      Closes in {job.closes} days
                    </IconText>
                  )}
                </Flex>
              </Column>
              <Column isNarrow>
                <Stack gap="1">
                  {apply}
                  <SaveToggle
                    icon="bookmark"
                    name={job.title}
                    isRounded={false}
                    isFullwidth
                    saved={saved.has(job.id)}
                    onToggle={() => saved.toggle(job.id)}
                  >
                    {saved.has(job.id) ? 'Saved' : 'Save'}
                  </SaveToggle>
                </Stack>
              </Column>
            </Columns>
          </Box>
        </Container>
      </Section>
      <Section pt="5">
        <Container>
          <Columns gap="6">
            <Column>
              <Stack gap="3">
                <section aria-labelledby="about-role">
                  <Title as="h2" id="about-role" textSize="5">
                    About the role
                  </Title>
                  {words.about.map(text => (
                    <Paragraph key={text} mb="3">
                      {text}
                    </Paragraph>
                  ))}
                </section>
                <section aria-labelledby="doing">
                  <Title as="h2" id="doing" textSize="5">
                    What you will do
                  </Title>
                  <Ticks items={words.doing} />
                </section>
                <section aria-labelledby="bring">
                  <Title as="h2" id="bring" textSize="5">
                    What you will bring
                  </Title>
                  <Ticks items={words.bring} />
                </section>
                {!job.hourly && job.level && (
                  <ChartPanel
                    title="How this pay compares"
                    icon="chart-column"
                    level="h2"
                    figure={payText(job, true)}
                    figureLabel={`a year, for a ${job.level.toLowerCase()} job`}
                  >
                    <BarChart
                      label="The middle pay of Rolestead's salaried jobs at each level, in thousands of dollars a year"
                      data={levels}
                      dataKey="level"
                      series={[
                        { name: 'pay', label: 'Middle pay', color: 'primary' },
                      ]}
                      valueFormatter={value => `$${String(value)}k`}
                      referenceLines={[
                        {
                          y: Math.round((job.pay[0] + job.pay[1]) / 2000),
                          label: 'This job',
                        },
                      ]}
                      yAxisProps={{ domain: [0, 'dataMax + 40'] }}
                      height={240}
                    />
                    <ChartNote>
                      The middle of the pay range of every salaried job on the
                      board, by level. The line is the middle of this job's
                      range. Invented figures, as every job here is.
                    </ChartNote>
                  </ChartPanel>
                )}
                <section aria-labelledby="benefits">
                  <Title as="h2" id="benefits" textSize="5">
                    Benefits
                  </Title>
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
                </section>
                <section aria-labelledby="hiring">
                  <Title as="h2" id="hiring" textSize="5">
                    How we hire
                  </Title>
                  <Timeline titleAs="h3">
                    {HIRING.map(([icon, title, text, when]) => (
                      <Timeline.Item
                        key={title}
                        icon={<Icon name={icon} />}
                        title={title}
                        time={when}
                      >
                        {text}
                      </Timeline.Item>
                    ))}
                  </Timeline>
                </section>
              </Stack>
            </Column>
            <Column size="one-third">
              <Stack gap="2.5">
                <Box mb="0">
                  <Title as="h2" textSize="6">
                    At a glance
                  </Title>
                  <Facts
                    items={[
                      ['Pay', payText(job, true), 'money-bill-wave'],
                      ['Hours', job.type, 'clock'],
                      ['Work place', job.place, PLACE_ICON[job.place]],
                      ['Level', job.level ?? 'Any', 'stairs'],
                      ['Town', job.where, 'location-dot'],
                    ]}
                  />
                  <Buttons mt="4">{apply}</Buttons>
                </Box>
                <Box mb="0">
                  <Flex alignItems="center" gap="1.5" mb="3">
                    <CompanyLogo company={company} size="medium" />
                    <Paragraph>
                      <Strong display="block">{company.name}</Strong>
                      <Span textSize="7" textColor="grey">
                        {company.industry} · {company.people} people
                      </Span>
                    </Paragraph>
                  </Flex>
                  <Paragraph mb="4">{company.line}</Paragraph>
                  <Button
                    as={Link}
                    to={`/companies/${company.id}`}
                    color="primary"
                    isOutlined
                    isFullwidth
                  >
                    <span>
                      {others.length > 0
                        ? `See ${String(others.length)} more ${others.length === 1 ? 'job' : 'jobs'} here`
                        : `About ${company.name}`}
                    </span>
                    <Icon name="arrow-right" />
                  </Button>
                </Box>
                {job.place !== 'Remote' && (
                  <PlaceCard company={company} title="Where you would work" />
                )}
              </Stack>
            </Column>
          </Columns>
        </Container>
      </Section>
      {similar.length > 0 && (
        <Section bgColor="scheme-main-bis">
          <Container>
            <Title as="h2" textSize="4">
              Similar jobs
            </Title>
            <Grid isFixed fixedCols={1} fixedColsDesktop={3}>
              {similar.map(other => (
                <Cell key={other.id}>
                  <JobCard job={other} compact />
                </Cell>
              ))}
            </Grid>
          </Container>
        </Section>
      )}
    </>
  );
}
