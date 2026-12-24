import { Terminal, type Line } from './Terminal';

const COMMAND: Line = [
  { content: 'tapewright replay ' },
  { content: '--from', type: 'keyword' },
  { content: ' prod ' },
  { content: '--last', type: 'keyword' },
  { content: ' 24h ' },
  { content: '--against', type: 'keyword' },
  { content: ' feat/tax-rates' },
];

const note = (content: string): Line => [{ content, type: 'comment' }];

const OUTPUT: Line[] = [
  note('› Loaded 18,402 recorded requests (sampled, secrets scrubbed)'),
  note('› Replaying against localhost:8080 ... done in 41s'),
  [],
  [{ content: '  18,371', type: 'string' }, { content: '  unchanged' }],
  [{ content: '      28', type: 'number' }, { content: '  changed body' }],
  [
    { content: '       3', type: 'tag' },
    { content: '  changed status ' },
    { content: '200 → 500', type: 'comment' },
  ],
  [],
  [
    { content: '✗ POST /v1/orders', type: 'tag' },
    { content: '   200 → 500   ' },
    { content: '3 requests', type: 'comment' },
  ],
  [
    { content: '    ' },
    { content: '"total"', type: 'property' },
    { content: ': ' },
    { content: '108.40', type: 'number' },
  ],
  [
    { content: '    ' },
    { content: '"error"', type: 'property' },
    { content: ': ' },
    { content: '"tax_rate is undefined"', type: 'string' },
  ],
  [],
  note('→ Full diff: tapewright diff 7f3a'),
];

/** A replay that caught a broken route. */
export function ReplayOutput() {
  return (
    <Terminal
      isDark
      title="~/checkout-api"
      command={COMMAND}
      output={OUTPUT}
      highlightLines={[9]}
      removedLines={[10]}
      addedLines={[11]}
    />
  );
}
