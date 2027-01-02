// What a call that's over shows on its entry in the channel.
import { Link } from 'react-router';
import { Button, Icon, Paragraph, Span, Strong } from '@allxsmith/bestax-bulma';
import { clockTime, type FeedCall } from '../blocks/message-feed';
import { useTeam } from '../blocks/scripted-team';
import { JotMark } from './drawings';
import { PersonPill } from './PersonPill';
import { TeamTile } from './TeamTile';
import { callAddress, useHumbrook } from './humbrook';
import { useCallNotes, type CallDecision } from './useCallNotes';

const COUNTS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const counted = (count: number, thing: string) =>
  `${COUNTS[count] ?? count} ${thing}${count === 1 ? '' : 's'}`;

/** "Confirmed by you", for whoever said so. */
export function useWhoSaid() {
  const { me } = useTeam();
  const { person } = useHumbrook();
  return ({ settled }: CallDecision) =>
    settled &&
    `${settled.state === 'confirmed' ? 'Confirmed' : 'Put aside'} by ${
      settled.who === me ? 'you' : (person(settled.who)?.first ?? 'a guest')
    }`;
}

/** The way from something Jot wrote to the sentence it came from. */
export function ToTheSentence({
  call,
  line,
  hasWords,
}: {
  call: FeedCall;
  line: string;
  /** Whether it has the sentence as well as who said it and when. */
  hasWords?: boolean;
}) {
  const { person } = useHumbrook();
  const said = call.lines.find(({ id }) => id === line);
  if (!said || !call.id) return null;
  return (
    <Link
      className="to-the-sentence"
      to={`${callAddress(call.id)}#${encodeURIComponent(line)}`}
    >
      <Icon name="turn-down" size="small" />
      <span className="to-the-sentence-who">
        {person(said.who)?.first}, {clockTime(said.from)}
      </span>
      {hasWords && <q>{said.text}</q>}
    </Link>
  );
}

/** What was decided, or how much of it waits for someone to say so. */
export function CallOutcome({ call }: { call: FeedCall }) {
  const notes = useCallNotes(call);
  const whoSaid = useWhoSaid();
  if (!notes) return null;
  const { waiting, confirmed } = notes;
  const isOne = waiting.length === 1;
  return (
    <>
      {confirmed.length > 0 && (
        <>
          <Paragraph textWeight="semibold" mb="2">
            What was decided
          </Paragraph>
          <ul className="call-decided">
            {confirmed.map(one => (
              <li key={one.id}>
                <span className="decision-mark is-confirmed" aria-hidden="true">
                  <Icon name="check" size="small" />
                </span>
                <div className="decision-words">
                  <Strong>{one.text}</Strong>
                  <div className="decision-from">
                    <ToTheSentence call={call} line={one.line} />
                    <Span className="is-quiet">{whoSaid(one)}</Span>
                    <PersonPill who={one.owner} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {waiting.length > 0 && (
        <div className="call-waiting">
          <span className="jot-mark">
            <JotMark />
          </span>
          <span>
            <Strong>
              Jot found{' '}
              {counted(
                waiting.length,
                confirmed.length ? 'more decision' : 'decision'
              ).toLowerCase()}
              .
            </Strong>{' '}
            <Span className="is-quiet">
              Nobody has confirmed {isOne ? 'it' : 'them'} yet.
            </Span>
          </span>
        </div>
      )}
      {notes.declined.length > 0 && !waiting.length && !confirmed.length && (
        <Paragraph mb="0">Nothing was decided.</Paragraph>
      )}
    </>
  );
}

/** The way into a call's record. */
export function ToTheRecord({ call }: { call: FeedCall }) {
  const waits = Boolean(useCallNotes(call)?.waiting.length);
  if (!call.id) return null;
  return (
    <Button
      as={Link}
      to={callAddress(call.id)}
      size="small"
      color={waits ? 'primary' : undefined}
    >
      {waits ? 'Look at the notes' : 'Open the record'}
    </Button>
  );
}

/** Whoever talked in a call, in their rooms. */
export function CallFaces({ who }: { who: string[] }) {
  return (
    <div className="call-faces" aria-hidden="true">
      {who.slice(0, 5).map(id => (
        <span key={id}>
          <TeamTile who={id} />
        </span>
      ))}
    </div>
  );
}

export const talkersIn = (call: Pick<FeedCall, 'lines'>) => [
  ...new Set(call.lines.map(({ who }) => who)),
];
