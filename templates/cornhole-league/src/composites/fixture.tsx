import { Link as RouterLink } from 'react-router';
import { Link } from '@allxsmith/bestax-bulma';
import type { ReactNode } from 'react';
import type { Fixture } from '../blocks/fixtures';
import { VENUES } from '../data/league';
import type { Match } from '../data/season';

/** A played match as the fixtures block takes it, scored in games. */
export const toFixture = (match: Match): Fixture => ({
  id: match.id,
  time: match.time,
  label: match.stage === 'quarterfinal' ? match.label : undefined,
  home: match.home,
  away: match.away,
  homeScore: match.homeGames,
  awayScore: match.awayGames,
  status: 'Final',
  venue: VENUES[match.venue].short,
  venueDetail: match.boards,
  warning: match.note,
});

/** A played match's score, linked to its frame-by-frame page. */
export const linkScore = (fixture: Fixture, score: ReactNode) =>
  fixture.homeScore === undefined ? (
    score
  ) : (
    <Link
      as={RouterLink}
      to={`/schedule/${fixture.id}`}
      textColor="inherit"
      aria-label={`${fixture.home.name} ${fixture.homeScore}, ${fixture.away.name} ${fixture.awayScore}: box score`}
    >
      {score}
    </Link>
  );
