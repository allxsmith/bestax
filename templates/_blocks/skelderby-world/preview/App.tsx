import {
  Container,
  Paragraph,
  Section,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import {
  COMPANY,
  FINDINGS,
  SOURCE,
  TEAMS,
  due,
  md,
  service,
  sum,
  team,
  teamOf,
} from './blocks/skelderby-world';

// The block on its own: the company's findings, soonest due first, and what
// each team has to do.
const SOONEST = [...FINDINGS].sort(
  (a, b) => due(a).getTime() - due(b).getTime()
);

export default function App() {
  return (
    <Section>
      <Container>
        <Title>{COMPANY.name}</Title>
        <Paragraph mb="5">
          {FINDINGS.length} findings in {TEAMS.length} teams, about{' '}
          {sum(FINDINGS.map(one => one.hours))} hours to fix. All of it is made
          up.
        </Paragraph>
        <Table
          isFullwidth
          isResponsive
          aria-label="Findings, soonest due first"
        >
          <Thead>
            <Tr>
              <Th>Id</Th>
              <Th>Finding</Th>
              <Th>Team</Th>
              <Th>Severity</Th>
              <Th>Found by</Th>
              <Th textAlign="right">Hours</Th>
              <Th>Due</Th>
            </Tr>
          </Thead>
          <Tbody>
            {SOONEST.map(one => (
              <Tr key={one.id}>
                <Td>{one.id}</Td>
                <Th scope="row">
                  {one.title}
                  <Span display="block" textColor="grey" textWeight="normal">
                    {service(one.service).name}
                  </Span>
                </Th>
                <Td>{team(teamOf(one)).name}</Td>
                <Td>{one.severity}</Td>
                <Td>{SOURCE[one.source]}</Td>
                <Td textAlign="right">{one.hours}</Td>
                <Td>{md(due(one))}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </Container>
    </Section>
  );
}
