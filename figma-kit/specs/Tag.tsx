import { Tag, Tags } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
const all = ['default', ...COLORS, 'white', 'light', 'dark', 'black'] as const;
export default kit({
  name: 'Tag',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Tag',
      of: Tag,
      when: p => !p.isDelete && !p.isHoverable,
      axes: {
        variant: ['solid', 'light', 'soft'],
        color: all,
        size: ['normal', 'medium', 'large'],
        isRounded: [false, true],
      },
      cols: 'size',
      render: v => (
        <Tag
          color={val(v.color)}
          size={v.size as 'normal'}
          isLight={v.variant === 'light'}
          isSoft={v.variant === 'soft'}
          isRounded={v.isRounded === 'true'}
        >
          Tag
        </Tag>
      ),
      toVariant: (p, el) => ({
        variant:
          p.isSoft || p.style?.['--bulma-tag-background-l']
            ? 'soft'
            : /* the templates' PaleTag turns dark as isSoft does */ p.isLight
              ? 'light'
              : 'solid',
        size:
          p.size ??
          ['medium', 'large'].find(s => el.closest('.tags.are-' + s)) ??
          'normal',
      }),
      text: { children: ':root' },
    },
    {
      name: 'Elements/Tag/Delete',
      description:
        'A cross of its own, `isDelete`. Join it to a tag with Tags and hasAddons.',
      of: Tag,
      when: p => p.isDelete,
      axes: { size: ['normal', 'medium', 'large'], isRounded: [false, true] },
      render: v => (
        <Tag
          isDelete
          size={v.size as 'normal'}
          isRounded={v.isRounded === 'true'}
        />
      ),
    },
    {
      name: 'Elements/Tag/Hoverable',
      of: Tag,
      when: p =>
        p.isHoverable &&
        !p.isDelete &&
        !p.isSoft &&
        (p.size ?? 'normal') === 'normal',
      axes: {
        variant: ['solid', 'light'],
        color: all,
        state: ['default', 'hovered', 'focused', 'active'],
      },
      render: v => (
        <Tag
          as="button"
          isHoverable
          color={val(v.color)}
          isLight={v.variant === 'light'}
        >
          Tag
        </Tag>
      ),
      toVariant: p => ({
        variant: p.isLight ? 'light' : 'solid',
        state: 'default',
      }),
      text: { children: ':root' },
      description:
        'A tag that does something, `isHoverable`, with its hover, focus and press looks.',
      force: v => ({
        ':root':
          v.state === 'hovered'
            ? ['hover']
            : v.state === 'focused'
              ? ['focus', 'focus-visible']
              : v.state === 'active'
                ? ['hover', 'active']
                : [],
      }),
    },
  ],
  examples: [
    {
      title: 'Status',
      render: () => (
        <Tags>
          <Tag color="success" isSoft>
            Active
          </Tag>
          <Tag color="warning" isSoft>
            Pending
          </Tag>
          <Tag color="danger" isSoft>
            Failed
          </Tag>
        </Tags>
      ),
    },
    {
      title: 'A name and a value',
      note: 'Tags with addons join two tags into one.',
      render: () => (
        <Tags hasAddons>
          <Tag color="dark">version</Tag>
          <Tag color="info">2.4.0</Tag>
        </Tags>
      ),
    },
  ],
  docs: {
    summary: 'A small label for a status, a category or a count.',
    anatomy: [['tag', 'The colored box. Its text is the `children` property.']],
    usage: [
      '`variant` stands for two props: light is `isLight` and soft is `isSoft`. Soft follows the color scheme, light does not.',
      'Put a Delete after the text to let people remove it, or join Elements/Tag/Delete to it with Tags.',
      'Group several with Tags, which spaces and wraps them.',
    ],
    dos: [
      'Keep the text to one or two words.',
      'Use the same color for the same meaning everywhere.',
    ],
    donts: [
      "Don't rely on color alone. The word should carry the status.",
      "Don't use a tag as a button. A tag that does something needs `isHoverable` and a button or link underneath.",
    ],
    states: [
      'A plain tag has no states. The Hoverable set shows hovered, focused and active for a tag that is a button or a link.',
    ],
    a11y: [
      'A delete tag needs a name that says what it removes, such as "Remove Design".',
      'A tag that does something is a real button or link, so the keyboard reaches it.',
    ],
  },
});
