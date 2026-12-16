import { Box } from '@allxsmith/bestax-bulma';
import { Lighthouse } from '../scenes/lighthouse';
import { SceneButton } from '../scenes/scene-kit';

/** The scene's drawing, in its own units. */
const SCENE = { width: 1200, height: 675 };

/**
 * How much of the drawing's top the panels leave out, in its units. What the
 * scene draws runs from its highest bubble, about 125 down with the seed's
 * nudge and its bob, to the tower's base near 492, so a cut of 100 keeps all
 * of it in both panels.
 */
const TOP = 100;

/**
 * The scene keeps its left calm for words laid over it, and here the words
 * sit beside it, so the panel shows its right part: the lighthouse, the beam
 * and the pages it finds. `show` is the share of the drawing's width the
 * panel shows, counted from its right edge, and `aspect` the panel's width
 * over its height. The drawing is drawn that much wider than the panel,
 * against its right edge with `TOP` cut off its top, and the panel clips the
 * rest. Margins in percent are of the panel's width, so it holds at any size.
 */
function framing(show: number, aspect: number) {
  const scale = 1 / show;
  return {
    panel: { aspectRatio: `${aspect}` },
    scene: {
      width: `${scale * 100}%`,
      marginLeft: `${(1 - scale) * 100}%`,
      marginTop: `${-((TOP * scale) / SCENE.width) * 100}%`,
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
 *
 * The panel that crops the drawing takes the kit's frame class, `bxs`, so
 * the button's glow on hover, focus and the trick lands on the panel, whose
 * edge the clipped drawing can't glow past, in the button's glow color.
 */
export function LighthouseArt({ short }: { short?: boolean }) {
  const { panel, scene } = FRAMES[short ? 'short' : 'closing'];
  return (
    <SceneButton
      label="Turn the light"
      says="The beam finds a page and lights it up"
    >
      <Box
        className="bxs"
        p="0"
        mb="0"
        shadow="shadowless"
        overflow="clipped"
        textColor="inherit"
        style={panel}
      >
        <Lighthouse style={scene} />
      </Box>
    </SceneButton>
  );
}
