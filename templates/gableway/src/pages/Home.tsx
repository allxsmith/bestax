import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Block,
  Button,
  Card,
  Cell,
  Container,
  Divider,
  Flex,
  Grid,
  Icon,
  Input,
  Paragraph,
  Section,
  SegmentedControl,
  Span,
  Strong,
  SubTitle,
  Title,
} from '@allxsmith/bestax-bulma';
import { CallToAction } from '../blocks/call-to-action';
import { Band, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { SearchBar } from '../blocks/search-bar';
import { StatsBand } from '../blocks/stats-band';
import { Testimonials } from '../blocks/testimonials';
import { HomeStreet } from '../scenes/home-street';
import { TownMap } from '../scenes/town-map';
import { AgentCard } from '../composites/AgentCard';
import { usePalette } from '../composites/Art';
import { HomeCard } from '../composites/HomeCard';
import { PlainLink } from '../composites/PlainLink';
import { AGENTS, QUOTES } from '../data/agents';
import { FOR_SALE, HOMES, HOODS, type Deal } from '../data/homes';

const PRICES: Record<Deal, [value: string, label: string][]> = {
  buy: [
    ['', 'Any price'],
    ['450', 'Up to $450k'],
    ['600', 'Up to $600k'],
    ['750', 'Up to $750k'],
  ],
  rent: [
    ['', 'Any rent'],
    ['2000', 'Up to $2,000'],
    ['2500', 'Up to $2,500'],
    ['3000', 'Up to $3,000'],
  ],
};
const BEDS = [
  ['', 'Any beds'],
  ['1', '1 or more'],
  ['2', '2 or more'],
  ['3', '3 or more'],
  ['4', '4 or more'],
];
const choices = (rows: string[][]) =>
  rows.map(([value, label]) => ({ value, label }));

const NEWEST = [...FOR_SALE].sort((a, b) => a.listed - b.listed).slice(0, 6);

function HomeSearch() {
  const navigate = useNavigate();
  const [deal, setDeal] = useState<Deal>('buy');
  const [where, setWhere] = useState('');
  const [price, setPrice] = useState('');
  const [beds, setBeds] = useState('');
  return (
    <SearchBar
      variant="card"
      label="Search homes"
      onSearch={values => {
        const params = new URLSearchParams({ for: deal });
        if (values.where) params.set('where', values.where);
        if (values.price) params.set('upto', values.price);
        if (values.beds) params.set('beds', values.beds);
        void navigate(`/homes?${params.toString()}`);
      }}
      head={
        <Block mb="4">
          <SegmentedControl
            aria-label="Buy or rent"
            size="small"
            color="primary"
            value={deal}
            onChange={value => {
              setDeal(value as Deal);
              setPrice('');
            }}
          >
            <SegmentedControl.Segment value="buy">
              <Icon name="house" />
              <span>Buy</span>
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="rent">
              <Icon name="key" />
              <span>Rent</span>
            </SegmentedControl.Segment>
          </SegmentedControl>
        </Block>
      }
      fields={[
        {
          id: 'where',
          label: 'Where',
          icon: 'location-dot',
          placeholder: 'Neighborhood or street',
          value: where,
          onChange: setWhere,
          suggestions: HOODS.map(hood => hood.name),
          grow: 2,
        },
        {
          id: 'price',
          label: 'Price',
          icon: 'dollar-sign',
          value: price,
          onChange: setPrice,
          options: choices(PRICES[deal]),
        },
        {
          id: 'beds',
          label: 'Beds',
          icon: 'bed',
          value: beds,
          onChange: setBeds,
          options: choices(BEDS),
        },
      ]}
    />
  );
}

/** The start of a valuation: the address, which the sellers' form opens with. */
function ValuationStart() {
  const navigate = useNavigate();
  const [address, setAddress] = useState('');
  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        void navigate(`/sell?${new URLSearchParams({ address }).toString()}`);
      }}
    >
      <Flex gap="1" flexWrap="wrap" justifyContent="center">
        <Input
          aria-label="Your address"
          iconLeftName="location-dot"
          placeholder="Your address"
          autoComplete="street-address"
          value={address}
          onChange={event => setAddress(event.target.value)}
        />
        <Button type="submit" color="white">
          <span>Get my valuation</span>
          <Icon name="arrow-right" />
        </Button>
      </Flex>
    </form>
  );
}

