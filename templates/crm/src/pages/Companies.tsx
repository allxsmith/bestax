import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Avatars,
  Block,
  Box,
  Button,
  Column,
  Columns,
  DescriptionList,
  EmptyState,
  Flex,
  Icon,
  Input,
  Paragraph,
  Select,
  Span,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { shortMoney } from '../api';
import type { Company, Health } from '../data/seed';
import { lastSpoke } from '../dates';
import { PageHeader } from '../composites/PageHeader';
import { HealthTag, Owner } from '../composites/Tags';
import { useAddress } from '../composites/useAddress';
import { isOpen, total, useCrm } from '../composites/useCrm';

const SHOWN = 9;
/** How many companies the filters let through, for a screen reader. */
const sayFound = ({ id }: { id: string }) =>
  id === '0'
    ? 'No companies match'
    : id === '1'
      ? '1 company'
      : `${id} companies`;

const HEALTH: Health[] = ['Strong', 'Steady', 'At risk', 'New'];

function CompanyCard({ company: c }: { company: Company }) {
  const { contacts, deals } = useCrm();
  const people = contacts.filter(one => one.company === c.id);
  const last = people
    .flatMap(one => one.last ?? [])
    .sort()
    .at(-1);
  const open = total(deals.filter(d => d.company === c.id && isOpen(d)));
  return (
    <Box p="5" mb="0" flexGrow="1">
      <Flex alignItems="center" gap="2" mb="4">
        <Avatar name={c.name} size={44} shape="rounded" aria-hidden />
        <Block mb="0" className="shrinks">
          <Title as="h2" textSize="6" mb="1">
            <Link to={`/app/contacts?company=${c.id}`}>{c.name}</Link>
          </Title>
          <Paragraph textSize="7">
            {c.industry} · {c.city}
          </Paragraph>
        </Block>
      </Flex>
      <DescriptionList orientation="horizontal" mb="4" textSize="7">
        <DescriptionList.Item
          label="Open deals"
          value={open ? shortMoney(open) : 'None'}
        />
        <DescriptionList.Item
          label="Billed"
          value={c.billed ? shortMoney(c.billed) : 'Not yet'}
        />
        <DescriptionList.Item label="Last spoke" value={lastSpoke({ last })} />
      </DescriptionList>
      <Flex alignItems="center" justifyContent="space-between" gap="1">
        {people.length ? (
          <Avatars
            max={3}
            size={26}
            role="group"
            aria-label={`People at ${c.name}`}
          >
            {people.map(one => (
              <Avatar key={one.id} name={one.name} />
            ))}
          </Avatars>
        ) : (
          <Span textSize="7">No contacts yet</Span>
        )}
        <Flex alignItems="center" gap="1">
          <HealthTag health={c.health} />
          <Owner id={c.owner} />
        </Flex>
      </Flex>
    </Box>
  );
}

export function Companies() {
  const { companies } = useCrm();
  const [held, change] = useAddress('q', 'industry', 'health', 'all');
  const query = held.q;
  const health = HEALTH.find(name => name === held.health) ?? '';
  const { industry } = held;
  const all = held.all === '1';
  const [pressed, setPressed] = useState(false);
  // The button goes once every company shows, so focus moves to the first one
  // it brought in.
  useEffect(() => {
    if (pressed)
      document
        .querySelectorAll<HTMLElement>('#company-cards h2 a')
        [SHOWN]?.focus();
  }, [pressed]);
  const words = query.trim().toLowerCase();
  const found = companies.filter(
    c =>
      (!health || c.health === health) &&
      (!industry || c.industry === industry) &&
      `${c.name} ${c.industry} ${c.city}`.toLowerCase().includes(words)
  );
  const filtered = Boolean(words || health || industry);
  const shown = all ? found : found.slice(0, SHOWN);
  const industries = [...new Set(companies.map(c => c.industry))].sort();
  return (
    <>
      <PageHeader
        title="Companies"
        description="Every client and prospect, how it’s going, and what’s open with each."
      />
      <Flex id="company-filters" flexWrap="wrap" gap="1" mb="5">
        <Input
          type="search"
          aria-label="Search companies"
          placeholder="Search companies"
          iconLeftName="magnifying-glass"
          fieldClassName="mb-0"
          value={query}
          onChange={event => change({ q: event.target.value })}
        />
        <Select
          aria-label="Industry"
          value={industry}
          onChange={event => change({ industry: event.target.value })}
        >
          <option value="">All industries</option>
          {industries.map(name => (
            <option key={name}>{name}</option>
          ))}
        </Select>
        <Select
          aria-label="Health"
          value={health}
          onChange={event => change({ health: event.target.value })}
        >
          <option value="">Any health</option>
          {HEALTH.map(name => (
            <option key={name}>{name}</option>
          ))}
        </Select>
      </Flex>
      <StatusRegion
        items={filtered ? [{ id: String(found.length) }] : []}
        describe={sayFound}
      />
      {shown.length ? (
        <>
          <Columns id="company-cards" isMultiline>
            {shown.map(c => (
              <Column
                key={c.id}
                sizeTablet="half"
                sizeWidescreen="one-third"
                display="flex"
                flexDirection="column"
              >
                <CompanyCard company={c} />
              </Column>
            ))}
          </Columns>
          <Paragraph textAlign="centered">
            {shown.length} of {found.length}{' '}
            {found.length === 1 ? 'company' : 'companies'}
          </Paragraph>
          {shown.length < found.length && (
            <Block textAlign="centered" mt="3">
              <Button
                onClick={() => {
                  change({ all: '1' });
                  setPressed(true);
                }}
              >
                Show the rest
              </Button>
            </Block>
          )}
        </>
      ) : (
        <Box>
          <EmptyState
            icon={<Icon name="building" />}
            title="No companies match"
            titleAs="h2"
            description="Try part of a name, or fewer filters."
          >
            <EmptyState.Actions>
              <Button
                onClick={() => {
                  change({ q: '', health: '', industry: '' });
                  // The button goes with the empty state, so focus moves to
                  // the search box.
                  document
                    .querySelector<HTMLInputElement>(
                      '#company-filters input[type="search"]'
                    )
                    ?.focus();
                }}
              >
                <Icon name="xmark" />
                <Span>Clear filters</Span>
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </Box>
      )}
    </>
  );
}
