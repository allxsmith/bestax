import { Pagination as Bare } from '@allxsmith/bestax-bulma';
import { kit, val, type V } from 'kit';
import { Phone, Desk } from './Navbar';
/** A shadow needs a filled box in Figma, so links that are see-through in code get the color of the page here. The margins are gaps here too, so a row starts where the component does. */
const Fill = () => (
  <style>
    {
      '.pagination :is(.pagination-link, .pagination-previous, .pagination-next):not(.is-current, .is-disabled) { background-color: var(--bulma-scheme-main) !important } .pagination { margin-inline: 0; column-gap: 8px } .pagination-list { column-gap: 8px } .pagination :is(.pagination-link, .pagination-previous, .pagination-next, .pagination-ellipsis) { margin-inline: 0 }'
    }
  </style>
);
const Pagination = (p: any) => (
  <>
    <Fill />
    <Bare {...p} />
  </>
);
const P = Bare as any;
/** The margins around the parts become gaps, so a part can grow with its text and the row starts where the component does. */
const even = (nav: HTMLElement | null) => {
  if (!nav || nav.dataset.kitEven) return nav;
  nav.dataset.kitEven = '1';
  const list = nav.querySelector<HTMLElement>('.pagination-list');
  for (const q of nav.querySelectorAll<HTMLElement>(
    '.pagination-previous, .pagination-next, .pagination-link, .pagination-ellipsis'
  ))
    q.style.marginInline = '0';
  nav.style.marginInline = '0';
  nav.style.columnGap = '8px';
  if (!phone(nav)) nav.style.justifyContent = 'flex-start';
  if (list) list.style.columnGap = '8px';
  const q = nav.querySelector<HTMLElement>('.pagination-previous');
  if (q && phone(nav)) {
    const w = q.getBoundingClientRect().width;
    q.style.flexGrow = '0';
    q.style.width = w + 'px';
  }
  return nav;
};
const list = (el: Element) =>
  even(
    el.closest<HTMLElement>('.pagination') ??
      el.querySelector<HTMLElement>('.pagination')
  )?.querySelector('.pagination-list') ?? null;
const sizes = ['normal', 'small', 'medium', 'large'] as const;
const size = (s: string) => (s === 'normal' ? undefined : val(s));
const force = (s: string) =>
  s === 'hovered'
    ? ['hover']
    : s === 'focused'
      ? ['focus-visible']
      : s === 'pressed'
        ? ['active']
        : [];
