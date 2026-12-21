import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Icon,
  Link,
  Pagination,
  Paragraph,
  Section,
  Select,
  Span,
  Strong,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { PageTop } from '../composites/PageTop';
import { StatusFooter } from '../composites/StatusFooter';
import { StatusNav } from '../composites/StatusNav';
import {
  DISRUPTION,
  HISTORY,
  LEVELS,
  SUBSCRIBABLE,
  type Past,
} from '../content';

const STATE_ICON = {
  Monitoring: 'eye',
  Resolved: 'circle-check',
  Completed: 'check',
};

function Entry({ item, month }: { item: Past; month: string }) {
  return (
    <Flex gap="4" alignItems="flex-start">
      <Span textAlign="centered" flexShrink="0">
        <Strong display="block" textSize="4">
          {item.day}
        </Strong>
        <Span
          display="block"
          textSize="7"
          textColor="grey"
          textTransform="uppercase"
        >
          {month}
        </Span>
      </Span>
      <Block mb="0" flexGrow="1">
        <Title as="h3" textSize="6" textWeight="semibold" mb="2">
          {item.to ? (
            <Link as={RouterLink} to={item.to} textColor="inherit">
              {item.title}
            </Link>
          ) : (
            item.title
          )}
        </Title>
        <Tags mb="0">
          <Tag
            color={
              item.state === 'Monitoring' ? 'info' : LEVELS[item.level].color
            }
            isLight
          >
            <Icon name={STATE_ICON[item.state]} size="small" mr="1" />
            <span>{item.state}</span>
          </Tag>
          <Tag>{item.where}</Tag>
          <Span textSize="7" textColor="grey">
            {item.lasted}
          </Span>
        </Tags>
      </Block>
    </Flex>
  );
}

export function History() {
  const [system, setSystem] = useState('all');
  const [shown, setShown] = useState(1);
  return (
    <>
      <StatusNav />
      <Section as="main" id="main">
        <Container isMaxDesktop>
          <PageTop crumbs={[['Incident history']]} />
          <Columns isVCentered>
            <Column>
              <Title
                as="h1"
                textSize="2"
                textSizeMobile="3"
                textWeight="bold"
                mb="2"
              >
                Incident history
              </Title>
              <Paragraph textSize="5">
                Every incident and planned job, newest first.
              </Paragraph>
            </Column>
            <Column isNarrow>
              <Select
                aria-label="System"
                iconLeftName="filter"
                value={system}
                onChange={event => {
                  setSystem(event.target.value);
                  setShown(1);
                }}
              >
                <option value="all">Every system</option>
                {SUBSCRIBABLE.map(each => (
                  <option key={each.id} value={each.id}>
                    {each.name}
                  </option>
                ))}
              </Select>
            </Column>
          </Columns>

          <ChartPanel
            icon="chart-column"
            title="Minutes of disruption"
            note="By month, across every system: incidents and planned work"
            figure="254 min"
            figureLabel="of incidents in six months"
          >
            <BarChart
              label="Minutes of disruption by month, July to December 2026: incidents and planned work, with none of either in October"
              data={DISRUPTION}
              dataKey="month"
              series={[
                { name: 'incidents', label: 'Incidents', color: 'warning' },
                { name: 'planned', label: 'Planned work', color: 'link' },
              ]}
              valueFormatter={value => `${value} min`}
              isStacked
              hasLegend
              height={200}
            />
          </ChartPanel>

          {shown === 1 ? (
            HISTORY.map(({ month, short, items }) => {
              const listed = items.filter(
                item => system === 'all' || item.systems.includes(system)
              );
              return (
                <Block key={month} as="section" mt="5" mb="0">
                  <Title as="h2" textSize="5" textWeight="semibold" mb="3">
                    {month}
                  </Title>
                  {listed.length ? (
                    <Box>
                      {listed.map((item, index) => (
                        <Block key={item.title} mb="0">
                          {index > 0 && <Divider my="4" />}
                          <Entry item={item} month={short} />
                        </Block>
                      ))}
                    </Box>
                  ) : (
                    <Box className="driftwire-quiet" shadow="shadowless">
                      <Flex alignItems="center" gap="3">
                        <Icon
                          name="check"
                          radius="rounded"
                          bgColor="success"
                          backgroundColorShade="soft"
                          textColor="success"
                          colorShade="on-scheme"
                        />
                        <span>
                          {system === 'all'
                            ? 'No incidents this month.'
                            : 'Nothing for this system this month.'}
                        </span>
                      </Flex>
                    </Box>
                  )}
                </Block>
              );
            })
          ) : (
            <Box className="driftwire-quiet" shadow="shadowless" mt="5">
              Page {shown} would list older months. This demo has one page of
              history.
            </Box>
          )}
          <Pagination
            aria-label="Pages of history"
            align="centered"
            total={9}
            current={shown}
            onPageChange={setShown}
            mt="6"
          />
        </Container>
      </Section>
      <StatusFooter />
    </>
  );
}
