// The invented database clusters the dashboard watches: their instances,
// their databases, and what runs in each. database.ts turns these into
// figures.

export interface Instance {
  name: string;
  role: 'primary' | 'replica';
  /** Its share of its cluster's reads. The primary takes every write. */
  reads: number;
  /** Set when it stopped applying changes: how many minutes before the page opened. */
  pausedAgo?: number;
}

export type Kind = 'read' | 'insert' | 'update' | 'delete';

export interface Statement {
  text: string;
  kind: Kind;
  /** The table it writes to. A read has none. */
  table?: string;
  /** Calls a second, in the whole cluster. */
  rate: number;
  /** How long a call takes on average, in milliseconds. */
  mean: number;
  /** How many times longer the slowest 5% take, at the least. */
  tail: number;
  /** What it spends its time on: shares of processor, disk and lock waits. */
  on: { cpu: number; disk: number; lock: number };
}

export interface Table {
  name: string;
  /** Millions of rows when the page opened. */
  rows: number;
  /** Gigabytes then, without its indexes. */
  size: number;
  indexes: number;
  /** Hours between one vacuum and the next. */
  every: number;
  /** Minutes from its last vacuum to when the page opened. */
  vacuumedAgo: number;
}

export interface Database {
  name: string;
  statements: Statement[];
  tables: Table[];
}

export interface Cluster {
  name: string;
  /** Seeds its figures, so each cluster has its own. */
  seed: number;
  instances: Instance[];
  /** Connections each instance takes, and what the primary usually holds. */
  maxConnections: number;
  connections: number;
  /** The share of blocks found in memory, in percent. */
  cacheHits: number;
  /** When two transactions last waited on each other: which database, and how many days ago. */
  deadlock: { database: string; ago: number };
  databases: Database[];
}

