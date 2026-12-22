import type { SceneProps } from '../scenes/scene-kit';
import { SkimLake } from '../scenes/skim-lake';

// Skimstone's own water: the scene kit's night, turned to the blues of the
// template's primary, so the lake meets a primary band with no seam.
const LAKE = {
  field: ['#0d3449', '#14506f', '#1e6c99'] as [string, string, string],
  glow: '#8fd3f4',
  warm: '#ffd38a',
  pale: '#eaf6fd',
  body: ['#5aa9d6', '#1e6c99', '#0f3d58'] as [string, string, string],
  ink: '#071f2c',
  dark: true,
};

/**
 * The skim-lake scene in Skimstone's palette: a stone skipping across a
 * still lake.
 */
export function Lake(props: SceneProps) {
  return <SkimLake palette={LAKE} seed={7} {...props} />;
}