const nav = (el: Element): Partial<V> => {
  const n = el.closest('.pagination');
  return {
    size:
      sizes.slice(1).find(s => n?.classList.contains('is-' + s)) ?? 'normal',
    rounded: String(!!n?.classList.contains('is-rounded')),
  };
};
const phone = (el: Element) => !!el.closest('.kit-mobile');
const state = (p: any) => (p.disabled ? 'disabled' : 'default');
const pages = [
  <P.Link key="1" aria-label="Page 1">
    1
  </P.Link>,
  <P.Ellipsis key="2" />,
  <P.Link key="3" aria-label="Page 4">
    4
  </P.Link>,
  <P.Link key="4" aria-label="Page 5" active>
    5
  </P.Link>,
  <P.Link key="5" aria-label="Page 6">
    6
  </P.Link>,
  <P.Ellipsis key="6" />,
  <P.Link key="7" aria-label="Page 20">
    20
  </P.Link>,
];
export default kit({
  name: 'Pagination',
  group: 'Components',
  sets: [
    {
      name: 'Components/Pagination/Link',
      of: P.Link,
      at: '.pagination-link',
      root: h => h.querySelector('.pagination-link'),
      description: 'The link to one page.',
      axes: {
        size: sizes,
        rounded: ['false', 'true'],
        active: ['false', 'true'],
        state: ['default', 'hovered', 'focused', 'pressed', 'disabled'],
      },
      render: v => (
        <Pagination
          size={size(v.size) as 'small'}
          rounded={v.rounded === 'true'}
        >
          <P.List>
            <P.Link
              active={v.active === 'true'}
              disabled={v.state === 'disabled'}
              style={{ width: '2.5em' }}
              data-kit-keep="least-width"
            >
              3
            </P.Link>
          </P.List>
        </Pagination>
      ),
      force: v => ({ '.pagination-link': force(v.state) }),
      text: { children: ':root' },
      toVariant: (p, el) => ({
        ...nav(el),
        active: String(!!p.active),
        state: state(p),
      }),
    },
    ...(['Previous', 'Next'] as const).map(k => ({
      name: 'Components/Pagination/' + k,
      of: P[k],
      root: (h: HTMLElement) =>
        h.querySelector('.pagination-' + k.toLowerCase()),
      description: `The button to the ${k.toLowerCase()} page.`,
      axes: {
        size: sizes,
        rounded: ['false', 'true'],
        state: ['default', 'hovered', 'focused', 'pressed', 'disabled'],
      },
      render: (v: V) => {
        const C = P[k];
        return (
          <Pagination
            size={size(v.size) as 'small'}
            rounded={v.rounded === 'true'}
          >
            <C disabled={v.state === 'disabled'}>{k}</C>
          </Pagination>
        );
      },
      force: (v: V) => ({ ['.pagination-' + k.toLowerCase()]: force(v.state) }),
      text: { children: ':root' },
      toVariant: (p: any, el: Element) => ({ ...nav(el), state: state(p) }),
    })),
    {
      name: 'Components/Pagination/Ellipsis',
      of: P.Ellipsis,
      at: '.pagination-ellipsis',
      root: h => h.querySelector('.pagination-ellipsis'),
      description: 'The dots that stand for pages left out.',
      axes: { size: sizes },
      render: v => (
        <Pagination size={size(v.size) as 'small'}>
          <P.List>
            <P.Ellipsis />
          </P.List>
        </Pagination>
      ),
      toVariant: (p, el) => ({ size: nav(el).size! }),
    },
    {
      name: 'Components/Pagination',
      code: (_v, p) => ({
        children: (
          <>
            <Bare.Previous>Previous</Bare.Previous>
            <Bare.Next>Next</Bare.Next>
            <Bare.List>{p.parts('list')}</Bare.List>
          </>
        ),
      }),
      of: Bare,
      when: (p, el) => !phone(el) && !el.querySelector('.is-disabled'),
      root: h => even(h.querySelector('.pagination')),
      width: 800,
      description: 'The row of pages from 769 pixels up.',
      cols: 'rounded',
      axes: {
        size: sizes,
        align: ['left', 'centered', 'right'],
        rounded: ['false', 'true'],
      },
      render: v => (
        <Desk>
          <Pagination
            size={size(v.size) as 'small'}
            align={v.align === 'left' ? undefined : (v.align as 'right')}
            rounded={v.rounded === 'true'}
          >
            <P.Previous>Previous</P.Previous>
            <P.Next>Next</P.Next>
            <P.List>{pages}</P.List>
          </Pagination>
        </Desk>
      ),
      slots: { list },
      toVariant: p => ({ align: p.align ?? 'left' }),
    },
    {
      name: 'Components/Pagination/Mobile',
      code: (_v, p) => ({
        children: (
          <>
            <Bare.Previous>Previous</Bare.Previous>
            <Bare.Next>Next</Bare.Next>
            <Bare.List>{p.parts('list')}</Bare.List>
          </>
        ),
      }),
      of: Bare,
      when: (p, el) => phone(el) && !el.querySelector('.is-disabled'),
      root: h => even(h.querySelector('.pagination')),
      width: 375,
      description:
        'The pages below 769 pixels: everything on two rows, as wide as the screen.',
      cols: 'rounded',
      axes: { size: ['normal', 'small'], rounded: ['false', 'true'] },
      render: v => (
        <Phone>
          <Pagination
            size={size(v.size) as 'small'}
            rounded={v.rounded === 'true'}
          >
            <P.Previous>Previous</P.Previous>
            <P.Next>Next</P.Next>
            <P.List>
              {[pages[0], pages[1], pages[3], pages[5], pages[6]]}
            </P.List>
          </Pagination>
        </Phone>
      ),
      slots: { list },
    },
  ],
  examples: [
    {
      title: 'Under a list of orders',
      note: 'The current page, one on each side of it, and both ends.',
      width: 900,
      render: () => (
        <Desk>
          <Pagination align="right" size="small">
            <P.Previous>Previous</P.Previous>
            <P.Next>Next</P.Next>
            <P.List>{pages}</P.List>
          </Pagination>
        </Desk>
      ),
    },
    {
      title: 'The first page',
      note: 'Previous is disabled.',
      width: 900,
      render: () => (
        <Desk>
          <Pagination align="centered">
            <P.Previous disabled>Previous</P.Previous>
            <P.Next>Next</P.Next>
            <P.List>
              <P.Link active>1</P.Link>
              <P.Link>2</P.Link>
              <P.Link>3</P.Link>
              <P.Link>4</P.Link>
            </P.List>
          </Pagination>
        </Desk>
      ),
    },
    {
      title: 'On a phone',
      render: () => (
        <Phone>
          <Pagination size="small">
            <P.Previous>Previous</P.Previous>
            <P.Next>Next</P.Next>
            <P.List>
              {[pages[0], pages[1], pages[3], pages[5], pages[6]]}
            </P.List>
          </Pagination>
        </Phone>
      ),
    },
  ],
  docs: {
    summary: 'Moves between the pages of a long list.',
    anatomy: [
      ['previous and next', 'Pagination / Previous and Pagination / Next.'],
      ['link', 'One page: Pagination / Link. The current one is filled.'],
      ['ellipsis', 'The pages left out.'],
    ],
    usage: [
      'On the first page, pick Previous in the layers and set its `state` to disabled. Do the same with Next on the last page.',
      'Use Pagination from 769 pixels up and Pagination / Mobile below that. In code it is one component that switches on its own.',
      'Edit the `list` slot to add or remove pages. Keep the size and `rounded` of the parts the same as the whole, and widen a page link by hand when its number has four digits.',
      'In code, `total` and `current` draw the whole row. `siblingCount` is how many pages show on each side of the current one, and `boundaryCount` how many at each end.',
      '`align` moves the pages: left puts them first, centered between the two buttons, right last.',
    ],
    dos: [
      'Always show the first and the last page.',
      'Put it under the list it moves through.',
    ],
    donts: [
      "Don't show it when there is only one page.",
      "Don't use it for the steps of a task. Use Steps.",
    ],
    states: [
      'A link is hovered, focused, pressed, disabled or active, the current page.',
    ],
    a11y: [
      'Every link says its page, such as Page 3, and the current one says it is current.',
      'The focus ring shows for the keyboard only. On the current page it sits inside the fill.',
      'At an end, the button that goes nowhere is disabled.',
    ],
    props: [
      'size',
      'align',
      'rounded',
      'total',
      'current',
      'siblingCount',
      'boundaryCount',
      'previousLabel',
      'nextLabel',
      'Pagination.Link.active',
      'Pagination.Link.disabled',
    ],
  },
});
