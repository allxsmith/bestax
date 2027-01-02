import { Link } from 'react-router';
import {
  Box,
  Button,
  DataTable,
  Icon,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { Bristles, Picture } from '../composites/art';
import { Sky } from '../composites/Page';
import { useIsDesktop, useTitle } from '../hooks';
import type { Office, Thing } from '../office';
import {
  byDaysLeft,
  daysLeft,
  isLow,
  isOverdue,
  runningOut,
  valueOf,
} from '../reading';
import { useWork } from '../work';
import { axisDay, capital, many, manyWords, money } from '../write';

/** What there is to do about a thing, in a few words. */
function sayOf(office: Office, thing: Thing) {
  if (thing.coming)
    return `On order, ${isOverdue(office, thing) ? 'was due' : 'comes'} ${axisDay(thing.coming.day)}`;
  if (isLow(office, thing)) return `Takes ${many(thing.lead, 'day')} to get`;
  return daysLeft(thing) < thing.lead + 3 ? 'Order this week' : 'Fine';
}
const onHand = ({ on, unit }: Thing) =>
  `${on.toLocaleString()}${unit ? ` ${unit}` : ''}`;

const MoreButton = ({ thing }: { thing: Thing }) => (
  <Button as={Link} to={`/order/${thing.id}`} size="small">
    {thing.supplier ? 'Order' : 'Make more'}
    <span className="is-sr-only">
      {thing.supplier ? ' ' : ' of '}
      {thing.many}
    </span>
  </Button>
);

function StockTable({ things }: { things: Thing[] }) {
  const { office } = useWork();
  const tone = (thing: Thing) => (isLow(office, thing) ? 'is-bad' : 'is-quiet');
  const columns: DataTableColumn<Thing>[] = [
    {
      id: 'name',
      header: 'What',
      isRowHeader: true,
      sortable: true,
      cell: thing => (
        <span className="stock-name">
          <Picture id={thing.id} />
          <Link to={`/stock/${thing.id}`}>{thing.name}</Link>
        </span>
      ),
    },
    { id: 'at', header: 'Where', sortable: true },
    {
      id: 'on',
      header: 'On hand',
      align: 'right',
      sortable: true,
      cell: thing => <strong className="figure">{onHand(thing)}</strong>,
    },
    { id: 'weekly', header: 'Used a week', align: 'right', sortable: true },
    {
      id: 'left',
      header: 'Days left',
      accessor: daysLeft,
      sortable: true,
      cell: thing => (
        <span className="stock-left">
          <Bristles thing={thing} />
          <strong className={`figure ${isLow(office, thing) ? 'is-bad' : ''}`}>
            {daysLeft(thing)}
          </strong>
        </span>
      ),
    },
    {
      id: 'say',
      header: 'More of it',
      accessor: thing => sayOf(office, thing),
      cell: thing => (
        <span className={tone(thing)}>{sayOf(office, thing)}</span>
      ),
    },
    {
      id: 'do',
      header: 'Do something',
      accessor: () => '',
      align: 'right',
      cell: thing =>
        isLow(office, thing) && !thing.coming ? (
          <MoreButton thing={thing} />
        ) : null,
    },
  ];
  return (
    <DataTable
      className="plain-table stock-table"
      data={things}
      getRowId={thing => thing.id}
      columns={columns}
      caption={<span className="is-sr-only">The stock</span>}
      isFullwidth
      isResponsive={false}
    />
  );
}

export function Stock() {
  const { office } = useWork();
  const isDesktop = useIsDesktop();
  useTitle('Stock');
  const things = byDaysLeft(office);
  const low = runningOut(office);
  const isCounting = office.count !== null;
  return (
    <>
      <Sky
        title={
          low.length
            ? `${capital(manyWords(low.length, 'thing runs', 'things run'))} out before more can come`
            : 'Nothing runs out before more can come'
        }
        lead={`Each bristle is a working day of stock. The blue mark is how long new ones take. ${money(valueOf(office))} is on the shelves, at cost.`}
        actions={
          <>
            <Button as={Link} to="/count">
              <Icon name="clipboard-list" />
              <span>
                {isCounting ? 'Carry on counting' : 'Count the stock'}
              </span>
            </Button>
            <Button as={Link} color="primary" to="/order">
              <Icon name="plus" />
              <span>New order</span>
            </Button>
          </>
        }
      />
      <div className="page">
        <Box className="slab is-flush">
          {isDesktop ? (
            <StockTable things={things} />
          ) : (
            <ul className="stock-list">
              {things.map(thing => {
                const tone = isLow(office, thing) ? 'is-bad' : 'is-quiet';
                return (
                  <li key={thing.id}>
                    <Picture id={thing.id} size={44} />
                    <span className="stock-words">
                      <Link to={`/stock/${thing.id}`}>{thing.name}</Link>
                      <span className={tone}>{sayOf(office, thing)}</span>
                    </span>
                    <span className="stock-many">
                      <strong className="figure">{onHand(thing)}</strong>
                      <span className="is-quiet">{thing.at}</span>
                    </span>
                    <span className="stock-days">
                      <Bristles thing={thing} />
                      <strong
                        className={`figure ${isLow(office, thing) ? 'is-bad' : ''}`}
                      >
                        {many(daysLeft(thing), 'day')}
                      </strong>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Box>
      </div>
    </>
  );
}
