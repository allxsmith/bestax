import { choice, defineWidget } from '../blocks/widget-board';
import { useDay } from './useDay';
import { useRoomBy, useRoomOptions } from './useRooms';

export const damp = defineWidget({
  id: 'damp',
  name: 'Damp',
  about: 'How damp one room’s air is.',
  icon: 'droplet',
  sizes: ['small'],
  settings: { room: choice('Room', useRoomOptions, 'bedroom') },
  component: function Damp({ settings }) {
    const room = useRoomBy(settings.room);
    const today = useDay(room.id).map(one => Math.round(one.damp));
    if (!today.length) return <p className="quiet">{room.name}</p>;
    return (
      <>
        <p className="big-figure figure">{today.at(-1)}%</p>
        <p className="quiet">
          {room.name}, {Math.min(...today)} to {Math.max(...today)} today
        </p>
      </>
    );
  },
});
