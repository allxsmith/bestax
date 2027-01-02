import { useTeam, useTeamTime, useTeamView } from '../blocks/scripted-team';
import { plansIn } from '../data/agenda';
import { answersAt, pollsIn, saysOf, type Poll } from '../data/polls';
import type { PollRow } from './PollTable';

/** A question of days with the answers so far, from whoever asked it on. */
export function usePoll(
  id: string
): { poll: Poll; rows: PollRow[] } | undefined {
  const { kept } = useTeamView();
  const { me } = useTeam();
  const now = useTeamTime();
  const poll = pollsIn(kept).find(one => one.id === id);
  if (!poll) return undefined;
  const plans = plansIn(kept);
  const rows = [poll.asker, ...poll.who].map((who): PollRow => {
    // Whoever asks can come on any of the days they ask about.
    if (who === poll.asker || who === me)
      return { who, says: poll.days.map(() => 'yes') };
    return {
      who,
      says:
        answersAt(poll, who, kept) <= now
          ? poll.days.map(at => saysOf(who, at, poll.minutes, me, plans))
          : undefined,
    };
  });
  return { poll, rows };
}
