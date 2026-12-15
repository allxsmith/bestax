/**
 * Ops sky on its own: three seeds in a panel, on a light page and a dark
 * one.
 */
import {
  Box,
  Column,
  Columns,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { OpsSky } from './scenes/ops-sky';

export default function App() {
  return (['light', 'dark'] as const).map(theme => (
    <div
      key={theme}
      data-theme={theme}
      style={{
        background: 'var(--bulma-scheme-main)',
        color: 'var(--bulma-text)',
      }}
    >
      <Section>
        <Title size="4">Ops sky on a {theme} page</Title>
        <Columns>
          {[1, 2, 3].map(seed => (
            <Column key={seed}>
              <Box p="0" style={{ overflow: 'hidden' }}>
                <OpsSky seed={seed} />
              </Box>
              <Paragraph textAlign="centered">Seed {seed}</Paragraph>
            </Column>
          ))}
        </Columns>
      </Section>
    </div>
  ));
}