export const CLUSTERS: Cluster[] = [
  {
    name: 'orders-db',
    seed: 5,
    instances: [
      { name: 'db-01', role: 'primary', reads: 0.4 },
      { name: 'db-02', role: 'replica', reads: 0.3 },
      { name: 'db-03', role: 'replica', reads: 0.3 },
    ],
    maxConnections: 200,
    connections: 142,
    cacheHits: 99.2,
    deadlock: { database: 'orders', ago: 4.2 },
    databases: [
      {
        name: 'orders',
        statements: [
          {
            text: 'SELECT * FROM orders WHERE id = $1',
            kind: 'read',
            rate: 1380,
            mean: 0.3,
            tail: 3,
            on: { cpu: 0.9, disk: 0.1, lock: 0 },
          },
          {
            text: 'SELECT * FROM customers WHERE id = $1',
            kind: 'read',
            rate: 812,
            mean: 0.2,
            tail: 3,
            on: { cpu: 0.95, disk: 0.05, lock: 0 },
          },
          {
            text: 'SELECT … FROM order_items JOIN products … WHERE order_id = $1',
            kind: 'read',
            rate: 48,
            mean: 41,
            tail: 2.9,
            on: { cpu: 0.45, disk: 0.55, lock: 0 },
          },
          {
            text: 'SELECT count(*) FROM events WHERE customer_id = $1 AND …',
            kind: 'read',
            rate: 3.9,
            mean: 96,
            tail: 3.2,
            on: { cpu: 0.25, disk: 0.75, lock: 0 },
          },
          {
            text: 'INSERT INTO events (customer_id, kind, payload) VALUES …',
            kind: 'insert',
            table: 'events',
            rate: 396,
            mean: 0.9,
            tail: 2.7,
            on: { cpu: 0.6, disk: 0.4, lock: 0 },
          },
          {
            text: 'INSERT INTO orders (customer_id, total, status) VALUES …',
            kind: 'insert',
            table: 'orders',
            rate: 21,
            mean: 1.8,
            tail: 2.7,
            on: { cpu: 0.55, disk: 0.45, lock: 0 },
          },
          {
            text: 'INSERT INTO order_items (order_id, product_id, quantity) VALUES …',
            kind: 'insert',
            table: 'order_items',
            rate: 58,
            mean: 1.4,
            tail: 2.6,
            on: { cpu: 0.55, disk: 0.45, lock: 0 },
          },
          {
            text: 'UPDATE orders SET status = $1, updated_at = now() WHERE id = $2',
            kind: 'update',
            table: 'orders',
            rate: 31,
            mean: 18,
            tail: 3.6,
            on: { cpu: 0.2, disk: 0.25, lock: 0.55 },
          },
          {
            text: 'UPDATE customers SET last_order_at = now() WHERE id = $1',
            kind: 'update',
            table: 'customers',
            rate: 21,
            mean: 1.1,
            tail: 2.8,
            on: { cpu: 0.6, disk: 0.3, lock: 0.1 },
          },
          {
            text: 'INSERT INTO sessions (id, customer_id, seen_at) VALUES …',
            kind: 'insert',
            table: 'sessions',
            rate: 60,
            mean: 0.6,
            tail: 2.6,
            on: { cpu: 0.7, disk: 0.3, lock: 0 },
          },
          {
            text: 'UPDATE sessions SET seen_at = now() WHERE id = $1',
            kind: 'update',
            table: 'sessions',
            rate: 344,
            mean: 0.5,
            tail: 2.8,
            on: { cpu: 0.7, disk: 0.3, lock: 0 },
          },
          {
            text: 'DELETE FROM sessions WHERE seen_at < $1',
            kind: 'delete',
            table: 'sessions',
            rate: 60,
            mean: 2.2,
            tail: 2.5,
            on: { cpu: 0.5, disk: 0.4, lock: 0.1 },
          },
        ],
        tables: [
          {
            name: 'orders',
            rows: 412,
            size: 118,
            indexes: 64,
            every: 26,
            vacuumedAgo: 190,
          },
          {
            name: 'order_items',
            rows: 1300,
            size: 92,
            indexes: 49,
            every: 60,
            vacuumedAgo: 1900,
          },
          {
            name: 'events',
            rows: 2100,
            size: 81,
            indexes: 15,
            every: 80,
            vacuumedAgo: 2700,
          },
          {
            name: 'customers',
            rows: 8.4,
            size: 14,
            indexes: 8,
            every: 12,
            vacuumedAgo: 400,
          },
          {
            name: 'sessions',
            rows: 31,
            size: 6,
            indexes: 3,
            every: 3.5,
            vacuumedAgo: 70,
          },
          {
            name: 'products',
            rows: 0.3,
            size: 1,
            indexes: 1,
            every: 160,
            vacuumedAgo: 5200,
          },
        ],
      },
      {
        name: 'billing',
        statements: [
          {
            text: 'SELECT * FROM invoices WHERE customer_id = $1 ORDER BY issued_at DESC LIMIT 20',
            kind: 'read',
            rate: 96,
            mean: 2.8,
            tail: 3.1,
            on: { cpu: 0.6, disk: 0.4, lock: 0 },
          },
          {
            text: 'SELECT sum(amount) FROM payments WHERE settled_on = $1',
            kind: 'read',
            rate: 0.7,
            mean: 182,
            tail: 2.2,
            on: { cpu: 0.4, disk: 0.6, lock: 0 },
          },
          {
            text: 'INSERT INTO payments (invoice_id, amount, method) VALUES …',
            kind: 'insert',
            table: 'payments',
            rate: 21,
            mean: 1.6,
            tail: 2.7,
            on: { cpu: 0.5, disk: 0.5, lock: 0 },
          },
          {
            text: 'INSERT INTO invoices (customer_id, amount, issued_at) VALUES …',
            kind: 'insert',
            table: 'invoices',
            rate: 20,
            mean: 1.5,
            tail: 2.7,
            on: { cpu: 0.55, disk: 0.45, lock: 0 },
          },
          {
            text: 'UPDATE invoices SET paid_at = now() WHERE id = $1',
            kind: 'update',
            table: 'invoices',
            rate: 19,
            mean: 3.4,
            tail: 3.4,
            on: { cpu: 0.35, disk: 0.35, lock: 0.3 },
          },
        ],
        tables: [
          {
            name: 'payments',
            rows: 96,
            size: 21,
            indexes: 11,
            every: 70,
            vacuumedAgo: 2100,
          },
          {
            name: 'invoices',
            rows: 88,
            size: 17,
            indexes: 9,
            every: 120,
            vacuumedAgo: 4100,
          },
        ],
      },
    ],
  },
  {
    name: 'accounts-db',
    seed: 17,
    instances: [
      { name: 'db-11', role: 'primary', reads: 0.5 },
      { name: 'db-12', role: 'replica', reads: 0.5, pausedAgo: 38 },
    ],
    maxConnections: 120,
    connections: 52,
    cacheHits: 97.1,
    deadlock: { database: 'accounts', ago: 11.6 },
    databases: [
      {
        name: 'accounts',
        statements: [
          {
            text: 'SELECT * FROM accounts WHERE email = lower($1)',
            kind: 'read',
            rate: 214,
            mean: 0.6,
            tail: 3,
            on: { cpu: 0.85, disk: 0.15, lock: 0 },
          },
          {
            text: 'SELECT … FROM memberships JOIN teams … WHERE account_id = $1',
            kind: 'read',
            rate: 148,
            mean: 3.9,
            tail: 3.1,
            on: { cpu: 0.5, disk: 0.5, lock: 0 },
          },
          {
            text: 'INSERT INTO audit_log (account_id, action, detail) VALUES …',
            kind: 'insert',
            table: 'audit_log',
            rate: 72,
            mean: 1.1,
            tail: 2.6,
            on: { cpu: 0.55, disk: 0.45, lock: 0 },
          },
          {
            text: 'UPDATE accounts SET last_seen_at = now() WHERE id = $1',
            kind: 'update',
            table: 'accounts',
            rate: 63,
            mean: 1.9,
            tail: 3,
            on: { cpu: 0.5, disk: 0.3, lock: 0.2 },
          },
          {
            text: 'DELETE FROM audit_log WHERE at < $1',
            kind: 'delete',
            table: 'audit_log',
            rate: 70,
            mean: 0.9,
            tail: 2.1,
            on: { cpu: 0.3, disk: 0.7, lock: 0 },
          },
        ],
        tables: [
          {
            name: 'audit_log',
            rows: 640,
            size: 58,
            indexes: 13,
            every: 90,
            vacuumedAgo: 3200,
          },
          {
            name: 'accounts',
            rows: 9.1,
            size: 7,
            indexes: 5,
            every: 5,
            vacuumedAgo: 140,
          },
          {
            name: 'memberships',
            rows: 12,
            size: 3,
            indexes: 4,
            every: 50,
            vacuumedAgo: 1500,
          },
          {
            name: 'teams',
            rows: 0.8,
            size: 1,
            indexes: 1,
            every: 120,
            vacuumedAgo: 3900,
          },
        ],
      },
    ],
  },
];
