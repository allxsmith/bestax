/**
 * Waits for every write of one change to end, then fails if any did. So when
 * the page reads everything again, none of them is still on its way.
 */
export async function together(writes: Promise<unknown>[]) {
  for (const result of await Promise.allSettled(writes))
    if (result.status === 'rejected') throw result.reason;
}
