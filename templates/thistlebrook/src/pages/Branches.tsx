import { useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Section,
  SegmentedControl,
  Span,
  Strong,
  Switch,
  Tag,
  Tags,
  Title,
} from '@allxsmith/bestax-bulma';
import { StatusTag } from '../blocks/fintech-kit';
import { ListingMap } from '../blocks/listing-map';
import {
  ResultsBar,
  ResultsEmpty,
  ResultsPager,
  usePages,
} from '../blocks/results-bar';
import { SearchBar } from '../blocks/search-bar';
import { PageOpener } from '../composites/PageOpener';
import {
  HOODS,
  PLACES,
  SERVICES,
  findPlaces,
  openNow,
  type Place,
} from '../data/places';

const KINDS = [
  { value: 'all', label: 'All' },
  { value: 'branch', label: 'Branches' },
  { value: 'atm', label: 'ATMs' },
];
const KIND_NAMES = { branch: 'Branch and ATM', atm: 'ATM' };
const KIND_ICONS = { branch: 'building-columns', atm: 'money-bill-1' };

/** What an address asks for. A value it can't mean is left out. */
function readQuery(params: URLSearchParams) {
  const kind = params.get('kind');
  const service = params.get('service');
  return {
    text: params.get('q') ?? '',
    kind: KINDS.some(({ value }) => value === kind) ? kind! : 'all',
    service: SERVICES.some(({ id }) => id === service) ? service! : 'any',
    open: params.get('open') === 'now',
  };
}

function OpenTag({ place }: { place: Place }) {
  const { open, text } = openNow(place);
  return (
    <StatusTag
      color={open ? 'success' : undefined}
      icon={open ? 'clock' : undefined}
    >
      {text}
    </StatusTag>
  );
}

function Services({ place }: { place: Place }) {
  if (!place.services.length) return null;
  return (
    <Tags mb="0">
      {SERVICES.filter(({ id }) => place.services.includes(id)).map(
        ({ id, name }) => (
          <Tag key={id}>{name}</Tag>
        )
      )}
    </Tags>
  );
}

