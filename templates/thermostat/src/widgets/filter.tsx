import { Progress } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';
import { useHouse } from '../data/house';
import { useSettings } from '../data/settings';
import { filterLeft } from '../data/upkeep';

export const filter = defineWidget({
  id: 'filter',
  name: 'Filter',
  about: 'Days until it’s due a change.',
  icon: 'wind',
  sizes: ['small'],
  component: function Filter() {
    const { now } = useHouse();
    const { settings } = useSettings();
    const left = filterLeft(settings, now);
    const days = Math.abs(left) === 1 ? 'day' : 'days';
    return (
      <>
        <p className="big-figure figure">{Math.abs(left)}</p>
        <p className="quiet">
          {left >= 0 ? `${days} until it’s due` : `${days} late`}
        </p>
        <Progress
          aria-label="How much of the filter’s time is used"
          className="thin-bar"
          max={settings.filterEvery}
          value={Math.min(settings.filterEvery, settings.filterEvery - left)}
        />
      </>
    );
  },
});
