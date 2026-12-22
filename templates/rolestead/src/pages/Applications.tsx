import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Container,
  Divider,
  EmptyState,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Section,
  Span,
  Stack,
  Steps,
  Strong,
  Tabs,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { CompanyLogo, Tile } from '../composites/CompanyLogo';
import { PageHead } from '../composites/PageHead';
import { PlainLink } from '../composites/PlainLink';
import { SoftTag } from '../composites/SoftTag';
import { companyById, jobById, type Tone } from '../data/jobs';
import {
  STAGES,
  applications,
  sentOn,
  useList,
  weeksSince,
  type Application,
} from '../stores';

const STATUS: [label: string, tone: Tone | undefined][] = [
  ['Sent', undefined],
  ['Being read', 'info'],
  ['Interview', 'success'],
  ['Decision', 'warning'],
];

const WEEKS = [
  '4 weeks ago',
  '3 weeks ago',
  '2 weeks ago',
  'Last week',
  'This week',
];

function Row({ application }: { application: Application }) {
  const all = useList(applications);
  const job = jobById(application.job);
  const company = job && companyById(job.company);
  if (!job || !company) return null;
  const [status, tone] = STATUS[application.stage];
  return (
    <Box mb="0">
      <Flex alignItems="flex-start" flexWrap="wrap" gap="2" mb="4">
        <CompanyLogo company={company} />
        <Flex flexDirection="column" flexGrow="1">
          <Title as="h3" textSize="5" mb="1">
            <PlainLink to={`/jobs/${job.id}`}>{job.title}</PlainLink>
          </Title>
          <Span textColor="grey">
            {company.name} · {job.where} · Applied {sentOn(application)}
          </Span>
        </Flex>
        {tone && !application.closed ? (
          <SoftTag tone={tone} size="medium">
            {status}
          </SoftTag>
        ) : (
          <Tag isRounded size="medium">
            {application.closed ?? status}
          </Tag>
        )}
      </Flex>
      {!application.closed && (
        <Steps
          value={application.stage}
          size="small"
          color="primary"
          mobileMode="compact"
          items={STAGES.map(label => ({ label }))}
          aria-label={`Where your application to ${company.name} stands`}
        />
      )}
      {application.next && !application.closed && (
        <Box
          mt="4"
          mb="0"
          bgColor="success"
          backgroundColorShade="soft"
          shadow="shadowless"
        >
          <Flex alignItems="center" gap="1.5">
            <Icon
              name="calendar-check"
              textColor="success"
              colorShade="on-scheme"
            />
            <Paragraph>
              <Strong>{application.next.title}</Strong> {application.next.text}
            </Paragraph>
          </Flex>
        </Box>
      )}
      <Divider />
      <Buttons mb="0">
        <Button as={Link} to={`/jobs/${job.id}`} size="small">
          <Icon name="eye" />
          <span>View job</span>
        </Button>
        {!application.closed && (
          <Button
            size="small"
            color="text"
            aria-label={`Withdraw your application for ${job.title}`}
            onClick={() =>
              applications.set(
                all.map(a =>
                  a.job === application.job ? { ...a, closed: 'Withdrawn' } : a
                )
              )
            }
          >
            Withdraw
          </Button>
        )}
      </Buttons>
    </Box>
  );
}

/** Every application sent through the board, and where each one stands. */
export function Applications() {
  const all = useList(applications);
  const [tab, setTab] = useState(0);
  const active = all.filter(a => !a.closed);
  const closed = all.filter(a => a.closed);
  const shown = tab === 0 ? active : closed;
  // An application that is withdrawn goes with the button that did it.
  const hadRef = useRef(active.length);
  useEffect(() => {
    if (
      active.length < hadRef.current &&
      document.activeElement === document.body
    ) {
      document.getElementById('page')?.focus();
    }
    hadRef.current = active.length;
  }, [active.length]);
  const at = (stage: number) => active.filter(a => a.stage === stage).length;
  const byWeek = WEEKS.map((week, index) => ({
    week,
    sent: all.filter(a => weeksSince(a) === WEEKS.length - 1 - index).length,
  }));
  const figures: [icon: string, value: number, label: string, tone: Tone][] = [
    ['paper-plane', all.length, 'Applied', 'primary'],
    ['eye', at(1), 'Being read', 'info'],
    ['comments', at(2), 'Interview', 'success'],
    ['handshake', at(3), 'Decision', 'warning'],
  ];
  const list = (
    <>
      <Title as="h2" visibility="sr-only">
        {tab === 0 ? 'Active applications' : 'Closed applications'}
      </Title>
      {shown.length === 0 ? (
        <Box mb="0">
          <EmptyState
            icon={<Icon name="paper-plane" size="large" />}
            title={tab === 0 ? 'Nothing in play' : 'Nothing closed'}
            titleAs="h3"
            description={
              tab === 0
                ? 'Apply to a job and it shows up here.'
                : 'Applications that end are kept here.'
            }
          >
            {tab === 0 && (
              <Button as={Link} to="/jobs" color="primary">
                Find jobs
              </Button>
            )}
          </EmptyState>
        </Box>
      ) : (
        <Stack gap="2">
          {shown.map(application => (
            <Row key={application.job} application={application} />
          ))}
        </Stack>
      )}
    </>
  );
  return (
    <>
      <PageHead
        title="My applications"
        text="Every job you applied to through Rolestead, and where each one stands."
      />
      <Section>
        <Container>
          <Grid isFixed fixedCols={2} fixedColsTablet={4} mb="5">
            {figures.map(([icon, value, label, tone]) => (
              <Cell key={label}>
                <Box mb="0" fullHeight>
                  <Flex alignItems="center" gap="1.5">
                    <Tile name={icon} tone={tone} />
                    <Paragraph>
                      <Strong display="block" textSize="4">
                        {value}
                      </Strong>
                      <Span textSize="7" textColor="grey">
                        {label}
                      </Span>
                    </Paragraph>
                  </Flex>
                </Box>
              </Cell>
            ))}
          </Grid>
          <Columns gap="6">
            <Column>
              <Tabs value={tab} onChange={setTab}>
                <Tabs.List aria-label="Applications">
                  <Tabs.Tab index={0}>Active {active.length}</Tabs.Tab>
                  <Tabs.Tab index={1}>Closed {closed.length}</Tabs.Tab>
                </Tabs.List>
                <Tabs.Content>
                  {['active', 'closed'].map((name, index) => (
                    <Tabs.Content.Item key={name} index={index}>
                      {tab === index && list}
                    </Tabs.Content.Item>
                  ))}
                </Tabs.Content>
              </Tabs>
            </Column>
            <Column size="one-third">
              <ChartPanel
                title="Sent each week"
                icon="chart-column"
                level="h2"
                figure={all.length}
                figureLabel="applications in five weeks"
              >
                <BarChart
                  label="How many applications you sent in each of the last five weeks"
                  data={byWeek}
                  dataKey="week"
                  series={[{ name: 'sent', label: 'Sent', color: 'primary' }]}
                  yAxisProps={{ allowDecimals: false }}
                  height={220}
                />
                <ChartNote>
                  Counted from the applications on this page, so it grows as you
                  apply.
                </ChartNote>
              </ChartPanel>
            </Column>
          </Columns>
        </Container>
      </Section>
    </>
  );
}
