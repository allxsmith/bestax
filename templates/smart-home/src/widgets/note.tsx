import { Title } from '@allxsmith/bestax-bulma';
import { defineWidget, text } from '../blocks/widget-board';

export const note = defineWidget({
  id: 'note',
  name: 'Note',
  about: 'A line for everyone.',
  icon: 'note-sticky',
  sizes: ['small', 'wide'],
  settings: {
    line: text('Note', 'Otto’s swimming bag is in the hall', { maxLength: 80 }),
    from: text('From', 'Juniper', { maxLength: 24 }),
  },
  component: ({ settings: { line, from } }) => (
    <>
      <Title as="p" size="5" mb="1" className="note-line">
        {line || 'Nothing written yet'}
      </Title>
      {from && <p className="quiet">{from}</p>}
    </>
  ),
});
