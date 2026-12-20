import type { ReactNode } from 'react';
import {
  Box,
  Column,
  Columns,
  Container,
  EmptyState,
  Icon,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { Leaderboard } from './blocks/leaderboard';

const REPS = [
  { id: 'ana', name: 'Ana Ferreira', detail: 'North · $812K', progress: 116 },
  { id: 'tom', name: 'Tomas Lindgren', detail: 'East · $744K', progress: 103 },
  { id: 'ines', name: 'Ines Okafor', detail: 'West · $690K', progress: 99 },
  { id: 'jo', name: 'Jo Whitaker', detail: 'South · $598K', progress: 88 },
  { id: 'ravi', name: 'Ravi Menon', detail: 'Coast · $541K', progress: 74 },
  { id: 'lee', name: 'Lee Varga', detail: 'Hills · $389K', progress: 63 },
];

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box p="0" pb="2">
      <Title as="h2" textSize="6" px="5" pt="4" pb="2" mb="0">
        {title}
      </Title>
      {children}
    </Box>
  );
}

// The block on its own: a ranking with its bars, one stacked for a narrow
// column, one loading, and one with nobody on it yet.
export default function App() {
  return (
    <Section>
      <Container>
        <Columns isMultiline>
          <Column sizeDesktop="half">
            <Panel title="Top reps">
              <Leaderboard
                entries={REPS}
                label="Top reps"
                goalLabel="of quota"
              />
            </Panel>
          </Column>
          <Column sizeDesktop="half">
            <Panel title="In a narrow column">
              <Leaderboard
                entries={REPS.slice(0, 3)}
                label="Top three"
                goalLabel="of quota"
                stacked
              />
            </Panel>
            <Panel title="Loading">
              <Leaderboard entries={[]} label="Top reps" loading rows={4} />
            </Panel>
            <Panel title="Loading, stacked">
              <Leaderboard
                entries={[]}
                label="Top three, loading"
                loading
                rows={3}
                stacked
              />
            </Panel>
            <Panel title="Nobody yet">
              <Leaderboard
                entries={[]}
                label="Top reps"
                empty={
                  <EmptyState
                    size="small"
                    icon={<Icon name="ranking-star" />}
                    title="Everyone starts at zero"
                    description="The board fills as the first deals close."
                  />
                }
              />
            </Panel>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
