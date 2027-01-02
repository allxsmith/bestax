import { defineWidget } from '../blocks/widget-board';
import { useHouse, useReadings } from '../data/house';
import { useWords } from '../data/words';
import { addDays, atMinutes } from '../stat/time';

export const coldestHour = defineWidget({
  id: 'coldest-hour',
  name: 'Coldest hour',
  about: 'Last night’s low, inside and out.',
  icon: 'snowflake',
  sizes: ['small'],
  component: function ColdestHour() {
    const { house, now } = useHouse();
    const { clock, degrees } = useWords();
    const night =
      useReadings(
        house.rooms[0].id,
        atMinutes(addDays(now, -1), 21 * 60),
        atMinutes(now, 9 * 60)
      ) ?? [];
    if (!night.length)
      return <p className="quiet">Nothing written down yet.</p>;
    const low = night.reduce((a, b) => (b.outside < a.outside ? b : a));
    const inside = Math.min(...night.map(one => one.inside));
    return (
      <>
        <p className="big-figure figure">{degrees(low.outside)}</p>
        <p className="quiet">
          At {clock(low.at)}. Inside fell to {degrees(inside)}.
        </p>
      </>
    );
  },
});
