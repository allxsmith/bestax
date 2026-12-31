import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Affix,
  Box,
  Button,
  Cell,
  Container,
  EmptyState,
  Flex,
  Grid,
  Icon,
  Section,
  SegmentedControl,
  Span,
  StatusRegion,
  Strong,
  Table,
  Title,
} from '@allxsmith/bestax-bulma';
import { SavedSearches, useSaved } from '../blocks/saved-items';
import { FrontArt } from '../composites/Art';
import { HomeCard } from '../composites/HomeCard';
import { PageHead } from '../composites/PageHead';
import { PlainLink } from '../composites/PlainLink';
import { SoftTag } from '../composites/SoftTag';
import {
  HOMES,
  USUAL_LOAN,
  dollars,
  monthly,
  openHouse,
  priceText,
  shortDay,
  type Home,
} from '../data/homes';
import { savedHomes, searches, useValue } from '../stores';

/** One of the site's paths as the browser opens it, for a link the router doesn't draw. */
const browserPath = (path: string) =>
  `${import.meta.env.BASE_URL}${path.slice(1)}`;

/** The most homes the table sets side by side. */
const MOST = 3;

const perFoot = (home: Home) => home.price / home.size;
const aMonth = (home: Home) =>
  home.deal === 'rent'
    ? home.price
    : monthly({ price: home.price, ...USUAL_LOAN }).total + (home.hoa ?? 0);

interface CompareRow {
  label: string;
  value: (home: Home) => string;
  /** Whether a rent and a price can't be set against each other here. */
  sameDeal?: boolean;
  /** The number the row is compared by, and what its best is called. */
  best?: {
    of: (home: Home) => number | undefined;
    is: 'least' | 'most';
    label: string;
  };
}

const ROWS: CompareRow[] = [
  { label: 'Neighborhood', value: home => home.hood },
  { label: 'Type', value: home => home.type },
  {
    label: 'Bedrooms',
    value: home => String(home.beds),
    best: { of: home => home.beds, is: 'most', label: 'Most' },
  },
  { label: 'Bathrooms', value: home => String(home.baths) },
  {
    label: 'Size',
    value: home => `${home.size.toLocaleString('en-US')} sq ft`,
    best: { of: home => home.size, is: 'most', label: 'Biggest' },
  },
  {
    label: 'Price per sq ft',
    value: home =>
      home.deal === 'rent'
        ? `$${perFoot(home).toFixed(2)} a month`
        : dollars(perFoot(home)),
    sameDeal: true,
    best: { of: perFoot, is: 'least', label: 'Lowest' },
  },
  {
    label: 'Lot',
    value: home => (home.lot ? `${String(home.lot)} acre` : 'None'),
    best: { of: home => home.lot, is: 'most', label: 'Biggest' },
  },
  { label: 'Built', value: home => String(home.built) },
  { label: 'Parking', value: home => home.parking },
  {
    label: 'About a month',
    value: home => dollars(aMonth(home)),
    best: { of: aMonth, is: 'least', label: 'Lowest' },
  },
  {
    label: 'Open house',
    value: home => {
      const day = openHouse(home);
      return day ? shortDay(day) : 'None yet';
    },
  },
];

/** The homes with the best of a row, or none when they all tie. */
function bestOf({ best, sameDeal }: CompareRow, homes: Home[]) {
  if (!best) return [];
  if (sameDeal && new Set(homes.map(home => home.deal)).size > 1) return [];
  const values = homes.map(best.of);
  const known = values.filter(value => value !== undefined);
  if (known.length < 2 || new Set(values).size < 2) return [];
  const top = best.is === 'most' ? Math.max(...known) : Math.min(...known);
  return homes.filter((_, i) => values[i] === top).map(home => home.id);
}

