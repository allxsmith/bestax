import { Tag, Tags } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const row = (el: Element) =>
  el.matches('.tags') ? el : el.querySelector('.tags');
export default kit({
  name: 'Tags',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Tags',
      of: Tags,
      description: 'A row of tags with the right space between them.',
      width: 360,
      axes: { hasAddons: [false, true], size: ['default', 'medium', 'large'] },
      render: v => {
        const size = val(v.size);
        return (
          <div data-kit-name="Tags">
            <Tags hasAddons={v.hasAddons === 'true'} size={size}>
              {v.hasAddons === 'true' ? (
                <>
                  <Tag size={size} color="dark">
                    build
                  </Tag>
                  <Tag size={size} color="success">
                    passing
                  </Tag>
                </>
              ) : (
                <>
                  <Tag size={size}>Design</Tag>
                  <Tag size={size}>Research</Tag>
                  <Tag size={size}>Writing</Tag>
                </>
              )}
            </Tags>
          </div>
        );
      },
      slots: { children: row },
      toVariant: p => ({ size: p.size ?? 'default' }),
    },
  ],
  examples: [
    {
      title: 'Topics',
      render: () => (
        <Tags>
          <Tag>Gardening</Tag>
          <Tag>Composting</Tag>
          <Tag>Small spaces</Tag>
        </Tags>
      ),
    },
    {
      title: 'Name and value',
      note: 'With `hasAddons`, a dark tag names the value beside it.',
      render: () => (
        <Tags hasAddons>
          <Tag color="dark">version</Tag>
          <Tag color="info">4.8</Tag>
        </Tags>
      ),
    },
    {
      title: 'Removable',
      note: 'A delete tag joined to the tag it removes.',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Tags hasAddons mb="0">
            <Tag color="link">Vegetarian</Tag>
            <Tag isDelete aria-label="Remove Vegetarian" />
          </Tags>
          <Tags hasAddons mb="0">
            <Tag color="link">Under 30 min</Tag>
            <Tag isDelete aria-label="Remove Under 30 min" />
          </Tags>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'Puts several tags in a row and wraps them when there is no room.',
    anatomy: [
      ['group', 'The full-width row. It sets the space and the size.'],
      ['children', 'The slot for Tag.'],
    ],
    usage: [
      '`size` sets every tag in the group. In Figma, also set `size` on each tag you put in the slot.',
      'With `hasAddons` the tags touch. Only the first and the last keep their round corners.',
    ],
    dos: [
      'Keep one look for all the tags in a row.',
      'Use joined tags for a name and its value, or a tag and its delete button.',
    ],
    donts: ["Don't join tags that have nothing to do with each other."],
    a11y: [
      'Name each delete tag after the tag it removes, such as Remove Vegetarian.',
      'Tags wrap onto more lines on a small screen.',
    ],
    props: ['hasAddons', 'size', 'children'],
  },
});
