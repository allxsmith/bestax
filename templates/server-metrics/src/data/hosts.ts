// The invented hosts the dashboard watches: what each one is, how full it
// is and how hard it works, which metrics.ts turns into figures over time.

export interface Mount {
  path: string;
  /** Gigabytes. */
  size: number;
  used: number;
  /** Gigabytes a day it fills by. */
  perDay: number;
}

export interface NetworkInterface {
  name: string;
  /** What it usually carries, in megabits a second. */
  inbound: number;
  outbound: number;
}

export interface Host {
  id: string;
  environment: 'production' | 'staging';
  /** Seeds its figures, so each host has its own. */
  seed: number;
  cores: number;
  /** Gigabytes of memory installed. */
  memory: number;
  /** What it's usually at, in percent. */
  cpu: number;
  memoryUsed: number;
  /** The share of its time the hypervisor takes, in percent. */
  steal: number;
  mounts: Mount[];
  interfaces: NetworkInterface[];
  upDays: number;
  /** Minutes since it last sent a figure, for a host that has gone quiet, when the page opened. */
  silentFor?: number;
}

const interfaces: NetworkInterface[] = [
  { name: 'eth0', inbound: 180, outbound: 96 },
  { name: 'eth1', inbound: 42, outbound: 61 },
];

/** A host's mounts: how full its root is and how fast that fills, and how full its data is. */
const mounts = (root: number, perDay: number, data = 58): Mount[] => [
  { path: '/', size: 502, used: Math.round(502 * root), perDay },
  { path: '/var', size: 200, used: 152, perDay: 0.9 },
  { path: '/data', size: 2000, used: data * 20, perDay: 6 },
  { path: '/home', size: 100, used: 41, perDay: 0.1 },
  { path: '/boot', size: 1, used: 0.2, perDay: 0.001 },
];

const web = {
  environment: 'production' as const,
  cores: 8,
  memory: 32,
  interfaces,
};
const worker = {
  environment: 'production' as const,
  cores: 16,
  memory: 64,
  interfaces,
};
const staging = {
  environment: 'staging' as const,
  cores: 4,
  memory: 16,
  interfaces,
};

// The first of an environment's hosts is the one it opens on.
export const HOSTS: Host[] = [
  {
    ...web,
    id: 'web-03',
    seed: 37,
    cpu: 36,
    memoryUsed: 60,
    steal: 6,
    mounts: mounts(0.912, 17),
    upDays: 41,
  },
  {
    ...web,
    id: 'web-01',
    seed: 11,
    cpu: 24,
    memoryUsed: 51,
    steal: 0.8,
    mounts: mounts(0.54, 1.8),
    upDays: 63,
  },
  {
    ...web,
    id: 'web-02',
    seed: 23,
    cpu: 28,
    memoryUsed: 55,
    steal: 1.1,
    mounts: mounts(0.61, 2.2),
    upDays: 63,
  },
  {
    ...web,
    id: 'web-04',
    seed: 41,
    cpu: 71,
    memoryUsed: 68,
    steal: 2.4,
    mounts: mounts(0.68, 3.1),
    upDays: 9,
  },
  {
    ...worker,
    id: 'worker-01',
    seed: 53,
    cpu: 48,
    memoryUsed: 62,
    steal: 0.6,
    mounts: mounts(0.47, 1.2, 71),
    upDays: 120,
  },
  {
    ...worker,
    id: 'worker-02',
    seed: 67,
    cpu: 44,
    memoryUsed: 60,
    steal: 0.7,
    mounts: mounts(0.5, 1.4, 69),
    upDays: 120,
    silentFor: 26,
  },
  {
    ...staging,
    id: 'staging-web-01',
    seed: 71,
    cpu: 12,
    memoryUsed: 38,
    steal: 1.9,
    mounts: mounts(0.33, 0.8, 12),
    upDays: 17,
  },
  {
    ...staging,
    id: 'staging-worker-01',
    seed: 83,
    cpu: 19,
    memoryUsed: 45,
    steal: 2.2,
    mounts: mounts(0.29, 0.6, 9),
    upDays: 17,
  },
];
