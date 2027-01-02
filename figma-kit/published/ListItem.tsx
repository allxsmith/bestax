import {
  ListItem,
  UnorderedList,
  OrderedList,
  Content,
  Box,
  Title,
} from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
const PX: Record<string, string> = {
  '16px': 'default',
  '12px': '7',
  '20px': '5',
  '24px': '4',
};
/** The number the browser prints in front of an item, such as "3." or "b.". */
const count = (li: Element) => {
  const ol = li.parentElement as HTMLOListElement,
    items = [...ol.children].filter(x => x.tagName === 'LI') as HTMLLIElement[];
  const step = ol.reversed ? -1 : 1;
  let n = ol.hasAttribute('start') ? ol.start : ol.reversed ? items.length : 1;
  for (const x of items) {
    if (x.hasAttribute('value')) n = x.value;
    if (x === li) break;
    n += step;
  }
  const roman = (v: number) =>
    (
      [
        [100, 'c'],
        [90, 'xc'],
        [50, 'l'],
        [40, 'xl'],
        [10, 'x'],
        [9, 'ix'],
        [5, 'v'],
        [4, 'iv'],
        [1, 'i'],
      ] as const
    ).reduce((o, [k, r]) => {
      while (v >= k) {
        o += r;
        v -= k;
      }
      return o;
    }, '');
  const t = getComputedStyle(li).listStyleType;
  const s = /alpha|latin/.test(t)
    ? String.fromCharCode(96 + n)
    : /roman/.test(t)
      ? roman(n)
      : String(n);
  return (/^upper/.test(t) ? s.toUpperCase() : s) + '.';
};
/** The same number as an element, in the item's own type, for the converter to read. It is not in the picture. */
const printed = (el: Element) => {
  const c = getComputedStyle(el),
    s = document.createElement('span');
  s.textContent = count(el);
  Object.assign(s.style, {
    display: 'none',
    fontFamily: c.fontFamily,
    fontSize: c.fontSize,
    fontWeight: c.fontWeight,
    lineHeight: c.lineHeight,
    color: c.color,
    textAlign: 'right',
  });
  document.body.append(s);
  return s;
};
const markerOf = (el: Element) => {
  const s = getComputedStyle(el);
  return s.display !== 'list-item' || s.listStyleType === 'none'
    ? 'none'
    : ['disc', 'circle', 'square'].includes(s.listStyleType)
      ? s.listStyleType
      : 'number';
};
/** A list item becomes an instance when it is one plain string. */
const asDrawn = (p: any, el: Element) => {
  const s = getComputedStyle(el);
  return (
    !el.children.length &&
    !!el.textContent?.trim() &&
    /^[3-9]00$/.test(s.fontWeight) &&
    s.fontSize in PX &&
    Math.abs(parseFloat(s.lineHeight) / parseFloat(s.fontSize) - 1.5) < 0.02 &&
    /^(start|left|center|right|end)$/.test(s.textAlign) &&
    /^(block|list-item)$/.test(s.display) &&
    s.fontStyle === 'normal' &&
    s.textTransform === 'none' &&
    s.backgroundColor === 'rgba(0, 0, 0, 0)' &&
    parseFloat(s.paddingLeft) +
      parseFloat(s.paddingTop) +
      parseFloat(s.paddingBottom) +
      parseFloat(s.borderBottomWidth) +
      parseFloat(s.borderTopWidth) ===
      0
  );
};
export default kit({
  name: 'ListItem',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/ListItem',
      code: (_v, p) => ({ children: p.text('children'), ...p.none('value') }),
      of: ListItem,
      when: asDrawn,
      width: 320,
      gap: 40,
      cols: 'marker',
      description:
        'One line of a list. The marker hangs in the space to the left of the text.',
      axes: {
        textSize: ['default', '7', '5', '4'],
        marker: ['none', 'disc', 'circle', 'square', 'number'],
      },
      render: v => (
        <UnorderedList
          style={{
            listStyle: /none|number/.test(v.marker)
              ? 'none'
              : `${v.marker} outside`,
            paddingInlineStart: 32,
          }}
        >
          <ListItem textSize={val(v.textSize)} style={{ position: 'relative' }}>
            {v.marker === 'number' ? (
              <span
                data-kit-name="number"
                data-number=""
                style={{
                  position: 'absolute',
                  left: '-3em',
                  width: '2.71875em',
                  whiteSpace: 'nowrap',
                  textAlign: 'right',
                }}
              >
                1.
              </span>
            ) : null}
            <span data-text="">Fresh basil</span>
          </ListItem>
        </UnorderedList>
      ),
      root: h => h.querySelector('li'),
      text: {
        children: el => el.querySelector('[data-text]') ?? el,
        value: el =>
          el.querySelector('[data-number]') ??
          (el.querySelector('[data-text]') || markerOf(el) !== 'number'
            ? null
            : printed(el)),
      },
      toVariant: (p, el) => ({
        textSize:
          p.textSize || getComputedStyle(el).fontSize !== '16px'
            ? PX[getComputedStyle(el).fontSize]
            : 'default',
        marker: markerOf(el),
      }),
    },
  ],
  examples: [
    {
      title: 'Bulleted list',
      note: 'Inside Content, an unordered list shows bullets.',
      render: () => (
        <Content style={{ width: 184 }}>
          <UnorderedList>
            <ListItem>A photo of the front</ListItem>
            <ListItem>A photo of the label</ListItem>
            <ListItem>The price you paid</ListItem>
          </UnorderedList>
        </Content>
      ),
    },
    {
      title: 'Numbered steps',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="3">
            Return an item
          </Title>
          <OrderedList ml="5">
            <ListItem mb="2">Print the label</ListItem>
            <ListItem mb="2">Pack the item in its box</ListItem>
            <ListItem>Drop it at any post office</ListItem>
          </OrderedList>
        </Box>
      ),
    },
  ],
  docs: {
    summary: 'One item of an ordered or unordered list.',
    anatomy: [
      ['children', 'The text. It wraps under itself, not under the marker.'],
      [
        'marker',
        'The bullet or the number. It hangs to the left of the item, so leave 32 pixels there.',
      ],
    ],
    usage: [
      'Stack items in an UnorderedList or an OrderedList.',
      '`marker` is not a prop. In code the list decides: an ordered list shows numbers, and an unordered list shows bullets when it sits inside Content.',
      'disc is the first level of bullets, circle the second and square the third.',
      'For a numbered item, type its number in `value`, with the period.',
      '`textSize` follows the Content around the list: 7 is small, 5 is medium and 4 is large.',
    ],
    dos: [
      'Start every item in the same way, all with a verb or all with a noun.',
      'Leave 4 to 8 pixels between items that wrap.',
    ],
    donts: [
      "Don't use an item outside a list.",
      "Don't put whole paragraphs in items.",
    ],
    a11y: [
      'Inside a list, screen readers say how many items there are and which one they are on.',
      'Keep enough contrast when you color the text or the background of an item.',
    ],
    props: ['children', 'textColor', 'bgColor'],
  },
});
