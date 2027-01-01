import { Button, Icon, Paragraph } from '@allxsmith/bestax-bulma';
import { PaleNotice } from '../blocks/pale-tones';
import { bookedTimes, useClinic } from '../clinic.tsx';
import type { Later } from '../data/day.ts';

/**
 * Who could come later and what they'd be spared, with the button that asks
 * them or takes it back. One button does both, so the keyboard stays where it
 * was.
 */
export function LaterNotice({ later }: { later: Later }) {
  const { isMoved, moveArrival, undoMove } = useClinic();
  const { clinician, minutes, waitBefore, waitAfter } = later;
  const { their } = clinician.words;
  return (
    <PaleNotice color="warning" className="later" mb="0">
      <Paragraph mb="3">
        <strong>
          {isMoved
            ? `${their} ${bookedTimes(later)} visits are asked to come ${minutes} minutes later.`
            : `Ask ${their.toLowerCase()} ${bookedTimes(later)} visits to come ${minutes} minutes later.`}
        </strong>{' '}
        They are seen at the same time either way, and sit in the waiting room
        for {waitAfter} minutes on average, not {waitBefore}.
      </Paragraph>
      <Button
        color={isMoved ? undefined : 'primary'}
        isRounded
        onClick={isMoved ? undoMove : moveArrival}
      >
        {isMoved ? (
          <>
            <Icon name="rotate-left" />
            <span>Undo the move</span>
          </>
        ) : (
          'Move their arrival'
        )}
      </Button>
    </PaleNotice>
  );
}
