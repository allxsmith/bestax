import { Box } from '@allxsmith/bestax-bulma';
import { SchoolhouseHill } from '../scenes/schoolhouse-hill';

/** The school on its hill, by day on a light page and at dusk on a dark one. */
export function SchoolScene({ dark }: { dark: boolean }) {
  return (
    <Box p="0" overflow="hidden" mb="0">
      <SchoolhouseHill palette={dark ? 'dusk' : 'day'} />
    </Box>
  );
}
