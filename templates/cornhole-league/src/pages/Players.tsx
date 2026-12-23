import { useMemo, useState } from 'react';
import {
  Avatar,
  Block,
  Button,
  Flex,
  Icon,
  SegmentedControl,
  Select,
  Span,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { DataTablePanel } from '../blocks/data-table-panel';
import { saveFile } from '../blocks/file-save';
import { TeamName } from '../blocks/league-kit';
import { Page } from '../composites/Page';
import { PageHead } from '../composites/PageHead';
import { PlayerLink } from '../composites/People';
import { useNarrow } from '../composites/useNarrow';
import { SEASON } from '../data/dates';
import { DIVISIONS, PLAYERS, TEAMS, type Division } from '../data/league';
import { PLAYER_LINES, type PlayerLine } from '../data/season';

function makeColumns(narrow: boolean): DataTableColumn<PlayerLine>[] {
  const all: (DataTableColumn<PlayerLine> & { wide?: boolean })[] = [
    {
      id: 'player',
      header: 'Player',
      sortable: true,
      isRowHeader: true,
      accessor: line => line.player.name,
      // On a phone the team shows under the name, so the search finds it here.
      format: (_name, line) =>
        narrow ? `${line.player.name}, ${line.team.name}` : line.player.name,
      cell: line => (
        <Flex alignItems="center" gap="3">
          {!narrow && (
            <Avatar
              color="primary"
              name={line.player.name}
              size={32}
              aria-hidden
            />
          )}
          <Block mb="0">
            <PlayerLink player={line.player} />
            {narrow && <TeamName team={line.team} size="small" isMuted />}
          </Block>
        </Flex>
      ),
    },
    {
      id: 'team',
      header: 'Team',
      sortable: true,
      wide: true,
      accessor: line => line.team.name,
      cell: line => <TeamName team={line.team} size="small" />,
    },
    {
      id: 'frames',
      header: 'Frames',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      wide: true,
      accessor: line => line.frames,
    },
    {
      id: 'ppf',
      header: 'Pts/frame',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      accessor: line => Number(line.ppf.toFixed(1)),
      cell: line => <Span textWeight="bold">{line.ppf.toFixed(1)}</Span>,
    },
    {
      id: 'inPct',
      header: 'In %',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      wide: true,
      accessor: line => line.inPct,
    },
    {
      id: 'onPct',
      header: 'On %',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      wide: true,
      accessor: line => line.onPct,
    },
    {
      id: 'fours',
      header: '4-bag',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      wide: true,
      accessor: line => line.fours,
    },
    {
      id: 'winPct',
      header: 'Win %',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      wide: true,
      accessor: line => line.winPct,
    },
  ];
  return all.filter(column => !(narrow && column.wide));
}

/** Every column, for the file: a phone's table shows only some of them. */
const ALL_COLUMNS = makeColumns(false);

/** Every thrower's season in a table that sorts, searches, filters by team and division, pages, and saves as CSV. */
export function Players() {
  const narrow = useNarrow();
  const [team, setTeam] = useState('');
  const [division, setDivision] = useState<'all' | Division>('all');
  const [pageSize, setPageSize] = useState(12);
  const rows = useMemo(
    () =>
      PLAYER_LINES.filter(
        line =>
          (!team || line.team.id === team) &&
          (division === 'all' || line.team.division === division)
      ),
    [team, division]
  );
  const columns = useMemo(() => makeColumns(narrow), [narrow]);
  const table = useDataTable({
    columns,
    data: rows,
    getRowId: line => line.player.id,
    defaultSort: [{ id: 'ppf', direction: 'descending' }],
    pageSize,
  });
  // The rows the table shows, in its order, with every column at any width.
  const file = useDataTable({
    columns: ALL_COLUMNS,
    data: table.getRows(),
    getRowId: line => line.player.id,
  });
  return (
    <Page>
      <PageHead
        eyebrow={`${SEASON} · ${PLAYERS.length} throwers`}
        title="Players"
        text="Every thrower's season. Points per frame counts a player's own four bags, before the other side's cancel them."
      />
      <DataTablePanel
        table={table}
        label="Player stats"
        noun="players"
        searchLabel="Search players"
        pageSizes={[12, 24]}
        onPageSizeChange={setPageSize}
        filters={
          <>
            <Select
              aria-label="Team"
              iconLeftName="people-group"
              value={team}
              onChange={event => {
                setTeam(event.target.value);
                table.setPage(1);
              }}
            >
              <option value="">All teams</option>
              {TEAMS.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
            <SegmentedControl
              color="primary"
              aria-label="Division"
              value={division}
              onChange={value => {
                setDivision(value as 'all' | Division);
                table.setPage(1);
              }}
            >
              <SegmentedControl.Segment value="all">
                All
              </SegmentedControl.Segment>
              {DIVISIONS.map(d => (
                <SegmentedControl.Segment key={d} value={d}>
                  {d}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          </>
        }
        tools={
          <Button
            onClick={() =>
              saveFile('clovermead-players.csv', file.toCSV(), 'text/csv')
            }
          >
            <Icon name="download" />
            <Span>CSV</Span>
          </Button>
        }
      />
    </Page>
  );
}
