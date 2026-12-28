// The invented networks and the nodes the dashboard watches. chain.ts turns
// these into blocks, peers and figures.

export interface Network {
  id: string;
  /** Seeds its blocks, so each network has its own. */
  seed: number;
  /** Seconds between blocks, on average. */
  pace: number;
  /** The height it had reached when the page opened. */
  height: number;
  /** Transactions in a block, and waiting for one, on average. */
  transactions: number;
  waiting: number;
}

export const NETWORKS: Network[] = [
  {
    id: 'mainnet',
    seed: 5,
    pace: 12,
    height: 21_402_118,
    transactions: 168,
    waiting: 3900,
  },
  {
    id: 'testnet',
    seed: 47,
    pace: 6,
    height: 8_114_620,
    transactions: 24,
    waiting: 110,
  },
];

export interface NodeSpec {
  id: string;
  network: string;
  /** Seeds its figures, so each node has its own. */
  seed: number;
  version: string;
  /** How many peers it takes, and how many it usually has. */
  slots: number;
  peers: number;
  /** Gigabytes of chain data it holds, and its disk's size. */
  data: number;
  disk: number;
  /** Its last restart: minutes before the page opened, and the minutes it was down. */
  restart: { minutesAgo: number; minutes: number; label: string };
  /** The blocks it wins back a minute while it's behind. */
  catchUp: number;
}

export const NODES: NodeSpec[] = [
  {
    id: 'node-ams-2',
    network: 'mainnet',
    seed: 11,
    version: '2.4.1',
    slots: 50,
    peers: 47,
    data: 1810,
    disk: 4000,
    restart: { minutesAgo: 86, minutes: 9, label: 'Restarted for 2.4.1' },
    catchUp: 60,
  },
  {
    id: 'node-sgp-1',
    network: 'mainnet',
    seed: 23,
    version: '2.4.0',
    slots: 50,
    peers: 39,
    data: 3460,
    disk: 4000,
    restart: { minutesAgo: 290, minutes: 252, label: 'Down for a disk swap' },
    catchUp: 9,
  },
  {
    id: 'node-test-1',
    network: 'testnet',
    seed: 31,
    version: '2.5.0-rc.1',
    slots: 25,
    peers: 18,
    data: 212,
    disk: 1000,
    restart: { minutesAgo: 1900, minutes: 4, label: 'Restarted' },
    catchUp: 120,
  },
];

export const REGIONS = [
  'Europe',
  'North America',
  'Asia Pacific',
  'Elsewhere',
] as const;
export type Region = (typeof REGIONS)[number];
