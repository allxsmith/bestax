import { Block, Flex, Span, Strong } from '@allxsmith/bestax-bulma';
import type { System } from '../content';
import { LevelText } from './LevelText';
import { UptimeBars } from './UptimeBars';

/** One system: its name and level over its days, 90 of them or 30 on a phone. */
export function SystemRow({
  system,
  child,
}: {
  system: System;
  child?: boolean;
}) {
  return (
    <Block
      className={child ? 'driftwire-region' : undefined}
      py="4"
      pl={child ? '4' : undefined}
      ml={child ? '4' : undefined}
      mb="0"
    >
      <Flex justifyContent="space-between" alignItems="center" gap="3" mb="2">
        <Span>
          <Strong textWeight={child ? 'medium' : 'semibold'}>
            {system.name}
          </Strong>
          {system.info && (
            <Span display="block" textSize="7" textColor="grey">
              {system.info}
            </Span>
          )}
        </Span>
        <LevelText level={system.level} />
      </Flex>
      <Block mb="0" visibilityMobile="hidden">
        <UptimeBars days={system.days} count={90} />
      </Block>
      <Block mb="0" visibilityTablet="hidden">
        <UptimeBars days={system.days} count={30} />
      </Block>
      <Flex justifyContent="space-between" textSize="7" textColor="grey" mt="1">
        <span>
          <Span visibilityMobile="hidden">90 days ago</Span>
          <Span visibilityTablet="hidden">30 days ago</Span>
        </span>
        <Strong textWeight="medium">{system.uptime} uptime</Strong>
        <span>Today</span>
      </Flex>
    </Block>
  );
}
