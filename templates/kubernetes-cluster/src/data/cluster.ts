// The figures, worked out from a cluster and a moment. They all come from
// one list of pods, each on a node, so a namespace's share, a node's load
// and the cluster's total always add up. A real cluster answers the same
// questions, so each function here is a query to replace.
import { watch, type AlertRule } from '../blocks/dashboard-panels';
import { signal, type Moments } from '../blocks/dashboard-shell';
import {
  CLUSTERS,
  NAMESPACES,
  type Cluster,
  type Deployment,
  type Namespace,
  type NodeSpec,
  type Volume,
} from './clusters.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** When clusters.ts was true: its volumes fill from here. */
const OPENED = Date.now();

const one = (value: number) => Math.round(value * 10) / 10;
const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

// ---------------------------------------------------------------- pods

export interface Pod {
  name: string;
  deployment: Deployment;
  node: NodeSpec;
  /** What it uses at a moment, in percent of what it asks for. */
  cpu: (time: number) => number;
  memory: (time: number) => number;
  /** Milliseconds between its restarts, and how far into one it starts. */
  every: number;
  offset: number;
}

/** Letters and digits a pod's name ends in, the same ones for the same number. */
const suffix = (seed: number) =>
  (Math.imul(seed + 11, 0x9e3779b1) >>> 0).toString(36).slice(-5);

/**
 * A pod for every replica, the hungriest placed first, each on the node with
 * the largest share of its memory free among those with room for it.
 */
function place({ seed, nodes, deployments }: Cluster) {
  const free = nodes.map(({ cores, memory }) => ({ cores, memory }));
  const pods = deployments
    .flatMap((deployment, d) =>
      Array.from({ length: deployment.replicas }, (_, replica) => ({
        deployment,
        replica,
        seed: seed * 1000 + d * 40 + replica,
      }))
    )
    .sort((a, b) => b.deployment.memory - a.deployment.memory)
    .flatMap(({ deployment, replica, seed: own }): Pod[] => {
      let best = -1;
      nodes.forEach((node, k) => {
        if (
          free[k].cores < deployment.cores ||
          free[k].memory < deployment.memory
        )
          return;
        if (
          best < 0 ||
          free[k].memory / node.memory > free[best].memory / nodes[best].memory
        )
          best = k;
      });
      if (best < 0) return [];
      free[best].cores -= deployment.cores;
      free[best].memory -= deployment.memory;
      const crashing = deployment.crashing === true && replica === 0;
      const every = crashing ? 6.5 * MINUTE : (30 + (own % 37) * 5) * HOUR;
      const { load } = deployment;
      return [
        {
          name: `${deployment.name}-${suffix(own)}`,
          deployment,
          node: nodes[best],
          cpu: signal(own, {
            base: load,
            spread: load * 0.35,
            day: load * 0.18,
            max: 130,
          }),
          memory: signal(own + 5, { base: 84, spread: 12, max: 100 }),
          every,
          offset: (own * 7919 * MINUTE) % every,
        },
      ];
    });
  return { pods, free };
}

const PLACED = new Map(CLUSTERS.map(cluster => [cluster.id, place(cluster)]));

/** What the page shows: a cluster, or one namespace or node of it. */
export interface Shown {
  cluster: Cluster;
  namespace: Namespace | null;
  node: string | null;
  nodes: NodeSpec[];
  pods: Pod[];
}

export function shownOf(
  cluster: Cluster,
  namespace: Namespace | null,
  node: string | null
): Shown {
  return {
    cluster,
    namespace,
    node,
    nodes: cluster.nodes.filter(({ name }) => node === null || name === node),
    pods: (PLACED.get(cluster.id)?.pods ?? []).filter(
      pod =>
        (namespace === null || pod.deployment.namespace === namespace) &&
        (node === null || pod.node.name === node)
    ),
  };
}

/** How many times a pod restarted between two moments. */
const restarts = ({ every, offset }: Pod, from: number, to: number) =>
  Math.floor((to + offset) / every) - Math.floor((from + offset) / every);

