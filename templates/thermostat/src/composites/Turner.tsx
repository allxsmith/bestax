import { useRef } from 'react';
import { Flex, Icon, IconButton } from '@allxsmith/bestax-bulma';
import { useHandOn } from './hooks';

/** Goes back a month or a week at a time, and forward again as far as now. */
export function Turner({
  of,
  back,
  hasEarlier,
  onTurn,
}: {
  /** What a press turns: "month". */
  of: string;
  /** How many of them back it is. */
  back: number;
  hasEarlier: boolean;
  onTurn: (back: number) => void;
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  const handOn = useHandOn();
  return (
    <Flex
      ref={groupRef}
      role="group"
      aria-label={`Another ${of}`}
      tabIndex={-1}
      className="turner"
      gap="2"
    >
      <IconButton
        icon={<Icon name="chevron-left" />}
        aria-label={`The ${of} before`}
        // Not `disabled`, which would take the focus off it at the first one.
        aria-disabled={!hasEarlier || undefined}
        onClick={() => hasEarlier && onTurn(back + 1)}
      />
      {back > 0 && (
        <IconButton
          icon={<Icon name="chevron-right" />}
          aria-label={`The ${of} after`}
          onClick={() =>
            handOn(
              () => onTurn(back - 1),
              () => groupRef.current
            )
          }
        />
      )}
    </Flex>
  );
}
