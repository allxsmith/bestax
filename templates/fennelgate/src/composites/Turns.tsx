import { Link as RouterLink } from 'react-router';
import { Icon } from '@allxsmith/bestax-bulma';
import { stageOf, type Day } from '../data/day.ts';
import { time } from '../data/format.ts';
import { pageOf } from './links.ts';

/** This many minutes behind is worth a color. */
export const FAR_BEHIND = 30;

/** Every clinician's day in a line, each a link to its page. */
export const Turns = ({ day }: { day: Day }) => (
  <ul className="turns">
    {day.turns.map(({ clinician, visits, noShows, behind, lastEnds }) => (
      <li key={clinician.id}>
        <RouterLink to={pageOf(clinician)} className="turn">
          <span className="turn-who">
            <span className="turn-name">
              {clinician.short}
              <Icon name="chevron-right" size="small" />
            </span>
            <span className="is-quiet">{clinician.role}</span>
          </span>
          <span className="turn-how">
            <span>
              <strong className={behind >= FAR_BEHIND ? 'is-late' : undefined}>
                {behind} min
              </strong>{' '}
              behind
            </span>
            <span className="is-quiet">
              {visits.filter(visit => stageOf(visit) === 'done').length} of{' '}
              {visits.length + noShows.length} done
              {noShows.length > 0 && `, ${noShows.length} did not come`}
            </span>
            <span className="is-quiet">Last ends {time(lastEnds)}</span>
          </span>
        </RouterLink>
      </li>
    ))}
  </ul>
);
