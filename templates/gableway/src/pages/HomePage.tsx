import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  CopyButton,
  Flex,
  Grid,
  Icon,
  IconText,
  Modal,
  Paragraph,
  Section,
  Span,
  Stack,
  Strong,
  Table,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { ListingMap } from '../blocks/listing-map';
import { IconTile } from '../blocks/marketing-kit';
import { SaveToggle, useSaved } from '../blocks/saved-items';
import { AgentRating } from '../composites/AgentCard';
import { AskAgent } from '../composites/AskAgent';
import { Crumbs } from '../composites/Crumbs';
import { Facts } from '../composites/Facts';
import { Gallery } from '../composites/Gallery';
import { HomeCard } from '../composites/HomeCard';
import { PaymentCalculator } from '../composites/PaymentCalculator';
import { PlainLink } from '../composites/PlainLink';
import { SoftTag } from '../composites/SoftTag';
import { agentById, firstName } from '../data/agents';
import {
  FIRST_YEAR,
  HOMES,
  SITE,
  TYPE_ICON,
  describe,
  dollars,
  homeById,
  hoodNamed,
  openHouse,
  openHours,
  priceHistory,
  priceText,
  shortDay,
  type Home,
} from '../data/homes';
import { savedHomes } from '../stores';
import { NoHome } from './NotFound';

const NEAR: Record<string, [icon: string, name: string, far: string][]> = {
  'Old Harbor': [
    ['school', 'Harbor School', '0.4 mi'],
    ['tree', 'Millrace Park', '0.3 mi'],
    ['ferry', 'Ferry terminal', '0.6 mi'],
  ],
  Millrace: [
    ['tree', 'Millrace Park', '0.1 mi'],
    ['school', 'Harbor School', '0.7 mi'],
    ['store', 'Saturday market', '0.5 mi'],
  ],
  'Orchard Hill': [
    ['mountain-sun', 'Hill lookout', '0.2 mi'],
    ['school', 'Hillside School', '0.5 mi'],
    ['bus', 'Number 4 bus', '0.1 mi'],
  ],
  'Lantern Quay': [
    ['mug-saucer', 'Quay cafes', '0.1 mi'],
    ['ferry', 'Ferry terminal', '0.4 mi'],
    ['bus', 'Number 2 bus', '0.1 mi'],
  ],
  Ridgeview: [
    ['school', 'Ridgeview School', '0.2 mi'],
    ['tree', 'Ridge woods', '0.4 mi'],
    ['bus', 'Number 4 bus', '0.2 mi'],
  ],
};

/** One home: its pictures, the facts, what it costs, where it is and who shows it. */
export function HomePage() {
  const { id } = useParams();
  const home = homeById(id);
  return home ? <Details key={home.id} home={home} /> : <NoHome />;
}

