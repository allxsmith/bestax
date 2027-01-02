import { choice, defineWidget } from '../blocks/widget-board';
import { Stepper } from '../composites/Stepper';
import { useHouse } from '../data/house';
import { useRoom } from '../data/room';
import { useWords } from '../data/words';
import { useRoomBy, useRoomOptions } from './useRooms';

export const aRoom = defineWidget({
  id: 'a-room',
  name: 'A room',
  about: 'One room and its target.',
  icon: 'temperature-half',
  sizes: ['small', 'wide'],
  settings: { room: choice('Room', useRoomOptions, 'kitchen') },
  title: (_, labels) => labels.room ?? 'A room',
  component: function ARoom({ settings }) {
    const { house } = useHouse();
    const { degrees } = useWords();
    const room = useRoomBy(settings.room);
    const { target, set, state } = useRoom(room);
    return (
      <div className="room-tile">
        <div>
          <p className="big-figure figure">{degrees(room.temperature)}</p>
          <p className="quiet">{state}</p>
        </div>
        <Stepper
          label={`${room.name}’s target`}
          value={target}
          low={house.controls.low}
          high={house.controls.high}
          onChange={next => set(next, room.hold ? undefined : 'next')}
        />
      </div>
    );
  },
});
