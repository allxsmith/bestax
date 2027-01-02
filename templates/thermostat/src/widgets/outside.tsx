import { defineWidget } from '../blocks/widget-board';
import { useHouse } from '../data/house';
import { useWords } from '../data/words';
import { useDay } from './useDay';

export const outside = defineWidget({
  id: 'outside',
  name: 'Outside',
  about: 'Now, and today’s warmest and coldest.',
  icon: 'tree',
  sizes: ['small'],
  component: function Outside() {
    const { house } = useHouse();
    const { degrees, hour } = useWords();
    const today = useDay(house.rooms[0].id);
    const sorted = today.toSorted((a, b) => a.outside - b.outside);
    // To the hour is as close as weather needs.
    const say = ({ at, outside: degree }: (typeof today)[number]) =>
      `${degrees(degree)} at ${hour(Math.round((at.getHours() * 60 + at.getMinutes()) / 60) * 60)}`;
    return (
      <>
        <p className="big-figure figure">{degrees(house.outside)}</p>
        {sorted.length > 0 && (
          <p className="quiet">
            {say(sorted[sorted.length - 1])}, {say(sorted[0])}
          </p>
        )}
      </>
    );
  },
});
