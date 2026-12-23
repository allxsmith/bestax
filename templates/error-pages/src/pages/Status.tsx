import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Cell,
  Divider,
  Flex,
  Grid,
  Icon,
  IconText,
  Link,
  Paragraph,
  SegmentedControl,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { saveFile } from '../blocks/file-save';
import { BackdropHero } from '../blocks/hero';
import { PageMain } from '../composites/PageMain';
import { SoftTag } from '../composites/SoftTag';
import { StatusFooter } from '../composites/StatusFooter';
import { StatusNav } from '../composites/StatusNav';
import { SystemRow } from '../composites/SystemRow';
import {
  INCIDENT,
  LEVELS,
  LEVEL_ORDER,
  MAINTENANCE,
  RESPONSE,
  recentDays,
  systems,
} from '../content';
import { OpsSky } from '../scenes/ops-sky';

/** Text as a calendar file wants it: RFC 5545 escapes these characters. */
const text = (value: string) =>
  value.replace(/[\\;,]/g, m => `\\${m}`).replace(/\n/g, '\\n');

/** The planned work as a calendar file, which any calendar app opens. */
const calendar = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Driftwire//Status//EN',
  'BEGIN:VEVENT',
  'UID:maintenance-20261220@status.driftwire.example',
  'DTSTAMP:20261216T000000Z',
  'DTSTART:20261220T020000Z',
  'DTEND:20261220T030000Z',
  `SUMMARY:${text(`Driftwire: ${MAINTENANCE.title}`)}`,
  `DESCRIPTION:${text(MAINTENANCE.text)}`,
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

function IncidentCard() {
  return (
    <Box className="driftwire-incident" p="0" overflow="hidden">
      <Flex
        gap="3"
        alignItems="flex-start"
        flexWrap="wrap"
        justifyContent="space-between"
        bgColor="warning"
        backgroundColorShade="soft"
        px="5"
        py="4"
      >
        <Block mb="0">
          <Title
            as="h2"
            textSize="5"
            textWeight="semibold"
            textColor="warning"
            colorShade="bold"
            mb="1"
          >
            <IconText
              display="inline-flex"
              flexWrap="nowrap"
              gap="1"
              iconProps={{ name: 'triangle-exclamation' }}
            >
              {INCIDENT.title}
            </IconText>
          </Title>
          <Paragraph textSize="7" textColor="warning" colorShade="bold">
            Started {INCIDENT.started} · affects Webhook delivery in EU West
          </Paragraph>
        </Block>
        <Tag color="info">
          <Icon name="eye" size="small" mr="1" />
          <span>{INCIDENT.state}</span>
        </Tag>
      </Flex>
      <Block px="5" py="4" mb="0">
        <Paragraph>{INCIDENT.latest}</Paragraph>
        <Flex
          flexWrap="wrap"
          justifyContent="space-between"
          alignItems="center"
          gap="2"
          mt="3"
        >
          <Span textSize="7" textColor="grey">
            Updated {INCIDENT.updated} by the on-call team
          </Span>
          <Link
            as={RouterLink}
            to={`/incidents/${INCIDENT.id}`}
            textWeight="medium"
          >
            <Span display="inline-flex" alignItems="center" gap="1">
              <span>All four updates</span>
              <Icon name="arrow-right" size="small" />
            </Span>
          </Link>
        </Flex>
      </Block>
    </Box>
  );
}

function MaintenanceCard() {
  return (
    <Box>
      <Flex flexWrap="wrap" alignItems="center" gap="2">
        <Icon
          name="screwdriver-wrench"
          size="medium"
          radius="normal"
          bgColor="link"
          backgroundColorShade="soft"
          textColor="link"
          colorShade="bold"
        />
        <Block mb="0" flexGrow="1" style={{ flexBasis: '16rem' }}>
          <Flex alignItems="center" flexWrap="wrap" gap="1" mb="1">
            <Title as="h2" textSize="6" textWeight="semibold">
              {MAINTENANCE.title}
            </Title>
            <SoftTag color="link" icon="calendar">
              Scheduled
            </SoftTag>
          </Flex>
          <Paragraph>
            {MAINTENANCE.when}. {MAINTENANCE.text}
          </Paragraph>
        </Block>
        <Button
          size="small"
          onClick={() =>
            saveFile('driftwire-maintenance.ics', calendar, 'text/calendar')
          }
        >
          <Icon name="calendar-plus" />
          <span>Add to calendar</span>
        </Button>
      </Flex>
    </Box>
  );
}

