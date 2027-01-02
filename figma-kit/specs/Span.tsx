import { Span, Paragraph, Box, Title, Strong } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import { alone, label, sizeOf, TEXT_SIZES } from './_inline';
const W: Record<string, string> = {
  400: 'default',
  500: 'medium',
  600: 'semibold',
  700: 'bold',
};
export default kit({
  name: 'Span',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Span',
      of: Span,
      when: (p, el) => alone(el) && getComputedStyle(el).fontStyle === 'normal',
      description: 'A piece of text with a look of its own and no meaning.',
      axes: {
        textSize: TEXT_SIZES,
        textWeight: ['default', 'medium', 'semibold', 'bold'],
      },
      gap: 32,
      render: v => (
        <Span
          textSize={val(v.textSize)}
          textWeight={val(v.textWeight)}
          style={{ display: 'inline-block' }}
        >
          <span>Span</span>
        </Span>
      ),
      text: { children: label },
      toVariant: (p, el) => ({
        textSize: sizeOf(p, el),
        textWeight: W[getComputedStyle(el).fontWeight] ?? 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'A color inside a sentence',
      render: () => (
        <Paragraph>
          Your storage is{' '}
          <Span textColor="danger" textWeight="semibold">
            almost full
          </Span>
          . Remove some files or get more space.
        </Paragraph>
      ),
    },
    {
      title: 'A number and its unit',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="2">
            This month
          </Title>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <Span textSize="2" textWeight="bold">
              48
            </Span>
            <Span textColor="grey">hours tracked</Span>
          </div>
        </Box>
      ),
    },
    {
      title: 'A label before a value',
      render: () => (
        <div style={{ display: 'flex', gap: 8 }}>
          <Span textColor="grey">Owner</Span>
          <Strong>Design team</Strong>
        </div>
      ),
    },
  ],
  docs: {
    summary:
      'A piece of text with its own size, weight or color. It adds no meaning.',
    anatomy: [['text', 'The `children` property.']],
    usage: [
      'Inside a sentence, style the words in the text layer. Place this component only when the words stand alone.',
      '`textSize` and `textWeight` at default take what the text around it has: 16 pixels and regular.',
      'For a color, bind the text fill to a color variable. In code that is `textColor`.',
    ],
    dos: ['Use it for small touches: a unit, a hint, one colored word.'],
    donts: [
      "Don't use it for words that matter. Use Strong or Emphasis.",
      "Don't show a state with color alone.",
    ],
    a11y: [
      'Screen readers read it as plain text, so the look must not carry information by itself.',
      'Keep enough contrast between its color and the background.',
    ],
  },
});
