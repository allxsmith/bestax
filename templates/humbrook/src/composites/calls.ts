import { useMemo, useSyncExternalStore } from 'react';
import { usePrefersReducedMotion } from '@allxsmith/bestax-bulma';
import type { FeedCall } from '../blocks/message-feed';
import { useTeam, useTeamView, type TeamCall } from '../blocks/scripted-team';

const NONE: TeamCall[] = [];

/**
 * The calls a channel holds, as the feed takes them. A channel with none isn't
 * drawn again for a call somewhere else.
 */
export function useFeedCalls(channel: string): FeedCall[] {
  const { subscribe, getCalls } = useTeam();
  const { channels } = useTeamView();
  const isStill = usePrefersReducedMotion();
  const read = () => {
    const calls = getCalls(isStill);
    return calls.some(call => call.channel === channel) ? calls : NONE;
  };
  const calls = useSyncExternalStore(subscribe, read, read);
  const name = channels.find(({ id }) => id === channel)?.name;
  return useMemo(
    () =>
      calls
        .filter(call => call.channel === channel)
        .map(call => feedCall(call, name ?? channel)),
    [calls, channel, name]
  );
}

/** A call as the feed takes it. */
export const feedCall = (call: TeamCall, channel: string): FeedCall => ({
  ...call,
  title: call.title ?? 'Private call',
  channel,
  shares: call.shares.map(({ who, what, from }) => ({
    id: `${who}-${from}`,
    who,
    what: what.toLowerCase(),
    from,
  })),
});
