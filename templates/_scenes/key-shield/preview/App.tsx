/**
 * Key shield on its own: three seeds, each the button it is in a template,
 * whose trick turns the key, on a light page and a dark one.
 */
import {
  Column,
  Columns,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { KeyShield } from './scenes/key-shield';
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
        <Title size="4">Key shield on a {theme} page</Title>
        <Columns>
          {[1, 2, 3].map(seed => (
            <Column key={seed}>
              <SceneButton
                label="Turn the key"
                says="The shield turns its key"
                glow={palettes.night.glow}
              >
                <KeyShield seed={seed} />
              </SceneButton>
              <Paragraph textAlign="centered">Seed {seed}</Paragraph>
            </Column>
          ))}
        </Columns>
      </Section>
    </div>
  ));
}
