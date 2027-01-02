import { Breadcrumb, Icon } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const SEP = ['default', 'arrow', 'bullet', 'dot', 'succeeds'] as const;
const SIZES = ['normal', 'small', 'medium', 'large'] as const;
const size = (s: string) => (s === 'normal' ? undefined : val(s));
export default kit({
  name: 'Breadcrumb',
  group: 'Components',
  sets: [
    {
      name: 'Components/Breadcrumb/Item',
      code: (v, p) => (
        <li className={v.state === 'active' ? 'is-active' : undefined}>
          <a href="#" aria-current={v.state === 'active' ? 'page' : undefined}>
            {p.on('hasIcon') && <Icon name={p.icon('icon')} />}
            {p.on('hasIcon') ? (
              <span>{p.text('children')}</span>
            ) : (
              p.text('children')
            )}
          </a>
        </li>
      ),
      of: Breadcrumb,
      at: '.breadcrumb li',
      root: h => h.querySelector('li.kit'),
      description:
        'One step of the trail with the separator before it. The first step has none.',
      axes: {
        separator: [...SEP, 'none'],
        size: SIZES,
        state: ['default', 'hovered', 'focused', 'active'],
      },
      render: v => (
        <Breadcrumb
          separator={v.separator === 'none' ? undefined : val(v.separator)}
          size={size(v.size)}
        >
          {v.separator === 'none' ? null : <li style={{ display: 'none' }} />}
          <li className={'kit' + (v.state === 'active' ? ' is-active' : '')}>
            <a href="#">
              <Icon name="folder" />
              <span>Category</span>
            </a>
          </li>
        </Breadcrumb>
      ),
      force: v =>
        v.state === 'hovered'
          ? { 'li.kit a': ['hover'] }
          : v.state === 'focused'
            ? { 'li.kit a': ['focus', 'focus-visible'] }
            : undefined,
      text: {
        children: el =>
          el.querySelector('a > span:not(.icon), span > span:not(.icon)') ??
          el.querySelector('a, span:not(.icon)'),
      },
      show: { hasIcon: { sel: '.icon', def: false } },
      swap: { icon: '.icon' },
      toVariant: (p, el) => ({
        separator: el.previousElementSibling
          ? (p.separator ?? 'default')
          : 'none',
        size: p.size ?? 'normal',
        state: el.classList.contains('is-active') ? 'active' : 'default',
      }),
    },
    {
      name: 'Components/Breadcrumb',
      code: (_v, p) => ({ children: p.parts('children') }),
      of: Breadcrumb,
      width: 440,
      axes: {
        separator: SEP,
        size: SIZES,
        alignment: ['left', 'centered', 'right'],
      },
      render: v => (
        <Breadcrumb
          separator={val(v.separator)}
          size={size(v.size)}
          alignment={v.alignment === 'left' ? undefined : val(v.alignment)}
        >
          <li>
            <a href="#">Home</a>
          </li>
          <li>
            <a href="#">Products</a>
          </li>
          <li className="is-active">
            <a href="#" aria-current="page">
              Lamps
            </a>
          </li>
        </Breadcrumb>
      ),
      slots: { children: 'ul, ol' },
    },
  ],
  examples: [
    {
      title: 'Above a page title',
      render: () => (
        <div>
          <Breadcrumb>
            <li>
              <a href="#">Projects</a>
            </li>
            <li>
              <a href="#">Apollo</a>
            </li>
            <li className="is-active">
              <a href="#" aria-current="page">
                Release notes
              </a>
            </li>
          </Breadcrumb>
          <p
            style={{
              fontSize: 32,
              fontWeight: 600,
              color: 'var(--bulma-text-strong)',
            }}
          >
            Release notes
          </p>
        </div>
      ),
    },
    {
      title: 'With icons',
      render: () => (
        <Breadcrumb separator="succeeds">
          <li>
            <a href="#">
              <Icon name="house" />
              <span>Home</span>
            </a>
          </li>
          <li>
            <a href="#">
              <Icon name="folder" />
              <span>Documents</span>
            </a>
          </li>
          <li className="is-active">
            <a href="#" aria-current="page">
              <Icon name="file" />
              <span>Budget</span>
            </a>
          </li>
        </Breadcrumb>
      ),
    },
  ],
  docs: {
    summary:
      'The trail from the home page to the page you are on, so people can go back up.',
    anatomy: [
      [
        'item',
        'One step: a link, with an optional icon. It is a component of its own, Breadcrumb / Item.',
      ],
      ['separator', 'Drawn before every step but the first.'],
      ['current page', 'The last step, in the active link color.'],
    ],
    usage: [
      'Edit the `children` slot and add, remove or duplicate Breadcrumb / Item to build the trail.',
      'Set `separator` to none on the first item, and to the same value as the breadcrumb on the others.',
      'In code an item is a plain list item, and active is the `is-active` class on it.',
      'The trail wraps onto a second line when it runs out of room.',
    ],
    dos: [
      'End with the page people are on.',
      'Use the same words as the titles of the pages.',
    ],
    donts: [
      "Don't use a breadcrumb on a site with one level of pages.",
      "Don't use it for the steps of a task. Use Steps.",
    ],
    states: [
      'An item is hovered, focused or active, the current page. focused is the ring people see when they move with the keyboard.',
    ],
    a11y: [
      'The root is a navigation landmark called breadcrumbs.',
      'Put `aria-current="page"` on the last link, so a screen reader says which step is the current page.',
      'An icon beside the text needs no label of its own.',
    ],
    props: ['alignment', 'separator', 'size'],
  },
});