/** Homes side by side, a row to a fact, with the best of a row marked. */
function CompareTable({ homes }: { homes: Home[] }) {
  return (
    <Table isFullwidth isResponsive className="compare">
      <thead>
        <tr>
          <td>
            <Strong>{homes.length} homes</Strong>
          </td>
          {homes.map(home => (
            <th key={home.id} scope="col">
              <FrontArt home={home} />
              <Strong display="block" textSize="5" mt="2">
                <PlainLink to={`/homes/${home.id}`}>
                  {priceText(home)}
                </PlainLink>
              </Strong>
              <Span textWeight="normal">{home.street}</Span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map(row => {
          const best = bestOf(row, homes);
          return (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {homes.map(home => (
                <td key={home.id}>
                  <Flex alignItems="center" flexWrap="wrap" gap="1">
                    {row.value(home)}
                    {best.includes(home.id) && (
                      <SoftTag color="success">{row.best?.label}</SoftTag>
                    )}
                  </Flex>
                </td>
              ))}
            </tr>
          );
        })}
        <tr>
          <th scope="row">See it</th>
          {homes.map(home => (
            <td key={home.id}>
              <Button
                as={Link}
                to={`/homes/${home.id}/tour`}
                size="small"
                color="primary"
                isOutlined
              >
                <Icon name="calendar-check" />
                <span>Book a tour</span>
              </Button>
            </td>
          ))}
        </tr>
      </tbody>
    </Table>
  );
}

const pickedText = ({ id }: { id: string }) => `${id} homes picked`;

/** The homes kept in this browser, side by side when asked, and the saved searches. */
export function Saved() {
  const saved = useSaved(savedHomes);
  const kept = useValue(searches);
  const homes = HOMES.filter(home => saved.has(home.id));
  const [view, setView] = useState('homes');
  const [picks, setPicks] = useState<string[]>([]);
  const picked = homes.filter(home => picks.includes(home.id));
  // With fewer than two picked, the table takes the first few saved.
  const compared = picked.length > 1 ? picked : homes.slice(0, MOST);
  const comparing = view === 'compare' && homes.length > 1;
  // A home or a search that is taken off goes with the button that did it.
  const things = homes.length + kept.length;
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
        title="Saved homes"
        text="Kept in this browser. Nothing to sign up for."
      >
        {homes.length > 1 && (
          <SegmentedControl
            aria-label="Show saved homes"
            color="primary"
            value={view}
            onChange={setView}
          >
            <SegmentedControl.Segment value="homes">
              <Icon name="grip" />
              <span>Homes</span>
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="compare">
              <Icon name="table-columns" />
              <span>Compare</span>
            </SegmentedControl.Segment>
          </SegmentedControl>
        )}
      </PageHead>
      <Section>
        <Container>
          {homes.length === 0 && (
            <Box>
              <EmptyState
                icon={<Icon name="heart" size="large" />}
                color="primary"
                title="No saved homes yet"
                description="Tap the heart on any home to keep it here, then compare them side by side."
              >
                <Button as={Link} to="/homes" color="primary">
                  <Icon name="magnifying-glass" />
                  <span>Find homes</span>
                </Button>
              </EmptyState>
            </Box>
          )}
          {comparing && <CompareTable homes={compared} />}
          {!comparing && homes.length > 0 && (
            <Grid minCol={11} gap="3">
              {homes.map(home => (
                <Cell key={home.id}>
                  <HomeCard
                    home={home}
                    headingLevel="h2"
                    comparing={picks.includes(home.id)}
                    onCompare={
                      homes.length > 1
                        ? on =>
                            setPicks(
                              on
                                ? // One too many lets the first go. One no longer
                                  // saved doesn't count.
                                  [
                                    ...picks.filter(id => saved.has(id)),
                                    home.id,
                                  ].slice(-MOST)
                                : picks.filter(id => id !== home.id)
                            )
                        : undefined
                    }
                  />
                </Cell>
              ))}
            </Grid>
          )}
        </Container>
      </Section>
      {kept.length > 0 && (
        <Section pt="0">
          <Container>
            <Title as="h2" textSize="4">
              Saved searches
            </Title>
            <SavedSearches
              searches={[...kept]}
              hrefFor={({ id }) => {
                const search = kept.find(each => each.id === id);
                return browserPath(search?.href ?? '/homes');
              }}
              onAlertsChange={(id, alerts) =>
                searches.set(
                  kept.map(each =>
                    each.id === id ? { ...each, alerts } : each
                  )
                )
              }
              onRemove={id => searches.set(kept.filter(each => each.id !== id))}
            />
          </Container>
        </Section>
      )}
      <StatusRegion
        items={
          !comparing && picked.length > 1 ? [{ id: String(picked.length) }] : []
        }
        describe={pickedText}
      />
      {!comparing && picked.length > 1 && (
        <Affix position="bottom-left">
          <Box p="3" mb="0">
            <Flex alignItems="center" gap="1.5">
              <Span>
                <Strong>{picked.length} homes</Strong> picked
              </Span>
              <Button
                color="primary"
                onClick={() => {
                  setView('compare');
                  window.scrollTo({ top: 0 });
                }}
              >
                <Icon name="table-columns" />
                <span>Compare</span>
              </Button>
            </Flex>
          </Box>
        </Affix>
      )}
    </>
  );
}
