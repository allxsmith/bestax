import {
  Box,
  Button,
  Column,
  Columns,
  CopyButton,
  DescriptionList,
  Field,
  Flex,
  Icon,
  Input,
  Paragraph,
  Strong,
  Tag,
  Tags,
  Timeline,
  Title,
} from '@allxsmith/bestax-bulma';
import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { LevelText } from '../composites/LevelText';
import { PageTop } from '../composites/PageTop';
import { PageMain } from '../composites/PageMain';
import { SoftTag } from '../composites/SoftTag';
import { StatusFooter } from '../composites/StatusFooter';
import { StatusNav } from '../composites/StatusNav';
import { INCIDENT, SITE } from '../content';
import { NotFound } from './NotFound';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LINK = `${SITE.status}/i/${INCIDENT.id}`;

function Follow() {
  const [email, setEmail] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [tries, setTries] = useState(0);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTries(tries + 1);
    setNote(
      EMAIL.test(email.trim())
        ? { ok: true, text: `We’ll email ${email.trim()} at each update.` }
        : {
            ok: false,
            text: 'Enter an email address, like sam@pinecove.example',
          }
    );
  };
  return (
    <Box>
      <Title as="h2" textSize="6" textWeight="semibold" mb="1">
        Follow this incident
      </Title>
      <Paragraph textSize="7" mb="3">
        An email for each update, until it’s resolved.
      </Paragraph>
      <form noValidate onSubmit={submit}>
        <Field hasAddons>
          <Field.Control isExpanded>
            <Input
              type="email"
              aria-label="Email"
              autoComplete="email"
              placeholder="you@company.example"
              value={email}
              onChange={event => setEmail(event.target.value)}
            />
          </Field.Control>
          <Field.Control>
            <Button type="submit" color="primary">
              <Icon name="bell" />
              <span>Follow</span>
            </Button>
          </Field.Control>
        </Field>
        <Paragraph
          role="status"
          textSize="7"
          textColor={note ? (note.ok ? 'success' : 'danger') : undefined}
          colorShade="on-scheme"
        >
          {/* New each time, so the same words are read again. */}
          {note && <span key={tries}>{note.text}</span>}
        </Paragraph>
      </form>
      <Flex alignItems="center" justifyContent="space-between" gap="1" mt="4">
        <Paragraph fontFamily="code" textSize="7" overflow="hidden">
          {LINK.replace('https://', '')}
        </Paragraph>
        <CopyButton
          value={LINK}
          size="small"
          labels={{ copy: 'Copy link', copied: 'Copied' }}
        />
      </Flex>
    </Box>
  );
}

export function Incident() {
  // The demo has one incident, so any other address has nothing to show.
  if (useParams().incident !== INCIDENT.id) return <NotFound />;
  return (
    <>
      <StatusNav />
      <PageMain>
        <PageTop crumbs={[['Incidents', '/history'], ['December 16']]} />
        <Tags mb="3">
          <Tag color="info">
            <Icon name="eye" size="small" mr="1" />
            <span>{INCIDENT.state}</span>
          </Tag>
          <SoftTag color="warning" icon="gauge">
            {INCIDENT.impact}
          </SoftTag>
        </Tags>
        <Title as="h1" textSize="2" textSizeMobile="3" textWeight="bold" mb="3">
          {INCIDENT.title}
        </Title>
        <Paragraph textSize="5">
          Started {INCIDENT.startedOn} at {INCIDENT.started} · ongoing for{' '}
          {INCIDENT.running}
        </Paragraph>
        <Columns isDesktop gap="4" mt="5">
          <Column>
            <Title as="h2" textSize="5" textWeight="semibold">
              Updates
            </Title>
            <Timeline titleAs="h3">
              {INCIDENT.updates.map(update => (
                <Timeline.Item
                  key={update.time}
                  icon={update.icon}
                  color={update.color}
                  title={update.state}
                  time={update.time}
                  dateTime={update.dateTime}
                >
                  {update.text}
                </Timeline.Item>
              ))}
            </Timeline>
            <ChartPanel
              icon="hourglass-half"
              title="How late deliveries were"
              note="The median delay in EU West, in minutes"
              figure="9 min"
              figureLabel="at its worst, 14:00 UTC"
              mt="5"
            >
              <AreaChart
                label="The median delivery delay in EU West through the incident: under a minute until 13:42, nine minutes at 14:00, back under a minute by 14:45"
                data={INCIDENT.delay}
                dataKey="at"
                series={[{ name: 'minutes', label: 'Delay', color: 'warning' }]}
                valueFormatter={value => `${value} min`}
                referenceLines={[
                  { x: '14:10', label: 'Identified', color: 'grey' },
                ]}
                height={200}
              />
            </ChartPanel>
          </Column>
          <Column size="4">
            <Box>
              <Title
                as="h2"
                textSize="7"
                textWeight="semibold"
                textColor="grey"
                textTransform="uppercase"
                mb="2"
              >
                Impact
              </Title>
              <DescriptionList hasDividers>
                {INCIDENT.facts.map(([label, value]) => (
                  <DescriptionList.Item
                    key={label}
                    label={label}
                    value={value}
                  />
                ))}
              </DescriptionList>
              <Title
                as="h2"
                textSize="7"
                textWeight="semibold"
                textColor="grey"
                textTransform="uppercase"
                mt="4"
                mb="2"
              >
                Affected
              </Title>
              <Flex justifyContent="space-between" alignItems="center" gap="1">
                <Strong textWeight="medium">{INCIDENT.affects}</Strong>
                <LevelText level="warn" />
              </Flex>
            </Box>
            <Follow />
          </Column>
        </Columns>
      </PageMain>
      <StatusFooter />
    </>
  );
}
