/**
 * Shine card on its own: three seeds, each the button it is in a template,
 * whose trick sweeps the light across it, on a light page and a dark one.
 */
import {
  Column,
  Columns,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { ShineCard } from './scenes/shine-card';
import { SceneButton, palettes } from './scenes/scene-kit';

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
        <Title size="4">Shine card on a {theme} page</Title>
        <Columns>
          {[1, 2, 3].map(seed => (
            <Column key={seed}>
              <SceneButton
                label="Make the card shine"
                says="Light sweeps across the card"
                glow={palettes.night.glow}
              >
                <ShineCard seed={seed} />
              </SceneButton>
              <Paragraph textAlign="centered">Seed {seed}</Paragraph>
            </Column>
          ))}
        </Columns>
      </Section>
    </div>
  ));
}
