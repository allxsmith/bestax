import { Box, Skeleton } from '@allxsmith/bestax-bulma';
import { kit } from 'kit';
export default kit({
  name: 'Skeleton',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Skeleton/Block',
      of: Skeleton,
      when: p => (p.variant ?? 'block') === 'block' && !p.children,
      description:
        'One gray block in place of a picture, a card or any other box. Resize it to the shape of the content.',
      width: 320,
      render: () => <Skeleton />,
    },
    {
      name: 'Elements/Skeleton/Lines',
      of: Skeleton,
      when: p => p.variant === 'lines',
      description: 'Gray lines in place of text. The last line is short.',
      width: 320,
      axes: { lines: [3, 1, 2, 4, 5, 6] },
      render: v => <Skeleton variant="lines" lines={+v.lines} />,
      names: { '.skeleton-lines > div': 'line' },
    },
  ],
  examples: [
    {
      title: 'A list that is loading',
      render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {[2, 3].map(n => (
            <div key={n} style={{ display: 'flex', gap: 16 }}>
              <Skeleton
                style={{
                  width: 64,
                  height: 64,
                  minHeight: 64,
                  marginBottom: 0,
                }}
              />
              <div style={{ flex: 1 }}>
                <Skeleton variant="lines" lines={n} />
              </div>
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'A card that is loading',
      render: () => (
        <Box>
          <Skeleton style={{ height: 140 }} />
          <Skeleton variant="lines" lines={3} />
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      'Gray shapes in the place of content that is still loading, so the page does not jump when it arrives.',
    anatomy: [
      ['block', 'One box, at least 72 pixels tall.'],
      ['lines', 'Rows in place of text, with a short last one.'],
    ],
    usage: [
      'Choose the set by `variant`: Block or Lines.',
      'Match the shape and the size of the content that will arrive.',
      'Other components have a loading shape of their own: many take a `skeleton` prop, and Stat takes `loading`.',
    ],
    dos: [
      'Use it for the first load of a page or a list.',
      'Show as many rows as you expect to arrive.',
    ],
    donts: [
      "Don't use it for a button or a form that is saving. Use their loading state.",
      "Don't mix it with a Loader in the same area.",
    ],
    states: [
      'In the browser the shapes pulse. The kit draws them still, as they look with reduced motion.',
    ],
    a11y: [
      'Hide placeholder text from screen readers with `aria-hidden`, or leave the block empty.',
      'Mark the area as busy with `aria-busy` while it loads.',
      'With reduced motion the pulse stops.',
    ],
    props: ['variant', 'lines', 'children'],
  },
});
