import { Progress, Title } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';
import { Reading } from '../composites/Reading';
import { clock, hourOf, isOn, useHome } from '../home';
import { WASH_ENDS, WASH_MINUTES } from '../home/plan';

export const washing = defineWidget({
  id: 'washing',
  name: 'Washing',
  about: 'How long the wash has left.',
  icon: 'shirt',
  sizes: ['small'],
  component: function Washing() {
    const { home, now } = useHome();
    if (!isOn(home, 'washer'))
      return (
        <>
          <Title as="p" size="4" mb="0">
            Not running
          </Title>
          <p className="quiet">The door’s open and it’s empty.</p>
        </>
      );
    const left = Math.max(0, Math.round((WASH_ENDS - hourOf(now)) * 60));
    return (
      <>
        <Reading unit="min">{left}</Reading>
        <p className="quiet mb-2">Done at {clock(WASH_ENDS)}</p>
        <Progress
          aria-label="The wash"
          value={WASH_MINUTES - left}
          max={WASH_MINUTES}
          color="primary"
          size="small"
          mb="0"
        />
      </>
    );
  },
});
