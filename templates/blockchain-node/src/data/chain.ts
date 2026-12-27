// The figures, worked out from a node and a moment. A block is a function of
// its height and arrives at a time of its own, so the height, the time
// between blocks and the table of them always agree, and every range shows
// the same past. A real node answers the same questions, so each function
// here is a call to replace.
import { watch, type AlertRule } from '../blocks/dashboard-panels';
import { formatAge, signal, type Moments } from '../blocks/dashboard-shell';
import { between, seeded } from '../blocks/live-data';
import {
  NETWORKS,
  NODES,
  REGIONS,
  type Network,
  type NodeSpec,
  type Region,
} from './nodes.ts';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** When nodes.ts was true: heights and restarts are counted from here. */
const OPENED = Date.now();

const round = (value: number, places = 0) =>
  Math.round(value * 10 ** places) / 10 ** places;

export const networkOf = (node: NodeSpec): Network =>
  NETWORKS.find(({ id }) => id === node.network) ?? NETWORKS[0];

export const nodesOf = (network: Network) =>
  NODES.filter(node => node.network === network.id);

// ---------------------------------------------------------------- blocks

/** How early or late blocks run against their pace, which wanders by a few seconds. */
const drifts = new Map(
  NETWORKS.map(network => [
    network.id,
    signal(network.seed, {
      base: 0,
      spread: network.pace * 3.2,
      min: -Infinity,
    }),
  ])
);

/** When a network's block arrived, in milliseconds. */
function arrivedAt(network: Network, height: number) {
  const due = OPENED + (height - network.height) * network.pace * SECOND;
  return due + (drifts.get(network.id)?.(due) ?? 0) * SECOND;
}

/** The height a network had reached by a moment, or -1 before its first block. */
export function headAt(network: Network, time: number) {
  let height =
    network.height + Math.ceil((time - OPENED) / (network.pace * SECOND)) + 4;
  while (height >= 0 && arrivedAt(network, height) > time) height -= 1;
  return Math.max(-1, height);
}

/** The mean seconds between a network's blocks from one moment to another, or 0 with none. */
export function pace(network: Network, from: number, to: number) {
  const blocks = headAt(network, to) - headAt(network, from);
  return blocks === 0 ? 0 : (to - from) / SECOND / blocks;
}

/** The mean seconds between a network's last `count` blocks. */
export function recentPace(network: Network, at: number, count: number) {
  const head = headAt(network, at);
  const last = Math.min(count, head);
  return last <= 0
    ? 0
    : (arrivedAt(network, head) - arrivedAt(network, head - last)) /
        SECOND /
        last;
}

/** Whether a node was stopped for its restart at a moment. */
export function isDown({ restart }: NodeSpec, time: number) {
  const since = (time - OPENED) / MINUTE + restart.minutesAgo;
  return since >= 0 && since < restart.minutes;
}

/** How many of its network's blocks a node has missed by a moment, since its restart. */
function missed({ restart }: NodeSpec, network: Network, time: number) {
  const began = OPENED - restart.minutesAgo * MINUTE;
  const back = began + restart.minutes * MINUTE;
  return headAt(network, Math.min(time, back)) - headAt(network, began);
}

/** How many blocks a node is behind its network's head at a moment. */
export function behind(node: NodeSpec, time: number) {
  const { minutesAgo, minutes } = node.restart;
  const since = (time - OPENED) / MINUTE + minutesAgo;
  const wonBack = Math.max(0, since - minutes) * node.catchUp;
  // Long since back, it has nothing left to win.
  if (since < 0 || wonBack > (minutes * 90) / networkOf(node).pace) return 0;
  return Math.max(0, missed(node, networkOf(node), time) - Math.round(wonBack));
}

export interface Block {
  height: number;
  hash: string;
  transactions: number;
  /** Kilobytes. */
  size: number;
  /** Milliseconds the node took to check it and store it. */
  took: number;
  arrived: number;
}

function blockAt(network: Network, height: number): Block {
  const draw = seeded(network.seed * 7919 + height);
  const hash = Array.from({ length: 4 }, () =>
    Math.floor(draw() * 0x10000)
      .toString(16)
      .padStart(4, '0')
  ).join('');
  const transactions = Math.round(
    network.transactions * between(draw, 0.45, 1.6)
  );
  return {
    height,
    hash: `0x${hash.slice(0, 8)}…${hash.slice(8, 14)}`,
    transactions,
    size: Math.round(transactions * between(draw, 0.44, 0.62)),
    took: Math.round(6 + transactions * between(draw, 0.15, 0.24)),
    arrived: arrivedAt(network, height),
  };
}

/** The newest blocks a node has, newest first. */
export function latestBlocks(node: NodeSpec, at: number, count: number) {
  const network = networkOf(node);
  const top = headAt(network, at) - behind(node, at);
  return Array.from({ length: Math.min(count, top + 1) }, (_, k) =>
    blockAt(network, top - k)
  );
}

/** Transactions waiting for a block. */
export const waiting = (network: Network) =>
  signal(network.seed + 40, {
    base: network.waiting,
    spread: network.waiting * 0.3,
    day: network.waiting * 0.12,
  });

/** How long ago something was, as `4 s ago` or `3 min ago`. */
export function formatAgo(from: number, to: number) {
  const seconds = Math.max(0, Math.round((to - from) / SECOND));
  return seconds < 60 ? `${seconds} s ago` : `${formatAge(seconds / 60)} ago`;
}

// ---------------------------------------------------------------- peers

