import {
  Divider,
  Box,
  Title,
  Paragraph,
  Button,
  Buttons,
  Link,
} from '@allxsmith/bestax-bulma';
import { kit, val, COLORS } from 'kit';
export default kit({
  name: 'Divider',
  group: 'Elements',
  sets: [
    {
      name: 'Elements/Divider',
      of: Divider,
      when: (p, el) => {
        const r = el.getBoundingClientRect();
        return r.width > r.height && r.height === 2;
      },
      description: 'A thin line between two parts.',
      width: 320,
      gap: 24,
      axes: { bgColor: ['default', ...COLORS] },
      render: v => <Divider bgColor={val(v.bgColor)} />,
      toVariant: p => ({
        bgColor: (COLORS as readonly string[]).includes(p.bgColor)
          ? p.bgColor
          : 'default',
      }),
    },
  ],
  examples: [
    {
      title: 'Between two parts of a box',
      render: () => (
        <Box>
          <Title as="h3" size="6" mb="1">
            Shipping
          </Title>
          <Paragraph>Arrives in two to four days.</Paragraph>
          <Divider />
          <Title as="h3" size="6" mb="1">
            Returns
          </Title>
          <Paragraph>Free within 30 days.</Paragraph>
        </Box>
      ),
    },
    {
      title: 'Before the actions',
      note: 'In a tight panel the space around the line can be smaller.',
      render: () => (
        <div>
          <Paragraph>
            You are about to archive 3 projects.{' '}
            <Link href="#" textTransform="underlined">
              See which
            </Link>
            .
          </Paragraph>
          <Divider my="4" />
          <Buttons mb="0">
            <Button color="primary">Archive</Button>
            <Button>Cancel</Button>
          </Buttons>
        </div>
      ),
    },
    {
      title: 'In a color',
      render: () => (
        <div>
          <Title as="h2" size="4" mb="0">
            What is new
          </Title>
          <Divider bgColor="primary" my="3" />
          <Paragraph>Faster search and a quieter inbox.</Paragraph>
        </div>
      ),
    },
  ],
  docs: {
    summary: 'A thin line that separates two parts of a page.',
    anatomy: [['line', '2 pixels high, as wide as its container.']],
    usage: [
      'Set it to fill its container.',
      'Leave 24 pixels above and below. In code that space comes with the line, and `my` changes it.',
      '`bgColor` at default is the quiet gray of the theme.',
    ],
    dos: ['Use it where the subject changes.'],
    donts: [
      "Don't put a line between every item of a list. Space does the same job.",
      "Don't use a colored line to show a state.",
    ],
    a11y: [
      'Screen readers announce it as a separator, so use it for a real change of subject.',
      'If the line is only decoration, developers draw it as a border instead.',
      "In Windows contrast themes it is drawn in the system's text color.",
    ],
  },
});
