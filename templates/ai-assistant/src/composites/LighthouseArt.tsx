import { Box } from '@allxsmith/bestax-bulma';
import { Lighthouse } from '../scenes/lighthouse';
import { SceneButton } from '../scenes/scene-kit';

/** The scene's drawing: 1200 by 675. */
const SCENE_HEIGHT = 675 / 1200;

/**
 * The scene keeps its left calm for words laid over it, and here the words
 * sit beside it, so the panel shows its right part: the lighthouse, the beam
 * and the pages it finds. `show` is the share of the drawing's width the
 * panel shows, counted from its right edge, and `aspect` the panel's width
 * over its height. The drawing is drawn that much wider than the panel,
 * against its right edge and centered top to bottom, and the panel clips the
 * rest. Margins in percent are of the panel's width, so it holds at any size.
 */
function framing(show: number, aspect: number) {
  const scale = 1 / show;
  return {
    panel: { aspectRatio: `${aspect}` },
    scene: {
      width: `${scale * 100}%`,
      marginLeft: `${(1 - scale) * 100}%`,
      marginTop: `${-((scale * SCENE_HEIGHT - 1 / aspect) / 2) * 100}%`,
    },
  };
}

/** The closing section's panel, and the 404's wider, shorter one. */
const FRAMES = {
  closing: framing(0.65, 5 / 3),
  short: framing(0.7, 2),
};

/**
 * The site's picture, the lighthouse from the scene library, as the mascot's
 * button: a click swings the beam onto a page. `short` is the 404's panel.
 */
export function LighthouseArt({ short }: { short?: boolean }) {
  const { panel, scene } = FRAMES[short ? 'short' : 'closing'];
  return (
    <SceneButton
      label="Turn the light"
      says="The beam finds a page and lights it up"
    >
      <Box p="0" mb="0" shadow="shadowless" overflow="clipped" style={panel}>
        <Lighthouse style={scene} />
      </Box>
    </SceneButton>
  );
}
