import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Dropdown,
  Flex,
  Icon,
  Paragraph,
  SegmentedControl,
  Select,
  Span,
  Strong,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { Board } from '../blocks/board';
import { DataTablePanel } from '../blocks/data-table-panel';
import { crmApi, money, shortMoney } from '../api';
import {
  SERVICES,
  STAGE,
  STAGES,
  TEAM,
  type Deal,
  type PersonId,
  type Stage,
} from '../data/seed';
import { dueDay, shortDay, dueInLine, monthDay } from '../dates';
import { AddDeal } from '../composites/AddDeal';
import { PageHeader } from '../composites/PageHeader';
import { Owner, ServiceTag, StageTag } from '../composites/Tags';
import { KIND } from '../composites/Tags';
import { tableInAddress, useAddress } from '../composites/useAddress';
import { isOpen, total, useCrm, weighted } from '../composites/useCrm';
import { useNarrow } from '../composites/useNarrow';
import { useSend } from '../composites/useSend';

/** How many signed deals the board shows before it's asked for the rest. */
const SIGNED_SHOWN = 3;

function DealCard({ deal }: { deal: Deal }) {
  const { companyName, nextStep, quietDeal } = useCrm();
  const signed = deal.stage === 'Signed';
  const next = signed ? undefined : nextStep(deal);
  const quiet = signed ? 0 : quietDeal(deal);
  return (
    <>
      <Flex alignItems="center" gap="1" mb="2">
        <Avatar
          name={companyName(deal.company)}
          size={22}
          shape="rounded"
          aria-hidden
        />
        <Span textSize="7">{companyName(deal.company)}</Span>
      </Flex>
      <Block mb="2" textWeight="semibold">
        <Link to={`/app/pipeline/${deal.id}`} draggable={false}>
          {deal.name}
        </Link>
      </Block>
      <Flex justifyContent="space-between" alignItems="baseline" gap="1">
        <Strong>{shortMoney(deal.value)}</Strong>
        <Span textSize="7">
          <Icon name={signed ? 'circle-check' : 'calendar'} size="small" />{' '}
          <Span visibility="sr-only">{signed ? 'Signed' : 'Closes'} </Span>
          {signed && dueDay(deal.close) === 'Today'
            ? 'Today'
            : monthDay(deal.close)}
        </Span>
      </Flex>
      {quiet > 0 && (
        <Paragraph textSize="7" textColor="warning" colorShade="bold" mt="2">
          <Icon name="hourglass-half" size="small" /> Quiet for {quiet} days
        </Paragraph>
      )}
      {next && (
        <Paragraph textSize="7" mt="2">
          <Icon name={KIND[next.kind].icon} size="small" />{' '}
          {KIND[next.kind].label}, {dueInLine(next.due)}
        </Paragraph>
      )}
      <Flex
        justifyContent="space-between"
        alignItems="center"
        gap="1"
        mt="3"
        mb="0"
      >
        <ServiceTag service={deal.service} />
        <Owner id={deal.owner} size={22} />
      </Flex>
    </>
  );
}

function DealBoard({ deals, filtered }: { deals: Deal[]; filtered: boolean }) {
  const { deals: every } = useCrm();
  const [send, problem] = useSend();
  const [allSigned, setAllSigned] = useState(false);
  return (
    <>
      <Board
        label="Deals by stage"
        minColumnWidth="13.25rem"
        defaultPhoneColumn="Discovery"
        columns={STAGES.map(stage => {
          const held = deals.filter(d => d.stage === stage);
          const signed = stage === 'Signed';
          if (signed) held.sort((a, b) => b.close.localeCompare(a.close));
          const folded = signed && !allSigned && held.length > SIGNED_SHOWN;
          return {
            id: stage,
            title: stage,
            tone: STAGE[stage].color,
            items: folded ? held.slice(0, SIGNED_SHOWN) : held,
            count: held.length,
            figure: shortMoney(total(held)),
            note: signed
              ? 'This quarter, newest first'
              : `${STAGE[stage].odds * 100}% odds, ${shortMoney(weighted(held))} weighted`,
            empty: filtered ? 'None of these' : 'No deals here',
            footer: folded ? (
              <Button
                size="small"
                isFullwidth
                onClick={() => setAllSigned(true)}
              >
                Show {held.length - SIGNED_SHOWN} more
              </Button>
            ) : undefined,
          };
        })}
        getId={deal => deal.id}
        getName={deal => deal.name}
        renderCard={deal => <DealCard deal={deal} />}
        onMove={(deal, stage) =>
          send(() => crmApi.moveDeal(deal.id, stage as Stage))
        }
        renderActions={deal =>
          deal.stage === 'Signed' ? null : (
            <Dropdown.Item
              as="button"
              type="button"
              onClick={() => void send(() => crmApi.loseDeal(deal.id))}
            >
              <Icon name="circle-xmark" /> Mark as lost
            </Dropdown.Item>
          )
        }
      />
      {every.length === 0 && <Paragraph>No deals yet.</Paragraph>}
      {problem}
    </>
  );
}

