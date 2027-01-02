import { choice, defineWidget } from '../blocks/widget-board';
import { HeatSet } from '../composites/HeatSet';
import { Reading } from '../composites/Reading';
import { useDegrees } from '../data/settings';
import { temperatureOf, useHome } from '../home';
import { useHeatedRooms } from './useRooms';

export const heat = defineWidget({
  id: 'heat',
  name: 'Heat',
  about: 'A room’s warmth, and what it’s set to.',
  icon: 'temperature-half',
  sizes: ['small'],
  settings: { room: choice('Room', useHeatedRooms, 'living') },
  title: (_, { room }) => room ?? 'Heat',
  component: function Heat({ settings: { room } }) {
    const { home } = useHome();
    const degrees = useDegrees();
    const warmth = temperatureOf(home, room);
    return (
      <>
        <Reading>{warmth === undefined ? '–' : degrees(warmth)}</Reading>
        <HeatSet roomId={room} />
      </>
    );
  },
});
