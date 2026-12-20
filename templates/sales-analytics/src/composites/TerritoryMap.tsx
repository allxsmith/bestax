// The territories on the invented land, each shaded by how far it is
// toward its target: a ChoroplethChart on the flat shapes in data/map.ts.
import { ChoroplethChart } from '@allxsmith/bestax-charts';
import { LAND } from '../data/map';

export function TerritoryMap({
  data,
  height = 320,
}: {
  data: { id: string; attainment: number }[];
  height?: number;
}) {
  return (
    <ChoroplethChart
      label="Attainment by territory"
      shapes={LAND}
      projection="identity"
      shapeKey={{ region: 'id', name: 'properties.name' }}
      data={data}
      dataKey={{ region: 'id', value: 'attainment' }}
      domain={[55, 120]}
      highColor="primary"
      regionLabel="Territory"
      valueLabel="Of target"
      valueFormatter={value => `${value}%`}
      height={height}
    />
  );
}
