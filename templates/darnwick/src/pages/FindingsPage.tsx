import { Link, useSearchParams } from 'react-router';
import {
  Box,
  Container,
  SegmentedControl,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { SOURCE, md, service, team } from '../blocks/skelderby-world';
import { SeverityMark } from '../composites/Stitches';
import { useDesk } from '../composites/desk';
import { useIsDesktop, useTitle } from '../composites/hooks';
import { dueOn, teamOf, type Job } from '../data/plan';
import type { Fix } from '../data/tracker';

const ALL = 'all';

interface Row {
  fix: Fix;
  due: Date;
  /** Missing once it's done. */
  job: Job | undefined;
}

const doneWords = ({ job }: Row) =>
  job ? `${md(job.doneOn)}${job.late ? `, ${job.late} late` : ''}` : 'Done';

/** Every finding, soonest due first and the done ones last. */
export function FindingsPage() {
  useTitle('Findings');
  const { fixes, desk, jobs } = useDesk();
  const isDesktop = useIsDesktop();
  const [params, setParams] = useSearchParams();
  const asked = params.get('from');
  const from = asked && Object.hasOwn(SOURCE, asked) ? asked : ALL;

  const rows: Row[] = fixes
    .filter(fix => from === ALL || fix.source === from)
    .map(fix => ({
      fix,
      due: dueOn(fix, desk.promises),
      job: jobs.find(job => job.fix.id === fix.id),
    }))
    .sort(
      (a, b) =>
        Number(!a.job) - Number(!b.job) || a.due.getTime() - b.due.getTime()
    );
  const counts = [
    { value: ALL, name: 'All of them', count: fixes.length },
    ...Object.entries(SOURCE).map(([value, name]) => ({
      value,
      name,
      count: fixes.filter(fix => fix.source === value).length,
    })),
  ];

  return (
    <Container className="page-width page-top">
      <Title as="h1" mb="5">
        What’s wrong, and when it’s mended
      </Title>
      <SegmentedControl
        aria-label="Where the findings came from"
        className="picks"
        hasAddons={false}
        color="primary"
        value={from}
        onChange={value =>
          setParams(value === ALL ? {} : { from: value }, {
            replace: true,
            preventScrollReset: true,
          })
        }
      >
        {counts.map(({ value, name, count }) => (
          <SegmentedControl.Segment key={value} value={value}>
            {name} <span className="picks-count">{count}</span>
          </SegmentedControl.Segment>
        ))}
      </SegmentedControl>
      <Box className="findings">
        {isDesktop ? <Rows rows={rows} /> : <Lines rows={rows} />}
      </Box>
    </Container>
  );
}

const Rows = ({ rows }: { rows: Row[] }) => (
  <Table isFullwidth className="findings-table" aria-label="Findings">
    <Thead>
      <Tr>
        <Th>Id</Th>
        <Th>Finding</Th>
        <Th>Team</Th>
        <Th>Severity</Th>
        <Th textAlign="right">Hours</Th>
        <Th>Due</Th>
        <Th>Done</Th>
      </Tr>
    </Thead>
    <Tbody>
      {rows.map(row => (
        <Tr key={row.fix.id}>
          <Td className="is-quiet">{row.fix.id}</Td>
          <Th scope="row">
            <Link to={`/findings/${row.fix.id}`}>{row.fix.title}</Link>
            <span className="is-quiet">{service(row.fix.service).name}</span>
          </Th>
          <Td>{team(teamOf(row.fix)).name}</Td>
          <Td>
            <SeverityMark severity={row.fix.severity} />
          </Td>
          <Td textAlign="right">{row.fix.hours}</Td>
          <Td>{md(row.due)}</Td>
          <Td className={row.job?.late ? 'is-late' : undefined}>
            {doneWords(row)}
          </Td>
        </Tr>
      ))}
    </Tbody>
  </Table>
);

const Lines = ({ rows }: { rows: Row[] }) => (
  <ul className="lines" aria-label="Findings">
    {rows.map(row => (
      <li key={row.fix.id} className="finding-line">
        <div>
          <Link to={`/findings/${row.fix.id}`}>{row.fix.title}</Link>
          <span className="is-quiet">
            {row.fix.id}, {service(row.fix.service).name}
          </span>
          <SeverityMark severity={row.fix.severity} />
        </div>
        <span className={row.job?.late ? 'is-late' : undefined}>
          {row.job && 'done '}
          {doneWords(row)}
        </span>
      </li>
    ))}
  </ul>
);
