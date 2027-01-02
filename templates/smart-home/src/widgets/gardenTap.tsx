import { Button, Title } from '@allxsmith/bestax-bulma';
import { defineWidget, number, text } from '../blocks/widget-board';
import { byCasey, isOn, useHome } from '../home';

export const gardenTap = defineWidget({
  id: 'garden-tap',
  name: 'Garden tap',
  about: 'Water a bed for a while.',
  icon: 'droplet',
  sizes: ['small', 'wide'],
  settings: {
    bed: text('Bed', 'Tomatoes', { maxLength: 24 }),
    minutes: number('Minutes', 10, { min: 1, max: 60 }),
  },
  component: function GardenTap({ settings: { bed, minutes } }) {
    const { home, run } = useHome();
    const isRunning = isOn(home, 'garden-tap');
    return (
      <>
        <Title as="p" size="4" mb="0">
          {bed || 'The garden'}
        </Title>
        <p className="quiet mb-2">
          {isRunning ? `On, for ${minutes} minutes` : 'Off'}
        </p>
        <Button
          isFullwidth
          onClick={() =>
            void run(
              [{ deviceId: 'garden-tap', set: { on: !isRunning } }],
              byCasey(
                'machine',
                isRunning
                  ? 'Garden tap off'
                  : `Garden tap on for ${minutes} minutes`
              )
            )
          }
        >
          {isRunning ? 'Stop' : `Water for ${minutes} min`}
        </Button>
      </>
    );
  },
});