export interface Peer {
  id: string;
  region: Region;
  /** Whether it called this node, or this node called it. */
  isInbound: boolean;
  version: string;
  /** Milliseconds a message takes there and back. */
  ping: number;
}

const VERSIONS = ['2.4.1', '2.4.1', '2.4.0', '2.4.1', '2.3.6'];
const NEAR = { Europe: 18, 'North America': 86, 'Asia Pacific': 168 };

/** A peer for each of a node's slots, in the order they fill. */
const PEERS = new Map(
  NODES.map(node => {
    const draw = seeded(node.seed);
    return [
      node.id,
      Array.from({ length: node.slots }, (): Peer => {
        const lot = draw();
        const region =
          REGIONS[lot < 0.44 ? 0 : lot < 0.74 ? 1 : lot < 0.93 ? 2 : 3];
        const near = region === 'Elsewhere' ? 210 : NEAR[region];
        return {
          id: Math.floor(draw() * 0x100000000)
            .toString(16)
            .padStart(8, '0'),
          region,
          isInbound: draw() < 0.65,
          version: VERSIONS[Math.floor(draw() * VERSIONS.length)],
          ping: Math.round(near * between(draw, 0.6, 1.5)),
        };
      }),
    ];
  })
);

/** The peers a node is talking to at a moment: none while it's down, then a few more each minute. */
export function peersOf(node: NodeSpec) {
  const usual = signal(node.seed + 10, {
    base: node.peers,
    spread: node.slots * 0.08,
    max: node.slots,
  });
  const all = PEERS.get(node.id) ?? [];
  return (time: number): Peer[] => {
    const { minutesAgo, minutes } = node.restart;
    const since = (time - OPENED) / MINUTE + minutesAgo;
    const back =
      since < 0
        ? 1
        : since < minutes
          ? 0
          : 1 - Math.exp(-(since - minutes) / 7);
    return all.slice(0, Math.round(usual(time) * back));
  };
}

export const byRegion = (peers: readonly Peer[]) =>
  REGIONS.map(region => ({
    region,
    count: peers.filter(peer => peer.region === region).length,
  }));

// ---------------------------------------------------------------- charts

/** Seconds between blocks up to each moment, and the peers at it. */
export function paceRows(node: NodeSpec, { times, labels }: Moments) {
  const network = networkOf(node);
  const peers = peersOf(node);
  const apart = times[1] - times[0];
  return times.map((time, k) => ({
    time: labels[k],
    pace: round(pace(network, time - apart, time), 1),
    peers: peers(time).length,
  }));
}

export function peerRows(node: NodeSpec, { times, labels }: Moments) {
  const peers = peersOf(node);
  return times.map((time, k) => {
    const now = peers(time);
    const inbound = now.filter(peer => peer.isInbound).length;
    return { time: labels[k], inbound, outbound: now.length - inbound };
  });
}

/** The restart, at the charts' nearest moment, when the range holds it. */
export function restartMark(node: NodeSpec, { times, labels }: Moments) {
  const began = OPENED - node.restart.minutesAgo * MINUTE;
  if (began < times[0] || began > times[times.length - 1]) return [];
  const apart = times.map(time => Math.abs(time - began));
  return [
    {
      time: labels[apart.indexOf(Math.min(...apart))],
      label: node.restart.label,
    },
  ];
}

// ---------------------------------------------------------------- the machine

/** What the node asks of its machine, which is next to nothing while it's down and more while it catches up. */
export function machine(node: NodeSpec) {
  const figure = (
    offset: number,
    base: number,
    { idle, busy }: { idle: number; busy: number }
  ) => {
    const usual = signal(node.seed + offset, { base, spread: base * 0.35 });
    return (time: number) =>
      isDown(node, time)
        ? idle
        : usual(time) * (behind(node, time) > 0 ? busy : 1);
  };
  return {
    /** Percent of its processors, and of its memory. */
    cpu: figure(60, 22, { idle: 1, busy: 2.6 }),
    memory: figure(61, 58, { idle: 6, busy: 1.12 }),
    /** Megabytes a second written, and megabits a second sent and received. */
    disk: figure(62, 14, { idle: 0, busy: 5 }),
    traffic: figure(63, 38, { idle: 0, busy: 3.4 }),
  };
}

// ---------------------------------------------------------------- alerts

const FEWEST = 10;
const FURTHEST = 5;

export function alertRules(
  node: NodeSpec,
  at: number
): (AlertRule & { row: 'sync' | 'peers' })[] {
  const peers = peersOf(node);
  return [
    {
      id: 'behind',
      row: 'sync',
      name: 'Behind its network',
      summary: `More than ${FURTHEST} blocks for 10 minutes`,
      ...watch(time => behind(node, time), {
        limit: FURTHEST,
        hold: 10,
        at,
        format: value => `${value.toLocaleString('en-US')} blocks`,
      }),
    },
    {
      id: 'lonely',
      row: 'peers',
      name: 'Too few peers',
      summary: `Under ${FEWEST} for 5 minutes`,
      // Counted down from the limit, since a rule fires on what's over it.
      ...watch(time => FEWEST - peers(time).length, {
        limit: 0,
        hold: 5,
        at,
        format: () => `${peers(at).length} peers`,
      }),
    },
  ];
}

/** How a node is doing at a moment, as the Node variable's dot says it. */
export function stateOf(node: NodeSpec, at: number) {
  const states = alertRules(node, at).map(rule => rule.state);
  return isDown(node, at) || states.includes('firing')
    ? 'danger'
    : states.includes('pending')
      ? 'warning'
      : 'success';
}
