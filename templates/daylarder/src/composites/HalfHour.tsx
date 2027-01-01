import { Link } from 'react-router';
import { Paragraph, Table, Title } from '@allxsmith/bestax-bulma';
import {
  CIRCUITS,
  HALF_HOURS,
  NOW,
  clock,
  priceAt,
  type CircuitGroup,
} from '../data/building';
import { tally, usualAt } from '../data/figures';
import { slotAt } from '../data/meter';
import { perKwh, tenths } from '../data/write';
import { useKeepOvens } from './hooks';
import { circuitPath } from './paths';
import { Stepper } from './Stepper';
import { SourceMix } from './sources';

/** One half hour, circuit by circuit. The arrows and the list pick it by keyboard. */
export function HalfHour({
  day,
  half,
  group,
  onPick,
}: {
  day: number;
  half: number;
  group: CircuitGroup;
  onPick: (half: number) => void;
}) {
  const keep = useKeepOvens();
  const slot = slotAt(day, half);
  const total = tally([slot], group.circuits);
  const most = total.circuits[0]?.use ?? 0;
  const ends = day === 0 ? NOW : HALF_HOURS;
  const name = (start: number) => `${clock(start)} to ${clock(start + 1)}`;
  const sold = group.id === 'all' && slot.sold >= 0.05 ? slot.sold : 0;
  return (
    <div className="sheet-rest sheet-split has-lead">
      <div>
        <Title as="h3" textSize="5" mb="1">
          {name(half)}
        </Title>
        <Paragraph className="is-quiet" mb="4">
          {tenths(total.use)} kWh used.{' '}
          {total.grid > 0
            ? `${tenths(total.grid)} of it bought, at ${perKwh(priceAt(half))}.`
            : total.use > 0
              ? 'None of it bought.'
              : null}
          {sold ? ` ${tenths(sold)} kWh sold.` : null}
        </Paragraph>
        <Stepper
          label="Half hour"
          before="The half hour before"
          after="The half hour after"
          steps={Array.from({ length: ends }, (_, value) => ({
            value,
            label: name(value),
          }))}
          value={half}
          onChange={onPick}
        />
      </div>
      <Table
        isFullwidth
        isResponsive
        className="figures"
        aria-label={`What drew power from ${name(half)}`}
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
              Usual
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {total.circuits.map(circuit => {
            const usual = usualAt(day, half, circuit.id);
            return (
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
                <Table.Td className="is-quiet is-figure">
                  {usual === null ? '–' : tenths(usual)}
                </Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
    </div>
  );
}
