import { TeamMark, type TeamTone } from '../blocks/league-kit';

/**
 * A player's jersey number on a disc of the team's color, the league kit's
 * mark with a number where a team's letters go. A screen reader skips it, as
 * it skips a mark, so the number is always written beside it too.
 */
export function Jersey({
  number,
  tone = 'info',
}: {
  number: number;
  tone?: TeamTone;
}) {
  return <TeamMark team={{ short: String(number), tone }} size="small" />;
}
