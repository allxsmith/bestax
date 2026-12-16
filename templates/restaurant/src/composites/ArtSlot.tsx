import { Box, Icon, Tag } from '@allxsmith/bestax-bulma';

/**
 * Where Emberwick's scene goes until the scene library draws it: a field on
 * primary's darkest shade, labelled. `panel` is the picture under the words
 * on a phone; otherwise it fills the band behind them.
 */
export function ArtSlot({ panel }: { panel?: boolean }) {
  return (
    <Box
      role="img"
      aria-label="Art slot: the restaurant's scene, still to be drawn"
      shadow="shadowless"
      bgColor="primary"
      backgroundColorShade="10"
      fullHeight={!panel}
      radius={panel ? undefined : 'radiusless'}
      mb="0"
      py={panel ? '6' : '5'}
      px="5"
      display="flex"
      alignItems="center"
      justifyContent={panel ? 'center' : 'flex-end'}
    >
      <Tag isRounded color="white">
        <Icon name="image" size="small" />
        <span>Art slot: the restaurant's scene</span>
      </Tag>
    </Box>
  );
}
