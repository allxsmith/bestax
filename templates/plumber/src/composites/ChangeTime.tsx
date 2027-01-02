import { useState } from 'react';
import { Button, Modal } from '@allxsmith/bestax-bulma';
import { PHONE, townProblem } from '../site.ts';
import { useLoaded } from '../useLoaded.ts';
import { visits } from '../visits/index.ts';
import { TimeGone, type Slot, type Visit } from '../visits/types.ts';
import { Problem } from './Problem.tsx';
import { Times } from './Times.tsx';

/** The free times again, for a visit that is booked already. */
export function ChangeTime({
  visit,
  onClose,
  onMoved,
}: {
  visit: Visit;
  onClose: () => void;
  onMoved: (visit: Visit) => void;
}) {
  const { value, hasFailed, failures, reload } = useLoaded(visits.times);
  // After a reading that failed, the times from the one before can't be relied on.
  const slots = hasFailed ? undefined : value;
  const [picked, setPicked] = useState('');
  const [isMoving, setIsMoving] = useState(false);
  const [problem, setProblem] = useState<string>();

  const suits = ({ id, start }: Slot) =>
    id !== visit.slot.id && !townProblem(visit.town, start);

  const move = async () => {
    setIsMoving(true);
    setProblem(undefined);
    try {
      onMoved(await visits.change(visit.id, picked));
      onClose();
    } catch (error) {
      const isGone = error instanceof TimeGone;
      setPicked('');
      const left = isGone ? await reload() : undefined;
      setProblem(
        isGone
          ? `Somebody has just taken that time, and yours hasn’t moved. ${left?.some(suits) ? 'Pick another' : `Call ${PHONE}`}.`
          : `That didn’t go through, and your time hasn’t moved. Call ${PHONE}.`
      );
      setIsMoving(false);
    }
  };

  // A time on its way to the diary can't be taken back by closing this.
  const close = () => {
    if (!isMoving) onClose();
  };

  return (
    <Modal
      active
      type="card"
      className="change"
      modalCardTitle="Change the time"
      onClose={close}
      modalCardFoot={
        <>
          <Button
            color="primary"
            disabled={!picked}
            isLoading={isMoving}
            onClick={() => void move()}
          >
            Move it
          </Button>
          <Button onClick={close} disabled={isMoving}>
            Leave it
          </Button>
        </>
      }
    >
      {problem && <Problem text={problem} />}
      <Times
        slots={slots?.filter(suits)}
        hasFailed={hasFailed}
        failures={failures}
        onRetry={() => void reload()}
        value={picked}
        onChange={setPicked}
        label="Another time"
      />
    </Modal>
  );
}
