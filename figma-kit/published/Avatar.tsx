import { Avatar, Icon } from '@allxsmith/bestax-bulma';
import { kit, val, COLORS, type V } from 'kit';
const SIZES = [
  '48x48',
  '16x16',
  '24x24',
  '32x32',
  '64x64',
  '96x96',
  '128x128',
] as const;
const SHAPES = ['circle', 'rounded', 'square'] as const;
const colors = [
  'default',
  ...COLORS,
  'black',
  'dark',
  'light',
  'white',
] as const;
// a flat grey picture: a designer fills the shape with a photo of their own
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#ebecf0"/></svg>')}`;
// the color an avatar took from its name is only in its class
const look = (p: any, el: Element): Partial<V> => ({
  color: colors.find(c => el.classList.contains('is-' + c)) ?? 'default',
  size: p.size === undefined ? '48x48' : String(p.size),
});
const ring = { '.avatar': ['focus', 'focus-visible'] };
/** The focus ring sits outside the box, and in Figma a box that clips its content hides it. So the picture carries the corners here, not the box. */
const Open = () => (
  <style>
    {
      '.kit-open { overflow: visible !important } .kit-open img { border-radius: inherit }'
    }
  </style>
);
export default kit({
  name: 'Avatar',
  group: 'Components',
  sets: [
    {
      name: 'Components/Avatar/Initials',
      of: Avatar,
      when: (p, el) => !!el.querySelector('.avatar-initials'),
      description:
        'An avatar with one or two letters, from `name` or `initials`.',
      axes: { color: colors, shape: SHAPES, size: SIZES },
      gap: 16,
      render: v => (
        <Avatar
          initials="AR"
          alt="Ana Ruiz"
          color={val(v.color)}
          shape={v.shape as 'circle'}
          size={v.size as '48x48'}
        />
      ),
      text: { initials: '.avatar-initials' },
      toVariant: look,
    },
    {
      name: 'Components/Avatar/Image',
      code: v => ({ href: v.state === 'focused' ? '#' : undefined }),
      of: Avatar,
      when: (p, el) => !!el.querySelector('img'),
      description:
        'An avatar with a picture. Select the image layer and change its fill to use a photo.',
      axes: { shape: SHAPES, state: ['default', 'focused'], size: SIZES },
      gap: 16,
      root: h => h.querySelector('.avatar'),
      render: v => (
        <>
          <Open />
          <Avatar
            className="kit-open"
            src={PHOTO}
            alt="Ana Ruiz"
            shape={v.shape as 'circle'}
            size={v.size as '48x48'}
            href="#"
          />
        </>
      ),
      force: v => (v.state === 'focused' ? ring : undefined),
      names: { img: 'image' },
      toVariant: (p, el) => ({ size: look(p, el).size }),
    },
    {
      name: 'Components/Avatar/Icon',
      code: (v, p) => ({
        icon: <Icon name={p.icon('icon')} />,
        href: v.state === 'focused' ? '#' : undefined,
      }),
      of: Avatar,
      when: (p, el) =>
        !el.querySelector('.avatar-initials, img') &&
        !colors.some(c => el.classList.contains('is-' + c)),
      description:
        'An avatar with an icon, for when there is no picture and no name.',
      axes: { shape: SHAPES, state: ['default', 'focused'], size: SIZES },
      gap: 16,
      root: h => h.querySelector('.avatar'),
      render: v => (
        <>
          <Open />
          <Avatar
            className="kit-open"
            icon={<i className="fas fa-user" />}
            alt="Guest"
            shape={v.shape as 'circle'}
            size={v.size as '48x48'}
            href="#"
          />
        </>
      ),
      force: v => (v.state === 'focused' ? ring : undefined),
      swap: { icon: 'i' },
      toVariant: (p, el) => ({ size: look(p, el).size }),
    },
  ],
  examples: [
    {
      title: 'Beside a name',
      note: 'The name is already there in text, so the avatar is decorative.',
      render: () => (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Avatar name="Ana Ruiz" alt="" />
          <div>
            <p style={{ fontWeight: 600 }}>Ana Ruiz</p>
            <p style={{ color: 'var(--bulma-text-weak)' }}>Design lead</p>
          </div>
        </div>
      ),
    },
    {
      title: 'Shapes',
      note: 'Circles for people, rounded or square for teams and companies.',
      render: () => (
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <Avatar initials="BC" alt="Ben Cole" color="link" />
          <Avatar
            initials="WT"
            alt="Web team"
            color="success"
            shape="rounded"
          />
          <Avatar
            icon={<i className="fas fa-building" />}
            alt="Company"
            shape="square"
          />
        </div>
      ),
    },
    {
      title: 'Account row',
      render: () => (
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Avatar initials="CW" alt="Chi Wen" color="info" size="64x64" />
          <div>
            <p style={{ fontSize: 20, fontWeight: 600 }}>Chi Wen</p>
            <p>chi@example.com</p>
          </div>
          <Icon name="chevron-right" />
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A small picture, set of initials or icon that stands for a person, a team or a company.',
    anatomy: [
      ['avatar', 'The clipped box. Its corner radius comes from `shape`.'],
      ['content', 'One of three: a picture, up to two initials, or an icon.'],
    ],
    usage: [
      'Use Image when there is a photo, Initials when there is a name, and Icon when there is neither. In code the component falls back in that order on its own.',
      'In code, an avatar with a `name` and no `color` picks one of the six theme colors from the name, and always the same one. Pick any of them here.',
      'The Icon set is drawn in the default gray. For another `color`, bind its fill and its icon to that color.',
      'A number for `size` gives any other size. The text is the size divided by 2.5.',
    ],
    dos: [
      'Keep one shape for one kind of thing: circles for people, rounded for teams.',
      'Show the name in text near the avatar when people need to know who it is.',
    ],
    donts: [
      "Don't use the color of an avatar to carry meaning.",
      "Don't put more than two letters in it.",
    ],
    states: [
      'focused is the ring an avatar with an `href` gets from the keyboard. One without a link has no states.',
      'A linked Initials avatar gets the same ring.',
    ],
    a11y: [
      'Give `alt` the name of the person. It falls back to `name`.',
      'When the name is already in text beside the avatar, pass an empty `alt` so it is not read twice.',
      'A linked avatar always keeps a name.',
    ],
    props: [
      'src',
      'alt',
      'name',
      'initials',
      'icon',
      'size',
      'shape',
      'color',
      'href',
    ],
  },
});
