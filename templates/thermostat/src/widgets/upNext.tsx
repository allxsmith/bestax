import { defineWidget } from '../blocks/widget-board';
import { useHouse } from '../data/house';
import { shortDay, useWords } from '../data/words';
import { comingUp } from '../stat/plan';
import { DAY } from '../stat/time';

export const upNext = defineWidget({
  id: 'up-next',
  name: 'Up next',
  about: 'The next change, and when.',
  icon: 'clock',
  sizes: ['small'],
  component: function UpNext() {
    const { house, now } = useHouse();
    const { clock, degrees } = useWords();
    const [next] = comingUp(house, 1, house.rooms[0].offset);
    if (!next) return <p className="quiet">Nothing changes this week.</p>;
    const isSoon = next.at.getTime() - now.getTime() < DAY;
    return (
      <>
        <p className="big-figure figure">{degrees(next.target)}</p>
        <p className="quiet">
          {next.name},{' '}
          {isSoon ? `at ${clock(next.at)}` : `on ${shortDay(next.at)}`}
        </p>
      </>
    );
  },
});
