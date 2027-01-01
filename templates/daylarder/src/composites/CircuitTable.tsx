import { Link } from 'react-router';
import { Table } from '@allxsmith/bestax-bulma';
import { CIRCUITS } from '../data/building';
import type { Tally } from '../data/figures';
import { dollars, tenths } from '../data/write';
import { useKeepOvens } from './hooks';
import { circuitPath } from './paths';
import { SourceMix } from './sources';

/** Every circuit counted, with a line to its own page. */
export function CircuitTable({ tally, day }: { tally: Tally; day: number }) {
  const keep = useKeepOvens();
  const most = tally.circuits[0]?.use ?? 0;
  return (
    <Table
      isFullwidth
      isResponsive
      className="figures"
      aria-label="Power by circuit"
    >
      <Table.Thead>
        <Table.Tr>
          <Table.Th scope="col">Circuit</Table.Th>
          <Table.Th scope="col" className="is-mix is-wide-only">
            Where it came from
          </Table.Th>
          <Table.Th scope="col" className="is-figure">
            kWh
          </Table.Th>
          <Table.Th scope="col" className="is-figure">
            Bought
          </Table.Th>
          <Table.Th scope="col" className="is-figure">
            Paid
          </Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {tally.circuits.map(circuit => (
          <Table.Tr key={circuit.id}>
            <Table.Th scope="row">
              <Link to={keep(circuitPath(circuit.id, day))}>
                {CIRCUITS[circuit.id]}
              </Link>
            </Table.Th>
            <Table.Td className="is-mix is-wide-only">
              <SourceMix power={circuit} most={most} />
            </Table.Td>
            <Table.Td className="is-figure">{tenths(circuit.use)}</Table.Td>
            <Table.Td className="is-figure">{tenths(circuit.grid)}</Table.Td>
            <Table.Td className="is-figure">{dollars(circuit.paid)}</Table.Td>
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  );
}
