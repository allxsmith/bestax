/**
 * Minimal structural types for the Workers runtime this worker uses, hand
 * written as telemetry-worker's are: no @cloudflare/workers-types.
 * Request, Response and Cache come from the `webworker` TS lib.
 */

export interface R2ObjectBody {
  body: ReadableStream<Uint8Array>;
  httpEtag: string;
}

export interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
}

export interface Env {
  /** The domain the demos are one level under. */
  DEMO_DOMAIN: string;
  DEMOS: R2Bucket;
}

export interface Context {
  waitUntil(promise: Promise<unknown>): void;
}
