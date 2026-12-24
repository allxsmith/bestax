import { Span } from '@allxsmith/bestax-bulma';
import { StatBody } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { machine } from '../data/chain.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useNode } from '../useNode.tsx';

export function Machine({ id }: { id: RowId }) {
  const { node, moments, at } = useNode();
  const { cpu, memory, disk, traffic } = machine(node);
  const tiles = [
    { id: 'cpu', title: 'CPU', unit: '%', figure: cpu },
    { id: 'memory', title: 'Memory', unit: '%', figure: memory },
    { id: 'disk', title: 'Disk writes', unit: 'MB/s', figure: disk },
    { id: 'traffic', title: 'Network', unit: 'Mb/s', figure: traffic },
  ];
  return (
    <DashRow
      {...rowProps(id)}
      summary={
        <>
          <Span>CPU {Math.round(cpu(at))}%</Span>
          <Span>Memory {Math.round(memory(at))}%</Span>
        </>
      }
    >
      <DashLine id="machine-line" tiles>
        {tiles.map(({ id: own, title, unit, figure }) => (
          <DashPanel key={own} id={own} title={title} compact>
            <StatBody
              value={Math.round(figure(at))}
              unit={unit}
              trend={moments.times.map(figure)}
              trendLabel={`${title} over the range`}
            />
          </DashPanel>
        ))}
      </DashLine>
    </DashRow>
  );
}
