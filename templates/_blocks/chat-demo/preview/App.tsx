import { Column, Columns, Container, Section } from '@allxsmith/bestax-bulma';
import { ChatDemo, type DemoScript } from './blocks/chat-demo';

const DELIVERY = {
  tool: 'book_delivery',
  title: 'Book a delivery',
  icon: 'truck',
  fields: [
    { label: 'When', value: 'Saturday, 9 to 12' },
    { label: 'Items', value: '3 bags of compost, 1 apple tree' },
  ],
  body: 'Please leave everything by the side gate. The tree is the one marked Bramley.',
  confirm: 'Book it',
  doneNote:
    'Delivery booked for Saturday morning. In this demo, nothing was booked.',
  refusedNote: 'Not booked. You said no, so nothing changed.',
  done: "Booked. You'll get a text the evening before with a two-hour window.",
  refused:
    "No problem, I haven't booked anything. Ask again whenever you're ready.",
};

// The block on its own, as an invented garden centre's help desk.
const SCRIPT: DemoScript = {
  name: 'Sprout',
  icon: 'seedling',
  workspace: 'Garden centre help desk · 3 docs',
  docs: [
    { title: 'Planting guide.pdf', size: 1_800_000 },
    { title: 'Pet safe plants.csv', size: 24_000 },
    { title: 'Delivery terms.md', size: 6_000 },
  ],
  greeting:
    "Hi, I'm Sprout. I answer from the garden centre's planting guide, plant list and delivery terms. Ask me anything, or pick a question below.",
  prompts: [
    {
      icon: 'seedling',
      prompt: 'When should I plant tulips?',
      hint: 'Planting guide.pdf',
      reply: {
        text: 'Plant tulip bulbs in **late autumn**, once the soil has cooled:\n\n- about 15 cm deep, pointed end up\n- 10 cm apart, in full sun\n\nThey flower in April and May.',
        sources: [{ title: 'Planting guide.pdf', page: 4 }],
      },
    },
    {
      icon: 'cat',
      prompt: 'Which plants are safe for cats?',
      hint: 'Pet safe plants.csv',
      reply: {
        text: 'These are on the safe list:\n\n| Plant | Light | Water |\n| --- | --- | --- |\n| Spider plant | Bright | Weekly |\n| Calathea | Shade | Twice a week |\n| Boston fern | Shade | Keep damp |\n\nLilies are the ones to keep away from cats.',
        sources: [{ title: 'Pet safe plants.csv' }],
      },
    },
    {
      icon: 'truck',
      prompt: 'Book a delivery for Saturday',
      hint: 'Delivery terms.md',
      reply: {
        text: "Here's the delivery. I'll book it once you say yes:",
        sources: [{ title: 'Delivery terms.md' }],
        action: DELIVERY,
      },
    },
  ],
  emptyTitle: 'What can I help you grow?',
  emptyText:
    "Sprout answers from the garden centre's guides and shows where it found each answer.",
  fallback: {
    text: 'This demo answers from a script, so it only knows its starter questions. In your app, `useChat` sends what you type to your own server route.',
  },
  files: names => ({
    text: `I can see **${names.join(', ')}**. This demo answers from a script, so it can't read files, but in your app the file goes to your server with the question.`,
  }),
  placeholder: 'Ask about plants, planting or delivery',
  note: 'A scripted demo: what you type stays in your browser.',
};

export default function App() {
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="8">
            <ChatDemo script={SCRIPT} />
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
