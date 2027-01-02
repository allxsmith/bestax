import { NumberFormatter } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
const looks: Record<string, [number, Intl.NumberFormatOptions]> = {
  decimal: [1234567.89, {}],
  currency: [1249.5, { style: 'currency', currency: 'USD' }],
  percent: [0.256, { style: 'percent', maximumFractionDigits: 1 }],
  unit: [42, { style: 'unit', unit: 'kilometer-per-hour' }],
  compact: [1250000, { notation: 'compact' }],
  signed: [0.12, { style: 'percent', signDisplay: 'exceptZero' }],
};
// the text says which kind of number it is, so the same rule works in a set and in an example
const look = (el: Element) => {
  const t = el.textContent ?? '';
  return /^[+\u2212-].*%$/.test(t)
    ? 'signed'
    : /%$/.test(t)
      ? 'percent'
      : /\p{Sc}/u.test(t)
        ? 'currency'
        : /\d[KMBT]$/.test(t)
          ? 'compact'
          : /\d\s?\p{L}/u.test(t)
            ? 'unit'
            : 'decimal';
};
export default kit({
  name: 'NumberFormatter',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/NumberFormatter',
      code: (v, p) => ({ value: p.number('value ' + v.format) }),
      of: NumberFormatter,
      when: (p, el) => {
        const s = getComputedStyle(el);
        return s.fontSize === '16px' && s.fontWeight === '400';
      },
      description:
        'A number written the way the reader writes it. It takes the text style around it.',
      axes: { format: Object.keys(looks) },
      render: v => (
        <NumberFormatter
          value={looks[v.format][0]}
          format={looks[v.format][1]}
        />
      ),
      text: Object.fromEntries(
        Object.keys(looks).map(f => [
          'value ' + f,
          (el: Element) => (look(el) === f ? el : null),
        ])
      ),
      toVariant: (_, el) => ({ format: look(el) }),
    },
  ],
  examples: [
    {
      title: 'An order',
      render: () => (
        <div
          style={{
            width: 320,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {(
            [
              ['Oak desk', 420],
              ['Desk lamp', 38.5],
              ['Delivery', 12],
            ] as const
          ).map(([n, p]) => (
            <div
              key={n}
              style={{ display: 'flex', justifyContent: 'space-between' }}
            >
              <span>{n}</span>
              <NumberFormatter
                value={p}
                format={{ style: 'currency', currency: 'USD' }}
              />
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'The same price in three places',
      note: 'The symbol, the separators and the order follow the locale.',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(
            [
              ['United States', 'en-US', 'USD'],
              ['Germany', 'de-DE', 'EUR'],
              ['Japan', 'ja-JP', 'JPY'],
            ] as const
          ).map(([n, l, c]) => (
            <div key={l} style={{ display: 'flex', gap: 12 }}>
              <span style={{ width: 130 }}>{n}</span>
              <NumberFormatter
                value={1249.5}
                locale={l}
                format={{ style: 'currency', currency: c }}
              />
            </div>
          ))}
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'Writes a number as the reader expects it: a price, a percentage, a count.',
    anatomy: [
      [
        'text',
        'The number with its symbol, separators and sign. It has no look of its own and takes the text style around it.',
      ],
    ],
    usage: [
      '`format` is the kind of number. Each one has a text property of its own.',
      'For numbers inside a sentence or a heading, type the text in the design and note the format. Code writes it for each reader.',
      'For a figure with a name, use Stat.',
    ],
    dos: [
      'Plan room for longer forms. A price in another currency can be twice as long.',
      'Write a sign for a rise or a fall: +12%.',
    ],
    donts: [
      "Don't let color alone say that a number went up or down.",
      "Don't use the compact form where the exact figure matters.",
    ],
    a11y: [
      'A screen reader reads the text as written, with the symbol and the sign.',
      'The compact form is read as written, 1.3M. Show the exact figure too where it matters.',
      'A number that changes is not announced on its own.',
    ],
    props: ['value', 'format', 'locale'],
  },
});
