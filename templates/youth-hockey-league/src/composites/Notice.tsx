import { Link } from 'react-router';
import { Strong } from '@allxsmith/bestax-bulma';
import { Callout } from '../blocks/auth-kit';
import { day, daySpan } from '../data/dates.ts';
import { CLOSURE, rinkOf } from '../data/league.ts';

/** This weekend's rink closure, as the schedule and the home page say it. */
export function ClosureNotice({ dated }: { dated?: boolean }) {
  return (
    <Callout icon="triangle-exclamation" tone="danger" mb="5" role="note">
      <Strong>
        {rinkOf(CLOSURE.rink).name} is closed{' '}
        {dated ? daySpan(day(0), day(1)) : 'this weekend'}
      </Strong>{' '}
      for {CLOSURE.reason}. Its games move to{' '}
      <Link to={`/rinks#${CLOSURE.movedTo}`}>
        {rinkOf(CLOSURE.movedTo).name}
      </Link>
      , {CLOSURE.sheet}, at the same times.
    </Callout>
  );
}
