// The invented clusters the dashboard watches: their nodes, what's deployed
// on them and the volumes that hold their data. cluster.ts turns these into figures.

export interface NodeSpec {
  name: string;
  pool: 'general' | 'memory' | 'batch';
  /** Processor cores, and gigabytes of memory, that pods can ask for. */
  cores: number;
  memory: number;
}

export interface Deployment {
  name: string;
  namespace: Namespace;
  replicas: number;
  /** What each pod asks for: cores, and gigabytes of memory. */
  cores: number;
  memory: number;
  /** How much of what it asks for it usually uses, in percent. */
  load: number;
  /** Whether one of its pods keeps crashing. */
  crashing?: boolean;
}

/** Jobs that queue for a node with more room than most pods need. */
export interface Queue {
  name: string;
  namespace: Namespace;
  /** What each asks for: cores, and gigabytes of memory. */
  cores: number;
  memory: number;
  /** How many it usually has waiting while no node has that room. */
  length: number;
}

export interface Volume {
  name: string;
  namespace: Namespace;
  /** Gigabytes: its size, what's used now, and what it fills by in a day. */
  size: number;
  used: number;
  perDay: number;
}

export interface Cluster {
  id: string;
  /** Seeds its figures, so each cluster has its own. */
  seed: number;
  nodes: NodeSpec[];
  deployments: Deployment[];
  queues: Queue[];
  volumes: Volume[];
}

export const NAMESPACES = [
  'shop',
  'payments',
  'search',
  'platform',
  'batch',
] as const;
export type Namespace = (typeof NAMESPACES)[number];

/** `count` nodes of a pool, named from `a1` on. */
const pool = (
  letter: string,
  count: number,
  spec: Omit<NodeSpec, 'name'>
): NodeSpec[] =>
  Array.from({ length: count }, (_, k) => ({
    name: `node-${letter}${k + 1}`,
    ...spec,
  }));

const app = (
  namespace: Namespace,
  name: string,
  replicas: number,
  [cores, memory]: [number, number],
  load: number,
  rest: Pick<Deployment, 'crashing'> = {}
): Deployment => ({ namespace, name, replicas, cores, memory, load, ...rest });

export const CLUSTERS: Cluster[] = [
  {
    id: 'harbor-prod',
    seed: 17,
    nodes: [
      ...pool('a', 4, { pool: 'general', cores: 8, memory: 32 }),
      ...pool('b', 4, { pool: 'memory', cores: 8, memory: 48 }),
      ...pool('c', 4, { pool: 'batch', cores: 8, memory: 16 }),
    ],
    deployments: [
      app('shop', 'storefront', 12, [0.5, 1], 61),
      app('shop', 'cart', 8, [0.5, 1], 47),
      app('shop', 'checkout', 8, [0.75, 1.5], 58),
      app('shop', 'images', 6, [1, 2], 66),
      app('payments', 'ledger', 6, [1, 3], 78, { crashing: true }),
      app('payments', 'gateway', 6, [0.5, 1], 52),
      app('search', 'search-api', 8, [1, 4], 54),
      app('search', 'index', 4, [2, 16], 70),
      app('platform', 'ingest', 6, [1, 4], 39),
      app('platform', 'metrics', 4, [1, 8], 63),
      app('platform', 'events', 3, [1, 12], 44),
      app('batch', 'reports', 4, [1, 4], 72),
      app('batch', 'thumbnails', 6, [0.5, 2], 81),
    ],
    queues: [
      { name: 'retrain', namespace: 'batch', cores: 6, memory: 28, length: 2 },
    ],
    volumes: [
      { name: 'index-0', namespace: 'search', size: 500, used: 312, perDay: 3 },
      { name: 'index-1', namespace: 'search', size: 500, used: 408, perDay: 4 },
      { name: 'ledger', namespace: 'payments', size: 200, used: 96, perDay: 1 },
      {
        name: 'metrics',
        namespace: 'platform',
        size: 1000,
        used: 710,
        perDay: 9,
      },
      {
        name: 'events',
        namespace: 'platform',
        size: 400,
        used: 148,
        perDay: 2,
      },
      { name: 'uploads', namespace: 'shop', size: 800, used: 264, perDay: 2 },
    ],
  },
  {
    id: 'harbor-staging',
    seed: 43,
    nodes: [
      ...pool('a', 3, { pool: 'general', cores: 4, memory: 16 }),
      ...pool('b', 1, { pool: 'memory', cores: 8, memory: 48 }),
    ],
    deployments: [
      app('shop', 'storefront', 2, [0.5, 1], 22),
      app('shop', 'cart', 2, [0.5, 1], 18),
      app('shop', 'checkout', 2, [0.75, 1.5], 24),
      app('shop', 'images', 1, [1, 2], 31),
      app('payments', 'ledger', 2, [1, 3], 27),
      app('payments', 'gateway', 1, [0.5, 1], 20),
      app('search', 'search-api', 2, [1, 4], 29),
      app('search', 'index', 1, [2, 16], 35),
      app('platform', 'ingest', 1, [1, 4], 26),
      app('platform', 'metrics', 1, [1, 8], 33),
      app('batch', 'reports', 1, [1, 4], 40),
    ],
    queues: [],
    volumes: [
      {
        name: 'index-0',
        namespace: 'search',
        size: 100,
        used: 34,
        perDay: 0.2,
      },
      { name: 'ledger', namespace: 'payments', size: 50, used: 9, perDay: 0.1 },
      {
        name: 'metrics',
        namespace: 'platform',
        size: 200,
        used: 88,
        perDay: 1,
      },
    ],
  },
];
