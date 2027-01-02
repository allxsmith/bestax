import { Icon, IconText } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
export default kit({
  name: 'Icon',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Icon',
      of: Icon,
      when: (_, el) => !!el.querySelector('i'),
      axes: {
        color: ['default', ...COLORS],
        size: ['normal', 'small', 'medium', 'large'],
      },
      cols: 'size',
      render: v => (
        <Icon
          name="star"
          size={v.size === 'normal' ? undefined : val(v.size)}
          textColor={val(v.color)}
        />
      ),
      swap: { name: 'i' },
      toVariant: p => ({
        color: COLORS.includes(p.textColor) ? p.textColor : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'With text',
      render: () => <IconText iconProps={{ name: 'house' }}>Home</IconText>,
    },
  ],
  docs: {
    summary: 'A square box that centers one icon, sized to sit beside text.',
    usage: [
      'Swap the icon with the `name` property. Every icon on the Icons page fits.',
      'Pick `size` to match the text beside it: normal for body text, medium and large for headings.',
    ],
    dos: ['Put a text label next to an icon that carries meaning.'],
    donts: [
      "Don't use an icon alone for an action. Use IconButton, which takes a name for screen readers.",
    ],
    anatomy: [
      ['icon', 'The fixed square, 24 by 24 at the normal size.'],
      ['glyph', 'The Font Awesome icon, swapped with the `name` property.'],
    ],
    a11y: [
      'An icon beside text is decorative and is hidden from screen readers.',
      'An icon that stands alone needs an `ariaLabel`.',
    ],
  },
});
