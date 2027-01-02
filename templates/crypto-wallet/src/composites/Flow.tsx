import type { ComponentProps } from 'react';
import { Sankey, type SankeyChartNode } from '@allxsmith/bestax-charts';
import { money } from '../format.ts';
import { usePurse } from '../purse.tsx';
import { coinColor } from './marks.tsx';
import { useIsUnder } from './useIsUnder.ts';

type Options = NonNullable<ComponentProps<typeof Sankey>['chartProps']>;
type DrawNode = Extract<Options['node'], (props: never) => unknown>;
type DrawLink = Extract<Options['link'], (props: never) => unknown>;

const OWN = 'var(--own)';
const WITHIN = 'var(--within)';
const ONLY_YOU = 'Only you';

/**
 * A flow in the color of where it goes: a Sankey's own are colored by where
 * they come from, and what matters here is who can move it. It is a filled
 * ribbon, because a wide line folds over itself where a phone leaves the curve
 * little room.
 */
const drawLink: DrawLink = ({
  sourceX,
  targetX,
  sourceY,
  targetY,
  sourceControlX,
  targetControlX,
  linkWidth,
  payload,
}) => {
  const isOwn = payload.target.name === ONLY_YOU;
  const half = Math.max(linkWidth, 2) / 2;
  const over = `M${sourceX},${sourceY - half}C${sourceControlX},${sourceY - half} ${targetControlX},${targetY - half} ${targetX},${targetY - half}`;
  const back = `V${targetY + half}C${targetControlX},${targetY + half} ${sourceControlX},${sourceY + half} ${sourceX},${sourceY + half}Z`;
  return (
    <path
      className="recharts-sankey-link"
      d={over + back}
      fill={isOwn ? OWN : WITHIN}
      fillOpacity={isOwn ? 0.32 : 0.8}
    />
  );
};

/** Your coins on the left, and on the right who can move them. */
export function Flow() {
  const { reach } = usePurse();
  const isNarrow = useIsUnder(600);
  const isTiny = useIsUnder(375);
  const coinNames = [
    ...new Set(reach.flows.map(({ holding }) => holding.coin)),
  ];
  const siteNames = [
    ...new Set(reach.flows.flatMap(({ site }) => (site ? [site] : []))),
  ];
  const nodes: SankeyChartNode[] = [
    ...coinNames.map(name => ({
      name,
      color: coinColor(
        reach.flows.find(({ holding }) => holding.coin === name)!.holding.symbol
      ),
    })),
    { name: ONLY_YOU, color: OWN },
    ...siteNames.map(name => ({ name, color: WITHIN })),
  ];
  // What sites can take is drawn last, over the wide flows that stay yours.
  const flows = reach.flows.toSorted(
    (a, b) => Number(Boolean(a.site)) - Number(Boolean(b.site))
  );
  const isTaker = (index: number) => index >= coinNames.length;

  const drawNode: DrawNode = ({ x, y, width, height, payload, index }) => {
    const beside = isTaker(index) ? x + width + 10 : x - 10;
    const anchor = isTaker(index) ? 'start' : 'end';
    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={Math.max(height, 3)}
          rx={2}
          fill={nodes[index].color}
        />
        <text
          x={beside}
          y={y + height / 2 - 3}
          textAnchor={anchor}
          className="flow-name"
        >
          {payload.name}
        </text>
        <text
          x={beside}
          y={y + height / 2 + 14}
          textAnchor={anchor}
          className="flow-worth"
        >
          {money(payload.value)}
        </text>
      </g>
    );
  };

  return (
    <Sankey
      className="flow"
      label="Who can move what you have"
      labels={{
        source: 'What you have',
        target: 'Who can move it',
        value: 'Worth',
      }}
      data={{
        nodes,
        links: flows.map(({ holding, site, worth }) => ({
          source: coinNames.indexOf(holding.coin),
          target: nodes.findIndex(({ name }) => name === (site ?? ONLY_YOU)),
          value: worth,
        })),
      }}
      valueFormatter={money}
      height={
        siteNames.length ? Math.max(430, 62 * (siteNames.length + 1) + 60) : 240
      }
      nodeWidth={12}
      nodePadding={isNarrow ? 34 : 36}
      showLabels={false}
      chartProps={{
        sort: false,
        margin: {
          left: isTiny ? 62 : isNarrow ? 76 : 90,
          right: isTiny ? 108 : isNarrow ? 128 : 150,
          top: 14,
          bottom: 18,
        },
        node: drawNode,
        link: drawLink,
      }}
    />
  );
}
