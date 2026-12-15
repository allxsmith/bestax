/**
 * Dental office on its own: three seeds in a panel, on a light page and a dark
 * one, where it takes the dusk palette.
 */
import {
  Box,
  Column,
  Columns,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { DentalOffice } from './scenes/dental-office';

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
        <Title size="4">Dental office on a {theme} page</Title>
        <Columns>
          {[1, 2, 3].map(seed => (
            <Column key={seed}>
              <Box p="0" style={{ overflow: 'hidden' }}>
                <DentalOffice
                  seed={seed}
                  palette={theme === 'dark' ? 'dusk' : undefined}
                />
              </Box>
              <Paragraph textAlign="centered">Seed {seed}</Paragraph>
            </Column>
          ))}
        </Columns>
      </Section>
    </div>
  ));
}