/** Whether a pod answers its health check, which takes it a while after a crash. */
const isReady = ({ every, offset }: Pod, time: number) =>
  every > HOUR || (time + offset) % every > every * 0.7;

/** Every restart among the pods in the hour up to a moment. */
export const restartsInHour =
  (pods: readonly Pod[]) =>
  (time: number): number =>
    sum(pods.map(pod => restarts(pod, time - HOUR, time)));

/** Pods queued for more room than any node has left. They're on no node, so a node shows none. */
export function waitingPods({ cluster, namespace, node }: Shown) {
  const free = PLACED.get(cluster.id)?.free ?? [];
  const lengths = cluster.queues.flatMap(({ length, ...queue }, k) =>
    node === null &&
    (namespace === null || queue.namespace === namespace) &&
    !free.some(room => room.cores >= queue.cores && room.memory >= queue.memory)
      ? [signal(cluster.seed + 90 + k, { base: length, spread: 3 })]
      : []
  );
  return (time: number) => sum(lengths.map(length => Math.round(length(time))));
}

// ---------------------------------------------------------------- what's asked for and used

/** What the nodes have to give, and what the pods ask of it. */
export function capacity({ nodes, pods }: Shown) {
  return {
    cores: sum(nodes.map(node => node.cores)),
    memory: sum(nodes.map(node => node.memory)),
    askedCores: one(sum(pods.map(pod => pod.deployment.cores))),
    askedMemory: one(sum(pods.map(pod => pod.deployment.memory))),
  };
}

/** The cores a list of pods uses at a moment. */
export const coresUsed = (pods: readonly Pod[]) => (time: number) =>
  sum(pods.map(pod => (pod.cpu(time) / 100) * pod.deployment.cores));

/** The namespaces with pods on show. */
export const namespacesOf = (pods: readonly Pod[]) =>
  NAMESPACES.filter(name =>
    pods.some(pod => pod.deployment.namespace === name)
  );

/** Cores used by each namespace, and by all of them. */
export function cpuRows(pods: readonly Pod[], { times, labels }: Moments) {
  const names = namespacesOf(pods);
  const used = names.map(name =>
    coresUsed(pods.filter(pod => pod.deployment.namespace === name))
  );
  return times.map((time, k) => {
    const cores = used.map(figure => figure(time));
    return {
      time: labels[k],
      ...Object.fromEntries(names.map((name, n) => [name, one(cores[n])])),
      used: one(sum(cores)),
    };
  });
}

const onNode = (pods: readonly Pod[], { name }: NodeSpec) =>
  pods.filter(pod => pod.node.name === name);

/** How busy each node is with the pods on show, over time. */
export function nodeCells({ nodes, pods }: Shown, { times, labels }: Moments) {
  return nodes.flatMap(node => {
    const used = coresUsed(onNode(pods, node));
    return times.map((time, k) => ({
      x: labels[k],
      y: node.name,
      value: Math.round(Math.min(100, (used(time) / node.cores) * 100)),
    }));
  });
}

/** The memory the pods on a node hold, in percent of the node's. */
export function nodeMemory(pods: readonly Pod[], node: NodeSpec) {
  const own = onNode(pods, node);
  return (time: number) =>
    one(
      (sum(own.map(pod => (pod.memory(time) / 100) * pod.deployment.memory)) /
        node.memory) *
        100
    );
}

export const podsOn = (pods: readonly Pod[], node: NodeSpec) =>
  onNode(pods, node).length;

// ---------------------------------------------------------------- workloads

export interface Workload {
  name: string;
  namespace: Namespace;
  ready: number;
  pods: number;
  /** Restarts in the last hour. */
  restarts: number;
  /** Percent of the cores it asks for. */
  cpu: number;
  /** Percent of the memory it asks for. */
  memory: number;
}

