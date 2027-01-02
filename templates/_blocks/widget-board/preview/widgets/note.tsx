import { Paragraph } from '@allxsmith/bestax-bulma';
import { defineWidget, text, toggle } from '../blocks/widget-board';

export const note = defineWidget({
  id: 'note',
  name: 'Note',
  about: 'A line for everyone with a key.',
  icon: 'note-sticky',
  sizes: ['small', 'wide'],
  settings: {
    words: text('What it says', 'The shed key is under the blue pot.', {
      maxLength: 80,
    }),
    isBold: toggle('In bold', false),
  },
  component: ({ settings }) => (
    <Paragraph textWeight={settings.isBold ? 'bold' : undefined}>
      {settings.words || 'Nothing written yet'}
    </Paragraph>
  ),
});
