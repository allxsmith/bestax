// A call on the agenda: when it is in both workshops, who is in it, and what
// to do about it.
import { Link } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Bars, clockTime } from '../blocks/message-feed';
import { useCalls, useTeam } from '../blocks/scripted-team';
import { DEALERS } from '../data/dealers';
import { absentKey } from '../data/agenda';
import { Face } from './Face';
import { addressOf, callAddress } from './humbrook';
import { inCorrow, inSaltern, lengthOf } from './times';
import type { Entry } from './useAgenda';
import { useChannels } from './useTeamData';

/** "2:00 PM Corrow  11:00 AM Saltern Bay" */
export function BothTimes({ at }: { at: number }) {
  return (
    <span className="both-times">
      <span>
        <Strong>{inCorrow(at)}</Strong> Corrow
      </span>{' '}
      <span>
        <Strong>{inSaltern(at)}</Strong> Saltern Bay
      </span>
    </span>
  );
}

/** How far a live call has got. It renders several times a second. */
function SoFar({ id }: { id: string }) {
  const call = useCalls().find(one => one.id === id);
  return call ? <>{clockTime(call.seconds)} of </> : null;
}

/** Where a call is read: its channel, or nowhere. */
export function CallPlace({ channel }: { channel: string }) {
  const found = useChannels().find(({ id }) => id === channel);
  return found ? (
    <>
      <Icon name={found.icon} size="small" /> {found.name}
    </>
  ) : (
    <>
      <Icon name="lock" size="small" /> Private
    </>
  );
}

export function AgendaCard({ entry }: { entry: Entry }) {
  const team = useTeam();
  const { id, title, at, minutes, channel, state, isBig, isAbsent } = entry;
  const isHost = entry.hosts.includes(team.me);
  const faces = [...new Set([...entry.hosts, ...entry.who])].slice(0, 3);
  const about = [
    lengthOf(minutes),
    isBig && `${DEALERS.length} dealers`,
  ].filter(Boolean);
  const to = callAddress(id);
  const named = <Span visibility="sr-only">: {title}</Span>;
  return (
    <li>
      <Box className={`agenda-card is-${state}`} mb="0">
        <div className="agenda-card-head">
          <div className="agenda-card-words">
            <Title as="h3" textSize="6" mb="1">
              {state === 'live' && <Bars />}
              {isBig && state !== 'live' && (
                <Icon name="users-rectangle" size="small" />
              )}
              {title}
            </Title>
            <BothTimes at={at} />
            <Paragraph className="is-quiet" textSize="7" mt="1" mb="0">
              <CallPlace channel={channel} />.{' '}
              {state === 'live' && <SoFar id={id} />}
              {about.join(', ')}.
              {isHost && state !== 'over' && ' You’re a host.'}
            </Paragraph>
          </div>
          <span className="agenda-faces">
            {faces.map(who => (
              <Face key={who} id={who} size={26} />
            ))}
          </span>
        </div>
        <Buttons mt="3" mb="0">
          {state === 'live' && (
            <>
              <Button as={Link} to={to} size="small" color="primary">
                <Icon name="door-open" size="small" />
                <Span>Go in{named}</Span>
              </Button>
              {!entry.isPrivate && (
                <Button as={Link} to={addressOf(channel)} size="small">
                  <Icon name="book-open" size="small" />
                  <Span>Read it{named}</Span>
                </Button>
              )}
            </>
          )}
          {state === 'over' && (
            <Button as={Link} to={to} size="small">
              Open the record{named}
            </Button>
          )}
          {state === 'next' && (
            <>
              <Button
                as={Link}
                to={to}
                size="small"
                className={isBig ? 'soft-choice' : undefined}
              >
                {isBig && <Icon name="door-open" size="small" />}
                <Span>
                  {isBig ? 'The lobby is open' : 'Open'}
                  {named}
                </Span>
              </Button>
              {!isHost && (
                <Button
                  size="small"
                  color="ghost"
                  onClick={() => team.keep(absentKey(id), !isAbsent)}
                >
                  {isAbsent ? 'I can make it after all' : 'Can’t make it'}
                  {named}
                </Button>
              )}
            </>
          )}
        </Buttons>
        {isAbsent && (
          <Paragraph className="is-quiet" textSize="7" mt="2" mb="0">
            You’ve said you can’t make it.
          </Paragraph>
        )}
        <StatusRegion
          items={isAbsent ? [{ id }] : []}
          describe={() => `You’ve said you can’t make it to ${title}.`}
        />
      </Box>
    </li>
  );
}