export function workloads({ cluster, pods }: Shown, at: number): Workload[] {
  return cluster.deployments.flatMap(deployment => {
    const own = pods.filter(pod => pod.deployment === deployment);
    if (own.length === 0) return [];
    return [
      {
        name: deployment.name,
        namespace: deployment.namespace,
        ready: own.filter(pod => isReady(pod, at)).length,
        pods: own.length,
        restarts: restartsInHour(own)(at),
        cpu: one(sum(own.map(pod => pod.cpu(at))) / own.length),
        memory: one(sum(own.map(pod => pod.memory(at))) / own.length),
      },
    ];
  });
}

// ---------------------------------------------------------------- volumes

/** The volumes of the namespace on show. A volume is the cluster's, so a node doesn't narrow them. */
export const volumesOf = ({ cluster, namespace }: Shown) =>
  cluster.volumes.filter(
    volume => namespace === null || volume.namespace === namespace
  );

/** Gigabytes used on a volume at a moment. */
export const volumeUsed = (volume: Volume) => (time: number) =>
  Math.min(
    volume.size,
    Math.max(
      volume.size * 0.05,
      volume.used + ((time - OPENED) / DAY) * volume.perDay
    )
  );

export const volumePercent = (volume: Volume) => (time: number) =>
  one((volumeUsed(volume)(time) / volume.size) * 100);

/** Reads and writes across the volumes, in megabytes a second. */
export function volumeRows(
  { cluster, namespace }: Shown,
  { times, labels }: Moments
) {
  const flows = cluster.volumes
    .map((volume, k) => ({ volume, seed: cluster.seed + 60 + k * 2 }))
    .filter(
      ({ volume }) => namespace === null || volume.namespace === namespace
    )
    .map(({ volume, seed }) => {
      const base = volume.size / 25;
      return {
        read: signal(seed, { base, spread: base * 0.6, day: base * 0.2 }),
        written: signal(seed + 1, { base: base * 0.6, spread: base * 0.4 }),
      };
    });
  return times.map((time, k) => ({
    time: labels[k],
    read: one(sum(flows.map(flow => flow.read(time)))),
    written: one(sum(flows.map(flow => flow.written(time)))),
  }));
}

// ---------------------------------------------------------------- alerts

/** The item whose figure is highest at a moment. */
const highest = <T>(
  items: readonly T[],
  figure: (item: T) => (time: number) => number,
  at: number
): T | undefined =>
  items.reduce<T | undefined>(
    (top, item) =>
      top === undefined || figure(item)(at) > figure(top)(at) ? item : top,
    undefined
  );

/** The rules that watch what's on show, each naming what is nearest its limit. */
export function alertRules(
  shown: Shown,
  at: number
): (AlertRule & { row: 'nodes' | 'workloads' | 'storage' })[] {
  const { pods, nodes } = shown;
  const often = (pod: Pod) => (time: number) =>
    restarts(pod, time - HOUR / 2, time);
  const memory = (node: NodeSpec) => nodeMemory(pods, node);
  const pod = highest(pods, often, at);
  const node = highest(nodes, memory, at);
  const volume = highest(volumesOf(shown), volumePercent, at);
  return [
    ...(pod
      ? [
          {
            id: 'restarts',
            row: 'workloads' as const,
            name: 'Pod restarting over and over',
            summary: `${pod.name}, more than 3 times in 30 minutes`,
            ...watch(often(pod), {
              limit: 3,
              hold: 10,
              at,
              format: value => `${value} in 30 min`,
            }),
          },
        ]
      : []),
    ...(node
      ? [
          {
            id: 'memory',
            row: 'nodes' as const,
            name: 'Node short of memory',
            summary: `${node.name}, above 80% for 2 hours`,
            ...watch(memory(node), { limit: 80, hold: 120, at }),
          },
        ]
      : []),
    ...(volume
      ? [
          {
            id: 'volume',
            row: 'storage' as const,
            name: 'Volume almost full',
            summary: `${volume.namespace}/${volume.name}, above 90% for 10 minutes`,
            ...watch(volumePercent(volume), { limit: 90, hold: 10, at }),
          },
        ]
      : []),
  ];
}
