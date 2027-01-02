// What hangs under a message about the agenda: the call it planned, or the
// answers to the days it asked about.
import { Link } from 'react-router';
import { Box, Button, Icon, Paragraph, Strong } from '@allxsmith/bestax-bulma';
import type { FeedMessage } from '../blocks/message-feed';
import { useTeamView } from '../blocks/scripted-team';
import { offIn, planKey, type KeptPlan } from '../data/agenda';
import { bestOf } from '../data/polls';
import { CORROW } from '../data/zones';
import { BothTimes } from './AgendaCard';
import { countsOf } from './PollTable';
import { dayOf, longDay } from './days';
import { callAddress } from './humbrook';
import { dayBeside, lengthOf } from './times';
import { keptBy, useMinute } from './useAgenda';
import { usePoll } from './usePoll';
import { counted } from './words';

function PlanUnder({ id }: { id: string }) {
  const { kept } = useTeamView();
  const today = dayOf(useMinute(), CORROW);
  const plan = keptBy(kept, planKey(id)) as KeptPlan | undefined;
  if (!plan) return null;
  const isOff = offIn(kept).has(id);
  return (
    <Box className="under-message" mb="0" mt="2">
      <Icon name={isOff ? 'calendar-xmark' : 'calendar'} />
      <div>
        <Strong>{plan.title}</Strong>
        <Paragraph textSize="7" mb="0">
          {isOff ? (
            'This call is off.'
          ) : (
            <>
              {dayBeside(dayOf(plan.at, CORROW), today)},{' '}
              {lengthOf(plan.minutes)}. <BothTimes at={plan.at} />
            </>
          )}
        </Paragraph>
      </div>
      {!isOff && (
        <Button as={Link} to={callAddress(id)} size="small">
          Open
        </Button>
      )}
    </Box>
  );
}

function PollUnder({ id }: { id: string }) {
  const found = usePoll(id);
  if (!found) return null;
  const { poll, rows } = found;
  const counts = countsOf(poll.days, rows);
  const best = bestOf(counts);
  const said = rows.filter(({ says }) => says).length;
  return (
    <Box className="under-message" mb="0" mt="2">
      <Icon name="calendar-check" />
      <div>
        <Strong>{poll.title}</Strong>
        <Paragraph textSize="7" mb="0">
          {counted(said)} of {counted(rows.length).toLowerCase()} have said.
          {best !== undefined &&
            ` ${longDay(dayOf(poll.days[best], CORROW))} suits ${counted(counts[best]).toLowerCase()}.`}
        </Paragraph>
      </div>
      <Button as={Link} to={`/app/agenda/ask/${id}`} size="small">
        See the answers
      </Button>
    </Box>
  );
}

export function UnderMessage({ id }: Pick<FeedMessage, 'id'>) {
  if (id.startsWith('about-plan-')) return <PlanUnder id={id.slice(6)} />;
  if (id.startsWith('about-poll-')) return <PollUnder id={id.slice(6)} />;
  return null;
}
