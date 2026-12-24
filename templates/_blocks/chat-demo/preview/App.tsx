import {
  Column,
  Columns,
  Container,
  Icon,
  Section,
  Span,
  Tag,
  Tags,
} from '@allxsmith/bestax-bulma';
import type { ChatDataPart } from '@allxsmith/bestax-ai';
import {
  ChatDemo,
  conversationMessages,
  type DemoPrompt,
  type DemoScript,
} from './blocks/chat-demo';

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
  workspace: 'Garden center help desk · 3 docs',
  docs: [
    { title: 'Planting guide.pdf', size: 1_800_000 },
    { title: 'Pet safe plants.csv', size: 24_000 },
    { title: 'Delivery terms.md', size: 6_000 },
  ],
  greeting:
    "Hi, I'm Sprout. I answer from the garden center's planting guide, plant list and delivery terms. Ask me anything, or pick a question below.",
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
    "Sprout answers from the garden center's guides and shows where it found each answer.",
  fallback: {
    text: 'This demo answers from a script, so it only knows its starter questions. In your app, `useChat` sends what you type to your own server route.',
  },
  files: names => ({
    text: `I can see **${names.join(', ')}**. This demo answers from a script, so it can't read files, but in your app the file goes to your server with the question.`,
  }),
  placeholder: 'Ask about plants, planting or delivery',
  note: 'A scripted demo: what you type stays in your browser.',
};

/** What the steps a reply took hold, as the script's `parts` send them. */
interface Steps {
  done: string[];
  doing?: string;
}

const PLAN: DemoPrompt = {
  icon: 'calendar-days',
  prompt: 'Plan the spring planting',
  hint: 'Planting guide.pdf',
  reply: {
    parts: [
      {
        name: 'steps',
        frames: [{ done: [], doing: 'Reading the planting guide' }],
        data: { done: ['Read the planting guide', 'Checked the frost dates'] },
      },
      {
        text: 'Start with **sweet peas** in March, then **tulip** care in April.',
      },
    ],
    sources: [{ title: 'Planting guide.pdf', page: 2 }],
    metadata: { model: 'Sprout Mini' },
  },
};

// The same help desk opening on a conversation it had before: a question
// with a photo, a reply that shows its steps, and a delivery still waiting
// for a yes. At #history.
const HISTORY_SCRIPT: DemoScript = {
  ...SCRIPT,
  prompts: [PLAN, ...SCRIPT.prompts],
};

const HOUR = 3_600_000;
const START = Date.UTC(2026, 3, 4, 9, 0);
const HISTORY = conversationMessages('garden', [
  {
    role: 'user',
    text: 'Is this tree healthy?',
    files: [{ name: 'apple-tree.png', size: 182_000 }],
    at: START,
  },
  {
    role: 'assistant',
    reply: {
      parts: [
        { name: 'steps', data: { done: ['Looked at apple-tree.png'] } },
        { text: 'It looks healthy. Water it weekly until it settles in.' },
      ],
      metadata: { model: 'Sprout Mini' },
    },
    at: START + 60_000,
  },
  { role: 'user', text: 'Book a delivery for Saturday', at: START + HOUR },
  {
    role: 'assistant',
    reply: SCRIPT.prompts[2].reply,
    at: START + HOUR + 30_000,
  },
]);

/** The steps a reply took, as Tags under it. */
function StepsPart({ part }: { part: ChatDataPart }) {
  if (part.name !== 'steps') return null;
  const steps = part.data as Steps;
  return (
    <Tags mb="2" role="group" aria-label="Steps">
      {steps.done.map(step => (
        <Tag key={step} color="success" isLight>
          <Icon name="circle-check" size="small" />
          <Span>{step}</Span>
        </Tag>
      ))}
      {steps.doing && (
        <Tag color="info" isLight>
          <Icon name="spinner" features="fa-spin" size="small" />
          <Span>{steps.doing}</Span>
        </Tag>
      )}
    </Tags>
  );
}

export default function App() {
  const history = window.location.hash === '#history';
  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="10" sizeDesktop="8">
            {history ? (
              <ChatDemo
                script={HISTORY_SCRIPT}
                history={HISTORY}
                renderData={part => <StepsPart part={part} />}
              />
            ) : (
              <ChatDemo script={SCRIPT} />
            )}
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
