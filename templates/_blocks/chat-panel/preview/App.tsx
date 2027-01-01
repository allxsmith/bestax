import { useState } from 'react';
import {
  AppFrame,
  Box,
  Button,
  Flex,
  Icon,
  Navbar,
  Paragraph,
  Progress,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { ChatPanel, type PanelFile } from './blocks/chat-panel';

// The block on its own: the panel beside a page that stands in for a chat,
// holding a refactored function and a drafted card with its preview.
const BEFORE = `import { formatDay } from './formatDay';
import type { DaySummary, Order } from './types';

export function groupOrdersByDay(orders: Order[]): DaySummary[] {
  const days: DaySummary[] = [];
  for (const order of orders) {
    const day = formatDay(order.placedAt, order.timeZone);
    let summary = days.find(d => d.day === day);
    if (!summary) {
      summary = { day, count: 0, totalCents: 0 };
      days.push(summary);
    }
    summary.count += 1;
    summary.totalCents += order.totalCents;
  }
  return days.sort((a, b) => a.day.localeCompare(b.day));
}
`;

const AFTER = `import { formatDay } from './formatDay';
import type { DaySummary, Order } from './types';

export function groupOrdersByDay(orders: Order[]): DaySummary[] {
  const byDay = new Map<string, DaySummary>();
  for (const order of orders) {
    const day = formatDay(order.placedAt, order.timeZone);
    const summary = byDay.get(day) ?? { day, count: 0, totalCents: 0 };
    summary.count += 1;
    summary.totalCents += order.totalCents;
    byDay.set(day, summary);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}
`;

const CARD = `export function SeatsCard({ used, of }: { used: number; of: number }) {
  return <Box>{used} of {of} seats used</Box>;
}
`;

const FILES: PanelFile[] = [
  {
    path: 'src/orders/groupByDay.ts',
    language: 'ts',
    versions: [BEFORE, AFTER],
    times: ['10:41 AM', '10:42 AM'],
  },
  {
    path: 'src/billing/SeatsCard.tsx',
    language: 'tsx',
    versions: [CARD],
    isNew: true,
    times: ['9:30 AM'],
    preview: 'SeatsCard',
  },
  {
    path: 'src/billing/Broken.tsx',
    language: 'tsx',
    versions: [
      'export function Broken() {\n  throw new Error("on purpose");\n}\n',
    ],
    isNew: true,
    preview: 'Broken',
  },
];

/** A component the app built, which the preview shows by name. */
function SeatsCard() {
  return (
    <Box style={{ width: '100%', maxWidth: '20rem' }} mb="0">
      <Flex justifyContent="space-between" alignItems="center" mb="3">
        <Strong>Team plan</Strong>
        <Tag>Billed yearly</Tag>
      </Flex>
      <Paragraph textSize="7" mb="2">
        <Strong>18</Strong> of 20 seats used
      </Paragraph>
      <Progress value={90} max={100} color="warning" size="small" mb="3" />
      <Button size="small" color="primary">
        <Icon name="plus" />
        <span>Add seats</span>
      </Button>
    </Box>
  );
}

/** A preview that fails on purpose, to show the panel keeps it to its view. */
function Broken(): never {
  throw new Error('This preview fails on purpose.');
}

export default function App() {
  const [open, setOpen] = useState(true);
  return (
    <AppFrame>
      <AppFrame.Header>
        <Navbar aria-label="App">
          <Navbar.Brand>
            <Navbar.Item href={import.meta.env.BASE_URL}>
              <Strong>Chat panel</Strong>
            </Navbar.Item>
          </Navbar.Brand>
        </Navbar>
      </AppFrame.Header>
      <AppFrame.Main
        p="5"
        style={{
          height: 'calc(100dvh - var(--bulma-app-frame-header-height))',
        }}
      >
        <Title as="h1" size="4">
          A chat stands here
        </Title>
        <Button onClick={() => setOpen(on => !on)}>
          <Icon name="table-columns" />
          <span>{open ? 'Close the panel' : 'Open the panel'}</span>
        </Button>
      </AppFrame.Main>
      <ChatPanel
        open={open}
        onClose={() => setOpen(false)}
        files={FILES}
        previews={{ SeatsCard, Broken }}
      />
    </AppFrame>
  );
}
