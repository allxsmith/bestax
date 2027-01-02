import { useEffect, useRef, useState } from 'react';
import {
  Icon,
  IconButton,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { Composer, Markdown } from '@allxsmith/bestax-ai';
import { Wave, clockTime, type FeedCall } from '../blocks/message-feed';
import {
  timeIn,
  useMyTimeZone,
  useTeam,
  useTeamView,
  type TeamMessage,
} from '../blocks/scripted-team';
import { Disc } from './Audience';
import { JotMark, LabelsDrawing } from './drawings';
import { useHumbrook } from './humbrook';
import type { CallDecision, CallNotes } from './useCallNotes';

/** A call's moment as the record and its contents list write it. */
export interface Moment {
  id: string;
  title: string;
  from: number;
}

/** The id of a moment's heading, which the contents list links to. */
export const momentId = (id: string) => `moment-${id}`;

/** The moments of a call, each at the sentence it starts with. */
export const momentsOf = (call: FeedCall, notes?: CallNotes): Moment[] =>
  (notes?.moments ?? []).flatMap(({ id, title, line }) => {
    const first = call.lines.find(one => one.id === line);
    return first ? [{ id, title, from: first.from }] : [];
  });

/** What hangs on one sentence: a decision, replies, and the box for another. */
function Hanging({
  decisions,
  replies,
  isReplying,
  line,
  who,
  channel,
  place,
  onClose,
}: {
  decisions: CallDecision[];
  replies: TeamMessage[];
  isReplying: boolean;
  line: string;
  who: string;
  channel: string;
  /** Where replies show too, if there is such a place. */
  place?: string;
  onClose: () => void;
}) {
  const team = useTeam();
  const { people, picture, drafts, setDraft } = useHumbrook();
  const timeZone = useMyTimeZone();
  const draft = `record-${line}`;
  const boxRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (isReplying) boxRef.current?.focus();
  }, [isReplying]);
  const asks = `Reply to what ${who} said`;
  if (!decisions.length && !replies.length && !isReplying) return null;
  return (
    <div className="record-hanging">
      {decisions.map(({ id, text, settled }) => (
        <Paragraph
          key={id}
          className={`record-made${settled ? '' : ' is-waiting'}`}
          textSize="7"
          mt="2"
          mb="0"
        >
          {settled ? (
            <Icon name="check" size="small" />
          ) : (
            <span className="jot-mark is-small">
              <JotMark />
            </span>
          )}
          <span>
            {settled ? 'Decided' : 'Jot suggests'}: {text}
          </span>
        </Paragraph>
      ))}
      {(replies.length > 0 || isReplying) && (
        <div className="record-replies">
          {replies.length > 0 && (
            <ul aria-label={`Replies to what ${who} said`}>
              {replies.map(({ id, who, at, text }) => (
                <li key={id}>
                  <span className="person-pill-face" aria-hidden="true">
                    {picture(who)}
                  </span>
                  <div>
                    <Strong>
                      {people.find(one => one.id === who)?.name ?? 'A guest'}
                    </Strong>{' '}
                    <Span className="is-quiet" textSize="7">
                      {timeIn(at, timeZone)}
                    </Span>
                    <Markdown content={text} topHeadingAs="h5" />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {isReplying && (
            <div
              onKeyDown={event => {
                if (event.key === 'Escape') onClose();
              }}
            >
              <Composer
                ref={boxRef}
                value={drafts[draft] ?? ''}
                onChange={text => setDraft(draft, text)}
                allowFiles={false}
                placeholder={asks}
                aria-label={asks}
                labels={{ send: 'Send the reply' }}
                onSubmit={({ text }) =>
                  void team.post(channel, text, { quotes: line })
                }
              />
            </div>
          )}
          <Paragraph className="is-quiet" textSize="7" mt="2" mb="0">
            {place
              ? `Replies show in ${place} too.`
              : 'Only the people who were in it see replies.'}
          </Paragraph>
        </div>
      )}
    </div>
  );
}

/** Everything said, shown and typed in a call, in order, by its moments. */
export function RecordWords({
  call,
  channel,
  place,
  notes,
  moments,
  marked,
}: {
  call: FeedCall;
  channel: string;
  /** Where replies show too, if there is such a place. */
  place?: string;
  notes?: CallNotes;
  moments: Moment[];
  /** The id of the sentence the visitor came for. */
  marked?: string;
}) {
  const { messages } = useTeamView();
  const { people } = useHumbrook();
  // The dealers too, who are in the big room and nowhere else.
  const firstOf = (id: string) =>
    people.find(one => one.id === id)?.first ?? 'A guest';
  const [replyingTo, setReplyingTo] = useState<string>();
  const rootRef = useRef<HTMLDivElement>(null);
  const made = [...(notes?.confirmed ?? []), ...(notes?.waiting ?? [])];
  const close = () => {
    rootRef.current
      ?.querySelector<HTMLElement>(
        `[id="${CSS.escape(replyingTo ?? '')}"] .record-reply`
      )
      ?.focus();
    setReplyingTo(undefined);
  };

  // What was typed about one sentence hangs on it, and isn't drawn again.
  const hangs = ({ quotes }: { quotes?: string }) =>
    call.lines.some(({ id }) => id === quotes);
  const items = [
    ...call.lines.map(line => ({ at: line.from, line })),
    ...(call.shares ?? []).map(share => ({ at: share.from, share })),
    ...messages
      .filter(one => one.call === call.id && !one.thread && !hangs(one))
      .map(typed => ({ at: (typed.at - call.openedAt) / 1000, typed })),
  ].sort((a, b) => a.at - b.at);

  const draw = (item: (typeof items)[number]) => {
    if ('share' in item) {
      const { id, who, what } = item.share;
      return (
        <li key={`share-${id}`} className="record-line">
          <div className="record-row">
            {' '}
            <span className="record-side" aria-hidden="true">
              <Icon name="display" size="small" />
            </span>
            <div className="record-said">
              <Paragraph textSize="7" mb="1">
                {firstOf(who)} showed {what}
              </Paragraph>
              <div className="record-share">
                <LabelsDrawing />
              </div>
            </div>
          </div>
        </li>
      );
    }
    const isSaid = 'line' in item;
    const { id, who, text } = isSaid ? item.line : item.typed;
    const name = firstOf(who);
    return (
      <li
        key={id}
        id={id}
        className={`record-line${marked === id ? ' is-marked' : ''}`}
      >
        <div className="record-row">
          {' '}
          <span className="record-side" aria-hidden="true">
            <Disc id={who} size={28} />
          </span>
          <div className="record-said">
            <div className="record-who">
              <Strong>{name}</Strong> {isSaid ? 'said' : 'typed'}{' '}
              <Span className="is-quiet" textSize="7">
                {clockTime(item.at)}
              </Span>
            </div>
            {isSaid ? (
              <p className="record-voice">“{text}”</p>
            ) : (
              <Markdown content={text} topHeadingAs="h5" />
            )}
          </div>
          {isSaid && (
            <IconButton
              className="record-reply"
              size="small"
              color="ghost"
              icon={<Icon name="reply" size="small" />}
              aria-label={`Reply to what ${name} said at ${clockTime(item.at)}`}
              aria-expanded={replyingTo === id}
              onClick={() => (replyingTo === id ? close() : setReplyingTo(id))}
            />
          )}
        </div>
        {isSaid && (
          <Hanging
            decisions={made.filter(one => one.line === id)}
            replies={messages.filter(one => one.quotes === id)}
            isReplying={replyingTo === id}
            line={id}
            who={name}
            channel={channel}
            place={place}
            onClose={close}
          />
        )}
      </li>
    );
  };

  // What came before the first moment goes in with it.
  const parts = moments.map((moment, index) => ({
    moment,
    items: items.filter(
      ({ at }) =>
        (index === 0 || at >= moment.from) &&
        at < (moments[index + 1]?.from ?? Infinity)
    ),
  }));
  return (
    <div className="record-words" ref={rootRef}>
      <Wave />
      {parts.length === 0 && <ol>{items.map(draw)}</ol>}
      {parts.map(({ moment, items }) => (
        <section key={moment.id} aria-labelledby={momentId(moment.id)}>
          <Title
            as="h3"
            id={momentId(moment.id)}
            tabIndex={-1}
            textSize="6"
            mb="2"
            className="record-moment"
          >
            {moment.title}{' '}
            <Span className="is-quiet" textSize="7" textWeight="normal">
              {clockTime(moment.from)}
            </Span>
          </Title>
          <ol>{items.map(draw)}</ol>
        </section>
      ))}
    </div>
  );
}
