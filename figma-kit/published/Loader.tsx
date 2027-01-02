import { Box, Loader } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
export default kit({
  name: 'Loader',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Loader',
      of: Loader,
      description: 'A small ring that turns while something loads.',
      axes: { textSize: ['default', '7', '6', '5', '4', '3', '2', '1'] },
      render: v => <Loader textSize={val(v.textSize)} />,
      toVariant: p => ({ textSize: String(p.textSize ?? 'default') }),
    },
  ],
  examples: [
    {
      title: 'Beside a label',
      render: () => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Loader ariaLabel="Saving" />
          <span>Saving your changes</span>
        </div>
      ),
    },
    {
      title: 'In place of content',
      note: 'Centered where the content will be.',
      render: () => (
        <Box>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              padding: '24px 0',
            }}
          >
            <Loader textSize="3" ariaLabel="Loading orders" />
            <span>Loading orders</span>
          </div>
        </Box>
      ),
    },
  ],
  docs: {
    summary: 'A small spinning ring for a short wait.',
    anatomy: [
      ['ring', 'A thin circle, open on two sides. It is as tall as the text.'],
    ],
    usage: [
      '`textSize` sets its size, 1 for the largest and 7 for the smallest. The default follows the text around it.',
      'A Button that is working has a loading state of its own. Use that in place of a Loader.',
      'To cover a whole area while it loads, use Loading. When you know how far along it is, use Progress.',
    ],
    dos: [
      'Say what is loading beside it when the wait is more than a moment.',
      'Show one Loader for a whole area.',
    ],
    donts: [
      "Don't show it for waits under half a second. It only flickers.",
      "Don't use it where the shape of the content is known. Use Skeleton.",
    ],
    a11y: [
      'Name what is loading with `ariaLabel`. The default is Loading.',
      'With reduced motion the ring stands still and stays visible.',
      'It is not announced when it appears. Change a live text on the page for that.',
    ],
    props: ['ariaLabel'],
  },
});