/** The home page: the search over a street of homes, then what is new and who sells it. */
export function Home() {
  const palette = usePalette();
  return (
    <>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Block textAlign="centered" mb="5">
            <SoftTag icon="house-chimney" isRounded>
              {HOMES.length} homes listed this week
            </SoftTag>
            <Title as="h1" textSize="1" textSizeMobile="2" mt="4">
              Find your place in Sablewater.
            </Title>
            <SubTitle as="p" textSize="5" mt="2">
              Homes to buy and rent, from the harbor to the hill, with agents
              who live down the road.
            </SubTitle>
          </Block>
          <Block className="street" radius="large" overflow="clipped" mb="0">
            <HomeStreet fit="cover" still palette={palette} />
          </Block>
          <div className="street-search">
            <HomeSearch />
          </div>
        </Container>
      </Section>
      <Band aria-labelledby="new">
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="2"
          mb="5"
        >
          <SectionHead
            id="new"
            align="left"
            icon="bolt"
            eyebrow="Just listed"
            title="New this week"
          />
          <Button as={Link} to="/homes?for=buy" color="primary" isOutlined>
            <span>See all {FOR_SALE.length} for sale</span>
            <Icon name="arrow-right" />
          </Button>
        </Flex>
        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={2}
          fixedColsDesktop={3}
          gap="3"
        >
          {NEWEST.map(home => (
            <Cell key={home.id}>
              <HomeCard home={home} />
            </Cell>
          ))}
        </Grid>
      </Band>
      <Band tone="muted" id="neighborhoods" aria-labelledby="hoods">
        <SectionHead
          id="hoods"
          icon="map-location-dot"
          eyebrow="Neighborhoods"
          title="Every street has its own pace"
          text="From the old fishing lanes of Old Harbor to the new streets up Orchard Hill."
        />
        <Grid minCol={11} gap="3">
          {HOODS.slice(0, 4).map(hood => {
            const count = FOR_SALE.filter(h => h.hood === hood.name).length;
            return (
              <Cell key={hood.name}>
                <Card
                  fullHeight
                  image={
                    <Block
                      relative
                      mb="0"
                      overflow="clipped"
                      aria-hidden="true"
                    >
                      <TownMap
                        seed={hood.seed}
                        palette={palette}
                        still
                        label=""
                      />
                      <Icon
                        name="location-dot"
                        radius="rounded"
                        size="medium"
                        bgColor="primary"
                        textColor="white"
                        className="hood-pin"
                        style={{
                          left: `${String(hood.x)}%`,
                          top: `${String(hood.y)}%`,
                        }}
                      />
                    </Block>
                  }
                >
                  <Title as="h3" textSize="5" mb="1">
                    <PlainLink
                      to={`/homes?${new URLSearchParams({ for: 'buy', where: hood.name }).toString()}`}
                    >
                      {hood.name}
                    </PlainLink>
                  </Title>
                  <Paragraph>{hood.line}</Paragraph>
                  <Divider my="3" />
                  <Flex justifyContent="space-between" gap="1">
                    <Span textColor="grey">{count} for sale</Span>
                    <Strong>
                      {`Median $${String(hood.medians[hood.medians.length - 1])}k`}
                    </Strong>
                  </Flex>
                </Card>
              </Cell>
            );
          })}
        </Grid>
      </Band>
      <StatsBand
        tone="primary"
        figures={[
          {
            icon: 'house-circle-check',
            value: '1,240',
            label: 'homes sold since 2009',
          },
          {
            icon: 'calendar-check',
            value: '21 days',
            label: 'median time to sell',
          },
          {
            icon: 'scale-balanced',
            value: '101%',
            label: 'of the asking price, on average',
          },
          {
            icon: 'people-group',
            value: String(AGENTS.length),
            label: 'agents who live here',
          },
        ]}
      />
      <Band aria-labelledby="people">
        <Flex
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap="2"
          mb="5"
        >
          <SectionHead
            id="people"
            align="left"
            icon="handshake"
            eyebrow="Our agents"
            title="People who know these streets"
          />
          <Button as={Link} to="/agents" color="primary" isOutlined>
            <span>Meet all {AGENTS.length}</span>
            <Icon name="arrow-right" />
          </Button>
        </Flex>
        <Grid minCol={10} gap="3">
          {AGENTS.slice(0, 4).map(agent => (
            <Cell key={agent.id}>
              <AgentCard agent={agent} compact />
            </Cell>
          ))}
        </Grid>
      </Band>
      <Band tone="muted" aria-labelledby="reviews">
        <SectionHead
          id="reviews"
          icon="heart"
          eyebrow="Reviews"
          title="What our clients say"
        />
        <Testimonials quotes={QUOTES} />
      </Band>
      <Band>
        <CallToAction
          icon="house-circle-check"
          title="Thinking of selling?"
          text="Get a free valuation from a local agent, in writing, within two working days."
          layout="centered"
          tone="deep"
          note={
            <Paragraph textSize="7" textColor="white" mt="3">
              <Icon name="lock" size="small" /> No obligation. We never share
              your details.
            </Paragraph>
          }
          actions={<ValuationStart />}
        />
      </Band>
    </>
  );
}
