import { useMemo } from 'react';
import { Span } from '@allxsmith/bestax-bulma';
import {
  BarGauge,
  GaugeBody,
  StatBody,
  TimeSeries,
  firingIn,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import {
  behind,
  byRegion,
  headAt,
  isDown,
  paceRows,
  peersOf,
  recentPace,
  restartMark,
  waiting,
} from '../data/chain.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useNode } from '../useNode.tsx';

const HOUR = 3_600_000;
const whole = (value: number) => Math.round(value).toLocaleString('en-US');

const LINES: TimeSeriesLine[] = [
  { name: 'pace', label: 'Seconds between blocks', color: 'link', type: 'bar' },
  { name: 'peers', label: 'Peers', color: 'primary' },
];

export function Sync({ id }: { id: RowId }) {
  const { network, node, rules, moments, at } = useNode();
  const rows = useMemo(() => paceRows(node, moments), [node, moments]);
  const late = behind(node, at);
  const down = isDown(node, at);
  const synced = !down && late === 0;
  const heightAt = (time: number) =>
    Math.max(0, headAt(network, time) - behind(node, time));
  const head = heightAt(at);
  const before = heightAt(at - HOUR);
  const now = peersOf(node)(at);
  const inbound = now.filter(peer => peer.isInbound).length;
  const queue = waiting(network);
  const change = Math.round(queue(at) - queue(at - HOUR));
  // Every third moment is enough for a tile's trend.
  const every = <T,>(list: readonly T[]) =>
    list.filter((_, k) => (list.length - 1 - k) % 3 === 0);
  const statusOf = (name: string) => {
    const state = rules.find(rule => rule.id === name)?.state;
    return state === 'firing' || state === 'pending' ? state : undefined;
  };
  const regions = byRegion(now);
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={
        <>
          <Span>Height {head.toLocaleString('en-US')}</Span>
          <Span>
            {down ? 'Down' : synced ? 'In sync' : `${whole(late)} behind`}
          </Span>
        </>
      }
    >
      <DashLine id="sync-figures" tiles>
        <DashPanel
          id="height"
          title="Block height"
          compact
          tone={synced ? 'success' : 'danger'}
        >
          <StatBody
            value={head.toLocaleString('en-US')}
            delta={`+${whole(head - before)}`}
            note="in the last hour"
          />
        </DashPanel>
        <DashPanel
          id="behind"
          title="Blocks behind"
          compact
          status={statusOf('behind')}
        >
          <StatBody
            value={whole(late)}
            note={
              synced ? (
                <PaleTag color="success" isRounded>
                  In sync
                </PaleTag>
              ) : down ? (
                'Down for a restart'
              ) : (
                `Winning back ${node.catchUp} a minute`
              )
            }
            trend={every(moments.times).map(time => behind(node, time))}
            trendLabel="Blocks behind over the range"
          />
        </DashPanel>
        <DashPanel
          id="peers-now"
          title="Peers"
          compact
          status={statusOf('lonely')}
        >
          <StatBody
            value={now.length}
            unit={`/ ${node.slots}`}
            note={`${inbound} in, ${now.length - inbound} out`}
            trend={every(rows).map(row => row.peers)}
            trendLabel="Peers over the range"
          />
        </DashPanel>
        <DashPanel id="unconfirmed" title="Unconfirmed" compact>
          <StatBody
            value={whole(queue(at))}
            unit="txs"
            delta={`${change < 0 ? '−' : '+'}${whole(Math.abs(change))}`}
            note="on an hour ago"
            trend={every(moments.times).map(queue)}
            trendLabel="Unconfirmed transactions over the range"
          />
        </DashPanel>
        <DashPanel id="pace" title="Between blocks" compact>
          <StatBody
            value={recentPace(network, at, 100).toFixed(1)}
            unit="s"
            note="mean of the last 100"
            trend={every(rows).map(row => row.pace)}
            trendLabel="Seconds between blocks over the range"
          />
        </DashPanel>
        <DashPanel id="chain-data" title="Chain data" compact>
          <GaugeBody
            value={(node.data / node.disk) * 100}
            display={`${Math.round((node.data / node.disk) * 100)}%`}
            label="Disk the chain data takes"
            thresholds={{ warning: 80, danger: 92 }}
            note={`${(node.data / 1000).toFixed(2)} of ${node.disk / 1000} TB`}
          />
        </DashPanel>
      </DashLine>
      <DashLine id="sync-line" sizes={[66, 34]}>
        <DashPanel
          id="pace-peers"
          title="Seconds between blocks, and peers"
          info="The network sets the pace of blocks. The peers are this node's."
          hasLegend
          data={seriesData(rows, LINES)}
        >
          <TimeSeries
            label="Seconds between blocks, and peers"
            data={rows}
            series={LINES}
            marks={restartMark(node, moments)}
          />
        </DashPanel>
        <DashPanel
          id="regions"
          title="Peers by region"
          data={{
            columns: [
              { key: 'region', label: 'Region' },
              { key: 'count', label: 'Peers' },
            ],
            rows: regions.map(row => ({ ...row })),
          }}
        >
          <BarGauge
            color="primary"
            rows={regions.map(({ region, count }) => ({
              label: region,
              value: count,
              max: Math.max(1, ...regions.map(row => row.count)),
              display: String(count),
            }))}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
