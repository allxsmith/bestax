// A usual month as a river: what comes in on the left, where it goes on the
// right. Each name is written beside its end with its amount.
import type { SankeyLinkProps, SankeyNodeProps } from 'recharts';
import { Sankey } from '@allxsmith/bestax-charts';
import { INCOME, LINES, money, PUT_AWAY, TOTALS, usualOf } from '../plan';
import { Sheet } from './Sheet';
import { useWide } from './useWide';

const KINDS = [
  { name: 'Living', amount: TOTALS.living, color: 'var(--bar-1)' },
  { name: 'Debts', amount: TOTALS.debts, color: 'var(--bar-2)' },
  { name: 'Put away', amount: TOTALS.left, color: 'var(--bar-3)' },
];
const [LIVING, DEBT, AWAY] = KINDS.map(({ color }) => color) as [
  string,
  string,
  string,
];
const MIDDLE = { name: 'Each month', color: 'var(--ridge)' };
const OUT = [
  ...LINES.map(({ name, spent }) => ({
    name,
    amount: usualOf(spent),
    color: LIVING,
  })).sort((a, b) => b.amount - a.amount),
  { name: 'Debts', amount: TOTALS.debts, color: DEBT },
  ...PUT_AWAY.map(each => ({ ...each, color: AWAY })),
];

/** The chart hands a node back by its name, without its color. */
const COLORS: Record<string, string> = Object.fromEntries(
  OUT.map(({ name, color }) => [name, color])
);
const colorOf = ({ name }: { name?: string }) =>
  COLORS[name ?? ''] ?? MIDDLE.color;

const drawLink = (link: SankeyLinkProps) => (
  <path
    d={`M${link.sourceX},${link.sourceY}C${link.sourceControlX},${link.sourceY} ${link.targetControlX},${link.targetY} ${link.targetX},${link.targetY}`}
    fill="none"
    stroke={colorOf(link.payload.target)}
    strokeOpacity={0.28}
    strokeWidth={Math.max(1, link.linkWidth)}
  />
);

export function MonthFlow() {
  const isWide = useWide();
  // A phone has no room for what comes in, which the line above gives.
  const from = isWide
    ? INCOME.map(({ name, amount }) => ({
        name,
        amount,
        color: MIDDLE.color,
      }))
    : [];
  const middle = from.length;
  const nodes = [
    ...from.map(({ name, color }) => ({ name, color })),
    MIDDLE,
    ...OUT.map(({ name, color }) => ({ name, color })),
  ];
  const links = [
    ...from.map(({ amount }, index) => ({
      source: index,
      target: middle,
      value: amount,
    })),
    ...OUT.map(({ amount }, index) => ({
      source: middle,
      target: middle + 1 + index,
      value: amount,
    })),
  ];
  const drawNode = ({ x, y, width, height, payload }: SankeyNodeProps) => (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={Math.max(2, height)}
        rx={2}
        fill={colorOf(payload)}
      />
      {(isWide || payload.name !== MIDDLE.name) && (
        <text
          x={x + width + 8}
          y={y + height / 2}
          dominantBaseline="central"
          className="flow-name"
          fontSize={isWide ? 15.5 : 14}
        >
          <tspan fontWeight="600">{payload.name}</tspan>
          <tspan dx="6" className="flow-amount">
            {money(payload.value)}
          </tspan>
        </text>
      )}
    </g>
  );
  return (
    <Sheet
      title="Where a usual month goes"
      text={`${money(TOTALS.income)} comes in after tax, and ${money(TOTALS.left)} of it gets put away.`}
      action={
        <ul className="key">
          {KINDS.map(({ name, amount, color }) => (
            <li key={name}>
              <span className="key-box" style={{ background: color }} />
              {name} {money(amount)}
            </li>
          ))}
        </ul>
      }
    >
      <Sankey
        label="Where a usual month goes"
        data={{ nodes, links }}
        height={isWide ? 560 : 620}
        nodeWidth={10}
        nodePadding={isWide ? 14 : 16}
        showLabels={false}
        valueFormatter={money}
        chartProps={{
          node: drawNode,
          link: drawLink,
          sort: false,
          iterations: 0,
          margin: { left: 0, right: isWide ? 210 : 172, top: 10, bottom: 10 },
        }}
      />
    </Sheet>
  );
}
