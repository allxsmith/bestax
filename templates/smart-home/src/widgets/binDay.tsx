import { Title } from '@allxsmith/bestax-bulma';
import { choice, defineWidget, toggle } from '../blocks/widget-board';
import { useHome } from '../home';

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const binDay = defineWidget({
  id: 'bin-day',
  name: 'Bin day',
  about: 'Which bin goes out, and when.',
  icon: 'trash-can',
  sizes: ['small', 'wide'],
  settings: {
    day: choice(
      'Collected on',
      DAYS.map(day => ({ value: day, label: day })),
      'Friday'
    ),
    recycling: toggle('Recycling this week', true),
  },
  component: function BinDay({ settings }) {
    const { now } = useHome();
    const left = (DAYS.indexOf(settings.day) - now.getDay() + 7) % 7;
    return (
      <>
        <Title as="p" size="4" mb="0">
          {settings.recycling ? 'Recycling' : 'General waste'}
        </Title>
        <p className="quiet">
          {left === 0
            ? 'Today'
            : left === 1
              ? 'Out tonight'
              : `${settings.day}, in ${left} days`}
        </p>
      </>
    );
  },
});
