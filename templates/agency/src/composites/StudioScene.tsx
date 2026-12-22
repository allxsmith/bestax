import { Box } from '@allxsmith/bestax-bulma';
import { DraftingCompass } from '../scenes/drafting-compass';

/**
 * The studio's picture: the drafting-compass scene, in a Box that rounds its corners
 * and takes the shape index.css gives it, which the scene covers.
 */
export function StudioScene() {
  return (
    <Box
      className="studio-scene"
      p="0"
      mb="0"
      overflow="hidden"
      radius="large"
      shadow="shadowless"
    >
      <DraftingCompass fit="cover" />
    </Box>
  );
}
