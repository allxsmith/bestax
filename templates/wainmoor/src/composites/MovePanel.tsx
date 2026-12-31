import type { ReactNode } from 'react';
import {
  Button,
  DescriptionList,
  Flex,
  Icon,
  Paragraph,
  Span,
} from '@allxsmith/bestax-bulma';
import { useBoard } from '../board.tsx';
import type { Move, Round } from '../data/day.ts';
import { time, word } from '../data/format.ts';
import { Panel } from './Panel.tsx';
import { Plate } from './Plate.tsx';

/** One figure of the move, as it was and as it will be. */
const Change = ({
  van,
  label,
  before,
  after,
}: {
  van: string;
  label: ReactNode;
  before: ReactNode;
  after: ReactNode;
}) => (
  <DescriptionList.Item>
    <DescriptionList.Label>
      <Flex alignItems="center" gap="1.5">
        <Plate id={van} />
        <Span className="is-quiet" textWeight="normal">
          {label}
        </Span>
      </Flex>
    </DescriptionList.Label>
    <DescriptionList.Value>
      <Flex
        alignItems="center"
        justifyContent="flex-end"
        gap="1"
        className="is-figure"
      >
        <span className="is-quiet">{before}</span>
        <Icon name="arrow-right-long" size="small" ariaLabel="to" />
        <strong>{after}</strong>
      </Flex>
    </DescriptionList.Value>
  </DescriptionList.Item>
);

const numbers = (move: Move) => move.given.map(stop => stop.no).join(' and ');
const plural = (move: Move) => (move.given.length === 1 ? 'stop' : 'stops');

/** How the move's other stops fare, in a sentence that holds for any move. */
const rest = ({ giverAfter, meetingStop, taken }: Move) =>
  [...giverAfter.stops, ...taken].some(
    stop => stop.plan > meetingStop.plan && stop.at > stop.closes
  )
    ? ''
    : ' Every stop after that is then reached in its promised hour.';

/**
 * The move the board suggests, what it changes, and the button that makes it
 * or takes it back. One button does both, so the keyboard stays where it was.
 */
export function MovePanel({ move }: { move: Move }) {
  const { isMoved, makeMove, undoMove } = useBoard();
  const { giver, taker, giverAfter, takerAfter, meetingStop } = move;
  const [from, to] = [giver.van.id, taker.van.id];
  const meets = `${from} at stop ${meetingStop.no} at ${time(move.meetingAt)}`;
  const last = (before: Round, after: Round) => (
    <Change
      van={before.van.id}
      label="Last stop"
      before={time(before.finish)}
      after={time(after.finish)}
    />
  );
  return (
    <Panel
      title={
        isMoved
          ? `${word(move.given.length)} ${plural(move)} moved from ${from} to ${to}`
          : `Move ${word(move.given.length).toLowerCase()} ${plural(move)} from ${from} to ${to}`
      }
    >
      <Paragraph className="is-quiet" mb="4">
        {to} makes its last stop at {time(taker.finish)}.{' '}
        {isMoved
          ? `It meets ${meets} and takes the parcels for ${numbers(move)}.`
          : `It can meet ${meets} and take the parcels for ${numbers(move)}.`}
        {rest(move)}
      </Paragraph>
      <DescriptionList
        orientation="horizontal"
        hasDividers
        className="changes"
        mb="5"
      >
        <Change
          van={from}
          label="Stops that may miss"
          before={giver.mayMiss}
          after={giverAfter.mayMiss}
        />
        {last(giver, giverAfter)}
        {last(taker, takerAfter)}
        {move.taken.map((stop, index) => (
          <Change
            key={stop.no}
            van={to}
            label={`${from}’s stop ${move.given[index].no}, by ${time(stop.closes)}`}
            before={time(move.given[index].at)}
            after={time(stop.at)}
          />
        ))}
      </DescriptionList>
      <Button
        color={isMoved ? undefined : 'primary'}
        onClick={isMoved ? undoMove : makeMove}
      >
        {isMoved ? (
          <>
            <Icon name="rotate-left" />
            <span>Undo the move</span>
          </>
        ) : (
          `Move the ${plural(move)}`
        )}
      </Button>
    </Panel>
  );
}