function DealTable({
  deals,
  held,
  change,
}: {
  deals: Deal[];
  /** The search, sort and page the address holds, and a way to change them. */
  held: Parameters<typeof tableInAddress>[0];
  change: Parameters<typeof tableInAddress>[1];
}) {
  const { companyName, person } = useCrm();
  const narrow = useNarrow();
  const columns = useMemo<DataTableColumn<Deal>[]>(() => {
    const all: (DataTableColumn<Deal> & { wide?: boolean })[] = [
      {
        id: 'name',
        header: 'Deal',
        sortable: true,
        isRowHeader: true,
        // What the search reads, which is all the cell shows.
        format: (name, d) => `${String(name)}, ${companyName(d.company)}`,
        cell: d => (
          <>
            <Link to={`/app/pipeline/${d.id}`}>{d.name}</Link>
            <Paragraph textSize="7" textWeight="normal">
              {companyName(d.company)}
            </Paragraph>
            {narrow && <StageTag stage={d.stage} />}
          </>
        ),
      },
      {
        id: 'stage',
        header: 'Stage',
        wide: true,
        cell: d => <StageTag stage={d.stage} />,
      },
      {
        id: 'service',
        header: 'Service',
        wide: true,
        cell: d => <ServiceTag service={d.service} />,
      },
      {
        id: 'owner',
        header: 'Owner',
        wide: true,
        accessor: d => person(d.owner),
        cell: d => <Owner id={d.owner} />,
      },
      {
        id: 'close',
        header: 'Close',
        sortable: true,
        wide: true,
        format: value => shortDay(String(value)),
      },
      {
        id: 'value',
        header: 'Value',
        align: 'right',
        sortable: true,
        sortDescFirst: true,
        format: value => money(Number(value)),
      },
    ];
    return all.filter(column => !(narrow && column.wide));
  }, [companyName, narrow, person]);
  const table = useDataTable({
    ...tableInAddress(held, change, columns),
    columns,
    data: deals,
    pageSize: 10,
  });
  return (
    <DataTablePanel
      table={table}
      label="Deals"
      noun="deals"
      searchLabel="Search deals"
      noResults="No deals match. Try a shorter search, or fewer filters."
    />
  );
}

export function Pipeline() {
  const { deals: every, person, refresh } = useCrm();
  const [held, change] = useAddress(
    'view',
    'owner',
    'service',
    'q',
    'sort',
    'page',
    'add'
  );
  const owner = Object.hasOwn(TEAM, held.owner) ? held.owner : '';
  const service = SERVICES.find(name => name === held.service) ?? '';
  const [pressed, setPressed] = useState(false);
  const list = held.view === 'list';
  // Open after the button, or while the address asks for it, as the header's
  // search and the home page link to.
  const adding = pressed || held.add === '1';
  const deals = every.filter(
    d =>
      !d.lost &&
      (!service || d.service === service) &&
      (!owner || d.owner === owner)
  );
  const open = deals.filter(isOpen);
  return (
    <>
      <PageHeader
        title="Pipeline"
        description={`${open.length} open ${open.length === 1 ? 'deal' : 'deals'} worth ${shortMoney(total(open))}, ${shortMoney(weighted(open))} once weighted by stage.`}
        actions={
          <Button color="primary" onClick={() => setPressed(true)}>
            <Icon name="plus" />
            <Span>Add a deal</Span>
          </Button>
        }
      />
      <Flex alignItems="center" flexWrap="wrap" gap="1" mb="5">
        <SegmentedControl
          aria-label="Show the deals as"
          value={list ? 'list' : 'board'}
          onChange={value => change({ view: value === 'list' ? 'list' : '' })}
          mb="0"
        >
          <SegmentedControl.Segment value="board">
            Board
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="list">List</SegmentedControl.Segment>
        </SegmentedControl>
        <Select
          aria-label="Owner"
          value={owner}
          onChange={event => change({ owner: event.target.value, page: '' })}
        >
          <option value="">Everyone</option>
          {(Object.keys(TEAM) as PersonId[]).map(id => (
            <option key={id} value={id}>
              {person(id)}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Service"
          value={service}
          onChange={event => change({ service: event.target.value, page: '' })}
        >
          <option value="">All services</option>
          {SERVICES.map(name => (
            <option key={name}>{name}</option>
          ))}
        </Select>
      </Flex>
      <Block mb="0">
        {list ? (
          <DealTable deals={deals} held={held} change={change} />
        ) : (
          <DealBoard deals={deals} filtered={Boolean(service || owner)} />
        )}
      </Block>
      <AddDeal
        open={adding}
        onClose={() => {
          setPressed(false);
          if (held.add) change({ add: '' });
        }}
        onAdded={() => void refresh()}
      />
    </>
  );
}
