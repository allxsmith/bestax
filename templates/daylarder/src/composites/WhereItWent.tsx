import type { LabelProps } from 'recharts';
import { Sankey, type SankeyChartNode } from '@allxsmith/bestax-charts';
import { CIRCUITS } from '../data/building';
import type { Tally } from '../data/figures';
import { tenths, whole } from '../data/write';
import { useIsPhone } from './hooks';
import { COLORS } from './sources';

/** The power's way from the roof and the grid, some through the battery, to what used it. */
export function WhereItWent({
  tally,
  hasSpare,
}: {
  tally: Tally;
  hasSpare: boolean;
}) {
  const isPhone = useIsPhone();
  const quiet = 'var(--bulma-text-weak)';
  const nodes: (SankeyChartNode & { isEnd?: boolean })[] = [];
  const links: { source: number; target: number; value: number }[] = [];
  const nodeOf = (name: string, color: string, isEnd = false) => {
    const found = nodes.findIndex(node => node.name === name);
    return found >= 0 ? found : nodes.push({ name, color, isEnd }) - 1;
  };
  const roof = () => nodeOf('The roof', COLORS.sun);
  const grid = () => nodeOf('The grid', COLORS.grid);
  const battery = () => nodeOf('The battery', COLORS.battery);
  const flow = (source: () => number, target: () => number, value: number) => {
    if (value >= 0.05)
      links.push({ source: source(), target: target(), value });
  };

  // What went in and never came out is in there still, or was lost on the
  // way, and what came out without going in was there from the days before.
  const kept = tally.stored - tally.battery;
  if (hasSpare) {
    flow(roof, battery, tally.stored);
    flow(
      () => nodeOf('Held from before', COLORS.stored),
      battery,
      Math.max(0, -kept)
    );
  }
  for (const circuit of tally.circuits) {
    const end = () => nodeOf(CIRCUITS[circuit.id], quiet, true);
    flow(roof, end, circuit.sun);
    flow(battery, end, circuit.battery);
    flow(grid, end, circuit.grid);
  }
  if (hasSpare) {
    flow(roof, () => nodeOf('Sold', COLORS.sold, true), tally.sold);
    flow(
      battery,
      () => nodeOf('Still in store, or lost', COLORS.stored, true),
      kept
    );
  }

  const through = nodes.map((_, index) => {
    const of = (side: 'source' | 'target') =>
      links
        .filter(link => link[side] === index)
        .reduce((total, link) => total + link.value, 0);
    return Math.max(of('source'), of('target'));
  });

  // The chart's own names, with the kWh after each.
  const nodeLabel = ({ index, viewBox }: LabelProps) => {
    const node = nodes[Number(index)];
    if (!node) return <g />;
    const box = viewBox as {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    return (
      <text
        x={node.isEnd ? box.x - 6 : box.x + box.width + 6}
        y={box.y + box.height / 2}
        textAnchor={node.isEnd ? 'end' : 'start'}
        dominantBaseline="central"
        fill="var(--bulma-text-strong)"
        stroke="var(--bulma-scheme-main)"
        strokeWidth={3}
        strokeLinejoin="round"
        paintOrder="stroke"
        fontSize={13}
        pointerEvents="none"
      >
        {node.name} {whole(through[Number(index)] ?? 0)}
      </text>
    );
  };

  return (
    <Sankey
      label="Where the power went"
      data={{ nodes, links }}
      valueFormatter={tenths}
      unit=" kWh"
      height={isPhone ? 460 : 430}
      nodePadding={isPhone ? 18 : 20}
      linkOpacity={0.36}
      chartProps={{
        label: nodeLabel,
        sort: false,
        margin: { top: 8, right: 0, bottom: 8, left: 0 },
      }}
    />
  );
}