function Details({ home }: { home: Home }) {
  const saved = useSaved(savedHomes);
  const [asking, setAsking] = useState(false);
  const agent = agentById(home.agent);
  const hood = hoodNamed(home.hood);
  const { about, features } = describe(home);
  const open = openHouse(home);
  const history = priceHistory(home);
  const rent = home.deal === 'rent';
  const more = HOMES.filter(
    other =>
      other.id !== home.id &&
      other.deal === home.deal &&
      (other.hood === home.hood || other.agent === home.agent)
  )
    .sort((a, b) => Number(b.hood === home.hood) - Number(a.hood === home.hood))
    .slice(0, 3);
  // The chart's top, the next round figure over the prices it holds.
  const top =
    Math.ceil(
      (Math.max(home.price / 1000, ...(hood?.medians ?? [])) + 50) / 200
    ) * 200;
  const facts: [term: string, value: string, icon: string][] = [
    ['Type', home.type, TYPE_ICON[home.type]],
    ['Built', String(home.built), 'hammer'],
    ['Parking', home.parking, 'car'],
    [
      rent ? 'Deposit' : 'Association fee',
      rent
        ? dollars(home.price)
        : home.hoa
          ? `${dollars(home.hoa)} a month`
          : 'None',
      rent ? 'vault' : 'people-roof',
    ],
    [
      'Price per sq ft',
      rent
        ? `$${(home.price / home.size).toFixed(2)}`
        : dollars(home.price / home.size),
      'calculator',
    ],
    [
      `On ${SITE.name}`,
      home.listed === 0
        ? 'Since today'
        : `${String(home.listed)} ${home.listed === 1 ? 'day' : 'days'}`,
      'clock',
    ],
  ];
  const figures: [icon: string, value: string, label: string][] = [
    ['bed', String(home.beds), home.beds === 1 ? 'bed' : 'beds'],
    ['bath', String(home.baths), home.baths === 1 ? 'bath' : 'baths'],
    ['ruler-combined', home.size.toLocaleString('en-US'), 'sq ft'],
    home.lot
      ? ['tree', String(home.lot), 'acre lot']
      : ['calendar', String(home.built), 'built'],
  ];
  return (
    <>
      <Section pt="5" pb="0">
        <Container>
          <Flex
            justifyContent="space-between"
            alignItems="flex-start"
            flexWrap="wrap"
            columnGap="2"
          >
            <Crumbs
              items={[
                [rent ? 'Rent' : 'Buy', `/homes?for=${home.deal}`],
                [
                  home.hood,
                  `/homes?${new URLSearchParams({ for: home.deal, where: home.hood }).toString()}`,
                ],
                [home.street, `/homes/${home.id}`],
              ]}
            />
            <Flex gap="1" mb="4">
              <SaveToggle
                name={home.street}
                isRounded={false}
                saved={saved.has(home.id)}
                onToggle={() => saved.toggle(home.id)}
              >
                Save
              </SaveToggle>
              <CopyButton
                value={`${window.location.origin}${window.location.pathname}`}
                showLabel
                labels={{ copy: 'Copy link', copied: 'Link copied' }}
              />
            </Flex>
          </Flex>
          <Gallery home={home} />
        </Container>
      </Section>
      <Section pt="5">
        <Container>
          <Columns isDesktop gap="6">
            <Column>
              <Stack gap="4">
                <div>
                  <Tags mb="2">
                    <SoftTag color="success" icon="circle-check">
                      {rent ? 'To rent' : 'For sale'}
                    </SoftTag>
                    {open && (
                      <SoftTag color="info" icon="calendar-day">
                        Open house {shortDay(open)}, {openHours(home)}
                      </SoftTag>
                    )}
                  </Tags>
                  <Title as="h1" textSize="2" mb="4">
                    {priceText(home)}
                    <Span
                      display="block"
                      textSize="5"
                      textWeight="normal"
                      mt="1"
                    >
                      {home.street}, {home.hood}, Sablewater
                    </Span>
                  </Title>
                  <Grid minCol={6} gap="2">
                    {figures.map(([icon, value, label]) => (
                      <Cell key={label}>
                        <Box
                          bgColor="scheme-main-bis"
                          shadow="shadowless"
                          p="3"
                          mb="0"
                        >
                          <Flex alignItems="center" gap="1">
                            <IconTile name={icon} />
                            <Paragraph>
                              <Strong display="block" textSize="5">
                                {value}
                              </Strong>
                              <Span textColor="grey">{label}</Span>
                            </Paragraph>
                          </Flex>
                        </Box>
                      </Cell>
                    ))}
                  </Grid>
                </div>
                <section aria-labelledby="about">
                  <Title as="h2" id="about" textSize="4">
                    About this home
                  </Title>
                  <Paragraph>{about}</Paragraph>
                </section>
                <section aria-labelledby="facts">
                  <Title as="h2" id="facts" textSize="4">
                    Key facts
                  </Title>
                  {/* One list on a phone, so its values share a column. */}
                  <Block displayTablet="none" mb="0">
                    <Facts items={facts} />
                  </Block>
                  <Grid
                    minCol={12}
                    columnGap="5"
                    rowGap="0"
                    displayMobile="none"
                  >
                    <Cell>
                      <Facts items={facts.slice(0, 3)} />
                    </Cell>
                    <Cell>
                      <Facts items={facts.slice(3)} />
                    </Cell>
                  </Grid>
                </section>
                <section aria-labelledby="features">
                  <Title as="h2" id="features" textSize="4">
                    Features
                  </Title>
                  <Grid minCol={10} gap="1" role="list">
                    {features.map(feature => (
                      <Cell key={feature} role="listitem">
                        <IconText
                          iconProps={{ name: 'check', textColor: 'primary' }}
                          display="flex"
                          flexWrap="nowrap"
                        >
                          {feature}
                        </IconText>
                      </Cell>
                    ))}
                  </Grid>
                </section>
                <section aria-labelledby="place">
                  <Title as="h2" id="place" textSize="4">
                    Where it is
                  </Title>
                  <Block radius="large" overflow="clipped" mb="4">
                    <ListingMap
                      label={`${home.street} on the map`}
                      height="18rem"
                      pins={[
                        {
                          id: home.id,
                          label: home.street,
                          name: home.hood,
                          x: home.x,
                          y: home.y,
                        },
                      ]}
                      labels={hood ? [hood] : []}
                      selected={home.id}
                      onSelect={() => undefined}
                    />
                  </Block>
                  <Grid minCol={9} gap="2">
                    {(NEAR[home.hood] ?? []).map(([icon, name, far]) => (
                      <Cell key={name}>
                        <Flex alignItems="center" gap="1">
                          <IconTile name={icon} />
                          <Paragraph>
                            <Strong display="block">{name}</Strong>
                            <Span textSize="7" textColor="grey">
                              {far}
                            </Span>
                          </Paragraph>
                        </Flex>
                      </Cell>
                    ))}
                  </Grid>
                </section>
                {!rent && (
                  <section aria-labelledby="cost">
                    <Title as="h2" id="cost" textSize="4">
                      What it might cost a month
                    </Title>
                    <PaymentCalculator price={home.price} fee={home.hoa} />
                  </section>
                )}
                {!rent && hood && (
                  <ChartPanel
                    title={`What homes sell for in ${hood.name}`}
                    icon="chart-line"
                    level="h2"
                    figure={`$${String(hood.medians[hood.medians.length - 1])}k`}
                    figureLabel="the median this year"
                  >
                    <AreaChart
                      label={`The median price of a home sold in ${hood.name} each year, in thousands of dollars`}
                      data={hood.medians.map((median, i) => ({
                        year: String(FIRST_YEAR + i),
                        median,
                      }))}
                      dataKey="year"
                      series={[
                        { name: 'median', label: 'Median', color: 'primary' },
                      ]}
                      valueFormatter={value => `$${String(value)}k`}
                      referenceLines={[
                        {
                          y: Math.round(home.price / 1000),
                          label: 'This home',
                          labelPosition: 'insideBottomLeft',
                        },
                      ]}
                      yAxisProps={{ domain: [0, top] }}
                      height={240}
                    />
                    <ChartNote>
                      The line across is this home's asking price. Invented
                      figures, as every home here is.
                    </ChartNote>
                  </ChartPanel>
                )}
                {history.length > 0 && (
                  <section aria-labelledby="history">
                    <Title as="h2" id="history" textSize="4">
                      Price history
                    </Title>
                    <Table isFullwidth isResponsive>
                      <thead>
                        <tr>
                          <th scope="col">Date</th>
                          <th scope="col">Event</th>
                          <th scope="col">Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map(({ date, event, price }) => (
                          <tr key={event}>
                            <td>{date}</td>
                            <td>
                              {event === 'Listed for sale' ? (
                                <SoftTag color="success">{event}</SoftTag>
                              ) : (
                                <Tag>{event}</Tag>
                              )}
                            </td>
                            <td>
                              <Strong>{dollars(price)}</Strong>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </section>
                )}
              </Stack>
            </Column>
            <Column size="one-third">
              {agent && (
                <Box className="map-pane">
                  <Flex alignItems="center" gap="1.5" mb="4">
                    <Avatar name={agent.name} size="64x64" color={agent.tone} />
                    <div>
                      <Title as="h2" textSize="5" mb="0">
                        <PlainLink to={`/agents/${agent.id}`}>
                          {agent.name}
                        </PlainLink>
                      </Title>
                      <Span textColor="grey">{agent.role}</Span>
                      <AgentRating agent={agent} />
                    </div>
                  </Flex>
                  {open && (
                    <IconText
                      iconProps={{ name: 'calendar-day' }}
                      textColor="info"
                      colorShade="on-scheme"
                      mb="3"
                    >
                      Open house {shortDay(open)}, {openHours(home)}
                    </IconText>
                  )}
                  <Stack gap="1">
                    <Button
                      as={Link}
                      to={`/homes/${home.id}/tour`}
                      color="primary"
                      isFullwidth
                    >
                      <Icon name="calendar-check" />
                      <span>Book a tour</span>
                    </Button>
                    <Button isFullwidth onClick={() => setAsking(true)}>
                      <Icon name="comment" />
                      <span>Ask {firstName(agent.name)} a question</span>
                    </Button>
                    <Button as="a" href={SITE.phoneHref} color="ghost">
                      <Icon name="phone" />
                      <span>{SITE.phone}</span>
                    </Button>
                  </Stack>
                </Box>
              )}
            </Column>
          </Columns>
        </Container>
      </Section>
      {more.length > 0 && (
        <Section bgColor="scheme-main-bis">
          <Container>
            <Title as="h2" textSize="4">
              More homes near {home.hood}
            </Title>
            <Grid
              isFixed
              fixedCols={1}
              fixedColsTablet={2}
              fixedColsDesktop={3}
              gap="3"
            >
              {more.map(other => (
                <Cell key={other.id}>
                  <HomeCard home={other} />
                </Cell>
              ))}
            </Grid>
          </Container>
        </Section>
      )}
      {agent && (
        <Modal
          type="card"
          portal
          active={asking}
          onClose={() => setAsking(false)}
          modalCardTitle={`Ask ${firstName(agent.name)} about this home`}
        >
          <Paragraph mb="4">
            <Strong>{priceText(home)}</Strong> · {home.street}, {home.hood}
          </Paragraph>
          <AskAgent agent={agent} home={home} />
        </Modal>
      )}
    </>
  );
}
