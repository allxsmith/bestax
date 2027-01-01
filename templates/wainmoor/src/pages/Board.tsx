import {
  Column,
  Columns,
  Flex,
  Paragraph,
  Stat,
  Title,
} from '@allxsmith/bestax-bulma';
import { useBoard } from '../board.tsx';
import { MinutesBoard } from '../composites/MinutesBoard.tsx';
import { MovePanel } from '../composites/MovePanel.tsx';
import { PastDays } from '../composites/PastDays.tsx';
import { RiskChart } from '../composites/RiskChart.tsx';
import { useTitle } from '../composites/useTitle.ts';
import { AS_PLANNED, TARGET } from '../data/day.ts';
import { percent, word } from '../data/format.ts';

/** The day on one page: who runs late, what would help, and how days go. */
export function Board() {
  useTitle('Board');
  const { day, move, isMoved } = useBoard();
  const { late, reached, stops, mayMiss, missed, onTime } = day;
  // The two shares trade places once the stops have moved.
  const other = isMoved ? AS_PLANNED : move?.day;
  return (
    <>
      <Flex
        as="header"
        className="page-head"
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap="5"
        mb="5"
      >
        <div>
          <Title as="h1" size="1" mb="2">
            {word(late)} {late === 1 ? 'van' : 'vans'} will finish late
          </Title>
          <Paragraph className="is-quiet lead">
            {reached} of {stops} stops reached. {mayMiss} of the{' '}
            {stops - reached} still to come may miss their promised hour, on top
            of the {missed} that already have.
          </Paragraph>
        </div>
        <Flex className="shares" gap="5">
          <Stat
            label="On time as things stand"
            value={percent(onTime)}
            className={onTime < TARGET ? 'is-short' : undefined}
          />
          {other && (
            <Stat
              label={isMoved ? 'Before the move' : 'With the move'}
              value={percent(other.onTime)}
              className={isMoved ? 'is-past' : undefined}
            />
          )}
          <Stat label="Target" value={`${TARGET * 100}%`} className="is-past" />
        </Flex>
      </Flex>
      <MinutesBoard rounds={day.rounds} />
      <Columns className="pair">
        {move && (
          <Column sizeDesktop="half">
            <MovePanel move={move} />
          </Column>
        )}
        <Column>
          <RiskChart day={day} />
        </Column>
      </Columns>
      <PastDays />
    </>
  );
}
