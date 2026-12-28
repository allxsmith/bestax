import {
  Block,
  DescriptionList,
  Flex,
  Paragraph,
  RingProgress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { usePanel } from '../blocks/dashboard-shell';
import type { Budget } from '../data/uptime.ts';

/** What's left of an objective's error budget, with the goal and how it has done. */
export function BudgetBody({ budget, days }: { budget: Budget; days: number }) {
  const { fullScreen } = usePanel();
  const { objective, kept, allowed, spent, inIncidents, outside } = budget;
  const { isOver, percent } = budget;
  const minutes = (value: number) => value.toLocaleString('en-US');
  return (
    <Flex alignItems="center" flexWrap="wrap" gap="4">
      <Block mb="0" flexShrink="0">
        <RingProgress
          // Full once it's over: how far is written in its middle, and what a screen reader says.
          value={isOver ? 100 : percent}
          label={`Error budget for "${objective.name}"`}
          aria-valuetext={`${percent}% ${isOver ? 'over' : 'left'}`}
          isMeter
          isRounded
          color={isOver ? 'danger' : percent < 50 ? 'warning' : 'success'}
          size={fullScreen ? 'large' : 'medium'}
        >
          <Flex flexDirection="column" alignItems="center">
            <Strong>{percent}%</Strong>
            <Span textSize="7" textColor="grey">
              {isOver ? 'over' : 'left'}
            </Span>
          </Flex>
        </RingProgress>
      </Block>
      {/* Under the ring where a narrow phone leaves it no room beside it. */}
      <Block mb="0" flexGrow="1" textSize="7" style={{ flexBasis: '8.5rem' }}>
        <DescriptionList orientation="horizontal" mb="2">
          <DescriptionList.Item label="Objective">
            {objective.goal}%
          </DescriptionList.Item>
          <DescriptionList.Item label={`Last ${days} days`}>
            <Strong>{kept.toFixed(2)}%</Strong>
          </DescriptionList.Item>
        </DescriptionList>
        <Paragraph textColor="grey" mb="0">
          {minutes(spent)} of {minutes(allowed)} minutes spent:{' '}
          {minutes(inIncidents)} in incidents and {minutes(outside)} on small
          failures outside them.
          {isOver && ' Hold risky changes until it recovers.'}
        </Paragraph>
      </Block>
    </Flex>
  );
}
