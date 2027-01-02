import { Tag } from '@allxsmith/bestax-bulma';
import { choice, defineWidget, WidgetCorner } from '../blocks/widget-board';
import { Colors } from '../composites/Colors';
import { LampSlider } from '../composites/LampSlider';
import { levelOf, ofType, roomOf, useHome } from '../home';
import { useRooms } from './useRooms';

export const lamps = defineWidget({
  id: 'lamps',
  name: 'Lamps in a room',
  about: 'How bright, and which color.',
  icon: 'lightbulb',
  sizes: ['wide', 'small'],
  settings: { room: choice('Room', useRooms, 'kitchen') },
  title: (_, { room }) =>
    room ? `${room.replace('’s room', '’s')} lamps` : 'Lamps',
  component: function Lamps({ settings: { room }, size }) {
    const { home } = useHome();
    const all = ofType(home, 'lamp', room);
    const level = levelOf(home, room);
    if (!all.length)
      return <p>No lamps in {roomOf(home, room)?.name ?? 'that room'}.</p>;
    return (
      <>
        <WidgetCorner>
          <Tag className={level ? 'is-lit' : undefined} isRounded>
            {level ? `On, ${level}%` : 'Off'}
          </Tag>
        </WidgetCorner>
        <LampSlider roomId={room} />
        {size === 'wide' && (
          <div className="lamp-foot">
            <Colors roomId={room} />
            <span className="quiet">
              {all.filter(lamp => lamp.on).length} of {all.length} on
            </span>
          </div>
        )}
      </>
    );
  },
});