function ResponseTimes() {
  const [range, setRange] = useState('day');
  const shown = RESPONSE[range];
  return (
    <ChartPanel
      icon="chart-line"
      title="REST API response time"
      note="Every request, measured at our edge, in milliseconds"
      actions={
        <SegmentedControl
          aria-label="Time shown"
          size="small"
          color="primary"
          value={range}
          onChange={setRange}
        >
          {Object.entries(RESPONSE).map(([id, each]) => (
            <SegmentedControl.Segment key={id} value={id}>
              {each.label}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
    >
      <Grid isFixed fixedCols={3} gap={3} mb="4">
        {shown.figures.map(([label, value, key]) => (
          <Cell key={key}>
            <Box bgColor="scheme-main-bis" shadow="shadowless" p="3" fullHeight>
              <Span display="block" textSize="7" textColor="grey">
                {label} <Span fontFamily="code">({key})</Span>
              </Span>
              <Strong textSize="5">{value}</Strong>
            </Box>
          </Cell>
        ))}
      </Grid>
      <LineChart
        label={`REST API response time over the last ${shown.label}: ${shown.summary}`}
        data={shown.points}
        dataKey="at"
        series={[
          { name: 'p95', label: 'Slowest 5%', color: 'primary' },
          { name: 'p50', label: 'Median', color: 'success' },
        ]}
        valueFormatter={value => `${value} ms`}
        hasLegend
        height={220}
      />
    </ChartPanel>
  );
}

function RecentDays({ live }: { live: boolean }) {
  return (
    <>
      <Title as="h2" textSize="4" textWeight="semibold" mt="6">
        Past incidents
      </Title>
      <Box>
        {recentDays(live).map((day, index) => (
          <Block key={day.day} mb="0">
            {index > 0 && <Divider my="4" />}
            <Title
              as="h3"
              textSize="7"
              textWeight="semibold"
              textColor="grey"
              textTransform="uppercase"
              mb="2"
            >
              {day.day}
            </Title>
            {day.title ? (
              <>
                <Paragraph
                  textWeight="semibold"
                  textColor={day.level ? LEVELS[day.level].color : undefined}
                  colorShade={day.level ? 'on-scheme' : undefined}
                >
                  {day.to ? (
                    <Link as={RouterLink} to={day.to} textColor="inherit">
                      {day.title}
                    </Link>
                  ) : (
                    day.title
                  )}
                </Paragraph>
                {day.text && <Paragraph>{day.text}</Paragraph>}
                <Paragraph textSize="7" textColor="grey">
                  {day.note}
                </Paragraph>
              </>
            ) : (
              <Paragraph textColor="grey">No incidents reported.</Paragraph>
            )}
          </Block>
        ))}
      </Box>
      <Paragraph textAlign="centered">
        <Link as={RouterLink} to="/history" textWeight="medium">
          <IconText gap="1" iconProps={{ name: 'clock-rotate-left' }}>
            Incident history
          </IconText>
        </Link>
      </Paragraph>
    </>
  );
}

function StatusPage({ live }: { live: boolean }) {
  const all = systems(live);
  return (
    <>
      <BackdropHero
        navbar={<StatusNav transparent />}
        backdrop={<OpsSky fit="cover" palette="night" seed={4} />}
      >
        <Block
          className="driftwire-headline"
          textAlign="centered"
          pt="4"
          mb="0"
        >
          <Tag color={live ? 'warning' : 'success'} isRounded size="medium">
            <Icon
              name={live ? 'triangle-exclamation' : 'circle-check'}
              size="small"
              mr="1"
            />
            <span>
              {live ? 'Degraded performance' : 'All systems operational'}
            </span>
          </Tag>
          <Title
            as="h1"
            textSize="2"
            textSizeMobile="3"
            textWeight="bold"
            mt="4"
            mb="3"
          >
            {live
              ? 'Webhooks are slow in EU West'
              : 'Everything’s running smoothly'}
          </Title>
          <Paragraph textSize="5">
            {live
              ? 'Everything else is working normally. Updated 2 minutes ago.'
              : 'No incidents in the last two days. Updated 1 minute ago.'}
          </Paragraph>
        </Block>
      </BackdropHero>
      <PageMain pt="5">
        <Block className="driftwire-lift" mb="5">
          {live && <IncidentCard />}
          <MaintenanceCard />
        </Block>
        <Box>
          <Flex
            flexWrap="wrap"
            justifyContent="space-between"
            alignItems="center"
            gap="2"
          >
            <Title as="h2" textSize="5" textWeight="semibold" mb="0">
              Systems
            </Title>
            <Flex
              as="ul"
              aria-label="Key"
              flexWrap="wrap"
              columnGap="2"
              rowGap="1"
              textSize="7"
            >
              {LEVEL_ORDER.map(level => (
                <li key={level}>
                  <Flex alignItems="center" gap="1">
                    <Span
                      className="driftwire-key"
                      bgColor={LEVELS[level].color}
                    />
                    <span>{LEVELS[level].label}</span>
                  </Flex>
                </li>
              ))}
            </Flex>
          </Flex>
          {all.map(system => (
            <Block key={system.id} mb="0">
              <Divider my="2" />
              <SystemRow system={system} />
              {system.children?.map(region => (
                <SystemRow key={region.id} system={region} child />
              ))}
            </Block>
          ))}
        </Box>
        <ResponseTimes />
        <RecentDays live={live} />
      </PageMain>
      <StatusFooter />
    </>
  );
}

export const Status = () => <StatusPage live />;
export const AllClear = () => <StatusPage live={false} />;
