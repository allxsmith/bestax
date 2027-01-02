import { Emphasis, Paragraph, Box, Title } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import { alone, label, sizeOf, TEXT_SIZES } from './_inline';
export default kit({
  name: 'Emphasis',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Emphasis',
      of: Emphasis,
      when: (p, el) => alone(el) && getComputedStyle(el).fontStyle === 'italic',
      description: 'Stressed words, in italics.',
      axes: { textSize: TEXT_SIZES },
      gap: 32,
      render: v => (
        <Emphasis
          textSize={val(v.textSize)}
          style={{ display: 'inline-block' }}
        >
          <span>Emphasized text</span>
        </Emphasis>
      ),
      text: { children: label },
      toVariant: (p, el) => ({ textSize: sizeOf(p, el) }),
    },
  ],
  examples: [
    {
      title: 'In a sentence',
      note: 'The stress changes what the sentence says.',
      render: () => (
        <Paragraph>
          You can rename a project. You <Emphasis>can't</Emphasis> rename its
          address.
        </Paragraph>
      ),
    },
    {
      title: 'A remark on its own',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="1">
            Meeting notes
          </Title>
          <Emphasis textColor="grey">Nobody has added notes yet.</Emphasis>
        </Box>
      ),
    },
  ],
  docs: {
    summary:
      'Stresses a word or a phrase, the way your voice would. It is set in italics.',
    anatomy: [['text', 'The `children` property.']],
    usage: [
      'Inside a sentence, select the words in the text layer and make them italic. Place this component only when the words stand alone.',
      'With `textSize` at default it takes the size of the text around it, 16 pixels here.',
      'For importance rather than stress, use Strong.',
    ],
    dos: ['Stress one word or a short phrase.'],
    donts: [
      "Don't set long passages in italics. They are hard to read.",
      "Don't use it only for the look.",
    ],
    a11y: [
      'Screen readers may not say that text is stressed, so let the words carry the meaning too.',
    ],
  },
});
