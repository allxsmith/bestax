import { Strong, Paragraph, Box, Notification } from '@allxsmith/bestax-bulma';
import { kit, val } from 'kit';
import { alone, label, sizeOf, TEXT_SIZES } from './_inline';
export default kit({
  name: 'Strong',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Strong',
      of: Strong,
      when: (p, el) => alone(el),
      description: 'Important words, in bold and in the strong text color.',
      axes: { textSize: TEXT_SIZES },
      gap: 32,
      render: v => (
        <Strong textSize={val(v.textSize)} style={{ display: 'inline-block' }}>
          <span>Strong text</span>
        </Strong>
      ),
      text: { children: label },
      toVariant: (p, el) => ({ textSize: sizeOf(p, el) }),
    },
  ],
  examples: [
    {
      title: 'In a sentence',
      note: 'The bold words still make sense read aloud, without the bold.',
      render: () => (
        <Paragraph>
          Save your recovery codes now.{' '}
          <Strong>You can't see them again</Strong> after you close this page.
        </Paragraph>
      ),
    },
    {
      title: 'A name and its detail',
      render: () => (
        <Box>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <Strong>Team plan</Strong>
            <Paragraph>12 seats</Paragraph>
          </div>
        </Box>
      ),
    },
    {
      title: 'In a message',
      render: () => (
        <Notification color="warning" isLight>
          <Strong>Maintenance tonight.</Strong> The site is read only from ten
          to eleven.
        </Notification>
      ),
    },
  ],
  docs: {
    summary:
      'Marks words as important. They are bold and a step darker than the text around them.',
    anatomy: [['text', 'The `children` property.']],
    usage: [
      'Inside a sentence, select the words in the text layer and make them bold with the text/text-strong color. Place this component only when the words stand alone.',
      'With `textSize` at default it takes the size of the text around it, 16 pixels here.',
      'For bold that is only a look, use Span with `textWeight`.',
    ],
    dos: [
      'Mark the few words a person must not miss.',
      'Say what matters in the words too: "Don\'t delete this file".',
    ],
    donts: [
      "Don't make a whole paragraph bold.",
      "Don't use bold text as a heading. Use Title.",
    ],
    a11y: [
      'Screen readers may not say that text is strong, so the sentence has to carry the meaning on its own.',
      'Check the contrast when you change its color.',
    ],
  },
});
