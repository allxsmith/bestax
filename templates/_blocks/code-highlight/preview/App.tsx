import {
  CodeBlock,
  ConfigProvider,
  Container,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { prismHighlighter } from './blocks/code-highlight';

// The block on its own: a few languages highlighted, with the highlighter
// set once at the root, and one language Prism doesn't know, left plain.
const TS = `/*
 * Groups orders by the day they were placed,
 * in the store's own time zone.
 */
export function groupOrdersByDay(orders: Order[]): DaySummary[] {
  const byDay = new Map<string, DaySummary>();
  return [...byDay.values()];
}`;

const TSX = `export function StatusBadge({ status }: { status: string }) {
  return <Tag color="success">{status}</Tag>;
}`;

const SQL = `create index concurrently orders_customer_placed_idx
  on orders (customer_id, placed_at desc);`;

export default function App() {
  return (
    <ConfigProvider codeHighlighter={prismHighlighter}>
      <Section>
        <Container>
          <Title as="h1" size="4">
            Code highlight
          </Title>
          <CodeBlock
            title="groupByDay.ts"
            language="ts"
            code={TS}
            showLineNumbers
          />
          <CodeBlock title="StatusBadge.tsx" language="tsx" code={TSX} />
          <CodeBlock title="index.sql" language="sql" code={SQL} />
          <CodeBlock title="helper.txt" language="extend" code="extend me" />
          <CodeBlock
            title="report.cob"
            language="cobol"
            code={'DISPLAY "HELLO".'}
          />
        </Container>
      </Section>
    </ConfigProvider>
  );
}
