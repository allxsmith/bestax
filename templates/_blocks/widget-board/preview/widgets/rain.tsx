import { Paragraph, Title } from '@allxsmith/bestax-bulma';
import { defineWidget, toggle } from '../blocks/widget-board';

/** Stops when asked to, to show what the board does about it. */
export const rain = defineWidget({
  id: 'rain',
  name: 'Rain gauge',
  about: 'What fell overnight. It can fail on purpose.',
  icon: 'cloud-rain',
  sizes: ['small'],
  settings: { isStuck: toggle('Make it fail', false) },
  component: ({ settings }) => {
    if (settings.isStuck) throw new Error('The rain gauge is stuck.');
    return (
      <>
        <Title as="p" textSize="3" mb="1">
          0.4 in
        </Title>
        <Paragraph textSize="7">Since midnight</Paragraph>
      </>
    );
  },
});
