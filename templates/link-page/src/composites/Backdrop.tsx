import { Block } from '@allxsmith/bestax-bulma';
import { useColorMode } from '../blocks/color-scheme';
import {
  Field,
  SceneFrame,
  Stars,
  paletteOf,
  useSceneIds,
} from '../scenes/scene-kit';
import { useLook } from '../themes';

const WIDTH = 1280;
const HEIGHT = 900;

/**
 * Behind every page: the look's night sky in the dark scheme, and a soft
 * tint of its color, from index.css, in the light one. It stays put while
 * the page scrolls, and its stars keep to the sides of the column, so none
 * sits behind a word.
 */
export function Backdrop() {
  const { scheme } = useColorMode();
  const { palette: name } = useLook();
  const ids = useSceneIds('backdrop');
  const palette = paletteOf(name);
  return (
    <Block className="backdrop" mb="0" aria-hidden="true">
      {scheme === 'dark' && (
        <>
          <SceneFrame
            name="backdrop"
            width={WIDTH}
            height={HEIGHT}
            fit="cover"
            still
          >
            <Field ids={ids} palette={palette} width={WIDTH} height={HEIGHT} />
          </SceneFrame>
          <Block overlay mb="0" className="backdrop-stars">
            <SceneFrame
              name="backdrop-stars"
              width={WIDTH}
              height={HEIGHT}
              fit="cover"
              still
            >
              <Stars
                seed={11}
                count={140}
                box={{ x: 0, y: 0, width: WIDTH, height: HEIGHT }}
                palette={palette}
                twinkle={false}
                options={{ r: [0.5, 1.6], spacing: 14 }}
              />
            </SceneFrame>
          </Block>
        </>
      )}
    </Block>
  );
}
