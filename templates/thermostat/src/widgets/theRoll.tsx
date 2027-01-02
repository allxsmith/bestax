import { Link } from 'react-router';
import { choice, defineWidget } from '../blocks/widget-board';
import { DayRoll } from '../composites/DayRoll';
import { useHouse } from '../data/house';
import { addDays, atMinutes, midnightOf } from '../stat/time';
import { useRoomBy, useRoomOptions } from './useRooms';

export const theRoll = defineWidget({
  id: 'the-roll',
  name: 'The roll',
  about: 'Today’s paper, for any room.',
  icon: 'scroll',
  sizes: ['large'],
  settings: { room: choice('Room', useRoomOptions, 'bedroom') },
  title: (_, { room }) => (room ? `The roll: ${room}` : 'The roll'),
  component: function TheRoll({ settings }) {
    const { now } = useHouse();
    const room = useRoomBy(settings.room);
    const from =
      now.getHours() >= 12 ? atMinutes(now, 8 * 60) : midnightOf(now);
    return (
      <>
        <DayRoll
          room={room}
          from={from}
          to={addDays(midnightOf(now), 1)}
          height={230}
        />
        <Link to="/roll" className="more">
          See the whole week
        </Link>
      </>
    );
  },
});
