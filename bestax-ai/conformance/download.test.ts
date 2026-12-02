/**
 * The download's retries, against a fetch that fails on cue. It needs no
 * network, and it doesn't wait out the real pauses between tries.
 */
import { describe, expect, it, vi } from 'vitest';
import { download } from './download';

const answer = (status: number, body = '') => new Response(body, { status });

describe('download', () => {
  it('tries again after a failure, waiting longer each time', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(answer(503))
      .mockResolvedValueOnce(answer(200, 'spec'));
    const wait = vi.fn(async () => {});
    const bytes = await download('https://spec.example/spec.json', {
      fetch,
      wait,
    });
    expect(bytes.toString()).toBe('spec');
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(wait.mock.calls).toEqual([[1000], [2000]]);
    expect(fetch.mock.calls[0]![1]!.signal).toBeInstanceOf(AbortSignal);
  });

  it('says the host was unreachable, and why, after every try fails', async () => {
    const timeout = Object.assign(new Error('timed out'), {
      name: 'TimeoutError',
    });
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(timeout)
      .mockResolvedValue(answer(502));
    await expect(
      download('https://spec.example/spec.json', {
        fetch,
        wait: async () => {},
        attempts: 3,
        timeoutMs: 5000,
      })
    ).rejects.toThrow(
      'The spec host was unreachable: https://spec.example/spec.json failed after 3 tries (no answer in 5 s; HTTP 502; HTTP 502).'
    );
  });

  it('gives up on a try that takes too long', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener('abort', () =>
            reject(init!.signal!.reason)
          );
        })
    );
    await expect(
      download('https://spec.example/spec.json', {
        fetch,
        wait: async () => {},
        attempts: 2,
        timeoutMs: 20,
      })
    ).rejects.toThrow('no answer in 0.02 s; no answer in 0.02 s');
  });
});
