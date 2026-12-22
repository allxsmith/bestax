import { useColorMode } from '../blocks/color-scheme';
import type { CartLine } from '../blocks/store-kit';
import { EXTRAS, LEGS, TAKE_AWAY, type Extra } from '../data';
import {
  fabricName,
  fabricOf,
  legsOf,
  paletteIn,
  readConfig,
  sizeOf,
  type Config,
} from '../sofa';
import { Furnishings } from '../scenes/furnishings';
import { Sofa, type SofaKind } from '../scenes/sofa';
import { Box, Icon } from '@allxsmith/bestax-bulma';

export type View =
  'front' | 'room' | 'dimensions' | 'side' | 'detail' | 'fabric';

const WORDS: Record<View, string> = {
  front: 'from the front',
  room: 'in a living room',
  dimensions: 'from the front, with measuring lines',
  side: 'from the side',
  detail: 'close up, at the arm and the seat',
  fabric: 'as a swatch of its fabric beside a sample of its wood',
};

/** What a picture of the sofa shows, in the options picked. */
export const pictureWords = (config: Config, view: View) =>
  `The ${sizeOf(config).label.toLowerCase()} in ${fabricName(config.fabric).toLowerCase()} with ${legsOf(config).label.toLowerCase()} legs, ${WORDS[view]}`;

/** The sofa scene, drawn in the fabric and the legs picked. */
export function SofaPicture({
  config,
  view = 'front',
  label = pictureWords(config, view),
  scheme,
}: {
  config: Config;
  view?: View;
  label?: string;
  /**
   * The page's scheme, for a picture drawn outside the page, as the gallery's
   * full-screen viewer draws one. Left out, the picture finds it.
   */
  scheme?: 'light' | 'dark';
}) {
  const { scheme: found } = useColorMode();
  const shared = view === 'side' || view === 'detail' || view === 'fabric';
  const kind: SofaKind = shared ? view : `${config.size}-${view}`;
  return (
    <Sofa
      kind={kind}
      label={label}
      palette={paletteIn(
        fabricOf(config.fabric).color,
        legsOf(config).color,
        (scheme ?? found) === 'dark'
      )}
    />
  );
}

export function ExtraPicture({
  extra,
  config,
}: {
  extra: Extra;
  config: Config;
}) {
  const { scheme } = useColorMode();
  const matches = extra.color === undefined;
  return (
    <Furnishings
      kind={extra.kind}
      label={
        matches
          ? `${extra.name} in ${fabricName(config.fabric).toLowerCase()}`
          : extra.name
      }
      palette={paletteIn(
        extra.color ?? fabricOf(config.fabric).color,
        matches ? legsOf(config).color : LEGS[0].color,
        scheme === 'dark'
      )}
    />
  );
}

/** A cart line's picture, drawn again from what the line holds. */
export function LinePicture({ line }: { line: CartLine }) {
  const config = readConfig(key => line.data?.[key]);
  const extra = EXTRAS.find(each => each.id === line.productId);
  if (extra) return <ExtraPicture extra={extra} config={config} />;
  if (line.productId === TAKE_AWAY.id)
    return (
      <Box
        shadow="shadowless"
        display="flex"
        mb="0"
        alignItems="center"
        justifyContent="center"
        bgColor="scheme-main-ter"
        py="4"
      >
        <Icon
          name="truck-ramp-box"
          size="large"
          textSize="4"
          textColor="grey"
        />
      </Box>
    );
  return <SofaPicture config={config} />;
}
