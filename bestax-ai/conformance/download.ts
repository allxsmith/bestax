/**
 * Downloads a file for the conformance check, trying again when the host
 * doesn't answer, so a brief outage or a slow CDN edge doesn't fail the
 * check on every pull request. What comes back is checked by the caller,
 * against its pinned checksum, before anything reads it.
 */

export interface DownloadOptions {
  /** How many times to try. */
  attempts?: number;
  /** How long one try may take, in milliseconds. */
  timeoutMs?: number;
  /** Waits before a try after the first; the first wait is one second, then each doubles. */
  wait?: (ms: number) => Promise<void>;
  /** The fetch to use, which a test replaces. */
  fetch?: typeof fetch;
}

const sleep = (ms: number) =>
  new Promise<void>(resolve => {
    setTimeout(resolve, ms);
  });

/** The file's bytes, or an error that says the host was unreachable after every try. */
export async function download(
  url: string,
  {
    attempts = 4,
    timeoutMs = 10_000,
    wait = sleep,
    fetch: get = fetch,
  }: DownloadOptions = {}
): Promise<Buffer> {
  const failures: string[] = [];
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await wait(1000 * 2 ** (attempt - 1));
    try {
      const response = await get(url, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (response.ok) return Buffer.from(await response.arrayBuffer());
      failures.push(`HTTP ${response.status}`);
    } catch (error) {
      failures.push(
        error instanceof Error && error.name === 'TimeoutError'
          ? `no answer in ${timeoutMs / 1000} s`
          : String(error)
      );
    }
  }
  throw new Error(
    `The spec host was unreachable: ${url} failed after ${attempts} tries ` +
      `(${failures.join('; ')}). Run the check again once it answers, or ` +
      `point COMMONMARK_SPEC at a downloaded copy of the pinned file.`
  );
}
