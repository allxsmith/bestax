import { Link } from 'react-router';
import {
  Box,
  Container,
  Paragraph,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { SmallHill } from '../composites/Hills';
import { useIsDesktop, useTitle } from '../composites/hooks';
import { useWatching } from '../composites/watching';
import {
  clock,
  figure,
  sourcesInWords,
  span,
  type SourceDay,
} from '../data/day';

/** Every source, the silent ones first. */
export function SourcesPage() {
  useTitle('Sources');
  const { days, silent } = useWatching();
  const isDesktop = useIsDesktop();
  const rows = [...silent, ...days.filter(day => !day.silence)];
  return (
    <Container className="page-width page-top">
      <Title as="h1" mb="5">
        {sourcesInWords(days.length, silent.length)}
      </Title>
      <Box className="sources">
        {isDesktop ? <Rows rows={rows} /> : <Lines rows={rows} />}
      </Box>
      <Paragraph className="is-quiet page-note">
        Some sources say hello every minute, so silence always means something.
        The others are only busy when people are, and get longer.
      </Paragraph>
    </Container>
  );
}

const Heard = ({ day: { silence } }: { day: SourceDay }) =>
  silence ? (
    <span className="night-tag">
      {silence.isOlder ? 'Over a day ago' : clock(silence.start)}
    </span>
  ) : (
    'Just now'
  );

const Rows = ({ rows }: { rows: SourceDay[] }) => (
  <Table isFullwidth className="sources-table" aria-label="Sources">
    <Thead>
      <Tr>
        <Th>Source</Th>
        <Th>The last day</Th>
        <Th textAlign="right">Lines</Th>
        <Th>Last heard</Th>
        <Th>Silent after</Th>
      </Tr>
    </Thead>
    <Tbody>
      {rows.map(day => (
        <Tr key={day.id}>
          <Th scope="row">
            <Link to={`/sources/${day.id}`}>{day.name}</Link>
            <span className="is-quiet">{day.about}</span>
          </Th>
          <Td className="sources-hill">
            <SmallHill day={day} />
          </Td>
          <Td textAlign="right">{figure(day.total)}</Td>
          <Td>
            <Heard day={day} />
          </Td>
          <Td className="is-quiet">{span(day.quiet)}</Td>
        </Tr>
      ))}
    </Tbody>
  </Table>
);

const Lines = ({ rows }: { rows: SourceDay[] }) => (
  <ul className="lines" aria-label="Sources">
    {rows.map(day => (
      <li key={day.id} className="source-line">
        <div>
          <Link to={`/sources/${day.id}`}>{day.name}</Link>
          <span className="is-quiet">{day.about}</span>
        </div>
        <span>
          <Heard day={day} />
        </span>
        <SmallHill day={day} />
      </li>
    ))}
  </ul>
);
