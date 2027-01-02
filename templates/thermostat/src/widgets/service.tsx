import { Title } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';
import { useHouse } from '../data/house';
import { useSettings } from '../data/settings';
import { serviceDue } from '../data/upkeep';
import { longDay, monthName } from '../data/words';

export const service = defineWidget({
  id: 'service',
  name: 'Service',
  about: 'When it was, and when it’s due.',
  icon: 'wrench',
  sizes: ['small', 'wide'],
  component: function Service({ size }) {
    const { now } = useHouse();
    const { settings } = useSettings();
    const due = serviceDue(settings);
    return (
      <>
        <Title as="p" size="4" mb="0">
          {due < now ? 'Due now' : `Due in ${monthName(due)}`}
        </Title>
        <p className="quiet">
          Last done {longDay(settings.serviced)}
          {size === 'wide' &&
            ` by ${settings.help.name}, ${settings.help.phone}`}
        </p>
      </>
    );
  },
});
