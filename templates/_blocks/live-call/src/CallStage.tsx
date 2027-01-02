import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  Icon,
  Paragraph,
  Span,
  StatusRegion,
  Strong,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import type { Call, CallPerson, Doing } from './types';

/** How many tiles a phone has room for, and beside a shared screen. */
const ROOM = 4;
const ROOM_SHARED = 3;

export interface CallStageProps {
  call: Call;
  /** Everyone who can be in it, with their pictures. */
  people: CallPerson[];
  /** The id of the person looking. */
  you: string;
  /** What was said so far, for a screen reader that asks for it. */
  said: { id: string; who: string; text: string }[];
  /** Draws someone in their tile, which it fills. */
  renderPerson: (id: string, doing: Doing) => ReactNode;
  /** Draws what is shared. */
  renderShare?: (share: NonNullable<Call['sharing']>) => ReactNode;
  /** Whether the words show under the tiles. */
  hasCaptions: boolean;
  /** A phone's: four tiles at most, and the rest as names. */
  isCompact?: boolean;
}

/** Five bars for how loud someone is. The word beside them says they speak. */
const Meter = ({ level }: { level: number }) => (
  <span className="live-call-meter" aria-hidden="true">
    {[0.2, 0.4, 0.6, 0.8, 1].map(step => (
      <span key={step} className={level > step - 0.2 ? 'is-on' : undefined} />
    ))}
  </span>
);

/** The ones a small screen shows: whoever speaks and you, among the first. */
function shownOf(
  talking: string[],
  must: (string | undefined)[],
  room: number
) {
  if (talking.length <= room) return talking;
  const kept = new Set(
    must.filter((id): id is string => id !== undefined && talking.includes(id))
  );
  for (const id of talking) if (kept.size < room) kept.add(id);
  return talking.filter(id => kept.has(id));
}

/**
 * The people talking, in their tiles, with what is shared, the words as they
 * are said, and everyone else by name. The words under the tiles are silent
 * for a screen reader until it asks for them.
 */
export function CallStage({
  call,
  people,
  you,
  said,
  renderPerson,
  renderShare,
  hasCaptions,
  isCompact = false,
}: CallStageProps) {
  const [isRead, setIsRead] = useState(false);
  // What was said before they asked, which isn't read again.
  const [before, setBefore] = useState<Set<string>>(new Set());
  const nameOf = (id: string) =>
    people.find(person => person.id === id)?.first ?? id;
  const mine = (id: string) => (id === you ? ' (you)' : '');
  const { speaking, sharing, caption } = call;
  const talking = call.people.filter(({ part }) => part === 'talking');
  const ids = talking.map(({ who }) => who);
  const tiles = isCompact
    ? shownOf(ids, [speaking?.who, you], sharing ? ROOM_SHARED : ROOM)
    : ids;
  const rest = ids.filter(id => !tiles.includes(id));
  const chips = (who: string[]) =>
    who.map(id => (
      <li key={id} className="live-call-chip">
        <span className="live-call-chip-picture" aria-hidden="true">
          {people.find(person => person.id === id)?.picture}
        </span>
        {nameOf(id)}
        {mine(id)}
        {call.people.find(one => one.who === id)?.handAt !== undefined && (
          <Icon name="hand" size="small" ariaLabel="Hand up" />
        )}
      </li>
    ));
  const others = (['listening', 'reading'] as const).map(part => ({
    part,
    who: call.people.filter(one => one.part === part).map(({ who }) => who),
  }));

  return (
    <div
      className={`live-call-stage${sharing ? ' is-sharing' : ''}${isCompact ? ' is-compact' : ''}`}
    >
      <div className="live-call-picture">
        {sharing && (
          <figure className="live-call-share">
            <div>{renderShare?.(sharing)}</div>
            <figcaption>
              <Icon name="display" size="small" /> {nameOf(sharing.who)} is
              showing {sharing.what.toLowerCase()}
            </figcaption>
          </figure>
        )}
        <ul
          className="live-call-tiles"
          aria-label="Talking"
          data-count={tiles.length}
          style={{ '--live-call-count': tiles.length } as CSSProperties}
        >
          {tiles.map(id => {
            const { isSoundOnly, handAt } = talking.find(
              ({ who }) => who === id
            )!;
            const isSpeaking = speaking?.who === id;
            const hasHand = handAt !== undefined;
            return (
              <li
                key={id}
                className={`live-call-tile${isSpeaking ? ' is-speaking' : ''}`}
                data-person={id}
              >
                <div className="live-call-person" aria-hidden="true">
                  {isSoundOnly ? (
                    <span className="live-call-voice">
                      {people.find(person => person.id === id)?.picture}
                    </span>
                  ) : (
                    renderPerson(
                      id,
                      // Leaning in takes a head out of a phone's narrow tile.
                      hasHand
                        ? 'hand'
                        : isSpeaking && !isCompact
                          ? 'speak'
                          : 'rest'
                    )
                  )}
                </div>
                {(hasHand || isSoundOnly) && (
                  <span className="live-call-mark">
                    <Icon name={hasHand ? 'hand' : 'volume-low'} size="small" />
                    {hasHand ? 'Hand up' : 'Sound only'}
                  </span>
                )}
                <span className="live-call-tag">
                  {isSpeaking && <Meter level={speaking.level} />}
                  <span>
                    {nameOf(id)}
                    {mine(id)}
                    {isSpeaking && (
                      <span className="live-call-speaking"> speaking</span>
                    )}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      {hasCaptions && (
        <div className="live-call-captions" aria-hidden="true">
          {caption && (
            <>
              <span className="live-call-chip-picture">
                {people.find(({ id }) => id === caption.who)?.picture}
              </span>
              <Paragraph mb="0">
                <Strong>{nameOf(caption.who)}</Strong>
                <Span className="live-call-caption">{caption.text}</Span>
              </Paragraph>
            </>
          )}
        </div>
      )}
      <ToggleButton
        size="small"
        className="live-call-read-out"
        pressed={isRead}
        onPressedChange={next => {
          setBefore(new Set(said.map(({ id }) => id)));
          setIsRead(next);
        }}
      >
        Screen reader: read out what is said
      </ToggleButton>
      <StatusRegion
        items={isRead ? said.filter(({ id }) => !before.has(id)) : []}
        describe={({ who, text }) => `${nameOf(who)} said: ${text}`}
      />
      <div className="live-call-others">
        {rest.length > 0 && <ul aria-label="Also talking">{chips(rest)}</ul>}
        {others.map(
          ({ part, who }) =>
            who.length > 0 && (
              <div key={part}>
                <Span className="live-call-others-name" aria-hidden="true">
                  <Icon
                    name={part === 'listening' ? 'headphones' : 'book-open'}
                    size="small"
                  />
                  {part === 'listening' ? 'Listening' : 'Reading'}
                </Span>
                <ul aria-label={part === 'listening' ? 'Listening' : 'Reading'}>
                  {chips(who)}
                </ul>
              </div>
            )
        )}
      </div>
    </div>
  );
}
