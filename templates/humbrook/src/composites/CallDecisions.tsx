import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Flex,
  Icon,
  Paragraph,
  Select,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import type { FeedCall } from '../blocks/message-feed';
import { useTeam } from '../blocks/scripted-team';
import { ToTheSentence, useWhoSaid } from './CallOutcome';
import { JotMark } from './drawings';
import { PersonPill } from './PersonPill';
import { useHumbrook } from './humbrook';
import type { CallDecision, CallNotes } from './useCallNotes';

/** One thing Jot says was decided, for a person to confirm or put aside. */
function Waiting({
  decision,
  call,
  owners,
  onSettle,
}: {
  decision: CallDecision;
  call: FeedCall;
  owners: string[];
  onSettle: (id: string) => void;
}) {
  const { setDecision } = useTeam();
  const { person } = useHumbrook();
  const [owner, setOwner] = useState(decision.owner);
  const settle = (state: 'confirmed' | 'declined') => {
    setDecision(decision.id, { state, owner });
    onSettle(decision.id);
  };
  return (
    <li className="decision is-waiting" data-decision={decision.id}>
      <span className="jot-mark">
        <JotMark />
      </span>
      <div className="decision-words">
        <Strong>{decision.text}</Strong>
        <div className="decision-from">
          <ToTheSentence call={call} line={decision.line} hasWords />
        </div>
        <div className="decision-do">
          <Button
            size="small"
            aria-label={`Confirm: ${decision.text}`}
            onClick={() => settle('confirmed')}
          >
            <Icon name="check" size="small" />
            <span>Confirm</span>
          </Button>
          <Button
            size="small"
            color="ghost"
            aria-label={`Not decided: ${decision.text}`}
            onClick={() => settle('declined')}
          >
            Not decided
          </Button>
          <Select
            size="small"
            fieldClassName="decision-owner"
            aria-label={`Who has it: ${decision.text}`}
            value={owner}
            onChange={({ target }) => setOwner(target.value)}
          >
            {owners.map(id => (
              <option key={id} value={id}>
                {person(id)?.first}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </li>
  );
}

/** What a call decided: what people confirmed, and what Jot only suggests. */
export function CallDecisions({
  call,
  notes,
  owners,
}: {
  call: FeedCall;
  notes: CallNotes;
  /** The ids of whoever can have something to do. */
  owners: string[];
}) {
  const { setDecision } = useTeam();
  const whoSaid = useWhoSaid();
  const listRef = useRef<HTMLElement>(null);
  // What was pressed goes as it's pressed, so what takes it back has the focus.
  const [settled, setSettled] = useState<{ id: string }>();
  useEffect(() => {
    if (settled)
      listRef.current
        ?.querySelector<HTMLElement>(`[data-decision="${settled.id}"] button`)
        ?.focus();
  }, [settled]);
  const takeBack = ({ id, text }: CallDecision, words: string) => (
    <Button
      size="small"
      color="ghost"
      aria-label={`${words}: ${text}`}
      onClick={() => {
        setDecision(id, null);
        setSettled({ id });
      }}
    >
      {words}
    </Button>
  );
  const onSettle = (id: string) => setSettled({ id });
  const { waiting, confirmed, declined } = notes;
  const all = waiting.length + confirmed.length;
  return (
    <section ref={listRef} aria-labelledby="record-decided">
      <Flex alignItems="baseline" justifyContent="space-between" mb="3">
        <Title as="h2" id="record-decided" textSize="5" mb="0">
          What was decided
        </Title>
        {all > 0 && (
          <Span className="is-quiet" textSize="6" role="status">
            {confirmed.length} of {all} confirmed
          </Span>
        )}
      </Flex>
      {all === 0 && <Paragraph>Nothing was decided.</Paragraph>}
      <ul className="decisions">
        {/* In Jot's order, whatever was made of each, so nothing moves. */}
        {[...confirmed, ...waiting]
          .sort((a, b) => notes.order.indexOf(a.id) - notes.order.indexOf(b.id))
          .map(one =>
            one.settled ? (
              <li key={one.id} className="decision" data-decision={one.id}>
                <span className="decision-mark is-confirmed" aria-hidden="true">
                  <Icon name="check" size="small" />
                </span>
                <div className="decision-words">
                  <Strong>{one.text}</Strong>
                  <div className="decision-from">
                    <ToTheSentence call={call} line={one.line} hasWords />
                  </div>
                  <div className="decision-do">
                    <Span className="is-quiet" textSize="7">
                      {whoSaid(one)}
                    </Span>
                    {takeBack(one, 'Take back')}
                    <PersonPill who={one.owner} />
                  </div>
                </div>
              </li>
            ) : (
              <Waiting
                key={one.id}
                decision={one}
                call={call}
                owners={owners}
                onSettle={onSettle}
              />
            )
          )}
      </ul>
      {declined.length > 0 && (
        <>
          <Title as="h3" textSize="6" mt="4" mb="1">
            Not decided
          </Title>
          <ul className="decisions-aside">
            {declined.map(one => (
              <li key={one.id} data-decision={one.id}>
                <span>
                  {one.text}
                  <Span className="is-quiet" textSize="7" display="block">
                    {whoSaid(one)}
                  </Span>
                </span>
                {takeBack(one, 'Put back')}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
