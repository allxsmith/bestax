import { defineWidget, toggle } from '../blocks/widget-board';
import { clock, monthDay, temperatureOf, useHome, weekday } from '../home';
import { useDegrees } from '../data/settings';

export const houseClock = defineWidget({
  id: 'house-clock',
  name: 'House clock',
  about: 'Big, for across the room.',
  icon: 'clock',
  sizes: ['wide', 'large'],
  settings: { outside: toggle('Warmth outside', true) },
  component: function HouseClock({ settings: { outside } }) {
    const { home, now } = useHome();
    const degrees = useDegrees();
    const warmth = temperatureOf(home, 'porch');
    return (
      <>
        <p className="big-clock">{clock(now).replace(/ [AP]M$/, '')}</p>
        <p className="quiet">
          {weekday(now)}, {monthDay(now)}
          {outside && warmth !== undefined && `, ${degrees(warmth)} outside`}
        </p>
      </>
    );
  },
});