/** Branches and ATMs in an invented town: a search, a list and a drawn map. */
export function Branches() {
  const [params, setParams] = useSearchParams();
  const query = readQuery(params);
  // The search's fields hold what's being typed, and the address what was
  // searched for. An address that changes from elsewhere, as Back does, puts
  // its own words in the fields.
  const asked = `${query.service} ${query.text}`;
  const [draft, setDraft] = useState(query);
  const [seen, setSeen] = useState(asked);
  if (seen !== asked) {
    setSeen(asked);
    setDraft(query);
  }
  const [selected, setSelected] = useState<string>();

  const ask = (change: Partial<typeof query>) => {
    const next = { ...query, ...change };
    const words: Record<string, string> = {};
    if (next.text.trim()) words.q = next.text.trim();
    if (next.kind !== 'all') words.kind = next.kind;
    if (next.service !== 'any') words.service = next.service;
    if (next.open) words.open = 'now';
    setParams(words, { replace: true, preventScrollReset: true });
  };
  const clear = () => {
    ask({ text: '', kind: 'all', service: 'any', open: false });
    setDraft({ text: '', kind: 'all', service: 'any', open: false });
    document.getElementById('places')?.focus();
  };

  const places = findPlaces(query);
  const { page, pages, items, setPage } = usePages(places, 5);
  const picked = places.find(({ id }) => id === selected);
  return (
    <Section>
      <Container>
        <PageOpener
          icon="location-dot"
          eyebrow="Ashcombe Ford"
          title="Branches and ATMs"
          text="In a town that doesn't exist. Search by name, street or neighborhood."
        />
        <SearchBar
          label="Search branches and ATMs"
          buttonLabel="Search"
          fields={[
            {
              id: 'q',
              label: 'Name, street or neighborhood',
              icon: 'magnifying-glass',
              placeholder: 'Name, street or neighborhood',
              value: draft.text,
              onChange: text => setDraft(was => ({ ...was, text })),
              suggestions: [
                ...HOODS.map(({ name }) => name),
                ...PLACES.map(({ name }) => name),
              ],
              grow: 3,
            },
            {
              id: 'service',
              label: 'What it has',
              icon: 'list-check',
              value: draft.service,
              onChange: service => setDraft(was => ({ ...was, service })),
              options: [
                { value: 'any', label: 'Any service' },
                ...SERVICES.map(({ id, name }) => ({ value: id, label: name })),
              ],
            },
          ]}
          onSearch={({ q, service }) => ask({ text: q, service })}
        />
        <Flex alignItems="center" flexWrap="wrap" gap="4" mb="5">
          <SegmentedControl
            aria-label="What to show"
            value={query.kind}
            onChange={kind => ask({ kind })}
          >
            {KINDS.map(({ value, label }) => (
              <SegmentedControl.Segment key={value} value={value}>
                {label}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
          <Switch
            checked={query.open}
            onChange={event => ask({ open: event.target.checked })}
          >
            Open now
          </Switch>
        </Flex>
        <Title as="h2" id="places" tabIndex={-1} visibility="sr-only">
          What we found
        </Title>
        <ResultsBar
          count={places.length}
          noun={['place', 'places']}
          context="nearest to the middle of town first"
        />
        {places.length === 0 ? (
          <Block mt="4">
            <ResultsEmpty
              boxed
              icon="map-location-dot"
              title="No place matches all of that"
              description="Try a neighborhood, or fewer filters."
              onClear={clear}
            />
          </Block>
        ) : (
          // The map comes over the list on a phone, and beside it from the
          // desktop up.
          <Columns mt="2" isDesktop>
            <Column sizeDesktop="7">
              <ListingMap
                label="Branches and ATMs in Ashcombe Ford"
                pins={places.map(({ id, kind, name, x, y }) => ({
                  id,
                  label: kind === 'branch' ? 'Branch' : 'ATM',
                  name,
                  x,
                  y,
                }))}
                labels={HOODS}
                selected={picked?.id}
                onSelect={setSelected}
                seed={4}
                height="34rem"
              >
                {picked && (
                  <>
                    <Strong display="block" pr="5">
                      {picked.name}
                    </Strong>
                    <Paragraph textSize="7" textColor="grey" mb="2">
                      {picked.street}, {picked.hood}
                      <br />
                      {picked.hoursText}
                    </Paragraph>
                    <Services place={picked} />
                  </>
                )}
              </ListingMap>
            </Column>
            <Column sizeDesktop="5">
              <Block role="list" mb="4">
                {items.map(place => (
                  <Box role="listitem" key={place.id} p="4" mb="3">
                    <Flex gap="3" alignItems="flex-start">
                      <Icon
                        name={KIND_ICONS[place.kind]}
                        textColor="primary"
                        colorShade="on-scheme"
                      />
                      <Block mb="0" flexGrow="1">
                        <Flex justifyContent="space-between" gap="2">
                          <Title as="h3" textSize="6" mb="0">
                            {place.name}
                          </Title>
                          {/* A distance stays on one line. */}
                          <Span
                            textSize="7"
                            textColor="grey"
                            style={{ whiteSpace: 'nowrap' }}
                          >
                            {place.miles} mi
                          </Span>
                        </Flex>
                        <Paragraph textSize="7" textColor="grey" mb="2">
                          {place.street}, {place.hood}
                        </Paragraph>
                        <Flex alignItems="center" flexWrap="wrap" gap="2">
                          <OpenTag place={place} />
                          <Span textSize="7" textColor="grey">
                            {KIND_NAMES[place.kind]}
                          </Span>
                          <Button
                            type="button"
                            size="small"
                            ml="auto"
                            aria-pressed={place.id === picked?.id}
                            aria-label={`Show ${place.name} on the map`}
                            onClick={() =>
                              setSelected(was =>
                                was === place.id ? undefined : place.id
                              )
                            }
                          >
                            <Icon name="location-dot" />
                            <Span>Map</Span>
                          </Button>
                        </Flex>
                      </Block>
                    </Flex>
                  </Box>
                ))}
              </Block>
              <ResultsPager page={page} pages={pages} onPageChange={setPage} />
            </Column>
          </Columns>
        )}
      </Container>
    </Section>
  );
}
