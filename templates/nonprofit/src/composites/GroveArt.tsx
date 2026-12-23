import { Box } from '@allxsmith/bestax-bulma';
import { useColorMode } from '../blocks/color-scheme';
import { CreekGrove } from '../scenes/creek-grove';

/** The creek and its young trees, by day on a light page and at dusk on a dark one. */
export function GroveArt({ seed }: { seed?: number }) {
  const { scheme } = useColorMode();
  return (
    <Box p="0" mb="0" overflow="clipped" radius="large">
      <CreekGrove seed={seed} palette={scheme === 'dark' ? 'dusk' : 'day'} />
    </Box>
  );
}
