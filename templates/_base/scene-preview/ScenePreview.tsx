/**
 * A scene on its own, for the project a scene with no preview of its own
 * runs in: three of its seeds on a light page and on a dark one. A mascot
 * sits in the button a template puts it in, so a press plays its trick.
 * The reader writes the App.tsx that renders it, naming the scene.
 */
import type { ComponentType, ReactNode } from 'react';
import {
  Column,
  Columns,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';

/** The seeds a preview shows. */
const SEEDS = [1, 2, 3];

/** What a mascot's button takes, as the scene kit's SceneButton does. */
interface ButtonProps {
  label: string;
  says: string;
  children: ReactNode;
}

export interface ScenePreviewProps {
  /** The scene's title, from its block.json. */
  title: string;
  /** The scene, drawn once per seed. */
  scene: ComponentType<{ seed?: number }>;
  /** A mascot's words and the button that plays its trick. */
  mascot?: { label: string; says: string; button: ComponentType<ButtonProps> };
}

export function ScenePreview({
  title,
  scene: Scene,
  mascot,
}: ScenePreviewProps) {
  return (['light', 'dark'] as const).map(theme => (
    <div key={theme} data-theme={theme}>
      <Section backgroundColor="scheme-main">
        <Title size="4">
          {title} on a {theme} page
        </Title>
        <Columns>
          {SEEDS.map(seed => (
            <Column key={seed}>
              {mascot ? (
                <mascot.button label={mascot.label} says={mascot.says}>
                  <Scene seed={seed} />
                </mascot.button>
              ) : (
                <Scene seed={seed} />
              )}
              <Paragraph textAlign="centered">Seed {seed}</Paragraph>
            </Column>
          ))}
        </Columns>
      </Section>
    </div>
  ));
}
